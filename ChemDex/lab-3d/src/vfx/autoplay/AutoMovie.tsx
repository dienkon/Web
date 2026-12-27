import React, { useEffect, useRef, useState } from 'react';
import { Download, X } from 'lucide-react';
import { AutoExperiment } from './AutoExperiment';
import { AutoExperimentScene } from './AutoExperimentScene';
import { prepareCommentary } from './movieNarration';

const width = 1920, height = 1080, fps = 30, bitrate = 12_000_000;
const unsupported = 'Máy này chưa hỗ trợ mã hóa H.264 ở 1080p. Hãy thử Chrome hoặc Edge trên HTTPS hoặc localhost.';

// Keep transfers and visible transitions at the selected speed. Compress
// long, quiet waits so the golden-rain and clock clips fit in browser memory.
function movieSpeed(e: AutoExperiment) {
  if (e.phase === 'cool') return 48;
  if ((e.phase === 'warm' || e.phase === 'dissolve') && e.phaseTime > 4) return 5;
  if (e.phase === 'condition' && e.phaseTime > 8) return 12;
  if (e.phase === 'react' && e.phaseTime > 12 && e.id === 'iodine_clock') return 16;
  if (e.phase === 'react' && e.phaseTime > 20) return Math.max(e.speed, 4);
  return e.speed;
}

function compose(ctx: CanvasRenderingContext2D, frame: HTMLCanvasElement, e: AutoExperiment) {
  if (frame.width !== width || frame.height !== height) throw new Error('Không tạo được khung hình Full HD.');
  ctx.drawImage(frame, 0, 0);
  ctx.fillStyle = '#10243be8';
  ctx.beginPath(); ctx.roundRect(48, 40, 1824, 84, 22); ctx.fill();
  ctx.fillStyle = '#82ecff'; ctx.font = 'bold 29px Arial';
  ctx.fillText('ChemDex', 78, 93);
  ctx.fillStyle = '#fff'; ctx.font = 'bold 35px Arial';
  ctx.fillText(e.program.chemistry.equation.replace('->', '→'), 275, 94, 1340);
  ctx.font = '27px Arial'; ctx.fillText(e.elapsed.toFixed(1) + ' s · ' + movieSpeed(e) + '×', 1650, 91, 190);
  const text = e.phase === 'complete' ? e.finalObservation : e.caption;
  ctx.font = '32px Arial';
  const lines = [''];
  for (const word of text.split(/\s+/)) {
    const last = lines.length - 1;
    const line = (lines[last] + ' ' + word).trim();
    if (ctx.measureText(line).width > 1720) lines.push(word);
    else lines[last] = line;
  }
  const top = height - 84 - lines.length * 44;
  ctx.fillStyle = '#10243be8';
  ctx.beginPath(); ctx.roundRect(48, top, 1824, height - top - 40, 22); ctx.fill();
  ctx.fillStyle = '#fff';
  lines.forEach((line, i) => ctx.fillText(line, 84, top + 54 + 44 * i, 1740));
}

export type MovieCapture = {
  ready: boolean;
  advance: () => void;
  frame: (canvas: HTMLCanvasElement) => void;
  fail: (reason: unknown) => void;
};

class CaptureBoundary extends React.Component<React.PropsWithChildren<{ fail: MovieCapture['fail'] }>> {
  state = { failed: false };
  static getDerivedStateFromError() { return { failed: true }; }
  componentDidCatch(error: Error) { this.props.fail(error); }
  render() { return this.state.failed ? null : this.props.children; }
}

