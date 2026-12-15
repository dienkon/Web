import React, { useEffect, useRef, useState } from 'react';
import {
  ArrowLeft,
  ChevronLeft,
  ChevronRight,
  Play,
  Pause,
  RotateCcw,
  Eye,
  EyeOff,
  Search,
  Flame,
  X,
} from 'lucide-react';
import { cues, observations } from './observations';
import { ObservationScene } from './ObservationScene';

const PracticeGas = React.lazy(() => import('./PracticeGas'));
const Scene = React.memo(ObservationScene);

const normalize = (s: string) =>
  s
    .toLowerCase()
    .normalize('NFKD')
    .replace(/[\u0300-\u036f]/g, '')
    .replaceAll('đ', 'd')
    .replace(/\s+/g, '');
export default function ObservationPlayer({ close, start }: { close: () => void; start: (id: string) => void }) {
  const [testing, test] = useState(false);
  const practice = () => {
    play(false);
    test(true);
  };
  const [query, search] = useState('');
  const [finding, find] = useState(false);
  const [explained, explain] = useState(true);
  const [stepping, step] = useState(false);
  const [selected, mark] = useState<number | null>(null);
  const hits = observations
    .map((o, i) => ({ o, i }))
    .filter(({ o }) =>
      normalize(
        [
          o.id === 'limewater' ? 'nước vôi trong' : o.id === 'ironWool' ? 'Fe sắt' : '',
          o.title,
          o.element,
          o.equation,
          o.note,
          ...cues[o.id].map((c) => c[1]),
        ].join(' '),
      ).includes(normalize(query)),
    );
  const [index, select] = useState(0);
  const [playing, play] = useState(true);
  const [speed, setSpeed] = useState(1);
  const clock = useRef(0);
  const invalidate = useRef<() => void>(() => {});
  const scrub = useRef<HTMLInputElement>(null);
  const item = observations[index];
  const seek = (p: number) => {
    clock.current = Math.min(1, Math.max(0, p));
    invalidate.current();
    if (scrub.current) scrub.current.value = String(Math.round(clock.current * 1000));
  };
  const choose = (n: number) => {
    select((n + observations.length) % observations.length);
    seek(0);
    mark(null);
    find(false);
    search('');
    play(true);
  };
  useEffect(() => {
    if (!playing) return;
    let previous = performance.now(),
      frame = 0;
    const tick = (now: number) => {
      if (!document.hidden) {
        const to = clock.current + (speed * Math.min(100, now - previous)) / 10000;
        const stop = stepping ? cues[item.id].find(([time]) => time > clock.current && time <= to) : null;
        if (stop) {
          seek(stop[0]);
          mark(stop[0]);
          play(false);
          return;
        }
        seek(to);
      }
      previous = now;
      if (clock.current >= 1) play(false);
      else frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [playing, speed, item, stepping]);
  useEffect(() => {
    const handle = (e: KeyboardEvent) => {
      if (testing) return;
      if (e.key === 'Escape') {
        find(false);
        return;
      }
      if (
        finding ||
        e.ctrlKey ||
        e.altKey ||
        e.metaKey ||
        (e.target instanceof HTMLElement && e.target.closest('input,select,textarea,[contenteditable]'))
      )
        return;
      if (e.key === ' ' && !(e.target as HTMLElement)?.closest?.('button')) {
        e.preventDefault();
        if (clock.current >= 1) seek(0);
        play(!playing);
        mark(null);
      }
      if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') {
        e.preventDefault();
        const next = e.key === 'ArrowRight';
        const times = cues[item.id].map(([t]) => t);
        const at = next
          ? (times.find((t) => t > clock.current + 0.00001) ?? 1)
          : (times.reverse().find((t) => t < clock.current - 0.00001) ?? 0);
        play(false);
        seek(at);
        mark(at);
      }
    };
    window.addEventListener('keydown', handle);
    return () => window.removeEventListener('keydown', handle);
  }, [playing, item, finding, testing]);
  if (testing) return <PracticeGas close={() => test(false)} />;
  const button = 'rounded-lg border border-slate-200 p-2 hover:bg-slate-100 cursor-pointer';
  return (
    <section
      data-testid="observation-player"
      className="relative flex min-h-0 min-w-0 flex-1 flex-col overflow-auto bg-slate-50 text-slate-800"
    >
      <header className="flex flex-wrap items-center gap-2 bg-white p-2 sm:px-5">
        <button onClick={close} className={button} aria-label="Về danh mục tự động">
          <ArrowLeft size={16} />
        </button>
        <button
          className={button + ' flex items-center gap-1 text-xs font-semibold'}
          onClick={() => {
            play(false);
            find(true);
          }}
        >
          <Search size={15} />
          Tìm cảnh
        </button>
        <button className={button + ' flex items-center gap-1 text-xs font-semibold'} onClick={practice}>
          <Flame size={15} />
          Thử khí
        </button>
        <button
          className={button + ' flex items-center gap-1 text-xs font-semibold'}
          aria-pressed={!explained}
          onClick={() => explain(!explained)}
        >
          {explained ? (
            <>
              <EyeOff size={15} />
              Ẩn lời giải
            </>
          ) : (
            <>
              <Eye size={15} />
              Hiện lời giải
            </>
          )}
        </button>
        <div className="ml-auto flex min-w-0 items-center gap-1">
          <button onClick={() => choose(index - 1)} className={button} aria-label="Cảnh trước">
            <ChevronLeft size={16} />
          </button>
          <select
            aria-label="Chọn cảnh quan sát"
            className="min-w-0 max-w-[65vw] rounded-lg border border-slate-200 bg-white p-2 text-xs font-semibold"
            value={index}
            onChange={(e) => choose(Number(e.target.value))}
          >
            {observations.map((o, i) => (
              <option value={i} key={o.id}>
                {explained ? o.element + ' · ' + o.title : 'Cảnh ' + (i + 1)}
              </option>
            ))}
          </select>
          <button onClick={() => choose(index + 1)} className={button} aria-label="Cảnh sau">
            <ChevronRight size={16} />
          </button>
        </div>
      </header>
      {finding && (
        <section aria-label="Tìm cảnh" className="absolute inset-0 z-30 flex flex-col bg-slate-50 p-3 sm:px-[10%]">
          <div className="flex gap-2">
            <input
              autoFocus
              placeholder="Tìm theo tên, công thức hoặc hiện tượng…"
              aria-label="Tìm thí nghiệm"
              value={query}
              onChange={(e) => search(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter' && hits.length) choose(hits[0].i);
              }}
              className="min-w-0 flex-1 rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm"
            />
            <button className={button} aria-label="Đóng tìm kiếm" onClick={() => find(false)}>
              <X size={17} />
            </button>
          </div>
          <div className="my-2 flex flex-wrap gap-2 text-xs">
            {['', 'O₂', 'CO₂', 'bọt', 'kết tinh', 'Cu', 'Mg'].map((x) => (
              <button key={x} className={button} onClick={() => search(x)}>
                {x || 'Tất cả'}
              </button>
            ))}
          </div>
          <div className="grid grid-cols-1 gap-2 overflow-auto sm:grid-cols-2 lg:grid-cols-3">
            {hits
              .sort((a, b) => Number('film' in b.o) - Number('film' in a.o))
              .map(({ o, i }) => (
                <button
                  key={o.id}
                  onClick={() => choose(i)}
                  className="rounded-xl border border-slate-200 bg-white p-3 text-left text-sm hover:border-sky-500 cursor-pointer"
                >
                  <span className="mr-2 font-mono text-sky-700">{o.element}</span>
                  {o.title}
                  <span className="mt-1 block text-xs text-slate-500">
                    {cues[o.id].length} mốc {'film' in o ? '· Mới' : ''}
                  </span>
                </button>
              ))}
          </div>
          {!hits.length && <p className="p-3 text-sm">Chưa có cảnh phù hợp. Thử nhập công thức khác.</p>}
        </section>
      )}
      <div className="relative min-h-52 flex-1 bg-[#102031]">
        <Scene kind={item.id} clock={clock} invalidate={invalidate} />
        <p className="pointer-events-none absolute left-4 top-3 max-w-[90%] rounded-lg bg-slate-950/60 px-3 py-2 text-xs font-medium text-cyan-100 sm:text-base">
          {explained ? item.equation : 'Hãy dự đoán hiện tượng'}
        </p>
        <span className="pointer-events-none absolute bottom-3 right-4 text-[11px] text-slate-200">
          Kéo để xoay · Cuộn để phóng to <span className="hidden sm:inline">· ← → Chuyển mốc</span>
        </span>
      </div>
      <footer className="mx-auto w-full max-w-4xl space-y-2 p-3 text-xs sm:px-6 sm:py-4">
        <div className="flex items-center gap-2">
          <button
            className="cursor-pointer rounded-lg bg-sky-700 p-2 text-white"
            aria-label={playing ? 'Tạm dừng cảnh' : 'Phát cảnh'}
            onClick={() => {
              if (clock.current === 1) seek(0);
              mark(null);
              play(!playing);
            }}
          >
            {playing ? <Pause size={16} /> : <Play size={16} />}
          </button>
          <button
            className={button}
            aria-label="Xem lại cảnh"
            onClick={() => {
              mark(null);
              seek(0);
              play(true);
            }}
          >
            <RotateCcw size={15} />
          </button>
          <input
            className="min-w-0 flex-1 cursor-pointer accent-sky-700"
            ref={scrub}
            type="range"
            aria-label="Tua cảnh"
            min="0"
            max="1000"
            defaultValue={Math.round(clock.current * 1000)}
            onInput={(e) => {
              play(false);
              mark(null);
              seek(Number(e.currentTarget.value) / 1000);
            }}
          />
          <button
            aria-label="Dừng ở từng mốc"
            aria-pressed={stepping}
            title="Tự dừng ở mốc kế tiếp"
            className={button + ' text-xs aria-pressed:bg-sky-700 aria-pressed:text-white'}
            onClick={() => step(!stepping)}
          >
            Từng bước
          </button>
          <select
            aria-label="Tốc độ quan sát"
            value={speed}
            onChange={(e) => setSpeed(+e.target.value)}
            className={button}
          >
            {[0.1, 0.25, 0.5, 1, 2].map((x) => (
              <option key={x} value={x}>
                {x}×
              </option>
            ))}
          </select>
        </div>
        {cues[item.id] && (
          <div className="flex flex-wrap gap-1" aria-label="Các mốc quan sát">
            {cues[item.id]!.map(([t, label], i) => (
              <button
                key={label}
                onClick={() => {
                  play(false);
                  mark(t);
                  seek(t);
                }}
                aria-pressed={selected === t}
                className="cursor-pointer rounded-md border border-slate-200 bg-white px-2 py-1.5 text-xs font-semibold text-sky-800 hover:bg-sky-50 aria-pressed:text-white aria-pressed:bg-sky-700"
              >
                {explained ? label : 'Mốc ' + (i + 1)}
              </button>
            ))}
          </div>
        )}
        {explained && <p className="leading-relaxed sm:text-sm">{item.note}</p>}
        <div className="flex flex-wrap items-center gap-2 text-[11px] text-slate-500">
          <span>
            {index + 1} / {observations.length} · Mô phỏng định tính, thời gian minh họa
          </span>
          {explained && 'film' in item && (
            <a
              target="_blank"
              rel="noopener noreferrer"
              className="underline text-sky-800"
              href={'https://commons.wikimedia.org/wiki/File:' + encodeURIComponent(item.film)}
            >
              Phim đối chiếu ↗
            </a>
          )}
          {explained &&
            item.clips.map((key, i) => (
              <a
                key={key}
                target="_blank"
                rel="noopener noreferrer"
                href={'https://vt.tiktok.com/' + key + '/'}
                className="text-sky-800 underline"
              >
                {item.id === 'fluoride' || item.id === 'liWater' ? 'Tư liệu liên quan' : 'Video'} {i + 1} ↗
              </a>
            ))}
          {'program' in item && (
            <button
              onClick={() => start(item.program)}
              className="ml-auto cursor-pointer rounded-lg bg-sky-100 px-3 py-2 font-semibold text-sky-900"
            >
              Chạy trên bàn tự động
            </button>
          )}
        </div>
      </footer>
    </section>
  );
}
