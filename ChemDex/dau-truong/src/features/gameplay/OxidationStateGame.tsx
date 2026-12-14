import { useState } from 'react';
import { useRoomStore } from '../../store/useRoomStore';
import { useAuthStore } from '../../store/useAuthStore';
import { submitOnce } from './roundSubmission';

export default function OxidationStateGame({ question }: { question: any }) {
  const { currentRoom } = useRoomStore();
  const { profile } = useAuthStore();
  const [pending, setSubmitted] = useState(false);
  const [sendError, setSendError] = useState('');
  const submitted = pending || !!(profile && currentRoom &&
    currentRoom.players[profile.uid]?.submittedRound === currentRoom.currentRound);
  const [input, setInput] = useState('');

  const handleSubmit = async () => {
    if (submitted || !profile || !currentRoom) return;
    setSubmitted(true);

    const userInput = input.trim();
    let isCorrect = false;

    // Check if correct answer is 0
    const acceptedAnswersList = (question.acceptedAnswers || []).map((a: string) => a.trim().toLowerCase());
    const isZeroCorrect = acceptedAnswersList.some((a: string) => {
      const clean = a.replace('+', '').replace('-', '');
      return clean === '0';
    });

    if (isZeroCorrect) {
      const userClean = userInput.replace('+', '').replace('-', '');
      isCorrect = (userClean === '0');
    } else {
      const hasSign = userInput.startsWith('+') || userInput.startsWith('-');
      if (hasSign) {
        const userValue = parseFloat(userInput);
        isCorrect = acceptedAnswersList.some((a: string) => {
          const acceptedValue = parseFloat(a);
          return !isNaN(userValue) && !isNaN(acceptedValue) && userValue === acceptedValue;
        });
      } else {
        isCorrect = false;
      }
    }

    setSendError('');
    try {
      const acceptedRound = await submitOnce(currentRoom, profile.uid, currentRoom => {
        const totalRounds = currentRoom.totalRounds || 5;
        const baseScore = Math.max(2, parseFloat((10 / totalRounds).toFixed(1)));

        const remainingMs = Math.max(0, (currentRoom.roundEndTime || Date.now()) - Date.now());
        const totalMs = (question.timeLimitSec || 20) * 1000;
        const speedRatio = totalMs > 0 ? (remainingMs / totalMs) : 0;

        const playersList = Object.values(currentRoom.players || {});
        const alreadySubmittedCount = playersList.filter(p => p.submittedRound === currentRoom.currentRound).length;

        let roundPoint = 0;
        if (isCorrect) {
          if (alreadySubmittedCount === 0) {
            const speedBonus = parseFloat((speedRatio * (baseScore * 0.3)).toFixed(1));
            roundPoint = parseFloat((baseScore + speedBonus).toFixed(1));
          } else if (alreadySubmittedCount === 1) {
            roundPoint = baseScore;
          } else {
            roundPoint = parseFloat((baseScore * 0.8).toFixed(1));
          }
        }

        const currentScore = currentRoom.players[profile.uid]?.score || 0;
        const newScore = parseFloat((currentScore + roundPoint).toFixed(1));

        const currentStreak = currentRoom.players[profile.uid]?.streak || 0;
        const newStreak = isCorrect ? currentStreak + 1 : 0;

        return {
          [`players.${profile.uid}.score`]: newScore,
          [`players.${profile.uid}.streak`]: newStreak,
          [`players.${profile.uid}.submittedRound`]: currentRoom.currentRound,
          [`players.${profile.uid}.lastAnswerCorrect`]: isCorrect,
          [`players.${profile.uid}.lastAnswer`]: input || '(Bỏ trống)'
        };
      });
      if (!acceptedRound) setSendError('Lượt đã đóng hoặc đã ghi nhận đáp án.');
    } catch {
      setSubmitted(false);
      setSendError('Chưa xác nhận được đáp án. Hãy thử lại khi có mạng.');
    }
  };

  return (
    <div className="w-full max-w-4xl flex flex-col items-center">
      {sendError && <p role="alert">{sendError}</p>}
      <h3 className="text-xl md:text-2xl font-bold text-slate-600 dark:text-slate-300 mb-6 text-center">Xác Định Số Oxi Hóa của nguyên tố:</h3>

      <div className="bg-white/90 dark:bg-slate-900/90 p-8 rounded-2xl border border-slate-200 dark:border-slate-700 shadow-inner w-full flex flex-col items-center justify-center gap-4 overflow-hidden">
        <div className="w-full text-xl md:text-2xl font-bold text-amber-600 dark:text-amber-400 text-center leading-relaxed flex items-center justify-center flex-wrap break-words whitespace-normal">
          {question.equation || question.prompt || 'Xác định số oxi hóa trong HNO3'}
        </div>
      </div>

      <div className="mt-8 w-full max-w-md">
        <input
          type="text"
          placeholder="Nhập số oxi hóa (ví dụ: +5, -2, 0, +3)..."
          className="w-full bg-slate-100 dark:bg-slate-800 border-2 border-slate-300 dark:border-slate-600 rounded-xl px-6 py-3.5 text-lg text-slate-900 dark:text-white focus:outline-none focus:border-cyan-400 focus:shadow-[0_0_15px_rgba(34,211,238,0.3)] transition-all text-center tracking-widest font-bold"
          value={input}
          onChange={(e) => setInput(e.target.value)}
          disabled={submitted}
          onKeyDown={(e) => e.key === 'Enter' && handleSubmit()}
          autoFocus
        />
      </div>

      <button
        onClick={handleSubmit}
        disabled={submitted || !input.trim()}
        className="mt-6 bg-cyan-500 hover:bg-cyan-400 text-slate-900 font-extrabold py-3.5 px-12 rounded-xl text-lg transition-all disabled:opacity-50 disabled:cursor-not-allowed"
      >
        {submitted ? 'Đã Nộp (Chờ đồng đội...)' : 'Xác Nhận Đáp Án'}
      </button>
    </div>
  );
}
