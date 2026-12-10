import React, { useMemo, useState } from 'react';
import { CheckCircle2, HelpCircle, RefreshCw, Sparkles, XCircle } from 'lucide-react';
import studyQuestions from '../../../shared/study-questions.json';
import { DocFull } from '../utils/config';

interface StudyQuestion {
  id: string;
  topic: string;
  question: string;
  options: string[];
  answer: number;
  explanation: string;
}

function normalizeStr(text: string): string {
  return String(text || '')
    .toLowerCase()
    .replace(/đ/g, 'd')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '');
}

function selectRelevantQuestions(doc: DocFull, count = 5): StudyQuestion[] {
  const keywords = normalizeStr(
    `${doc.title} ${doc.summary || ''} ${doc.chemicalFormula || ''} ${(doc.tags || []).join(' ')} ${doc.category || ''}`
  )
    .split(/[^a-z0-9]+/)
    .filter((w) => w.length >= 2);
  const kwSet = new Set(keywords);

  const scored = (studyQuestions as StudyQuestion[]).map((q, idx) => {
    const qText = normalizeStr(`${q.topic} ${q.question} ${q.explanation}`);
    let score = 0;
    for (const kw of kwSet) {
      if (qText.includes(kw)) score += kw.length >= 4 ? 3 : 1;
    }
    if (doc.category === 'nguyento' && qText.includes('nguyen to')) score += 4;
    if (doc.category === 'huuco' && (qText.includes('huu co') || qText.includes('carbon') || qText.includes('ester'))) score += 4;
    if (doc.category === 'voco' && (qText.includes('acid') || qText.includes('muoi') || qText.includes('kim loai'))) score += 3;
    // Deterministic tie-breaker per doc id so each article has a stable, varied 5-question quiz
    const hash = doc.id.split('').reduce((acc, ch) => acc + ch.charCodeAt(0), 0);
    const tie = ((idx * 31 + hash) % 97) / 1000;
    return { q, score: score + tie };
  });

  scored.sort((a, b) => b.score - a.score);
  return scored.slice(0, count).map((item) => item.q);
}

