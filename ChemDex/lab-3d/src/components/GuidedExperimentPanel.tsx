import { vesselAgitation } from '../science/stirring';
import React, { useState, useEffect, useMemo, useRef } from 'react';
import { useShallow } from 'zustand/react/shallow';
import { useAppStore } from '../store/useAppStore';
import { EXPERIMENT_CURRICULUM } from '../data/experiments';
import { 
  BookOpen, CheckCircle2, ChevronRight, HelpCircle, ShieldAlert, Sparkles, 
  Award, AlertTriangle, RefreshCw, Clock, Check, Droplets, Target, FileText, X,
  ChevronDown, Cpu, Code2, Layers
} from 'lucide-react';
import { experimentEngine, type ExperimentDifficultyMode } from '../engine/experimentEngine';
import { ACID_BASE_TITRATION, acidBaseReportedPh, assessAcidBaseTitration } from '../engine/acidBaseTitration';
import { AGCL_PRACTICE, assessAgClPractice } from '../engine/agclPractice';
import { MASS_CONSERVATION, assessMassConservation, massConservationPourPending, type MassConservationCup } from '../engine/massConservationPractice';
import { IRON_COPPER_PRACTICE, assessIronCopper } from '../engine/ironCopperPractice';
import { NEUTRALIZATION_PRACTICE, assessNeutralizationPractice, neutralizationProbeAttempt,
  type PracticeProbe } from '../engine/neutralizationPractice';
import { labSound } from '../utils/audio';
import { ObservationPanel } from './ObservationPanel';
import { InstrumentRinseStatus } from './InstrumentRinseStatus';
import { ChemicalFormula } from './ChemicalEquationView';
import { activateInstrument, alignSelectedVessel, rinseInstrument, stirSelectedVessel } from '../handling/instrumentOperations';
import { useInstrumentStore } from '../handling/instrumentState';
import { currentBalanceObservation } from '../handling/balanceObservation';
import { inspectBalanceLoad } from '../handling/vesselRest';
import { useToolDockStore } from '../handling/toolDockState';
import { instrumentHome } from '../handling/instrumentCatalog';
import { BALANCE_RESOLUTION_G } from '../engine/interactionEngine';
import { uiText } from '../utils/uiText';
import { downloadText } from '../utils/downloadText';
const ReactionLibraryPanel = React.lazy(() => import('./ReactionLibraryPanel'));
const EMPTY_APPARATUS = {};

