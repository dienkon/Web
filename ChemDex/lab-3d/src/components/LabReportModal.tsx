import React, { useState, useEffect, useMemo, useRef } from 'react';
import { useAppStore } from '../store/useAppStore';
import { EXPERIMENT_CURRICULUM } from '../data/experiments';
import { 
  FileText, X, Sparkles, Printer, Copy, Check, Download, 
  RotateCcw, Award, CheckCircle2, AlertCircle, HelpCircle,
  FlaskConical, Scale, Thermometer, Droplets
} from 'lucide-react';
import { labSound } from '../utils/audio';
import { LabReportReviewRequestSchema, LabReportReviewSchema, type LabReportReview } from '../shared/labReportReview';
import { readSample } from '../handling/instrumentReadings';
import { sampleRecordingSummary, useSampleRecorder } from '../handling/sampleRecorder';
import { analyzeChemicalEquation } from '../science/equationAnalyzer';
import { ChemicalEquationCard } from './ChemicalEquationView';

type ReviewResult = { kind: 'pending' | 'invalid' | 'unavailable' | 'timeout' }
  | { kind: 'complete'; feedback: LabReportReview };

export function LabReportModal() {
  const isLabReportOpen = useAppStore(state => state.isLabReportOpen);
  const setLabReportOpen = useAppStore(state => state.setLabReportOpen);
  const language = useAppStore(state => state.language);
  const activeExperimentId = useAppStore(state => state.activeExperimentId);

  const t = (en: string, vi: string) => language === 'en' ? en : vi;

  // Active curriculum experiment definition if chosen
  const activeCurriculum = EXPERIMENT_CURRICULUM.find(e => e.id === activeExperimentId);

  // Form State
  const [studentName, setStudentName] = useState('Học sinh / Giáo viên');
  const [className, setClassName] = useState('Hóa học THCS / THPT');
  const [reportDate, setReportDate] = useState(() => new Date().toLocaleDateString('vi-VN'));
  const [experimentTitle, setExperimentTitle] = useState(() => 
    activeCurriculum ? (language === 'en' ? activeCurriculum.title_en : activeCurriculum.title_vi) : 'Thí nghiệm Hóa học Thực hành'
  );
  const [objective, setObjective] = useState(() => 
    activeCurriculum ? (language === 'en' ? activeCurriculum.objective_en : activeCurriculum.objective_vi) : ''
  );
  const [apparatus, setApparatus] = useState('');
  const [observations, setObservations] = useState('');
  const [chemicalEquation, setChemicalEquation] = useState('');
  const [ionicEquation, setIonicEquation] = useState('');
  const [conclusion, setConclusion] = useState('');
  const recordedSample = useSampleRecorder(state => state.recording?.status === 'recording' ? null : state.recording);
  const referenceSample = useSampleRecorder(state => state.reference);
  const logSummaries = useMemo(() => {
    const summaries = referenceSample ? [sampleRecordingSummary(referenceSample, language, true)] : [];
    if (recordedSample && recordedSample !== referenceSample) summaries.push(sampleRecordingSummary(recordedSample, language));
    return summaries;
  }, [recordedSample, referenceSample, language]);
  const hasUnwrittenLog = logSummaries.some(summary => !observations.includes(summary));

  // AI Evaluation State
  const reviewRequest = { lang: language, report: {
    experimentTitle, objective, apparatus, observations, chemicalEquation, ionicEquation, conclusion,
  } };
  const draftKey = JSON.stringify(reviewRequest);
  const activeReview = useRef<{ draftKey: string; controller: AbortController } | null>(null);
  const [review, setReview] = useState<{ draftKey: string; result: ReviewResult } | null>(null);
  const currentReview = review?.draftKey === draftKey ? review.result : null;
  const isEvaluating = currentReview?.kind === 'pending';
  const aiFeedback = currentReview?.kind === 'complete' ? currentReview.feedback : null;
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    if (activeReview.current && activeReview.current.draftKey !== draftKey) {
      activeReview.current.controller.abort();
      activeReview.current = null;
    }
    setReview(previous => previous?.draftKey === draftKey ? previous : null);
  }, [draftKey]);
  useEffect(() => () => activeReview.current?.controller.abort(), []);

  // Update experiment title and objective when activeExperimentId changes
  useEffect(() => {
    if (activeCurriculum) {
      setExperimentTitle(language === 'en' ? activeCurriculum.title_en : activeCurriculum.title_vi);
      setObjective(language === 'en' ? activeCurriculum.objective_en : activeCurriculum.objective_vi);
    }
  }, [activeExperimentId, language]);

  // Synchronize live telemetry from workbench vessels
  const handleSyncTelemetry = () => {
    labSound.playTap();
    const vesselList = Object.values(useAppStore.getState().vessels);
    if (vesselList.length === 0) return;

    // Build apparatus & chemicals list
    const usedVessels = vesselList.map(v => `${v.name} (${v.type}, ${v.capacity_ml}mL)`).join(', ');
    const allSubstances = Array.from(new Set(vesselList.flatMap(v => v.substances))).filter(Boolean);
    setApparatus(`${t('Glassware: ', 'Dụng cụ: ')}${usedVessels}.\n${t('Reagents: ', 'Hóa chất: ')}${allSubstances.join(', ') || t('None', 'Chưa có')}`);

    // Build observations draft from current states
    const observationLines: string[] = [];
    vesselList.forEach(v => {
      const details: string[] = [];
      if (v.isShattered) details.push(t('Broken vessel', 'Bình đã vỡ'));
      else {
        const observation = readSample(v);
        if (Number.isFinite(v.volume_ml) && v.volume_ml > 0) details.push(`${v.volume_ml.toFixed(1)} mL`);
        if (observation.temperature_c !== null) details.push(`T = ${observation.temperature_c.toFixed(1)} °C`);
        if (observation.ph !== null) details.push(`${t('Model pH', 'pH mô hình')} = ${observation.ph.toFixed(2)}`);
        if (v.hasPrecipitate) details.push(t('Precipitate present', 'Có kết tủa'));
        if (v.hasGas) details.push(t('Gas present', 'Có khí'));
        if (v.isBoiling) details.push(t('Boiling', 'Đang sôi'));
      }
      if (details.length) observationLines.push(`- ${v.name} · ${details.join(' | ')}`);
    });

    setObservations(prev => (prev ? `${prev}\n${observationLines.join('\n')}` : observationLines.join('\n')));

    // Also populate equations if currently empty and a reaction occurred on the bench
    const st = useAppStore.getState();
    const kinProg = Object.values(st.activeKinetics)[0]?.program;
    const rawEq = st.lastMixResult?.equation ?? kinProg?.chemistry.equation ?? '';
    const rawIonic = st.lastMixResult?.ionic_equation ?? kinProg?.chemistry.ionic ?? '';
    if (rawEq) {
      const analyzed = analyzeChemicalEquation(rawEq, rawIonic);
      setChemicalEquation(prev => prev || analyzed.unicodeText || rawEq);
      if (analyzed.netIonic) {
        setIonicEquation(prev => prev || analyzed.netIonic!);
      }
    }
  };

  const handleAutoFillReaction = () => {
    labSound.playTap();
    const st = useAppStore.getState();
    const kinProg = Object.values(st.activeKinetics)[0]?.program;
    const rawEq = st.lastMixResult?.equation ?? kinProg?.chemistry.equation ?? '';
    const rawIonic = st.lastMixResult?.ionic_equation ?? kinProg?.chemistry.ionic ?? '';
    if (!rawEq) return;
    const analyzed = analyzeChemicalEquation(rawEq, rawIonic);
    setChemicalEquation(analyzed.unicodeText || rawEq);
    if (analyzed.netIonic) {
      setIonicEquation(analyzed.netIonic);
    }
    const obsText = st.lastMixResult?.observable_changes ?? kinProg?.explain.observation_vi ?? '';
    if (obsText) {
      setObservations(prev => (prev.includes(obsText) ? prev : [prev, obsText].filter(Boolean).join('\n')));
    }
  };

  const handleAIEvaluation = async () => {
    if (activeReview.current?.draftKey === draftKey) return;
    const submission = LabReportReviewRequestSchema.safeParse(reviewRequest);
    if (!submission.success) {
      setReview({ draftKey, result: { kind: 'invalid' } });
      return;
    }

    const controller = new AbortController();
    const active = { draftKey, controller };
    activeReview.current = active;
    setReview({ draftKey, result: { kind: 'pending' } });
    let timedOut = false;
    const deadline = setTimeout(() => {
      timedOut = true;
      controller.abort();
    }, 45000);
    try {
      const response = await fetch('/api/experiment/report-review/', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(submission.data),
        signal: controller.signal,
      });
      if (!response.ok) throw new Error('Review unavailable');
      const feedback = LabReportReviewSchema.parse(await response.json());
      if (activeReview.current !== active || controller.signal.aborted) return;
      setReview({ draftKey, result: { kind: 'complete', feedback } });
      labSound.playSuccess();
    } catch {
      if (activeReview.current === active && (!controller.signal.aborted || timedOut)) {
        setReview({ draftKey, result: { kind: timedOut ? 'timeout' : 'unavailable' } });
      }
    } finally {
      clearTimeout(deadline);
      if (activeReview.current === active) activeReview.current = null;
    }
  };

  // Copy Markdown Report to Clipboard
  const handleCopyMarkdown = () => {
    const md = `# PHIẾU BÁO CÁO THỰC HÀNH THÍ NGHIỆM HÓA HỌC
**Học sinh**: ${studentName} | **Lớp**: ${className} | **Ngày thực hiện**: ${reportDate}
**Tên bài thực hành**: ${experimentTitle}

---
### 1. Mục Đích Thí Nghiệm
${objective || 'N/A'}

### 2. Dụng Cụ & Hóa Chất
${apparatus || 'N/A'}

### 3. Hiện Tượng Quan Sát & Nhật Ký Số Liệu
${observations || 'N/A'}

### 4. Phương Trình Hóa Học
- **Phương trình phân tử**: ${chemicalEquation || 'N/A'}
- **Phương trình ion rút gọn**: ${ionicEquation || 'N/A'}

### 5. Thảo Luận & Kết Luận
${conclusion || 'N/A'}

${aiFeedback ? `---
### 6. Đánh Giá Từ Trợ Giảng AI: ${aiFeedback.score}/10 Điểm
- **Ưu điểm**:
${aiFeedback.pros.map(p => `  + ${p}`).join('\n')}
- **Góp ý hoàn thiện**:
${aiFeedback.improvements.map(i => `  + ${i}`).join('\n')}
- **Lời nhận xét**: ${aiFeedback.summary}
` : ''}
*Báo cáo được thực hiện trên Virtual ChemLab (Phòng Thí Nghiệm Ảo 3D).*`;

    navigator.clipboard.writeText(md);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  if (!isLabReportOpen) return null;

  return (
    <div 
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/25 backdrop-blur-xs p-3 md:p-6 overflow-y-auto animate-in fade-in duration-150"
      onClick={() => setLabReportOpen(false)}
    >
      <div 
        className="w-full max-w-4xl bg-white rounded-2xl shadow-2xl border border-slate-200 flex flex-col max-h-[92vh] overflow-hidden animate-in zoom-in-95 duration-150 print:max-h-none print:shadow-none print:border-none"
        onClick={e => e.stopPropagation()}
      >
        {/* Modal Top Header */}
        <div className="bg-slate-50/90 border-b border-slate-200 text-slate-900 px-6 py-4 flex items-center justify-between shrink-0 print:hidden">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-lg bg-emerald-50 border border-emerald-200 flex items-center justify-center text-emerald-700 shadow-2xs">
              <FileText size={18} />
            </div>
            <div>
              <h2 className="text-sm font-bold tracking-tight uppercase text-slate-900">
                {t('Laboratory Experiment Report Worksheet', 'Phiếu Báo Cáo Thực Hành Thí Nghiệm')}
              </h2>
              <p className="text-[10px] text-slate-500">
                {t('Scientific record, quantitative data, and AI Teacher assessment', 'Biên bản thực nghiệm khoa học & Chấm điểm từ Trợ giảng AI')}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={() => window.print()}
              className="px-3 py-1.5 bg-white hover:bg-slate-100 text-slate-700 rounded-lg text-xs font-semibold flex items-center gap-1.5 transition-colors border border-slate-200 shadow-2xs cursor-pointer"
              title={t('Print or Save PDF', 'In hoặc Xuất PDF')}
            >
              <Printer size={14} />
              <span className="hidden sm:inline">{t('Print / PDF', 'In / PDF')}</span>
            </button>
            <button
              onClick={handleCopyMarkdown}
              className="px-3 py-1.5 bg-white hover:bg-slate-100 text-slate-700 rounded-lg text-xs font-semibold flex items-center gap-1.5 transition-colors border border-slate-200 shadow-2xs cursor-pointer"
              title={t('Copy Markdown text', 'Sao chép Markdown')}
            >
              {copied ? <Check size={14} className="text-emerald-600" /> : <Copy size={14} />}
              <span className="hidden sm:inline">{copied ? t('Copied!', 'Đã chép!') : t('Copy MD', 'Chép MD')}</span>
            </button>
            <button
              onClick={() => setLabReportOpen(false)}
              className="p-1.5 text-slate-400 hover:text-slate-700 rounded-lg hover:bg-slate-200/70 transition-colors cursor-pointer"
            >
              <X size={18} />
            </button>
          </div>
        </div>

        {/* Scrollable Report Sheet Body */}
        <div className="flex-1 overflow-y-auto p-6 md:p-8 space-y-6 text-slate-800 font-sans print:p-0">
          
          {/* Institutional / Student Header Grid */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 p-4 bg-slate-50 rounded-xl border border-slate-200/80">
            <div>
              <label className="text-[10px] font-bold uppercase tracking-wider text-slate-400 block mb-1">
                {t('Student / Teacher Name', 'Họ và tên')}
              </label>
              <input
                type="text"
                value={studentName}
                onChange={e => setStudentName(e.target.value)}
                className="w-full text-xs font-semibold px-2.5 py-1.5 bg-white border border-slate-200 rounded-lg outline-none focus:border-blue-500"
              />
            </div>
            <div>
              <label className="text-[10px] font-bold uppercase tracking-wider text-slate-400 block mb-1">
                {t('Class / Grade', 'Lớp / Môn học')}
              </label>
              <input
                type="text"
                value={className}
                onChange={e => setClassName(e.target.value)}
                className="w-full text-xs font-semibold px-2.5 py-1.5 bg-white border border-slate-200 rounded-lg outline-none focus:border-blue-500"
              />
            </div>
            <div>
              <label className="text-[10px] font-bold uppercase tracking-wider text-slate-400 block mb-1">
                {t('Date', 'Ngày thực hiện')}
              </label>
              <input
                type="text"
                value={reportDate}
                onChange={e => setReportDate(e.target.value)}
                className="w-full text-xs font-semibold px-2.5 py-1.5 bg-white border border-slate-200 rounded-lg outline-none focus:border-blue-500"
              />
            </div>
          </div>

          {/* Experiment Title & Objective */}
          <div className="space-y-3">
            <div>
              <label className="text-[11px] font-bold uppercase tracking-wider text-blue-600 block mb-1">
                {t('Experiment Title', 'Tên Bài Thí Nghiệm')}
              </label>
              <input
                type="text"
                value={experimentTitle}
                onChange={e => setExperimentTitle(e.target.value)}
                className="w-full text-sm font-bold px-3 py-2 bg-white border border-slate-200 rounded-lg outline-none focus:border-blue-500 text-slate-900"
                placeholder={t('Enter experiment title...', 'Nhập tên bài thí nghiệm...')}
              />
            </div>

            <div>
              <label className="text-[10px] font-bold uppercase tracking-wider text-slate-400 block mb-1">
                {t('1. Objective & Hypothesis', '1. Mục Đích & Giả Thuyết Thí Nghiệm')}
              </label>
              <textarea
                rows={2}
                value={objective}
                onChange={e => setObjective(e.target.value)}
                className="w-full text-xs px-3 py-2 bg-white border border-slate-200 rounded-lg outline-none focus:border-blue-500 text-slate-700 leading-relaxed"
                placeholder={t('State the goal of this experiment...', 'Nêu mục tiêu cần đạt của bài thí nghiệm...')}
              />
            </div>
          </div>

          {/* Equipment & Reagents with Workbench Auto-sync button */}
          <div className="space-y-1.5">
            <div className="flex items-center justify-between">
              <label className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                {t('2. Apparatus & Reagents', '2. Dụng Cụ & Hóa Chất Sử Dụng')}
              </label>
              <button
                type="button"
                onClick={handleSyncTelemetry}
                className="text-[11px] font-semibold text-blue-600 hover:text-blue-800 flex items-center gap-1 transition-colors print:hidden"
              >
                <Sparkles size={12} className="text-amber-500" />
                <span>{t('Auto-Sync from Workbench', 'Đồng bộ từ bàn thí nghiệm')}</span>
              </button>
            </div>
            <textarea
              rows={2}
              value={apparatus}
              onChange={e => setApparatus(e.target.value)}
              className="w-full text-xs px-3 py-2 bg-white border border-slate-200 rounded-lg outline-none focus:border-blue-500 text-slate-700 font-mono text-[11px]"
              placeholder={t('List equipment, glassware, and chemical reagents used...', 'Liệt kê dụng cụ, ống đong, cân, đèn cồn và hóa chất...')}
            />
          </div>

          {/* Observable Changes & Quantitative Log */}
          <div className="space-y-1.5">
            <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-1">
              <label className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                {t('3. Experimental Observations & Data Log', '3. Nhật Ký Hiện Tượng & Số Liệu Đo Đạc')}
              </label>
              {logSummaries.length > 0 && <button type="button" disabled={!hasUnwrittenLog}
                className="text-[11px] font-semibold text-blue-600 hover:text-blue-800 disabled:opacity-40 print:hidden"
                onClick={() => setObservations(previous => [previous, ...logSummaries.filter(summary => !previous.includes(summary))]
                  .filter(Boolean).join('\n\n'))}>
                {t('Insert sample logs', 'Chèn nhật ký số đo')}
              </button>}
            </div>
            <textarea
              rows={4}
              value={observations}
              onChange={e => setObservations(e.target.value)}
              className="w-full text-xs px-3 py-2 bg-white border border-slate-200 rounded-lg outline-none focus:border-blue-500 text-slate-700 leading-relaxed"
              placeholder={t('Record observations: color shifts, precipitate formation, gas effervescence, temperature changes, or mass readings...', 'Mô tả chi tiết: màu sắc dung dịch, kết tủa lắng xuống, bọt khí sủi lên, độ ấm đo được trên nhiệt kế hoặc khối lượng trên cân điện tử...')}
            />
          </div>

          {/* Chemical Equations */}
          <div className="space-y-2.5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                {t('4. Balanced Chemical & Ionic Equations', '4. Phương Trình Phân Tử & Ion Thu Gọn')}
              </span>
              <button
                type="button"
                onClick={handleAutoFillReaction}
                className="text-[11px] font-semibold text-emerald-700 hover:text-emerald-900 flex items-center gap-1 transition-colors print:hidden cursor-pointer"
              >
                <Sparkles size={12} className="text-emerald-500" />
                <span>{t('Auto-Fill Last Reaction & Derive Ionic', 'Điền nhanh phản ứng & suy diễn PT ion')}</span>
              </button>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              <div>
                <label className="text-[10px] font-bold uppercase tracking-wider text-slate-400 block mb-1">
                  {t('4A. Molecular Equation', '4A. Phương Trình Phân Tử')}
                </label>
                <input
                  type="text"
                  value={chemicalEquation}
                  onChange={e => setChemicalEquation(e.target.value)}
                  className="w-full text-xs font-mono font-semibold px-3 py-2 bg-white border border-slate-200 rounded-lg outline-none focus:border-blue-500 text-blue-900"
                  placeholder="e.g. BaCl2 + Na2SO4 -> BaSO4↓ + 2NaCl"
                />
              </div>
              <div>
                <label className="text-[10px] font-bold uppercase tracking-wider text-slate-400 block mb-1">
                  {t('4B. Net Ionic Equation', '4B. Phương Trình Ion Thu Gọn')}
                </label>
                <input
                  type="text"
                  value={ionicEquation}
                  onChange={e => setIonicEquation(e.target.value)}
                  className="w-full text-xs font-mono font-semibold px-3 py-2 bg-white border border-slate-200 rounded-lg outline-none focus:border-blue-500 text-emerald-900"
                  placeholder="e.g. Ba²⁺ + SO₄²⁻ -> BaSO₄↓"
                />
              </div>
            </div>
            {chemicalEquation.trim().length > 0 && (
              <ChemicalEquationCard
                equation={chemicalEquation}
                ionicEquation={ionicEquation || undefined}
                language={language}
                compact
                theme="light"
              />
            )}
          </div>

          {/* Discussion & Conclusion */}
          <div className="space-y-1.5">
            <label className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
              {t('5. Discussion & Scientific Conclusion', '5. Thảo Luận & Kết Luận Khoa Học')}
            </label>
            <textarea
              rows={3}
              value={conclusion}
              onChange={e => setConclusion(e.target.value)}
              className="w-full text-xs px-3 py-2 bg-white border border-slate-200 rounded-lg outline-none focus:border-blue-500 text-slate-700 leading-relaxed"
              placeholder={t('Explain the chemistry principle demonstrated and draw conclusions...', 'Giải thích nguyên lý hóa học được kiểm chứng và rút ra kết luận chung...')}
            />
          </div>

          {/* AI Teacher Grading & Pedagogical Feedback */}
          <div className="p-4 bg-indigo-50/60 rounded-xl border border-indigo-200 space-y-3">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2 text-indigo-900 font-bold text-xs uppercase tracking-wider">
                <Award size={16} className="text-amber-500" />
                <span>{t('AI Chemistry Teacher Assessment', 'Đánh Giá & Chấm Điểm Từ Trợ Giảng AI')}</span>
              </div>
              <button
                type="button"
                onClick={handleAIEvaluation}
                disabled={isEvaluating}
                className="px-3 py-1.5 bg-indigo-600 hover:bg-indigo-700 text-white rounded-lg text-xs font-semibold flex items-center gap-1.5 transition-colors shadow-xs disabled:opacity-50 print:hidden"
              >
                <Sparkles size={13} className={isEvaluating ? 'animate-spin' : 'text-amber-300'} />
                <span>{isEvaluating ? t('Grading report...', 'Đang chấm điểm...') : t('Submit for AI Review', 'Nhờ Trợ Giảng Chấm Bài')}</span>
              </button>
            </div>

            {currentReview && currentReview.kind !== 'pending' && currentReview.kind !== 'complete' && (
              <p role="alert" className="rounded-lg bg-amber-50 p-3 text-xs text-amber-900 print:hidden">
                {currentReview.kind === 'invalid'
                  ? t('Add an observation, equation, or conclusion. Keep each field within 4,000 characters.',
                    'Nhập hiện tượng, phương trình hoặc kết luận. Mỗi mục tối đa 4.000 ký tự.')
                  : currentReview.kind === 'timeout'
                    ? t('The AI review timed out. The report is still here. Try again.',
                      'Đã hết thời gian chờ trợ giảng. Nội dung báo cáo vẫn còn. Hãy thử lại.')
                    : t('AI review is unavailable. The report is still here. Try again later.',
                      'Chưa thể chấm bằng AI. Nội dung báo cáo vẫn còn. Hãy thử lại sau.')}
              </p>
            )}
            {aiFeedback && (
              <div className="space-y-3 pt-2 text-xs">
                {/* Score badge */}
                <div className="flex items-center gap-3">
                  <div className="px-3 py-1 bg-indigo-600 text-white font-bold rounded-lg text-sm shadow-xs">
                    {aiFeedback.score} / 10 {t('Pts', 'Điểm')}
                  </div>
                  <span className="font-semibold text-slate-700">
                    {aiFeedback.score >= 9 ? t('Outstanding Experimentation!', 'Bài thực hành xuất sắc!') :
                     aiFeedback.score >= 7.5 ? t('Well done, good scientific reasoning.', 'Làm rất tốt, lập luận khoa học rõ ràng.') :
                     t('Needs more details and precision.', 'Cần bổ sung thêm số liệu và chi tiết.')}
                  </span>
                </div>

                {/* Pros & Improvements */}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-2 text-[11px]">
                  <div className="p-2.5 bg-emerald-50 rounded-lg border border-emerald-200 text-emerald-900 space-y-1">
                    <span className="font-bold flex items-center gap-1 text-emerald-800">
                      <CheckCircle2 size={13} /> {t('Commendable Strengths:', 'Ưu điểm:')}
                    </span>
                    <ul className="list-disc list-inside space-y-0.5">
                      {aiFeedback.pros.map((p, idx) => (
                        <li key={idx}>{p}</li>
                      ))}
                    </ul>
                  </div>

                  <div className="p-2.5 bg-amber-50 rounded-lg border border-amber-200 text-amber-900 space-y-1">
                    <span className="font-bold flex items-center gap-1 text-amber-800">
                      <AlertCircle size={13} /> {t('Suggestions for Improvement:', 'Góp ý hoàn thiện:')}
                    </span>
                    <ul className="list-disc list-inside space-y-0.5">
                      {aiFeedback.improvements.map((imp, idx) => (
                        <li key={idx}>{imp}</li>
                      ))}
                    </ul>
                  </div>
                </div>

                {/* Summary feedback */}
                <p className="bg-white p-3 rounded-lg border border-indigo-100 text-slate-700 leading-relaxed font-medium">
                  {aiFeedback.summary}
                </p>
              </div>
            )}
          </div>

        </div>

        {/* Footer actions */}
        <div className="p-4 bg-slate-50 border-t border-slate-200 flex items-center justify-between shrink-0 print:hidden">
          <button
            type="button"
            onClick={() => {
              if (confirm(t('Clear all report fields?', 'Xóa trắng toàn bộ nội dung báo cáo?'))) {
                setObservations('');
                setChemicalEquation('');
                setIonicEquation('');
                setConclusion('');
                setReview(null);
              }
            }}
            className="text-xs font-semibold text-slate-500 hover:text-red-600 flex items-center gap-1 transition-colors"
          >
            <RotateCcw size={13} />
            <span>{t('Reset Fields', 'Xóa làm lại')}</span>
          </button>

          <button
            type="button"
            onClick={() => setLabReportOpen(false)}
            className="px-5 py-2 bg-sky-600 hover:bg-sky-700 text-white rounded-lg text-xs font-bold transition-colors shadow-xs cursor-pointer"
          >
            {t('Close', 'Đóng')}
          </button>
        </div>
      </div>
    </div>
  );
}
