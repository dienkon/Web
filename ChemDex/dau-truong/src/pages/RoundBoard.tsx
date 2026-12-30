import { BalanceForm } from "../features/gameplay/BalanceForm";
import { useState, useEffect, useRef } from "react";
import { useNavigate, useParams, Link } from "react-router-dom";
import { getModeInfo } from "../data/modes";
import { useAuthStore } from "../store/useAuthStore";
import { clockOffset, requestRoom, useRoomStore } from "../store/useRoomStore";
import { scoreRound, answerKey, coefficients } from "../features/gameplay/roundEngine";
import { generateClientQuestions } from "../data/clientQuestionGenerator";
import { ChemKeypad } from "../features/gameplay/ChemKeypad";
import { recordWrongAnswer } from "../features/learning/wrongQuestionTracker";
import { ChemText, formatBalancedEquation } from "../components/common/ChemText";

const key = () => "chem_practice_v2_" + (useAuthStore.getState().profile?.uid || "guest");

const MODE_STUDY_LINKS: Record<string, { href: string; label: string }> = {
  balance: { href: "/tien-ich/phuong-trinh/nhan-dien-pthh-thong-minh/", label: "Ôn cân bằng phương trình ↗" },
  fill_blank: { href: "/tien-ich/phuong-trinh/chuoi-phan-ung/", label: "Ôn chuỗi & phản ứng hóa học ↗" },
  compound_name: { href: "/tien-ich/tra-cuu/doc-danh-phap/", label: "Ôn tra cứu danh pháp ↗" },
  element_quiz: { href: "/", label: "Mở Bảng tuần hoàn ↗" },
  oxidation_state: { href: "/tien-ich/phuong-trinh/so-oxi-hoa/", label: "Ôn xác định số oxi hóa ↗" },
  mol_calc: { href: "/tien-ich/dai-cuong/chuyen-doi-luong-chat/", label: "Ôn tính toán mol & nồng độ ↗" },
  solution_ph: { href: "/tien-ich/hoa-ly/tinh-ph/", label: "Ôn tính pH dung dịch ↗" },
  organic_reactions: { href: "/tien-ich/tra-cuu/danh-phap-huu-co/", label: "Ôn hóa hữu cơ & danh pháp ↗" },
  substance_match: { href: "/tien-ich/tra-cuu/mau-sac-nhan-biet/", label: "Ôn màu sắc & nhận biết chất ↗" },
  experiment_lab: { href: "/lab-safety/", label: "Thực hành an toàn phòng thí nghiệm ↗" },
};

export function PracticeLog() {
  const entries = useState<any[]>(() => {
    try {
      return JSON.parse(localStorage.getItem(key() + "_history") || "[]");
    } catch {
      return [];
    }
  })[0];
  if (!entries.length) return null;
  return (
    <details className="rounded-2xl p-4 bg-blue-500/10 border border-blue-200 dark:border-blue-800/60 dark:text-white">
      <summary className="cursor-pointer font-bold">Lịch sử trên thiết bị · {entries.length} lượt</summary>
      {entries.map((entry) => (
        <details key={entry.date} className="py-2">
          <summary>
            {new Date(entry.date).toLocaleString("vi-VN")} · {entry.score} điểm
          </summary>
          {entry.rounds.map((r: any, i: number) => (
            <p className="break-words text-sm mt-1" key={i}>
              {r.partial ? "½" : r.correct ? "✓" : "✗"} {r.equation} · {r.answer || "Bỏ trống"} → {r.solution}
            </p>
          ))}
        </details>
      ))}
    </details>
  );
}

export function beginPractice(mode: string, difficulty: string, count: number, limit: number) {
  const questions = generateClientQuestions(mode, difficulty, mode === "ranked_mixed" ? 15 : count, limit, true);
  const firstLimit = questions[0].timeLimitSec;
  localStorage.setItem(
    key(),
    JSON.stringify({
      id: "solo",
      questions,
      currentRound: 1,
      totalRounds: questions.length,
      status: "roundActive",
      roundEndTime: firstLimit ? Date.now() + 1000 * firstLimit : 0,
      players: { solo: { uid: "solo", displayName: "Bạn", score: 0, streak: 0 } },
      rounds: [],
    }),
  );
}