export const ArticleQuickQuiz: React.FC<{ doc: DocFull }> = ({ doc }) => {
  const [isOpen, setIsOpen] = useState(false);
  const [answers, setAnswers] = useState<Record<string, number>>({});

  const questions = useMemo(() => selectRelevantQuestions(doc, 5), [doc.id]);

  // Reset picks when changing article
  React.useEffect(() => {
    setAnswers({});
    setIsOpen(false);
  }, [doc.id]);

  const answeredCount = Object.keys(answers).length;
  const correctCount = questions.filter((q) => answers[q.id] === q.answer).length;

  return (
    <section className="mt-10 rounded-3xl border border-sky-500/30 bg-gradient-to-br from-sky-500/10 via-indigo-500/5 to-emerald-500/10 p-5 sm:p-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <div className="grid h-11 w-11 shrink-0 place-items-center rounded-2xl bg-gradient-to-br from-sky-500 to-indigo-600 text-white shadow-md">
            <Sparkles size={20} />
          </div>
          <div>
            <div className="text-[11px] font-extrabold uppercase tracking-wider text-sky-400">
              Củng cố kiến thức sau khi đọc
            </div>
            <h3 className="text-base sm:text-lg font-extrabold">
              Luyện nhanh 5 câu trắc nghiệm liên quan bài viết
            </h3>
          </div>
        </div>

        <button
          type="button"
          onClick={() => setIsOpen((v) => !v)}
          className="inline-flex items-center gap-2 rounded-xl bg-sky-600 hover:bg-sky-500 px-4 py-2.5 text-xs sm:text-sm font-extrabold text-white shadow-sm transition cursor-pointer"
        >
          <HelpCircle size={16} />
          {isOpen ? 'Thu gọn bài luyện' : 'Bắt đầu làm 5 câu ngay'}
        </button>
      </div>

      {isOpen && (
        <div className="mt-5 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-slate-700/30 bg-slate-900/20 px-4 py-2.5 text-xs font-semibold">
            <span>
              Tiến độ: <strong>{answeredCount}/5 câu</strong> · Đúng:{' '}
              <strong className="text-emerald-400">{correctCount}</strong>
            </span>
            <div className="flex items-center gap-3">
              {answeredCount > 0 && (
                <button
                  type="button"
                  onClick={() => setAnswers({})}
                  className="inline-flex items-center gap-1 text-sky-400 hover:underline cursor-pointer"
                >
                  <RefreshCw size={12} /> Làm lại
                </button>
              )}
              <a
                href="/on-tap/?tab=tf"
                className="text-emerald-400 hover:underline font-bold"
              >
                Mở đầy đủ đề GDPT 2018 ↗
              </a>
            </div>
          </div>

          {questions.map((q, idx) => {
            const picked = answers[q.id];
            const isAnswered = picked !== undefined;
            return (
              <div
                key={q.id}
                className="rounded-2xl border border-slate-500/25 bg-slate-900/15 p-4 space-y-3"
              >
                <div className="flex items-center justify-between gap-2 text-xs">
                  <span className="font-extrabold text-sky-400">
                    Câu {idx + 1}/5 · {q.topic}
                  </span>
                  {isAnswered && (
                    <span
                      className={`inline-flex items-center gap-1 font-bold ${
                        picked === q.answer ? 'text-emerald-400' : 'text-rose-400'
                      }`}
                    >
                      {picked === q.answer ? (
                        <>
                          <CheckCircle2 size={14} /> Chính xác
                        </>
                      ) : (
                        <>
                          <XCircle size={14} /> Chưa đúng
                        </>
                      )}
                    </span>
                  )}
                </div>

                <p className="text-sm font-bold leading-relaxed">{q.question}</p>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  {q.options.map((opt, oi) => {
                    const isCorrectOpt = oi === q.answer;
                    const isPickedOpt = oi === picked;
                    let cls =
                      'border-slate-500/30 hover:border-sky-400/70 bg-slate-800/20';
                    if (isAnswered) {
                      if (isCorrectOpt)
                        cls = 'border-emerald-500 bg-emerald-500/20 font-bold';
                      else if (isPickedOpt)
                        cls = 'border-rose-500 bg-rose-500/20';
                    }
                    return (
                      <button
                        key={oi}
                        type="button"
                        disabled={isAnswered}
                        onClick={() => setAnswers((prev) => ({ ...prev, [q.id]: oi }))}
                        className={`text-left rounded-xl border px-3 py-2.5 text-xs sm:text-sm transition cursor-pointer disabled:cursor-default ${cls}`}
                      >
                        <strong className="mr-1.5">{String.fromCharCode(65 + oi)}.</strong>
                        {opt}
                      </button>
                    );
                  })}
                </div>

                {isAnswered && (
                  <div className="rounded-xl bg-slate-950/30 border border-slate-500/20 px-3 py-2 text-xs leading-relaxed">
                    <strong>Giải thích: </strong>
                    {q.explanation}
                  </div>
                )}
              </div>
            );
          })}

          {answeredCount === questions.length && (
            <div className="rounded-2xl border border-emerald-500/40 bg-emerald-500/15 p-4 text-center space-y-2">
              <div className="text-base font-extrabold text-emerald-400">
                🎉 Hoàn thành! Bạn đạt {correctCount}/{questions.length} câu đúng
              </div>
              <p className="text-xs opacity-85">
                Tiếp tục luyện thêm dạng Đúng/Sai 4 ý và Trả lời ngắn chuẩn GDPT 2018 tại khu vực Ôn tập.
              </p>
              <a
                href="/on-tap/?tab=tf"
                className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-500 hover:bg-emerald-400 px-4 py-2 text-xs font-extrabold text-slate-950"
              >
                Luyện đề GDPT 2018 ngay →
              </a>
            </div>
          )}
        </div>
      )}
    </section>
  );
};
