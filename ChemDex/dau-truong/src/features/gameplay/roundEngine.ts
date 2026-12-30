import { isAnswerAcceptable, normalizeSubscripts } from '../../data/vietnameseNames';
import { evaluateRoundSubmission } from './scoring';

function gcd(a: number, b: number): number {
  let x = Math.abs(a);
  let y = Math.abs(b);
  while (y !== 0) {
    const t = y;
    y = x % y;
    x = t;
  }
  return x || 1;
}

function parseNumericToken(raw: string): number | null {
  const cleaned = raw
    .trim()
    .replace(/−/g, '-')
    .replace(/,/g, '.')
    .replace(/\s*(?:mol\/l|mol|g\/mol|gam|g|lít|lit|l|ml|%|°c|k)\s*$/i, '')
    .trim();
  if (!cleaned) return null;
  const frac = cleaned.match(/^([+-]?\d+(?:\.\d+)?)\s*\/\s*([+-]?\d+(?:\.\d+)?)$/);
  if (frac) {
    const num = Number(frac[1]);
    const den = Number(frac[2]);
    return Number.isFinite(num) && Number.isFinite(den) && den !== 0 ? num / den : null;
  }
  if (/^[+-]?(?:\d+\.?\d*|\.\d+)$/.test(cleaned)) {
    const n = Number(cleaned);
    return Number.isFinite(n) ? n : null;
  }
  return null;
}

export function coefficients(q: any): number[] {
  const raw: number[] =
    q.answers ??
    q.coefficients ??
    String(q.acceptedAnswers?.[0] || '')
      .trim()
      .split(/[\s,:;]+/)
      .map(Number);
  return Array.isArray(raw) ? raw.map(Number).filter((n) => Number.isFinite(n) && n > 0) : [];
}

export function answerKey(q: any): string {
  if (q.mode === 'balance') return coefficients(q).join(' : ');
  return String(q.options?.[q.correctIndex] ?? q.correctValue ?? q.acceptedAnswers?.[0] ?? '');
}

export function judge(q: any, raw: string) {
  const input = normalizeSubscripts(String(raw ?? '').trim()).replace(/−/g, '-');
  const key = answerKey(q);
  let correct = false;
  let partial = false;

  if (input && q.mode === 'balance') {
    const numbers = input.split(/[\s,:;\-—]+/).filter(Boolean).map(Number);
    const expected = coefficients(q);
    if (
      /^\d+(?:[\s,:;\-—]+\d+)*$/.test(input) &&
      expected.length > 0 &&
      numbers.length === expected.length &&
      numbers.every(
        (n, i) =>
          Number.isSafeInteger(n) &&
          n > 0 &&
          BigInt(n) * BigInt(expected[0]) === BigInt(numbers[0]) * BigInt(expected[i]),
      )
    ) {
      correct = true;
      const g = numbers.reduce((acc, n) => gcd(acc, n), numbers[0]);
      partial = g > 1 || numbers[0] !== Number(expected[0]);
    }
  } else if (q.options?.length) {
    correct = raw === key;
  } else if (input && q.mode === 'oxidation_state') {
    const userNum = parseNumericToken(input);
    const expectedNum = parseNumericToken(key);
    correct = userNum !== null && expectedNum !== null && Math.abs(userNum - expectedNum) <= 1e-8;
  } else if (input && ['mol_calc', 'solution_ph'].includes(q.mode)) {
    const userNum = parseNumericToken(input);
    const expectedNum = parseNumericToken(key);
    const tol = typeof q.tolerance === 'number' && q.tolerance >= 0 ? q.tolerance : 0.02;
    correct = userNum !== null && expectedNum !== null && Math.abs(userNum - expectedNum) <= tol;
  } else if (input && q.mode === 'fill_blank') {
    const compactInput = input.replace(/\s+/g, '');
    correct = (q.acceptedAnswers ?? []).some(
      (s: string) => normalizeSubscripts(s).replace(/\s+/g, '') === compactInput,
    );
  } else if (input) {
    correct = isAnswerAcceptable(
      input,
      q.acceptedAnswers ?? [],
      q.mode === 'compound_name' ? q.equation : undefined,
    );
  }
  return { correct, partial };
}

export function scoreRound(room: any, uid: string, q: any, answer: string, now: number) {
  const player = room.players[uid];
  const { correct, partial } = judge(q, answer);
  if (q.mode === 'balance') {
    const base = Math.max(2, Number((10 / Math.max(1, room.totalRounds || 5)).toFixed(1)));
    const order = Object.values(room.players).filter(
      (p: any) => p.submittedRound === room.currentRound,
    ).length;
    const isUnlimited = !room.roundEndTime || !q.timeLimitSec || q.timeLimitSec <= 0;
    const time = isUnlimited
      ? 0
      : Math.min(1, Math.max(0, (room.roundEndTime - now) / (1000 * q.timeLimitSec)));
    const amount =
      order === 0
        ? base + Number((base * 0.3 * time).toFixed(1))
        : order === 1
          ? base
          : Number((base * 0.8).toFixed(1));
    const points = correct ? Number((amount * (partial ? 0.5 : 1)).toFixed(1)) : 0;
    return {
      score: Number(((player.score || 0) + points).toFixed(1)),
      streak: correct && !partial ? (player.streak || 0) + 1 : 0,
      submittedRound: room.currentRound,
      lastAnswerCorrect: correct,
      lastPartial: partial,
      lastPoints: points,
    };
  }
  const { newTotalScore, newStreak } = evaluateRoundSubmission({
    uid,
    roomId: room.id,
    round: room.currentRound,
    userAnswer: answer,
    isCorrect: correct,
    totalTimeSec: q.timeLimitSec || 45,
    timeRemainingSec: room.roundEndTime ? Math.max(0, room.roundEndTime - now) / 1000 : 45,
    currentScore: player.score,
    currentStreak: player.streak,
    alreadySubmittedCount: Object.values(room.players).filter(
      (p: any) => p.submittedRound === room.currentRound && p.lastAnswerCorrect,
    ).length,
    difficulty: q.difficulty,
    totalRounds: room.totalRounds,
    isPartialRatio: partial,
  });
  return {
    lastPoints: Number((newTotalScore - player.score).toFixed(1)),
    lastPartial: false,
    score: newTotalScore,
    streak: newStreak,
    submittedRound: room.currentRound,
    lastAnswerCorrect: correct,
  };
}