function cleanDisplayPrompt(raw: string): string {
  return String(raw ?? "")
    .replace(/Iodine Solution\s*\(Lugol \/ Tincture\)/gi, "dung dịch iodine")
    .replace(/\bnonmetal\b/gi, "phi kim")
    .replace(/\bnoble gas\b/gi, "khí hiếm")
    .replace(/\balkali metal\b/gi, "kim loại kiềm")
    .replace(/\balkaline earth metal\b/gi, "kim loại kiềm thổ")
    .replace(/\btransition metal\b/gi, "kim loại chuyển tiếp")
    .replace(/\bpost-transition metal\b/gi, "kim loại sau chuyển tiếp")
    .replace(/\bmetalloid\b/gi, "á kim")
    .replace(/\b(s|p|d|f)-block\b/gi, "khối $1");
}

export default function RoundBoard({ local = false }: { local?: boolean }) {
  const navigate = useNavigate();
  const { roomId } = useParams();
  const profile = useAuthStore((s) => s.profile);
  const { currentRoom, leaveRoom, joinRoom, error } = useRoomStore();
  const [sessionKey] = useState(key);
  const [practice, setPractice] = useState<any>(() => {
    try {
      return local ? JSON.parse(localStorage.getItem(sessionKey) || "null") : null;
    } catch {
      return null;
    }
  });
  const room: any = local ? practice : currentRoom?.id === roomId ? currentRoom : null;
  const uid = local ? "solo" : profile?.uid || "";
  const round = room?.currentRound;
  const q = room?.questions?.[round - 1];
  const me = room?.players?.[uid];
  const active = room?.status === "roundActive";
  const ended = room?.status === "matchEnd";
  const [answer, setAnswer] = useState("");
  const [problem, setProblem] = useState("");
  const recorded = useRef(0);

  useEffect(() => {
    if (room?.status !== "roundBreak" || me?.lastAnswerCorrect !== false || recorded.current === round) return;
    recorded.current = round;
    const reply = local ? room.rounds[round - 1]?.answer : sessionStorage.getItem("answer:" + roomId + ":" + round);
    if (reply) recordWrongAnswer({ ...q, acceptedAnswers: [answerKey(q)] }, reply);
  }, [room?.status, round]);

  const [busy, setBusy] = useState(false);
  const lock = useRef(false);
  const [now, setNow] = useState(Date.now);
  const seconds = room?.roundEndTime
    ? Math.max(0, Math.ceil((room.roundEndTime - now - (local ? 0 : clockOffset)) / 1000))
    : Infinity;

  useEffect(() => {
    if (!local && profile && roomId && !room && !error) {
      joinRoom(roomId, profile).catch((e) => setProblem(e.message));
    }
  }, [roomId, profile?.uid]);

  useEffect(() => {
    setAnswer("");
    setProblem("");
  }, [round]);

  async function act(value?: string) {
    if (lock.current || !room || ended) return;
    lock.current = true;
    setBusy(true);
    setProblem("");
    try {
      if (!local) {
        if (value) sessionStorage.setItem("answer:" + roomId + ":" + round, value);
        await requestRoom(value === undefined ? "advance" : "answer", {
          roomId,
          round,
          status: room.status,
          answer: value,
        });
        return;
      }
      const next = structuredClone(room);
      if (active) {
        const response = room.roundEndTime && Date.now() >= room.roundEndTime ? "" : value || "";
        const score = scoreRound(room, uid, q, response, Date.now());
        Object.assign(next.players.solo, score);
        next.questions[round - 1].acceptedAnswers = [answerKey(q)];
        next.rounds.push({
          mode: q.mode,
          equation: q.equation,
          answer: response,
          solution: answerKey(q),
          partial: score.lastPartial,
          points: score.lastPoints,
          correct: score.lastAnswerCorrect,
        });
        next.status = "roundBreak";
        next.roundEndTime = 0;
      } else if (round === room.totalRounds) {
        next.status = "matchEnd";
        const history = JSON.parse(localStorage.getItem(sessionKey + "_history") || "[]");
        localStorage.setItem(
          sessionKey + "_history",
          JSON.stringify([{ date: Date.now(), score: me.score, rounds: room.rounds }, ...history].slice(0, 30)),
        );
      } else {
        next.currentRound++;
        next.status = "roundActive";
        const limit = room.questions[round].timeLimitSec;
        next.roundEndTime = limit ? Date.now() + limit * 1000 : 0;
      }
      localStorage.setItem(sessionKey, JSON.stringify(next));
      setPractice(next);
      setNow(Date.now());
    } catch (e) {
      setProblem((e as Error).message);
    } finally {
      lock.current = false;
      setBusy(false);
    }
  }

  useEffect(() => {
    if (!room || ended) return;
    const update = () => setNow(Date.now());
    update();
    const timer = setInterval(update, 250);
    document.addEventListener("visibilitychange", update);
    return () => {
      clearInterval(timer);
      document.removeEventListener("visibilitychange", update);
    };
  }, [room?.id, ended]);

  useEffect(() => {
    if (seconds !== 0 || ended) return;
    void act();
    const retry = setInterval(() => void act(), 3000);
    return () => clearInterval(retry);
  }, [seconds, round, room?.status]);

  // Keyboard shortcuts (1-4 / A-D) for multiple-choice questions
  useEffect(() => {
    if (!active || !q?.options?.length || busy || me?.submittedRound === round || !seconds) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement) return;
      const idx = ["1", "2", "3", "4"].indexOf(e.key);
      const alphaIdx = ["a", "b", "c", "d"].indexOf(e.key.toLowerCase());
      const pick = idx !== -1 ? idx : alphaIdx;
      if (pick >= 0 && pick < q.options.length) {
        e.preventDefault();
        void act(q.options[pick]);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [active, q, busy, me?.submittedRound, round, seconds]);

  if (!q || !me) {
    return (
      <div className="p-6 max-w-xl mx-auto text-center space-y-3">
        <p className="font-semibold">{problem || error || (local ? "Chưa có phiên luyện tập" : "Đang kết nối phòng…")}</p>
        <Link className="inline-block px-4 py-2 rounded-xl bg-blue-600 text-white font-bold" to={local ? "/practice" : "/"}>
          {local ? "Chọn chế độ luyện tập" : "Về trang chủ"}
        </Link>
      </div>
    );
  }

  const players: any[] = Object.values(room.players);
  players.sort((a, b) => Number(!!a.left) - Number(!!b.left) || b.score - a.score || a.uid.localeCompare(b.uid));
  const showMultiplayerBoard = !local && players.length > 1;
  const locked = busy || me.submittedRound === round || !seconds;
  const previous = local ? room.rounds[round - 1]?.answer : sessionStorage.getItem("answer:" + roomId + ":" + round);
  const title = cleanDisplayPrompt(q.equation);
  const inlineBlank = q.mode === "fill_blank" && /_{2,}/.test(title);
  const blankParts = inlineBlank ? title.split(/_{2,}/) : [];
  const modeInfo = getModeInfo(q.mode);
  const studyLink = MODE_STUDY_LINKS[q.mode];

  const solvedDisplay =
    q.mode === "balance"
      ? formatBalancedEquation(title, coefficients(q))
      : q.mode === "fill_blank" && inlineBlank
        ? title.replace(/_{2,}/, answerKey(q))
        : answerKey(q);

  const entry = (
    <div className={q.unit && q.mode === "mol_calc" ? "flex items-center gap-2 w-full" : "contents"}>
      <input
        aria-label="Đáp án"
        className="arena-entry flex-1 min-w-0"
        disabled={locked}
        value={answer}
        maxLength={512}
        inputMode={["mol_calc", "solution_ph"].includes(q.mode) ? "decimal" : "text"}
        onFocus={(e) => e.target.scrollIntoView({ inline: "center", block: "nearest" })}
        onChange={(e) => setAnswer(e.target.value)}
        placeholder={
          ({
            compound_name: "Nhập tên IUPAC hoặc tên SGK (VD: Iron(III) chloride)",
            element_quiz: "Ký hiệu (Fe) hoặc tên nguyên tố (Iron / Sắt)",
            oxidation_state: "Nhập có dấu, ví dụ +3, −2 hoặc 0",
            fill_blank: "Công thức",
          } as Record<string, string>)[q.mode] || "Nhập đáp án" + (q.unit ? ` (${q.unit})` : "")
        }
      />
      {q.unit && q.mode === "mol_calc" && (
        <span className="px-3.5 py-3 rounded-xl bg-blue-50 dark:bg-blue-950/60 border-2 border-blue-200 dark:border-blue-800 font-bold text-blue-800 dark:text-blue-200 whitespace-nowrap shrink-0">
          {q.unit}
        </span>
      )}
    </div>
  );

  return (
    <main className="round-board w-full max-w-5xl mx-auto p-4 space-y-5 text-slate-900 dark:text-slate-100">
      <header className="flex flex-wrap items-center justify-between gap-3">
        <strong className="flex items-center gap-2">
          <span>{local ? "Luyện tập" : "Phòng " + room.id}</span>
          <span className="text-sm font-semibold opacity-75">
            Câu {round}/{room.totalRounds}
          </span>
        </strong>
        <span
          role="timer"
          aria-label="Thời gian còn lại"
          className={seconds <= 10 ? "font-mono font-bold text-rose-700 dark:text-rose-300" : "font-mono font-bold"}
        >
          {ended
            ? "Hoàn thành"
            : seconds === Infinity
              ? active
                ? "Không giới hạn"
                : "Xem lời giải"
              : (active ? "" : "Chuyển màn sau ") +
                Math.floor(seconds / 60) +
                ":" +
                String(seconds % 60).padStart(2, "0")}
        </span>
        <button
          type="button"
          className="px-3.5 py-2 min-h-[40px] rounded-xl font-bold text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
          onClick={() => {
            if (!local) void leaveRoom(uid);
            navigate(local ? "/practice" : "/");
          }}
        >
          Thoát
        </button>
      </header>

      <div className="arena-stats">
        <span>
          Điểm <b>{String(me.score).replace(".", ",")}</b>
        </span>
        <span>
          Chuỗi đúng <b>{me.streak || 0}</b>
        </span>
        {showMultiplayerBoard && (
          <span>
            Hạng <b>#{players.findIndex((p) => p.uid === uid) + 1}</b>
          </span>
        )}
      </div>

      {showMultiplayerBoard && (
        <div className="flex flex-wrap gap-2">
          {players.map((p, i) => (
            <span
              key={p.uid}
              className={`rounded-xl px-3 py-2 text-sm font-semibold border ${
                p.uid === uid
                  ? "bg-blue-600/15 border-blue-500/40"
                  : "bg-blue-500/5 border-blue-200/60 dark:border-slate-700"
              }`}
            >
              {i + 1}. {p.displayName} · {p.score} đ {p.left ? "· Đã rời" : p.submittedRound === round ? "✓" : ""}
            </span>
          ))}
        </div>
      )}

      {(problem || error) && (
        <p role="alert" className="p-3 rounded-xl bg-rose-50 dark:bg-rose-950/50 border border-rose-300 dark:border-rose-800 text-rose-800 dark:text-rose-200 font-semibold">
          {problem || error}
        </p>
      )}

      {active && seconds !== Infinity && (
        <progress
          aria-label="Thời gian còn lại"
          className="block w-full h-2.5 rounded-full accent-blue-600 dark:accent-blue-400"
          max={q.timeLimitSec}
          value={seconds}
        />
      )}

      <section className="p-5 md:p-8 rounded-3xl border border-slate-400/30 bg-white dark:bg-slate-900 space-y-5">
        {ended ? (
          <div className="space-y-4">
            <h1 className="text-2xl font-extrabold">Kết quả · {String(me.score).replace(".", ",")} điểm</h1>
            {local && (
              <div className="space-y-2">
                {room.rounds.map((item: any, i: number) => (
                  <div
                    key={i}
                    className={`p-3 rounded-xl border text-sm ${
                      item.partial
                        ? "bg-amber-50 dark:bg-amber-950/30 border-amber-300 dark:border-amber-800"
                        : item.correct
                          ? "bg-emerald-50 dark:bg-emerald-950/30 border-emerald-300 dark:border-emerald-800"
                          : "bg-rose-50 dark:bg-rose-950/30 border-rose-300 dark:border-rose-800"
                    }`}
                  >
                    <strong>
                      Câu {i + 1}: {item.partial ? "½ Đúng chưa tối giản" : item.correct ? "✓ Chính xác" : "✗ Cần xem lại"} (+{item.points || 0} đ)
                    </strong>
                    <div className="mt-1 opacity-90">
                      {item.equation} · Bạn trả lời: <b>{item.answer || "Bỏ trống"}</b> → Đáp án: <b>{item.solution}</b>
                    </div>
                  </div>
                ))}
              </div>
            )}
            <div className="flex flex-wrap gap-3 pt-2">
              <Link className="arena-confirm inline-flex items-center justify-center" to={local ? "/practice" : "/history"}>
                {local ? "Luyện tập tiếp" : "Xem lịch sử trận đấu"}
              </Link>
              <Link className="px-4 py-3 rounded-xl border border-slate-300 dark:border-slate-700 font-bold" to="/">
                Về trang chủ Đấu trường
              </Link>
            </div>
          </div>
        ) : (
          <>
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 className="font-extrabold uppercase tracking-wide">{modeInfo.name}</h2>
              {q.grade && (
                <span className="px-2.5 py-1 rounded-full text-xs font-bold bg-violet-100 dark:bg-violet-950/60 text-violet-800 dark:text-violet-200">
                  Lớp {q.grade}{q.chapter ? ` · ${q.chapter}` : ""}
                </span>
              )}
            </div>

            {!(active && (q.mode === "balance" || inlineBlank)) && (
              <div className="arena-prompt space-y-2">
                {q.mode === "compound_name" && (
                  <p className="text-sm font-semibold text-slate-600 dark:text-slate-300">
                    Gọi tên hợp chất sau (chấp nhận tên IUPAC hoặc tên SGK):
                  </p>
                )}
                {q.mode === "balance" || inlineBlank ? (
                  <div className="equation-track">
                    <div className="equation-line">
                      <ChemText singleLine text={title.replace(/_{2,}/g, "□ ")} />
                    </div>
                  </div>
                ) : q.mode === "compound_name" ? (
                  <div className="equation-track">
                    <div className="equation-line">
                      <ChemText singleLine text={title} />
                    </div>
                  </div>
                ) : (
                  <ChemText text={title} />
                )}
              </div>
            )}

            {active ? (
              <>
                {q.mode === "balance" ? (
                  <BalanceForm key={round} equation={title} locked={locked} submit={act} />
                ) : (
                  <form
                    className="grid grid-cols-1 gap-3"
                    onSubmit={(e) => {
                      e.preventDefault();
                      if (!locked && answer.trim()) void act(answer);
                    }}
                  >
                    {q.options?.length ? (
                      <div className="arena-options">
                        {q.options.map((option: string, i: number) => (
                          <button
                            key={i}
                            type="button"
                            disabled={locked}
                            onClick={() => void act(option)}
                          >
                            <b>{"ABCD"[i]}</b>
                            <span className="flex-1 min-w-0">
                              <ChemText text={cleanDisplayPrompt(option)} />
                            </span>
                          </button>
                        ))}
                      </div>
                    ) : (
                      <>
                        {inlineBlank ? (
                          <div className="equation-track">
                            <div className="equation-line">
                              {blankParts.map((seg, idx) => (
                                <span key={idx} className="formula-cell">
                                  {seg.trim() && <ChemText singleLine text={seg.trim()} />}
                                  {idx === 0 && entry}
                                </span>
                              ))}
                            </div>
                          </div>
                        ) : (
                          entry
                        )}
                        {!locked && q.mode === "oxidation_state" && (
                          <div className="flex flex-wrap gap-2">
                            {["+", "-", "0", "+1", "+2", "+3", "+4", "+5", "+6", "+7", "-1", "-2", "-3"].map((tok) => (
                              <button
                                key={tok}
                                type="button"
                                onClick={() => setAnswer(tok.length === 1 && (tok === "+" || tok === "-") ? tok + answer.replace(/^[+-]/, "") : tok)}
                                className="px-3 py-2 min-h-[40px] rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 font-bold text-sm hover:border-blue-500 cursor-pointer"
                              >
                                {tok}
                              </button>
                            ))}
                          </div>
                        )}
                        {!locked && q.mode === "fill_blank" && (
                          <ChemKeypad
                            onInsert={(char) => setAnswer((s) => (s + char).slice(0, 512))}
                            onDelete={() => setAnswer((s) => s.slice(0, -1))}
                            onClear={() => setAnswer("")}
                          />
                        )}
                        <button type="submit" disabled={locked || !answer.trim()} className="arena-confirm">
                          Xác nhận đáp án
                        </button>
                      </>
                    )}
                  </form>
                )}
                {me.submittedRound === round && (
                  <p role="status" className="font-semibold text-blue-700 dark:text-blue-300">
                    Đã nhận bài · Đang chờ các bạn hoàn thành lượt
                  </p>
                )}
              </>
            ) : (
              <>
                <div
                  className="arena-review space-y-3"
                  data-result={
                    me.submittedRound !== round
                      ? "wrong"
                      : me.lastPartial
                        ? "partial"
                        : me.lastAnswerCorrect
                          ? "right"
                          : "wrong"
                  }
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <strong>
                      {me.submittedRound === round && me.lastPartial
                        ? "Đúng tỷ lệ nhưng chưa tối giản"
                        : me.lastAnswerCorrect
                          ? "Chính xác!"
                          : "Cần xem lại"}
                    </strong>
                    <div className="flex items-center gap-2 text-sm font-bold">
                      <span className="px-2.5 py-1 rounded-lg bg-blue-600/15 text-blue-800 dark:text-blue-200">
                        +{me.submittedRound === round ? me.lastPoints || 0 : 0} điểm
                      </span>
                      <span className="px-2.5 py-1 rounded-lg bg-violet-600/15 text-violet-800 dark:text-violet-200">
                        Chuỗi đúng: {me.streak || 0}
                      </span>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-sm">
                    <div className="p-2.5 rounded-xl bg-white/70 dark:bg-slate-900/60 border border-slate-200/70 dark:border-slate-700">
                      <span className="block text-xs opacity-75">Đáp án của bạn</span>
                      <b className="text-base">{previous || "Bỏ trống"}</b>
                    </div>
                    <div className="p-2.5 rounded-xl bg-white/70 dark:bg-slate-900/60 border border-slate-200/70 dark:border-slate-700">
                      <span className="block text-xs opacity-75">Đáp án chính xác</span>
                      <b className="text-base">
                        {q.mode === "balance" || inlineBlank ? (
                          <span className="block overflow-x-auto whitespace-nowrap">
                            <ChemText singleLine text={solvedDisplay} />
                            {q.mode === "balance" && (
                              <span className="ml-2 text-xs opacity-75 font-sans">({answerKey(q)})</span>
                            )}
                          </span>
                        ) : (
                          answerKey(q)
                        )}
                      </b>
                    </div>
                  </div>

                  {q.explanation && (
                    <div className="text-sm leading-relaxed">
                      <ChemText text={cleanDisplayPrompt(q.explanation)} />
                    </div>
                  )}

                  {studyLink && (
                    <div>
                      <a href={studyLink.href} target="_blank" rel="noreferrer">
                        {studyLink.label}
                      </a>
                    </div>
                  )}
                </div>

                {local && (
                  <div className="flex flex-wrap items-center gap-3">
                    <button type="button" className="arena-confirm" onClick={() => void act()}>
                      {round === room.totalRounds ? "Xem kết quả" : "Câu tiếp theo →"}
                    </button>
                    <button
                      type="button"
                      className="px-4 py-3 min-h-[44px] rounded-xl border border-slate-300 dark:border-slate-700 font-bold hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
                      onClick={() => {
                        const before = {
                          ...me,
                          score: Number((me.score - (me.lastPoints || 0)).toFixed(1)),
                          streak: room.rounds
                            .slice(0, -1)
                            .reduce((n: number, r: any) => (r.correct && !r.partial ? n + 1 : 0), 0),
                          submittedRound: 0,
                        };
                        const replay = {
                          ...room,
                          rounds: room.rounds.slice(0, -1),
                          players: { solo: before },
                          status: "roundActive",
                          roundEndTime: q.timeLimitSec ? Date.now() + 1000 * q.timeLimitSec : 0,
                        };
                        localStorage.setItem(sessionKey, JSON.stringify(replay));
                        setAnswer("");
                        setNow(Date.now());
                        setPractice(replay);
                      }}
                    >
                      Làm lại câu này
                    </button>
                  </div>
                )}
              </>
            )}
          </>
        )}
      </section>
    </main>
  );
}