export function GuidedExperimentPanel({ onOpenTitration, visible }: { onOpenTitration: () => void; visible: boolean }) {
  const { 
    language, 
    activeExperimentId, 
    setActiveExperimentId, 
    activeStepIndex, 
    setActiveStepIndex,
    selfConfirmedSteps,
    toggleStepConfirmation,
    setupExperimentPreset,
    experimentDifficulty,
    setExperimentDifficulty,
    vessels,
    burners,
    activeTool,
    selectedVesselId,
    pourEpoch,
    stirringVesselId,
    buretteOpen,
    isMixing,
    stockDosePending,
    ironDoseActive,
    isSimulationPaused,
    moveMode,
    inFlightPours,
    spatulaState,
    toolContamination,
    instrumentRinse,
    examReport,
    setExamReport
  } = useAppStore(useShallow(state => ({
    language: state.language,
    activeExperimentId: state.activeExperimentId,
    setActiveExperimentId: state.setActiveExperimentId,
    activeStepIndex: state.activeStepIndex,
    setActiveStepIndex: state.setActiveStepIndex,
    selfConfirmedSteps: state.selfConfirmedSteps,
    toggleStepConfirmation: state.toggleStepConfirmation,
    setupExperimentPreset: state.setupExperimentPreset,
    experimentDifficulty: state.experimentDifficulty,
    setExperimentDifficulty: state.setExperimentDifficulty,
    vessels: visible ? state.vessels : EMPTY_APPARATUS,
    burners: visible ? state.burners : EMPTY_APPARATUS,
    activeTool: state.activeTool,
    selectedVesselId: state.selectedVesselId,
    pourEpoch: state.pourEpoch,
    stirringVesselId: state.stirringVesselId,
    buretteOpen: state.burette.isDispensing,
    isMixing: state.isMixing,
    stockDosePending: state.stockDosePending,
    ironDoseActive: state.pouringChemical?.targetId === IRON_COPPER_PRACTICE.receiverId,
    isSimulationPaused: state.isSimulationPaused,
    moveMode: state.moveMode,
    inFlightPours: visible && state.activeExperimentId === MASS_CONSERVATION.id ? state.inFlightPours : undefined,
    spatulaState: state.spatulaState,
    toolContamination: state.toolContamination,
    instrumentRinse: state.instrumentRinse,
    examReport: state.examReport,
    setExamReport: state.setExamReport,
  })));

  const [quizAnswers, setQuizAnswers] = useState<Partial<Record<number, number>>>({});
  const examStartTime = useRef(0);
  const [elapsedSeconds, setElapsedSeconds] = useState<number>(0);
  const [showAlgorithmDetails, setShowAlgorithmDetails] = useState<boolean>(false);
  const [activeCaseId, setActiveCaseId] = useState<string | null>(null);
  const [observationId, setObservationId] = useState<string | null>(null);
  const [rinseRequestedTool, setRinseRequestedTool] = useState<string | null>(null);
  const instrumentNotices = useInstrumentStore(state => state.notices);
  const rinseNotice = instrumentNotices.filter(notice => notice.tool === rinseRequestedTool).at(-1);

  const t = (en: string, vi: string) => language === 'en' ? en : vi;

  const currentExperiment = EXPERIMENT_CURRICULUM.find(e => e.id === activeExperimentId);
  const isObserving = !!currentExperiment && observationId === currentExperiment.id;
  const isAcidBaseTitration = currentExperiment?.id === ACID_BASE_TITRATION.id;
  const isAgClPractice = currentExperiment?.id === AGCL_PRACTICE.id;
  const isNeutralizationPractice = currentExperiment?.id === NEUTRALIZATION_PRACTICE.id;
  const isConservationPractice = currentExperiment?.id === MASS_CONSERVATION.id;
  const isIronCopperPractice = currentExperiment?.id === IRON_COPPER_PRACTICE.id;
  const conservationPending = massConservationPourPending(inFlightPours ?? []);
  const titrationVessel = vessels[ACID_BASE_TITRATION.vesselId];
  const acidBaseAssessment = useMemo(() => isAcidBaseTitration
    ? assessAcidBaseTitration(titrationVessel, experimentDifficulty) : null,
  [isAcidBaseTitration, titrationVessel, experimentDifficulty]);
  const agclAssessment = useMemo(() => isAgClPractice ? assessAgClPractice(vessels, experimentDifficulty) : null,
    [isAgClPractice, vessels, experimentDifficulty]);
  const neutralizationAssessment = useMemo(() => isNeutralizationPractice
    ? assessNeutralizationPractice(vessels, experimentDifficulty) : null, [isNeutralizationPractice, vessels, experimentDifficulty]);
  const conservationAssessment = useMemo(() => isConservationPractice
    ? assessMassConservation(vessels, experimentDifficulty, conservationPending) : null,
  [isConservationPractice, vessels, experimentDifficulty, conservationPending]);
  const weighingStage = activeStepIndex === 0 ? 'before' : 'after';
  const ironSample = vessels[IRON_COPPER_PRACTICE.receiverId];
  const ironDosing = stockDosePending || ironDoseActive;
  const ironCopperAssessment = useMemo(() => isIronCopperPractice
    ? assessIronCopper(ironSample, experimentDifficulty, ironDosing) : null,
  [isIronCopperPractice, ironSample, experimentDifficulty, ironDosing]);
  const practiceAssessment = acidBaseAssessment ?? agclAssessment ?? neutralizationAssessment ?? ironCopperAssessment;
  const probeTool: PracticeProbe | null = isNeutralizationPractice && activeStepIndex !== 1
    ? activeStepIndex === 0 ? 'thermometer' : 'ph_meter' : null;
  const practiceProbe = useInstrumentStore(state => visible && isNeutralizationPractice ? state.practiceProbe : null);
  const balanceReading = useInstrumentStore(state => visible && isConservationPractice ? state.balanceObservation : null);
  const balanceTare = useInstrumentStore(state => isConservationPractice ? state.balanceTare_g : 0);
  const balanceDock = useToolDockStore(useShallow(state => ({
    position: visible && isConservationPractice ? state.positions.balance : undefined,
    moving: visible && isConservationPractice && state.dragging === 'balance',
  })));
  const balanceDraggedVessel = useAppStore(state => visible && isConservationPractice ? state.draggingVesselId : null);
  const balancePosition = balanceDock.position ?? instrumentHome('balance');
  const balanceLoad = inspectBalanceLoad(vessels, balancePosition, balanceDraggedVessel, balanceDock.moving);
  const balanceReady = !!balanceLoad.vessel && [MASS_CONSERVATION.receiverId, MASS_CONSERVATION.sourceId].some(id => id === balanceLoad.vessel!.id)
    && currentBalanceObservation(balanceReading, balanceLoad.vessel, pourEpoch, balanceTare, balancePosition);
  const neutralizationAttempt = neutralizationProbeAttempt(vessels[NEUTRALIZATION_PRACTICE.receiverId]);
  const liveProbe = practiceProbe && practiceProbe.attemptId === neutralizationAttempt && practiceProbe.epoch === pourEpoch
    && activeTool === practiceProbe.tool && selectedVesselId === NEUTRALIZATION_PRACTICE.receiverId ? practiceProbe : null;
  const probeReady = !!probeTool && liveProbe?.tool === probeTool && liveProbe.settled;
  const manualRodId = useAppStore(s=>s.manualRodId);
  const stirringAgCl = (activeTool === 'stirring_rod' && manualRodId === AGCL_PRACTICE.receiverId)
    || stirringVesselId === AGCL_PRACTICE.receiverId;

  // Timer for Exam mode
  useEffect(() => {
    if (experimentDifficulty !== 'exam' || !activeExperimentId) return;
    examStartTime.current = Date.now();
    setElapsedSeconds(0);
    const interval = setInterval(() => {
      setElapsedSeconds(Math.floor((Date.now() - examStartTime.current) / 1000));
    }, 1000);
    return () => clearInterval(interval);
  }, [experimentDifficulty, activeExperimentId]);

  // Validation state prepared for engine
  const validationState = useMemo(() => ({
    vessels,
    burners,
    activeTool,
    agitatedIds:Object.values(useAppStore.getState().vessels).filter(v=>vesselAgitation(v,useAppStore.getState())>0).map(v=>v.id),
    spatulaState,
    contaminatedTools: toolContamination,
    inFlightPours,
    stockDosePending: ironDosing,
    recentActions: []
  }), [vessels, burners, activeTool, spatulaState, toolContamination, inFlightPours, ironDosing]);

  // Validate current step
  const currentStep = currentExperiment ? currentExperiment.steps[activeStepIndex] : null;
  const validationResult = useMemo(() => visible && currentStep
    ? experimentEngine.validateStep(currentStep, validationState, experimentDifficulty) : null,
  [visible, currentStep, validationState, experimentDifficulty]);

  // Contaminated tools check
  const dirtyTools = Object.entries(toolContamination).filter(([_, chem]) => chem !== null) as Array<['pipette' | 'stirring_rod' | 'spatula', string]>;

  // Handle Exam Completion
  const handleCompleteExam = () => {
    if (!currentExperiment) return;
    const quizCorrect = currentExperiment.quizzes.filter((quiz, index) => quizAnswers[index] === quiz.correctAnswer).length;
    const state = useAppStore.getState();
    const vesselList = Object.values(state.vessels);
    const maxTemperature_c = vesselList.length ? Math.max(...vesselList.map(v => v.temperature_c)) : undefined;
    const uncleanedSpillCount = Object.keys(state.spills ?? {}).length;
    const sample = state.vessels[ACID_BASE_TITRATION.vesselId];
    const liveAgCl = isAgClPractice ? assessAgClPractice(state.vessels, experimentDifficulty) : null;
    const liveNeutralization = isNeutralizationPractice ? assessNeutralizationPractice(state.vessels, experimentDifficulty) : null;
    const liveConservation = isConservationPractice
      ? assessMassConservation(state.vessels, experimentDifficulty, massConservationPourPending(state.inFlightPours)) : null;
    const stockActive = state.stockDosePending || state.pouringChemical?.targetId === IRON_COPPER_PRACTICE.receiverId;
    const liveIron = isIronCopperPractice
      ? assessIronCopper(state.vessels[IRON_COPPER_PRACTICE.receiverId], experimentDifficulty, stockActive) : null;
    const liveAssessment = isAcidBaseTitration ? assessAcidBaseTitration(sample, experimentDifficulty)
      : liveAgCl ?? liveNeutralization ?? liveConservation ?? liveIron;
    const massError = liveConservation?.metrics.conservationError_g;
    const report = experimentEngine.generateGuidedReport({
      experimentId: currentExperiment.id,
      mode: experimentDifficulty,
      steps: currentExperiment.steps,
      state: {
        vessels: state.vessels, burners: state.burners, activeTool: state.activeTool,
        agitatedIds: state.vesselIds.filter(id=>state.vessels[id] && vesselAgitation(state.vessels[id],state)>0),
        spatulaState: state.spatulaState, contaminatedTools: state.toolContamination, recentActions: [],
        inFlightPours: state.inFlightPours, stockDosePending: stockActive,
      },
      selfConfirmedSteps: state.selfConfirmedSteps,
      contaminationCount: Object.values(state.toolContamination).filter(chemical => chemical !== null).length,
      quizCorrect,
      quizTotal: currentExperiment.quizzes.length,
      durationSeconds: experimentDifficulty === 'exam' ? Math.floor((Date.now() - examStartTime.current) / 1000) : 0,
      toleranceErrors: liveAgCl ? [liveAgCl.metrics.agclError_ml]
        : liveNeutralization ? [liveNeutralization.metrics.neutralizationError_ml]
          : liveConservation && massError !== undefined ? [massError / liveConservation.tolerance]
            : liveIron ? [liveIron.metrics.ironCopperDoseError_g / liveIron.tolerance] : liveAssessment ? [] : undefined,
      measurementPending: isConservationPractice && massError === undefined
        || !!liveIron && (stockActive || liveIron.metrics.ironCopperDose_g === 0),
      quantitativeMetrics: {
        ...liveAssessment?.metrics,
        finalPh: isAcidBaseTitration ? acidBaseReportedPh(sample)
          : liveNeutralization ? liveNeutralization.metrics.finalPh
            : liveAgCl ? state.vessels[AGCL_PRACTICE.receiverId]?.ph : undefined,
        maxTemperature_c,
        wasteCollected_g: state.wasteMass_g,
        uncleanedSpillCount,
      },
    });
    setExamReport(report);
    labSound.playSuccess();
  };

  const openTitrationStation = () => {
    const state = useAppStore.getState();
    state.openVesselInfo(ACID_BASE_TITRATION.vesselId);
    alignSelectedVessel('burette');
    onOpenTitration();
  };

  const weighConservationCup = (cup?: MassConservationCup) => {
    const state = useAppStore.getState();
    if (cup) {
      if (!state.placeConservationCup(cup))
        state.showToast(t('Clear the balance and release both cups before weighing.', 'Dọn đĩa cân và thả các cốc trước khi cân.'), 'warning');
      return;
    }
    if (!state.recordConservationWeighing(weighingStage)) {
      state.showToast(t('Wait for a stable prepared-cup reading and follow the weighing order.', 'Chờ số cân cốc đã bày ổn định và cân theo đúng thứ tự của bài.'), 'warning');
    }
  };

  const toggleAgClStirring = () => {
    const state = useAppStore.getState();
    if (stirringAgCl) {
      state.setStirringVesselId(null);
      state.setActiveTool('none');
      return;
    }
    useAppStore.setState({ selectedVesselId: AGCL_PRACTICE.receiverId });
    const outcome = stirSelectedVessel();
    if (!outcome.ok) state.showToast(outcome.message, 'warning');
  };

  const placeNeutralizationProbe = (tool: PracticeProbe) => {
    useAppStore.setState({ selectedVesselId: NEUTRALIZATION_PRACTICE.receiverId });
    const outcome = activateInstrument(tool);
    if (!outcome.ok) useAppStore.getState().showToast(outcome.message, 'warning');
  };

  const handleDownloadReportJson = () => {
    if (!examReport) return;
    const reportType = examReport.kind === 'practice' ? 'practice' : 'exam';
    downloadText(`chemdex-${reportType}-${examReport.experimentId}.json`,
      experimentEngine.serializeReportCardJson(examReport), 'application/json;charset=utf-8');
  };

  // If no experiment selected, show curriculum catalog
  if (!currentExperiment) {
    return (
      <div className="space-y-4">
        <React.Suspense fallback={<p className="text-xs">Đang tải thư viện phản ứng…</p>}>
          <ReactionLibraryPanel />
        </React.Suspense>
        <div className="flex items-center gap-2 border-t border-slate-200 pt-4 text-sm font-bold text-slate-800">
          <BookOpen size={16} className="text-cyan-700" />
          {t('Guided practice', 'Thực hành theo bước')}
          <span className="ml-auto rounded-full bg-cyan-50 px-2 text-xs text-cyan-800">{EXPERIMENT_CURRICULUM.length}</span>
        </div>

        {/* Difficulty Mode Selector */}
        <div className="bg-white border border-slate-200 rounded-xl p-3 space-y-1.5 shadow-xs">
          <div className="text-[11px] font-bold text-slate-700 uppercase tracking-wider flex items-center gap-1.5">
            <Target size={13} className="text-blue-600" />
            <span>{t('Experiment Difficulty Mode', 'Chế độ đánh giá thực hành')}</span>
          </div>
          <div className="grid grid-cols-4 gap-1 pt-1">
            {(['guided', 'standard', 'practical', 'exam'] as ExperimentDifficultyMode[]).map((mode) => (
              <button
                key={mode}
                aria-pressed={experimentDifficulty === mode}
                onClick={() => setExperimentDifficulty(mode)}
                className={`py-2 rounded-lg text-[11px] font-semibold transition-colors ${
                  experimentDifficulty === mode
                    ? 'bg-blue-600 text-white shadow-xs'
                    : 'bg-slate-100 hover:bg-slate-200 text-slate-600'
                }`}
              >
                {mode === 'guided' ? t('Guided', 'Hướng dẫn') :
                 mode === 'standard' ? t('Standard', 'Chuẩn') :
                 mode === 'practical' ? t('Practical', 'Thực hành') : t('Exam', 'Thi thử')}
              </button>
            ))}
          </div>
        </div>

        <div className="space-y-2.5">
          {EXPERIMENT_CURRICULUM.map(exp => (
            <button type="button"
              key={exp.id}
              onClick={() => {
                setActiveExperimentId(exp.id);
                setQuizAnswers({});
              }}
              className="block w-full text-left bg-white border border-slate-200 hover:border-cyan-500 p-3 rounded-xl cursor-pointer transition-colors space-y-1.5 group"
            >
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold text-slate-800 group-hover:text-blue-600 transition-colors">
                  {language === 'en' ? exp.title_en : exp.title_vi}
                </span>
                <span className={`shrink-0 text-[10px] font-semibold px-2 py-0.5 rounded-full ${
                  exp.difficulty === 'basic' ? 'bg-emerald-50 text-emerald-700' :
                  exp.difficulty === 'intermediate' ? 'bg-amber-50 text-amber-700' : 'bg-red-50 text-red-700'
                }`}>
                  {language === 'en' ? exp.difficulty : exp.difficulty === 'basic' ? 'Cơ bản' : exp.difficulty === 'intermediate' ? 'Vừa' : 'Nâng cao'}
                </span>
              </div>
              <p className="text-[11px] text-slate-500 line-clamp-2 leading-relaxed">
                {language === 'en' ? exp.objective_en : exp.objective_vi}
              </p>
            </button>
          ))}
        </div>
      </div>
    );
  }

  const totalSteps = currentExperiment.steps.length;
  const isLastStep = activeStepIndex >= totalSteps - 1;
  const needsConfirmation = validationResult?.requiresSelfConfirmation === true;
  const selfConfirmed = !!currentStep && needsConfirmation && selfConfirmedSteps.includes(currentStep.stepNumber);
  const hasManualSteps = visible && currentExperiment.steps.some(step => !step.validate
    && experimentEngine.validateStep(step, validationState, experimentDifficulty).requiresSelfConfirmation);
  const practiceReport = examReport?.kind === 'practice' ? examReport : null;
  const gradeReport = examReport?.kind === 'assessment' ? examReport : null;

  return (
    <div className="space-y-4">
      {/* Experiment Header */}
      <div className="bg-white border border-slate-200 rounded-xl p-4 shadow-sm space-y-2.5">
        <div className="flex items-center justify-between">
          <button 
            onClick={() => setActiveExperimentId(null)}
            className="text-[11px] font-semibold text-blue-600 hover:text-blue-800 flex items-center gap-1"
          >
            ← {t('All Experiments', 'Tất cả thí nghiệm')}
          </button>
          
          <div className="flex items-center gap-2">
            {experimentDifficulty === 'exam' && (
              <span className="flex items-center gap-1 bg-red-50 text-red-700 px-2 py-0.5 rounded text-[10px] font-mono font-bold">
                <Clock size={11} />
                <span>{Math.floor(elapsedSeconds / 60)}:{(elapsedSeconds % 60).toString().padStart(2, '0')}</span>
              </span>
            )}
            <span className="text-[10px] font-bold text-slate-500 uppercase bg-slate-100 px-2 py-0.5 rounded">
              {isObserving ? t('Observation', 'Quan sát') : <>{t('Step', 'Bước')} {activeStepIndex + 1} / {totalSteps}</>}
            </span>
          </div>
        </div>
        
        <h2 className="text-sm font-bold text-slate-900 leading-snug">
          {language === 'en' ? currentExperiment.title_en : currentExperiment.title_vi}
        </h2>
        
        <p className="text-xs text-slate-600 leading-relaxed">
          {language === 'en' ? currentExperiment.objective_en : currentExperiment.objective_vi}
        </p>

        {/* Visual Step Progress Bar & Allowed Reagent Chips */}
        {!isObserving && totalSteps > 0 && (
          <div className="space-y-1.5 pt-0.5">
            <div className="h-1.5 w-full rounded-full bg-slate-100 overflow-hidden">
              <div
                className="h-full rounded-full bg-gradient-to-r from-blue-500 to-emerald-500 transition-all duration-300"
                style={{
                  width: `${Math.min(
                    100,
                    Math.round(
                      ((activeStepIndex + (validationResult?.isValid || selfConfirmed ? 1 : 0.2)) / totalSteps) * 100
                    )
                  )}%`,
                }}
              />
            </div>
            {currentExperiment.allowedChemicals.length > 0 && (
              <div className="flex flex-wrap items-center gap-1 pt-0.5">
                <span className="text-[10px] font-semibold text-slate-400 mr-0.5">
                  {t('Reagents:', 'Hóa chất:')}
                </span>
                {currentExperiment.allowedChemicals.map(formula => (
                  <button
                    key={formula}
                    type="button"
                    onClick={() => {
                      const st = useAppStore.getState();
                      const target = st.selectedVesselId || st.vesselIds[0];
                      if (target) {
                        st.setPendingDispense({ chemical: formula, targetVesselId: target });
                      }
                    }}
                    title={t('Click to dispense into selected vessel', 'Nhấn để đong vào bình đang chọn')}
                    className="px-1.5 py-0.5 rounded-md bg-slate-100 hover:bg-blue-50 border border-slate-200/80 hover:border-blue-300 text-[10px] text-slate-700 hover:text-blue-700 transition-colors cursor-pointer"
                  >
                    <ChemicalFormula formula={formula} />
                  </button>
                ))}
              </div>
            )}
          </div>
        )}

        {hasManualSteps && <p className="text-[11px] text-slate-600">
          {t('This lesson records self-confirmed steps in a practice summary.', 'Bài này ghi các bước bạn tự xác nhận vào phiếu thực hành.')}
        </p>}

        {/* Safety Advisory Banner */}
        <div className="flex items-start gap-2 bg-amber-50 border border-amber-200/80 rounded-lg p-2.5 text-amber-800 text-[11px] leading-relaxed">
          <ShieldAlert size={15} className="text-amber-600 shrink-0 mt-0.5" />
          <span>{language === 'en' ? currentExperiment.safetyAdvisory_en : currentExperiment.safetyAdvisory_vi}</span>
        </div>

        {/* Auto-setup Workbench Button */}
        {!isObserving && <button
          onClick={() => {
            setupExperimentPreset(currentExperiment.id);
            examStartTime.current = Date.now();
            setElapsedSeconds(0);
            setQuizAnswers({});
          }}
          className="w-full py-2 px-3 bg-blue-600 hover:bg-blue-700 text-white rounded-lg text-xs font-semibold flex items-center justify-center gap-1.5 transition-colors shadow-xs"
        >
          <Sparkles size={14} className="text-amber-300" />
          <span>{t('Auto-Setup Lab Workbench', 'Tự động bày bàn thí nghiệm')}</span>
        </button>}
      </div>

      <ObservationPanel key={currentExperiment.id} experimentId={currentExperiment.id} onModeChange={active => setObservationId(active ? currentExperiment.id : null)} />

      {/* Tool Hygiene & Contamination Alert */}
      {(dirtyTools.length > 0 || instrumentRinse) && (
        <div className="bg-orange-50 border border-orange-200 rounded-xl p-3 shadow-xs space-y-2">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-1.5 text-orange-800 text-xs font-bold">
              <AlertTriangle size={14} className="text-orange-600" />
              <span>{t('Tool Contamination Detected', 'Phát hiện dụng cụ dính hóa chất')}</span>
            </div>
            <span className="text-[10px] bg-orange-200 text-orange-900 px-1.5 py-0.5 rounded font-semibold">
              {dirtyTools.length} {t('Tool(s)', 'Dụng cụ')}
            </span>
          </div>

          <div className="text-[11px] text-orange-700">
            {dirtyTools.map(([tool, chem]) => (
              <div key={tool} className="flex items-center justify-between py-0.5">
                <span>{tool}: <strong className="font-mono">{chem}</strong></span>
                <button
                  onClick={() => {
                    setRinseRequestedTool(tool);
                    if (rinseInstrument(tool).ok) labSound.playTap();
                  }}
                  disabled={Boolean(instrumentRinse)}
                  className="px-2 py-0.5 bg-orange-600 hover:bg-orange-700 text-white rounded text-[10px] font-semibold flex items-center gap-1 disabled:cursor-wait disabled:opacity-40"
                >
                  <Droplets size={10} />
                  <span>{t('Rinse in H2O', uiText('Tráng nước cất'))}</span>
                </button>
              </div>
            ))}
          </div>
          <InstrumentRinseStatus />
          {!instrumentRinse && rinseNotice && <p role="status" className="text-[11px] text-orange-900">{rinseNotice.message}</p>}
        </div>
      )}

      {/* Physical Model & Simulation Algorithm Card */}
      {(currentExperiment.simulationAlgorithm_en || currentExperiment.phenomenologyCases) && (
        <div className="bg-white text-slate-800 border border-slate-200 rounded-xl p-3.5 shadow-xs space-y-3">
          <button
            onClick={() => setShowAlgorithmDetails(!showAlgorithmDetails)}
            className="w-full flex items-center justify-between text-left group cursor-pointer"
          >
            <div className="flex items-center gap-2">
              <div className="w-6 h-6 rounded-lg bg-indigo-50 border border-indigo-200/80 text-indigo-600 flex items-center justify-center shrink-0">
                <Cpu size={14} />
              </div>
              <div>
                <h4 className="text-xs font-bold text-slate-900 group-hover:text-indigo-700 transition-colors">
                  {t('Physical Model & Simulation Algorithm', 'Mô hình Vật lý & Thuật toán mô phỏng')}
                </h4>
                <p className="text-[10px] text-slate-500">
                  {t('Governing ODEs, kinetics & phenomenological regime cases', 'Phương trình vi phân, động học & phân loại hiện tượng')}
                </p>
              </div>
            </div>
            <ChevronDown
              size={15}
              className={`text-slate-400 transition-transform duration-200 shrink-0 ${showAlgorithmDetails ? 'rotate-180' : ''}`}
            />
          </button>

          {showAlgorithmDetails && (
            <div className="space-y-3 pt-2 border-t border-slate-200/80 animate-in fade-in duration-150">
              {/* Simulation Algorithm */}
              {(currentExperiment.simulationAlgorithm_en || currentExperiment.simulationAlgorithm_vi) && (
                <div className="space-y-1.5">
                  <div className="flex items-center gap-1.5 text-[10px] font-bold text-indigo-600 uppercase tracking-wider">
                    <Code2 size={12} />
                    <span>{t('Core Simulation Algorithm & Physical Laws', 'Thuật toán mô phỏng & Định luật chi phối')}</span>
                  </div>
                  <pre className="p-2.5 rounded-lg bg-slate-50 border border-slate-200 text-[11px] font-mono text-emerald-800 whitespace-pre-wrap leading-relaxed max-h-48 overflow-y-auto">
                    {language === 'en' 
                      ? (currentExperiment.simulationAlgorithm_en || currentExperiment.simulationAlgorithm_vi)
                      : (currentExperiment.simulationAlgorithm_vi || currentExperiment.simulationAlgorithm_en)}
                  </pre>
                </div>
              )}

              {/* Phenomenology Cases */}
              {currentExperiment.phenomenologyCases && currentExperiment.phenomenologyCases.length > 0 && (
                <div className="space-y-2">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-1.5 text-[10px] font-bold text-amber-700 uppercase tracking-wider">
                      <Layers size={12} />
                      <span>{t('Phenomenological Cases & Regime Classification', 'Phân loại các trường hợp & Hiện tượng vật lý')}</span>
                    </div>
                    <span className="text-[10px] px-1.5 py-0.5 rounded bg-amber-50 border border-amber-200 text-amber-800 font-mono font-semibold">
                      {currentExperiment.phenomenologyCases.length} {t('Cases', 'Trường hợp')}
                    </span>
                  </div>

                  <div className="space-y-1.5 max-h-60 overflow-y-auto pr-1">
                    {currentExperiment.phenomenologyCases.map((c, idx) => {
                      const isSelected = activeCaseId === c.id;
                      return (
                        <div
                          key={c.id}
                          onClick={() => setActiveCaseId(isSelected ? null : c.id)}
                          className={`cursor-pointer p-2.5 rounded-lg border transition-all ${
                            isSelected
                              ? 'bg-amber-50/60 border-amber-300 shadow-2xs'
                              : 'bg-slate-50/80 border-slate-200 hover:bg-slate-100/70'
                          }`}
                        >
                          <div className="flex items-center justify-between">
                            <span className="text-xs font-semibold text-slate-800 flex items-center gap-2">
                              <span className="w-4 h-4 rounded-full bg-white border border-amber-300 text-[9px] font-mono font-bold flex items-center justify-center text-amber-700">
                                {idx + 1}
                              </span>
                              {language === 'en' ? c.name_en : c.name_vi}
                            </span>
                            <ChevronRight
                              size={12}
                              className={`text-slate-400 transition-transform ${isSelected ? 'rotate-90 text-amber-600' : ''}`}
                            />
                          </div>
                          {isSelected && (
                            <div className="mt-2 pt-2 border-t border-amber-200/70 space-y-1.5 text-[11px] animate-in fade-in duration-100">
                              <p className="text-slate-600 leading-relaxed">
                                {language === 'en' ? c.description_en : c.description_vi}
                              </p>
                              <div className="p-2 rounded bg-white border border-slate-200 font-mono text-[10px] text-sky-800 leading-snug">
                                <span className="text-slate-400 block text-[9px] uppercase font-bold mb-0.5">{t('Governing Model:', 'Mô hình chi phối:')}</span>
                                {c.algorithm}
                              </div>
                            </div>
                          )}
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}
            </div>
          )}
        </div>
      )}

      {/* Current Step Protocol */}
      {currentStep && !isObserving && (
        <div className="bg-white border border-blue-200 rounded-xl p-4 shadow-sm space-y-3">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <span className={`w-5 h-5 rounded-full flex items-center justify-center text-xs font-bold shrink-0 ${
                validationResult?.isValid ? 'bg-emerald-600 text-white' : 'bg-blue-600 text-white'
              }`}>
                {validationResult?.isValid ? <Check size={12} /> : currentStep.stepNumber}
              </span>
              <h3 className="text-xs font-bold text-slate-800">
                {language === 'en' ? currentStep.title_en : currentStep.title_vi}
              </h3>
            </div>

            {/* Validation Pill */}
            <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${
              validationResult?.isValid
                ? 'bg-emerald-100 text-emerald-800 flex items-center gap-1'
                : 'bg-blue-50 text-blue-700'
            }`}>
              {needsConfirmation ? (
                <span>{selfConfirmed ? t('Self-confirmed', 'Đã tự xác nhận') : t('Self-guided', 'Tự thực hành')}</span>
              ) : validationResult?.isValid ? (
                <>
                  <CheckCircle2 size={11} />
                  <span>{t('Validated', 'Hợp lệ')}</span>
                </>
              ) : (
                <span>{t('In Progress', 'Đang thực hiện')}</span>
              )}
            </span>
          </div>

          <div className="bg-slate-50 border border-slate-200/80 rounded-lg p-3 text-xs text-slate-700 leading-relaxed font-medium">
            {language === 'en' ? currentStep.instruction_en : currentStep.instruction_vi}
          </div>

          {validationResult && !needsConfirmation && <p className="text-[11px] text-slate-600">
            {language === 'en' ? validationResult.message_en : validationResult.message_vi}
          </p>}
          {needsConfirmation && <label className="flex min-h-10 cursor-pointer items-center gap-2 rounded-lg border border-blue-100 bg-blue-50 px-3 text-xs font-medium text-blue-800">
            <input type="checkbox" checked={selfConfirmed} onChange={() => toggleStepConfirmation(currentStep.stepNumber)}
              className="h-4 w-4 accent-blue-700" />
            {t('Confirm I completed this step', 'Tự xác nhận đã thực hiện bước này')}
          </label>}
          {acidBaseAssessment && activeStepIndex === 1 && <button type="button"
            disabled={!acidBaseAssessment.steps[0].isValid || !!validationResult?.isValid || isMixing || stockDosePending || isSimulationPaused || moveMode}
            onClick={() => {
              const { vesselId, indicator, indicatorDose_ml } = ACID_BASE_TITRATION;
              void useAppStore.getState().mixSubstances(vesselId, indicator, indicatorDose_ml, undefined, { revealInspector: false });
            }}
            className="rounded bg-blue-50 px-2.5 py-1.5 text-xs font-semibold text-blue-700 hover:bg-blue-100 disabled:opacity-40"
          >{t('Add phenolphthalein', 'Thêm phenolphthalein')}</button>}
          {acidBaseAssessment && activeStepIndex === 2 && <button type="button" onClick={openTitrationStation}
            disabled={!acidBaseAssessment.steps[0].isValid || moveMode}
            className="rounded bg-blue-50 px-2.5 py-1.5 text-xs font-semibold text-blue-700 hover:bg-blue-100 disabled:opacity-40"
          >{t('Align flask and open titration', 'Căn bình và mở bảng chuẩn độ')}</button>}
          {agclAssessment && activeStepIndex === 1 && <button type="button"
            disabled={!!validationResult?.isValid || !agclAssessment.steps[0].isValid || isMixing || isSimulationPaused || moveMode}
            onClick={() => {
              const { sourceId, receiverId } = AGCL_PRACTICE;
              void useAppStore.getState().pourVessel(sourceId, receiverId, undefined, { revealInspector: false });
            }}
            className="rounded bg-blue-50 px-2.5 py-1.5 text-xs font-semibold text-blue-700 hover:bg-blue-100 disabled:opacity-40"
          >{t('Pour from the cylinder into the beaker', 'Rót từ ống đong vào cốc')}</button>}
          {agclAssessment && activeStepIndex === 2 && <button type="button"
            disabled={!stirringAgCl && (!agclAssessment.steps[1].isValid || isSimulationPaused || moveMode)}
            onClick={toggleAgClStirring}
            className="rounded bg-blue-50 px-2.5 py-1.5 text-xs font-semibold text-blue-700 hover:bg-blue-100 disabled:opacity-40"
          >{stirringAgCl ? t('Stop stirring', 'Dừng khuấy') : t('Stir the AgCl sample', 'Khuấy mẫu AgCl')}</button>}
          {neutralizationAssessment && probeTool && <div className="flex flex-wrap gap-2">
            <button type="button" disabled={!neutralizationAttempt || isSimulationPaused || moveMode}
              onClick={() => placeNeutralizationProbe(probeTool)}
              className="rounded bg-blue-50 px-2.5 py-1.5 text-xs font-semibold text-blue-700 hover:bg-blue-100 disabled:opacity-40"
            >{probeTool === 'thermometer' ? t('Place the thermometer', 'Đặt nhiệt kế vào cốc')
                : t('Place the pH probe', 'Đặt đầu dò pH vào cốc')}</button>
            <button type="button" disabled={!probeReady || !!validationResult?.isValid || isSimulationPaused || moveMode}
              onClick={() => {
                const state = useAppStore.getState();
                if (!state.recordNeutralizationProbe(probeTool))
                  state.showToast(t('Wait for an immersed reading in the prepared sample.', 'Chờ đầu dò ổn định trong mẫu đã chuẩn bị.'), 'warning');
              }}
              className="rounded bg-blue-50 px-2.5 py-1.5 text-xs font-semibold text-blue-700 hover:bg-blue-100 disabled:opacity-40"
            >{probeTool === 'thermometer' ? t('Record initial temperature', 'Ghi nhiệt độ ban đầu') : t('Record pH', 'Ghi pH')}</button>
          </div>}
          {neutralizationAssessment && activeStepIndex === 1 && <>
            <button type="button" disabled={!neutralizationAssessment.steps[0].isValid || !!validationResult?.isValid || isMixing || isSimulationPaused || moveMode}
              onClick={() => {
                const { sourceId, receiverId } = NEUTRALIZATION_PRACTICE;
                void useAppStore.getState().pourVessel(sourceId, receiverId, undefined, { revealInspector: false });
              }}
              className="rounded bg-blue-50 px-2.5 py-1.5 text-xs font-semibold text-blue-700 hover:bg-blue-100 disabled:opacity-40"
            >{t('Pour NaOH into the HCl beaker', 'Rót NaOH vào cốc HCl')}</button>
            {neutralizationAssessment.metrics.neutralizationRise_c !== undefined && <p className="text-xs text-slate-700">
              {t('Sample temperature rise', 'Độ tăng nhiệt của mẫu')} <strong>{neutralizationAssessment.metrics.neutralizationRise_c.toFixed(2)} °C</strong>
            </p>}
            {liveProbe?.tool === 'thermometer' && <p className="text-xs text-slate-700">
              {t('Thermometer now', 'Nhiệt kế hiện tại')} <strong>{liveProbe.value.toFixed(1)} °C</strong>
            </p>}
          </>}
          {conservationAssessment && activeStepIndex !== 1 && <div className="space-y-2 text-xs">
            {([
              [MASS_CONSERVATION.receiverId, t('Place receiver on pan', 'Đặt cốc nhận lên cân'), conservationAssessment.cups?.receiver[weighingStage]],
              [MASS_CONSERVATION.sourceId, t('Place source on pan', 'Đặt cốc nguồn lên cân'), conservationAssessment.cups?.source[weighingStage]],
            ] as const).map(([id, label, reading]) => <div key={id} className="flex items-center justify-between gap-2">
              <button type="button" onClick={() => weighConservationCup(id)}
                disabled={!conservationAssessment.cups || isMixing || moveMode || conservationPending
                  || (weighingStage === 'after' && !conservationAssessment.steps[1].isValid)}
                className="rounded bg-blue-50 px-2.5 py-2 font-semibold text-blue-700 hover:bg-blue-100 disabled:opacity-40"
              >{label}</button>
              <span className="font-mono" aria-live="polite">{reading ? `${reading.gross_g.toFixed(2)} g` : '—'}</span>
            </div>)}
            <button type="button" onClick={() => weighConservationCup()}
              disabled={!balanceReady || !conservationAssessment.cups || isMixing || moveMode || conservationPending
                || (weighingStage === 'after' && !conservationAssessment.steps[1].isValid)}
              className="rounded border border-slate-200 px-2.5 py-2 text-slate-700 disabled:opacity-40"
            >{t('Record cup already on the pan', 'Ghi số cân cốc đang trên đĩa')}</button>
            <p role="status" className="text-slate-600">{balanceReady && balanceReading
              ? `${balanceLoad.vessel!.name}: ${balanceReading.value_g.toFixed(2)} g · ${t('Stable; ready to record.', 'Đã ổn định; có thể ghi số.')}`
              : t('Place a prepared cup on the pan, wait for a stable reading, then record it.', 'Đặt cốc đã bày lên cân, chờ số ổn định rồi nhấn ghi số.')}</p>
            <p className="text-slate-500">{t('Resolution', 'Độ chia')}: {BALANCE_RESOLUTION_G.toFixed(2)} g · {t('Comparison tolerance', 'Dung sai đối chiếu')}: {conservationAssessment.tolerance.toFixed(2)} g</p>
          </div>}
          {conservationAssessment && activeStepIndex === 1 && <button type="button"
            disabled={!conservationAssessment.steps[0].isValid || !vessels[MASS_CONSERVATION.sourceId]?.volume_ml
              || isMixing || isSimulationPaused || moveMode || conservationPending}
            onClick={() => void useAppStore.getState().pourVessel(MASS_CONSERVATION.sourceId, MASS_CONSERVATION.receiverId,
              undefined, { revealInspector: false })}
            className="rounded bg-blue-50 px-2.5 py-2 text-xs font-semibold text-blue-700 hover:bg-blue-100 disabled:opacity-40"
          >{t('Pour from source into receiver', 'Rót từ cốc nguồn vào cốc nhận')}</button>}
          {ironCopperAssessment && activeStepIndex === 1 && <button type="button"
            disabled={!ironCopperAssessment.steps[0].isValid || ironDosing || isMixing || moveMode || isSimulationPaused
              || ironCopperAssessment.metrics.ironCopperDose_g >= IRON_COPPER_PRACTICE.ironTarget_g}
            onClick={() => {
              const { receiverId, ironStock, ironTarget_g } = IRON_COPPER_PRACTICE;
              const state = useAppStore.getState();
              const actual_g = assessIronCopper(state.vessels[receiverId], experimentDifficulty).metrics.ironCopperDose_g;
              state.triggerPour(ironStock, receiverId, ironTarget_g - actual_g);
            }}
            className="rounded bg-blue-50 px-2.5 py-2 text-xs font-semibold text-blue-700 hover:bg-blue-100 disabled:opacity-40"
          >{ironCopperAssessment.metrics.ironCopperDose_g > 0 ? t('Add the remaining iron dose', 'Thêm phần iron còn thiếu')
            : t('Add 0.500 g of iron', 'Thêm 0,500 g iron')}</button>}
          {ironCopperAssessment && activeStepIndex === 2 && <dl className="space-y-1 rounded-lg bg-slate-50 p-2.5 text-xs">
            <div className="flex justify-between gap-2"><dt>{t('Copper attached to iron', 'Copper bám trên iron')}</dt>
              <dd className="font-mono">{ironCopperAssessment.metrics.ironCopperAttached_g.toFixed(3)} g</dd></div>
            <div className="flex justify-between gap-2"><dt>{t('Dissolved copper remaining', 'Copper còn hòa tan')}</dt>
              <dd className="font-mono">{ironCopperAssessment.metrics.ironCopperRemainingCu_mmol.toFixed(3)} mmol</dd></div>
          </dl>}

          {/* Tolerance & Real-time Sensor Feedback */}
          {validationResult && validationResult.targetValue !== undefined && (
            <div className="bg-slate-50 border border-slate-200 rounded-lg p-2.5 text-[11px] space-y-1">
              <div className="flex items-center justify-between">
                <span className="text-slate-500 font-semibold">{acidBaseAssessment || neutralizationAssessment
                  ? t('NaOH received', 'NaOH đã vào bình')
                  : agclAssessment ? activeStepIndex === 1 ? t('AgNO₃ received', 'AgNO₃ đã vào cốc')
                    : t('Immersed stirring time', 'Thời gian khuấy trong mẫu')
                  : t('Live Sensor Measurement:', 'Đo đạc cảm biến thực tế:')}</span>
                <span className={`font-mono font-bold ${validationResult.isValid ? 'text-emerald-600' : 'text-amber-600'}`}>
                  {validationResult.currentValue ?? 0} / {validationResult.targetValue} {currentStep.unit || ''}
                </span>
              </div>
              {validationResult.toleranceError !== undefined && (
                <div className="text-[10px] text-slate-500 flex justify-between">
                  <span>{t('Tolerance Error:', 'Sai số dung sai:')}</span>
                  <span className="font-mono">{validationResult.toleranceError} (±{practiceAssessment?.tolerance ?? currentStep.tolerance ?? 1})</span>
                </div>
              )}
            </div>
          )}

          <div className="flex items-start gap-1.5 text-[11px] text-slate-600">
            <Sparkles size={14} className="text-amber-500 shrink-0 mt-0.5" />
            <div>
              <span className="font-semibold text-slate-700">{t('Expected Observation: ', 'Hiện tượng dự kiến: ')}</span>
              <span>{language === 'en' ? currentStep.expectedResult_en : currentStep.expectedResult_vi}</span>
            </div>
          </div>

          {/* Navigation between steps */}
          <div className="flex justify-between items-center pt-2 border-t border-slate-100">
            <button 
              disabled={activeStepIndex === 0}
              onClick={() => setActiveStepIndex(Math.max(0, activeStepIndex - 1))}
              className="px-3 py-1.5 rounded text-xs font-semibold text-slate-600 hover:bg-slate-100 disabled:opacity-40 disabled:hover:bg-transparent"
            >
              {t('Previous', 'Trước')}
            </button>

            {isLastStep ? (
              <button
                onClick={handleCompleteExam}
                disabled={isAcidBaseTitration && buretteOpen}
                className="flex items-center gap-1.5 px-3.5 py-1.5 bg-emerald-600 hover:bg-emerald-700 text-white rounded text-xs font-bold shadow-xs disabled:opacity-40"
              >
                <Award size={14} />
                <span>{hasManualSteps ? t('View practice summary', 'Xem phiếu tự thực hành') : t('Finish & Grade Exam', 'Hoàn tất & Chấm điểm')}</span>
              </button>
            ) : (
              <button 
                onClick={() => setActiveStepIndex(Math.min(totalSteps - 1, activeStepIndex + 1))}
                disabled={!needsConfirmation && !validationResult?.isValid}
                className={`flex items-center gap-1 px-3 py-1.5 text-white rounded text-xs font-semibold shadow-xs transition-colors disabled:opacity-40 ${
                  validationResult?.isValid ? 'bg-emerald-600 hover:bg-emerald-700' : 'bg-blue-600 hover:bg-blue-700'
                }`}
              >
                <span>{t('Next Step', 'Bước tiếp')}</span>
                <ChevronRight size={14} />
              </button>
            )}
          </div>
        </div>
      )}

      {/* Conceptual Knowledge Quiz */}
      {currentExperiment.quizzes.length > 0 && (
        <div className="bg-white border border-slate-200 rounded-xl p-4 shadow-sm space-y-3">
          <div className="flex items-center gap-2 text-indigo-600 font-bold text-xs uppercase tracking-wider">
            <HelpCircle size={15} />
            <span>{t('Conceptual Knowledge Quiz', 'Câu hỏi củng cố kiến thức')}</span>
          </div>

          {currentExperiment.quizzes.map((quiz, qIdx) => {
            const selectedQuizAnswer = quizAnswers[qIdx];
            const showExplanation = selectedQuizAnswer !== undefined;
            return (
              <div key={qIdx} className="space-y-2.5">
                <p className="text-xs font-semibold text-slate-800 leading-relaxed">
                  {language === 'en' ? quiz.question_en : quiz.question_vi}
                </p>

                <div className="space-y-1.5">
                  {(language === 'en' ? quiz.options_en : quiz.options_vi).map((opt, oIdx) => {
                    const isSelected = selectedQuizAnswer === oIdx;
                    const isCorrect = oIdx === quiz.correctAnswer;
                    let btnStyle = 'bg-slate-50 hover:bg-slate-100 text-slate-700 border-slate-200';
                    if (showExplanation) {
                      if (isCorrect) btnStyle = 'bg-emerald-50 text-emerald-800 border-emerald-300 font-semibold';
                      else if (isSelected) btnStyle = 'bg-red-50 text-red-800 border-red-300';
                    }

                    return (
                      <button
                        key={oIdx}
                        onClick={() => setQuizAnswers(answers => ({ ...answers, [qIdx]: oIdx }))}
                        className={`w-full text-left p-2.5 rounded-lg border text-xs transition-colors ${btnStyle}`}
                      >
                        <span className="font-mono mr-2 font-bold">{String.fromCharCode(65 + oIdx)}.</span>
                        {opt}
                      </button>
                    );
                  })}
                </div>

                {showExplanation && (
                  <div className={`p-3 rounded-lg text-xs leading-relaxed border ${
                    selectedQuizAnswer === quiz.correctAnswer ? 'bg-emerald-50 text-emerald-800 border-emerald-200' : 'bg-amber-50 text-amber-800 border-amber-200'
                  }`}>
                    <div className="font-bold mb-1 flex items-center gap-1">
                      <CheckCircle2 size={13} />
                      <span>{selectedQuizAnswer === quiz.correctAnswer ? t('Correct Answer!', 'Chính xác!') : t('Review Explanation:', 'Giải thích chi tiết:')}</span>
                    </div>
                    {language === 'en' ? quiz.explanation_en : quiz.explanation_vi}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}

      {/* Exam Report Card Modal */}
      {visible && examReport && (
        <dialog ref={element => { if (element && !element.open) element.showModal(); }}
          aria-labelledby="lab-exam-report-heading"
          onKeyDown={event => { if (event.key === 'Escape') event.stopPropagation(); }}
          onCancel={event => { event.preventDefault(); setExamReport(null); }}
          className="m-auto max-h-[calc(100dvh-2rem)] overflow-y-auto rounded-2xl border border-slate-200 bg-white p-5 shadow-2xl backdrop:bg-black/50"
          style={{ width: 'min(calc(100vw - 2rem), 28rem)' }}>
          <div className="space-y-4">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <div className="flex items-center gap-2">
                <Award size={20} className="text-amber-500" />
                <h3 id="lab-exam-report-heading" className="font-bold text-slate-900 text-sm">
                  {practiceReport ? t('Practice Summary', 'Phiếu tự thực hành') : t('Laboratory Practical Exam Report', 'Báo Cáo Điểm Thi Thực Hành')}
                </h3>
              </div>
              <button 
                onClick={() => setExamReport(null)}
                aria-label={practiceReport ? t('Close practice summary', 'Đóng phiếu tự thực hành') : t('Close assessment report', 'Đóng báo cáo điểm')}
                className="text-slate-400 hover:text-slate-600 p-1"
              >
                <X size={16} />
              </button>
            </div>

            {practiceReport && <dl className="space-y-2 text-xs">
              {practiceReport.procedure.manualTotal > 0 && <div className="flex justify-between items-center py-1 border-b border-slate-100">
                <dt>{t('Steps you confirmed', 'Bước đã tự xác nhận')}</dt>
                <dd className="font-bold">{practiceReport.procedure.acknowledged} / {practiceReport.procedure.manualTotal}</dd>
              </div>}
              {practiceReport.procedure.automaticTotal > 0 && <div className="flex justify-between items-center py-1 border-b border-slate-100">
                <dt>{t('Steps verified by the lab', 'Bước phòng lab đã kiểm tra')}</dt>
                <dd className="font-bold">{practiceReport.procedure.verified} / {practiceReport.procedure.automaticTotal}</dd>
              </div>}
              {practiceReport.quiz.total > 0 && <div className="flex justify-between items-center py-1 border-b border-slate-100">
                <dt>{t('Correct quiz answers', 'Câu trắc nghiệm đúng')}</dt>
                <dd className="font-bold">{practiceReport.quiz.correct} / {practiceReport.quiz.total}</dd>
              </div>}
            </dl>}

            {gradeReport && <>
              {/* Score & Letter Grade Banner */}
              <div className="bg-gradient-to-r from-blue-600 to-indigo-600 text-white rounded-xl p-4 flex items-center justify-between">
                <div>
                  <div className="text-xs font-semibold text-blue-100 uppercase tracking-wider">{t('Final Assessment Score', 'Điểm Tổng Kết')}</div>
                  <div className="text-3xl font-extrabold tracking-tight">{gradeReport.score} <span className="text-sm font-medium text-blue-200">/ 100</span></div>
                </div>
                <div className="w-14 h-14 bg-white/20 backdrop-blur-xs rounded-xl flex items-center justify-center text-3xl font-black text-amber-300 shadow-inner">
                  {gradeReport.letterGrade}
                </div>
              </div>

              {/* Rubric Breakdown */}
              <div className="space-y-2 text-xs">
                <div className="flex justify-between items-center py-1 border-b border-slate-100">
                  <span className="text-slate-600">{t('Procedure Adherence', 'Quy trình thực hiện')}:</span>
                  <span className="font-bold text-slate-800">{gradeReport.procedureScore} / 40</span>
                </div>
                <div className="flex justify-between items-center py-1 border-b border-slate-100">
                  <span className="text-slate-600">{t('Measurement Precision', 'Độ chuẩn xác số đo')}:</span>
                  <span className="font-bold text-slate-800">{gradeReport.accuracyScore} / 25</span>
                </div>
                <div className="flex justify-between items-center py-1 border-b border-slate-100">
                  <span className="text-slate-600">{t('Tool Hygiene & Safety', 'Vệ sinh dụng cụ & An toàn')}:</span>
                  <span className="font-bold text-slate-800">{gradeReport.hygieneScore} / 15</span>
                </div>
                <div className="flex justify-between items-center py-1 border-b border-slate-100">
                  <span className="text-slate-600">{t('Theory Understanding', 'Lý thuyết & Trắc nghiệm')}:</span>
                  <span className="font-bold text-slate-800">{gradeReport.quizScore} / 20</span>
                </div>
              </div>

              {gradeReport.quantitativeMetrics?.titrationDelivered_ml !== undefined && <div className="rounded-lg bg-slate-50 p-2.5 text-xs text-slate-700">
                <p>{t('NaOH received', 'NaOH đã vào bình')} <strong>{gradeReport.quantitativeMetrics.titrationDelivered_ml.toFixed(2)} / {gradeReport.quantitativeMetrics.titrationTarget_ml?.toFixed(2)} mL</strong></p>
                <p>{t('Absolute volume error', 'Sai lệch thể tích')} <strong>{gradeReport.quantitativeMetrics.titrationError_ml?.toFixed(2)} mL</strong></p>
                {(gradeReport.quantitativeMetrics.titrationOtherTitrant_ml ?? 0) > 0 && <p>
                  {t('Other titrant received', 'Dung dịch chuẩn khác đã vào bình')} <strong>{gradeReport.quantitativeMetrics.titrationOtherTitrant_ml?.toFixed(3)} mL</strong>
                </p>}
                {gradeReport.quantitativeMetrics.finalPh !== undefined && <p>
                  {t('Final sample pH', 'pH cuối của mẫu')} <strong>{gradeReport.quantitativeMetrics.finalPh.toFixed(2)}</strong>
                </p>}
              </div>}
              {gradeReport.quantitativeMetrics?.agclReceived_ml !== undefined && <div className="rounded-lg bg-slate-50 p-2.5 text-xs text-slate-700">
                <p>{t('AgNO₃ received', 'AgNO₃ đã vào cốc')} <strong>{gradeReport.quantitativeMetrics.agclReceived_ml.toFixed(2)} / {gradeReport.quantitativeMetrics.agclTarget_ml} mL</strong></p>
                <p>{t('Solid AgCl', 'AgCl rắn')} <strong>{gradeReport.quantitativeMetrics.agclPrecipitate_g?.toFixed(3)} g</strong></p>
                <p>{t('Immersed stirring', 'Khuấy trong mẫu')} <strong>{gradeReport.quantitativeMetrics.agclStirred_s?.toFixed(2)} s</strong></p>
              </div>}
              {gradeReport.quantitativeMetrics?.neutralizationReceived_ml !== undefined && <div className="rounded-lg bg-slate-50 p-2.5 text-xs text-slate-700">
                <p>{t('NaOH received', 'NaOH đã vào bình')} <strong>{gradeReport.quantitativeMetrics.neutralizationReceived_ml.toFixed(2)} / {gradeReport.quantitativeMetrics.neutralizationTarget_ml} mL</strong></p>
                {gradeReport.quantitativeMetrics.neutralizationInitial_c !== undefined && <p>
                  {t('Initial probe reading', 'Số đo nhiệt kế ban đầu')} <strong>{gradeReport.quantitativeMetrics.neutralizationInitial_c.toFixed(2)} °C</strong>
                </p>}
                {gradeReport.quantitativeMetrics.neutralizationRise_c !== undefined && <p>
                  {t('Sample peak and temperature rise', 'Nhiệt độ đỉnh và độ tăng nhiệt của mẫu')} <strong>{gradeReport.quantitativeMetrics.neutralizationPeak_c?.toFixed(2)} °C · ΔT {gradeReport.quantitativeMetrics.neutralizationRise_c.toFixed(2)} °C</strong>
                </p>}
                {gradeReport.quantitativeMetrics.finalPh !== undefined && <p>
                  {t('pH reading and neutral reference', 'pH đo được và mốc trung tính')} <strong>{gradeReport.quantitativeMetrics.finalPh.toFixed(2)} / {gradeReport.quantitativeMetrics.neutralizationNeutralPh?.toFixed(2)} · {gradeReport.quantitativeMetrics.neutralizationMeasurement_c?.toFixed(1)} °C</strong>
                </p>}
              </div>}
              {gradeReport.quantitativeMetrics?.conservationReceived_g !== undefined && <dl className="space-y-1 rounded-lg bg-slate-50 p-2.5 text-xs text-slate-700">
                {([
                  [t('Initial total of both cups', 'Tổng khối lượng hai cốc trước khi rót'), gradeReport.quantitativeMetrics.conservationBefore_g],
                  [t('Final total of both cups', 'Tổng khối lượng hai cốc sau khi rót'), gradeReport.quantitativeMetrics.conservationAfter_g],
                  [t('Mass gained by the receiver', 'Khối lượng tăng trong cốc nhận'), gradeReport.quantitativeMetrics.conservationReceived_g],
                  [t('Remaining in the source', 'Khối lượng còn trong cốc nguồn'), gradeReport.quantitativeMetrics.conservationSourceLeft_g],
                  [t('Spilled during transfer', 'Khối lượng tràn trong lượt rót'), gradeReport.quantitativeMetrics.conservationSpilled_g],
                  [t('Water lost to air', 'Nước bay hơi vào không khí'), gradeReport.quantitativeMetrics.conservationWaterVapor_g],
                  [t('Largest mass discrepancy', 'Sai lệch khối lượng lớn nhất'), gradeReport.quantitativeMetrics.conservationError_g],
                ] as const).map(([label, value]) => <div className="flex justify-between gap-4" key={label}>
                  <dt>{label}</dt><dd className="shrink-0 font-bold">{value === undefined ? '—' : `${value.toFixed(3)} g`}</dd>
                </div>)}
              </dl>}
              {gradeReport.quantitativeMetrics?.ironCopperDose_g !== undefined && <div className="space-y-1 rounded-lg bg-slate-50 p-2.5 text-xs text-slate-700">
                <p>{t('Iron received', 'Iron đã vào cốc')} <strong>{gradeReport.quantitativeMetrics.ironCopperDose_g.toFixed(3)} g</strong></p>
                <p>{t('Copper attached to iron', 'Copper bám trên iron')} <strong>{gradeReport.quantitativeMetrics.ironCopperAttached_g?.toFixed(3)} / {gradeReport.quantitativeMetrics.ironCopperTarget_g?.toFixed(3)} g</strong></p>
                <p>{t('Loose copper', 'Copper rời')} <strong>{gradeReport.quantitativeMetrics.ironCopperReleased_g?.toFixed(3)} g</strong></p>
                <p>{t('Dissolved copper remaining', 'Copper còn hòa tan')} <strong>{gradeReport.quantitativeMetrics.ironCopperRemainingCu_mmol?.toFixed(3)} mmol</strong></p>
              </div>}

              {/* Instructor Feedback */}
              <div className="bg-slate-50 border border-slate-200 rounded-xl p-3 text-xs space-y-1">
                <span className="font-bold text-slate-700">{t('Pedagogical Critique:', 'Nhận xét của giảng viên:')}</span>
                {(language === 'en' ? gradeReport.feedback_en : gradeReport.feedback_vi).map((fb, idx) => (
                  <p key={idx} className="text-slate-600 leading-relaxed">• {fb}</p>
                ))}
              </div>
            </>}

            <div className="flex gap-2">
              <button
                onClick={handleDownloadReportJson}
                className="flex-1 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-xl text-xs font-bold transition-colors flex items-center justify-center gap-1.5"
              >
                <FileText size={13} />
                <span>{t('Export JSON', 'Xuất JSON')}</span>
              </button>
              <button
                onClick={() => setExamReport(null)}
                className="flex-1 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-xl text-xs font-bold shadow-xs transition-colors"
              >
                {t('Continue Practical Work', 'Tiếp tục thực hành')}
              </button>
            </div>
          </div>
        </dialog>
      )}
    </div>
  );
}