function MovieDialog({ source, close, narrated }: { source: AutoExperiment; close: () => void; narrated: boolean }) {
  const dialog = useRef<HTMLDialogElement>(null), preview = useRef<HTMLCanvasElement>(null);
  const [job, setJob] = useState<{ replay: AutoExperiment; capture: MovieCapture }>();
  const [message, setMessage] = useState('Đang chuẩn bị bộ mã hóa…');
  const [failed, setFailed] = useState(false);
  const [url, setUrl] = useState('');
  const name = 'ChemDex-' + source.id + '-1080p.mp4';
  useEffect(() => {
    const element = dialog.current!;
    element.showModal();
    const wasPaused = source.paused;
    source.paused = true;
    const controller = new AbortController();
    let stopped = false, objectUrl = '', cancel: (() => void) | undefined;
    const fail = (reason: unknown) => {
      if (stopped) return;
      stopped = true;
      cancel?.(); setJob(undefined); setFailed(true);
      setMessage(reason instanceof Error ? reason.message : 'Không thể xuất video. Hãy thử lại.');
    };
    async function begin() {
      if (!window.isSecureContext || !('VideoEncoder' in window)) throw new Error(unsupported);
      const { Output, BufferTarget, Mp4OutputFormat, CanvasSource, canEncodeVideo, AudioBufferSource, canEncodeAudio } = await import('mediabunny');
      if (!await canEncodeVideo('avc', { width, height, bitrate })) throw new Error(unsupported);
      if (stopped) return;
      const canvas = preview.current!, ctx = canvas.getContext('2d', { alpha: false });
      if (!ctx) throw new Error('Không thể khởi tạo khung hình.');
      const replay = new AutoExperiment(source.id);
      replay.speed = source.speed;
      replay.stirringIntensity = source.stirringIntensity;
      const output = new Output({ format: new Mp4OutputFormat({ fastStart: 'in-memory' }), target: new BufferTarget() });
      const video = new CanvasSource(canvas, { codec: 'avc', bitrate, keyFrameInterval: 2 });
      output.addVideoTrack(video, { frameRate: fps });
      const audioConfig = { numberOfChannels: 1, sampleRate: 48000, bitrate: 112000 };
      const codec = narrated && await canEncodeAudio('aac', audioConfig) ? 'aac' : 'opus';
      if (narrated && codec === 'opus' && !await canEncodeAudio(codec, audioConfig))
        throw Error('Máy này chưa hỗ trợ mã hóa âm thanh. Hãy thử Chrome hoặc bỏ chọn Lời bình.');
      if (narrated) setMessage('Đang chuẩn bị lời bình tiếng Việt…');
      const voice = narrated ? await prepareCommentary(replay, controller.signal) : undefined;
      if (stopped) return;
      const audio = voice && new AudioBufferSource({ codec, bitrate: audioConfig.bitrate });
      if (audio) output.addAudioTrack(audio, { languageCode: 'vie' });
      cancel = () => { void output.cancel().catch(() => {}); };
      await output.start();
      if (stopped) return;
      let frames = 0;
      const capture: MovieCapture = {
        ready: false, fail,
        advance() {
          if (replay.phase === 'complete' && replay.phaseTime >= 1.5 * replay.speed) return;
          // Respect the director's maximum accepted wall delta even at 0.5×.
          const seconds = movieSpeed(replay) / replay.speed / fps;
          const steps = Math.ceil(seconds / 0.5);
          for (let i = 0; i < steps; i++) replay.tick(seconds / steps);
        },
        frame(frame) {
          capture.ready = false;
          if (stopped) return;
          void encode(frame).catch(fail);
        },
      };
      async function encode(frame: HTMLCanvasElement) {
        if (replay.error) throw new Error(replay.error);
        if (frames >= fps * 180) throw new Error('Video vượt giới hạn 3 phút. Chọn tốc độ cao hơn rồi xuất lại.');
        voice?.cue(frames);
        compose(ctx!, frame, replay);
        await video.add(frames / fps, 1 / fps);
        if (stopped) return;
        frames++;
        if (frames % 6 === 1) setMessage(`Bước ${replay.stepIndex + 1}/${replay.steps.length} · ${(frames / fps).toFixed(1)} giây video`);
        const done = replay.phase === 'complete' && replay.phaseTime >= 1.5 * replay.speed && (!voice || voice.finished(frames));
        const block = voice?.block(frames, done);
        if (audio && block) await audio.add(block);
        if (stopped) return;
        if (done) {
          setMessage('Đang đóng gói MP4…');
          video.close();
          audio?.close();
          await output.finalize();
          if (stopped) return;
          cancel = undefined;
          if (!output.target.buffer?.byteLength) throw new Error('Không có dữ liệu video.');
          objectUrl = URL.createObjectURL(new Blob([output.target.buffer], { type: 'video/mp4' }));
          setJob(undefined); setUrl(objectUrl); setMessage('Đã xuất xong · ' + (frames / fps).toFixed(1) + ' giây');
          const link = document.createElement('a');
          link.download = name; link.href = objectUrl; link.click();
        } else capture.ready = true;
      }
      setMessage('Đang dựng lại từ đầu…');
      setJob({ replay, capture });
    }
    void begin().catch(fail);
    return () => {
      stopped = true; controller.abort(); cancel?.();
      source.paused = wasPaused;
      if (objectUrl) URL.revokeObjectURL(objectUrl);
      element.close();
    };
  }, [source, name, narrated]);
  return <dialog ref={dialog} onCancel={close} aria-label="Xuất video thí nghiệm"
    className="m-auto w-[min(92vw,720px)] overflow-hidden rounded-2xl bg-white p-4 text-slate-800 shadow-2xl backdrop:bg-slate-950/60">
    <div className="mb-3 flex items-center justify-between gap-3">
      <strong className="text-sm">Xuất MP4 · Full HD · 30 fps</strong>
      <button onClick={close} aria-label="Đóng xuất video" className="rounded-lg p-2 hover:bg-slate-100"><X size={18}/></button>
    </div>
    <canvas ref={preview} width={width} height={height} className="block max-h-[52dvh] w-full rounded-xl bg-slate-100 object-contain"/>
    <div className="mt-3 flex items-center justify-between gap-2 text-xs">
      <div><p role="status" className="font-semibold">{message}</p>
        {job && <p className="mt-1 text-slate-500">Giữ tab đang mở · {narrated ? 'Lời bình tiếng Việt' : 'Không âm thanh'} · Tua nhanh khi phải chờ lâu</p>}</div>
      {url ? <a className="rounded-lg bg-sky-700 px-3 py-2 text-white" href={url} download={name}>Tải lại MP4</a>
        : <button className="rounded-lg border px-3 py-2" onClick={close}>{failed ? 'Đóng' : 'Hủy xuất'}</button>}
    </div>
    {job && <div inert aria-hidden className="pointer-events-none absolute left-0 top-0 overflow-hidden opacity-0" style={{width, height}}>
      <CaptureBoundary fail={job.capture.fail}>
        <AutoExperimentScene experiment={job.replay} capture={job.capture}/>
      </CaptureBoundary>
    </div>}
  </dialog>;
}

export function MovieButton({ experiment }: { experiment: AutoExperiment }) {
  const [open, setOpen] = useState(false);
  const [narrated, setNarrated] = useState(true);
  return <>
    <label title="Thuyết minh tiếng Việt trong video MP4" className="inline-flex cursor-pointer items-center gap-1 whitespace-nowrap text-xs">
      <input type="checkbox" checked={narrated} onChange={event => setNarrated(event.target.checked)} className="accent-sky-700"/> Lời bình
    </label>
    <button onClick={() => setOpen(true)} title="Dựng lại từ đầu ở tốc độ đã chọn · 1920 × 1080"
      className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg bg-sky-700 px-3 py-2 text-xs font-semibold text-white hover:bg-sky-800">
      <Download size={15}/>Xuất MP4
    </button>
    {open && <MovieDialog source={experiment} narrated={narrated} close={() => setOpen(false)}/>}
  </>;
}
