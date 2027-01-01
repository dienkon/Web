import { RotateCcw } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { useQualityStore } from '../vfx/quality';
import { useAppStore } from '../store/useAppStore';

export function WorkbenchRecovery({ button }: { button: string }) {
  const en = useAppStore(s => s.language === 'en');
  const [reason, setReason] = useState<'graphics' | 'manual' | null>(null);
  const [slow, setSlow] = useState(false);
  const dialog = useRef<HTMLDialogElement>(null);
  const title = en ? 'Reset workbench' : 'Đặt lại bàn thí nghiệm';

  useEffect(() => {
    let previous = performance.now();
    let timer: number | undefined;
    let notice: number | undefined;
    let lastWarning = -Infinity;
    const resume = () => { previous = performance.now(); };
    const heartbeat = window.setInterval(() => {
      const delay = performance.now() - previous;
      resume();
      if (!document.hidden && delay > 5500 && previous - lastWarning > 30000) {
        lastWarning = previous;
        useQualityStore.getState().handlePerformanceDecline();
        // This callback ran, so the main thread has already recovered.
        // Opening a reset dialog here used to intercept the next drag.
        setSlow(true);
        clearTimeout(notice);
        notice = window.setTimeout(() => setSlow(false), 6000);
      }
    }, 1000);
    const restored = () => { clearTimeout(timer); resume(); };
    const lost = (e: Event) => {
      if (!(e.target instanceof HTMLCanvasElement) || !e.target.closest('#manual-lab')) return;
      restored();
      timer = window.setTimeout(() => setReason('graphics'), 3000);
    };
    document.addEventListener('visibilitychange', resume);
    document.addEventListener('webglcontextlost', lost, true);
    document.addEventListener('webglcontextrestored', restored, true);
    return () => {
      clearInterval(heartbeat);
      clearTimeout(notice);
      restored();
      document.removeEventListener('visibilitychange', resume);
      document.removeEventListener('webglcontextlost', lost, true);
      document.removeEventListener('webglcontextrestored', restored, true);
    };
  }, []);
  useEffect(() => {
    if (reason) dialog.current?.showModal();
  }, [reason]);

  return <>
    <button className={button} aria-label={title} title={title} onClick={() => setReason('manual')}>
      <RotateCcw size={15}/><span className="hidden xl:inline">{en ? 'Reset' : 'Đặt lại'}</span>
    </button>
    {slow && !reason && createPortal(<div role="status" data-testid="workbench-slow"
      className="pointer-events-none fixed bottom-16 left-1/2 -translate-x-1/2 z-50 w-max max-w-[90vw] rounded-xl bg-slate-900/95 px-4 py-2 text-xs text-white shadow-md">
      {en ? 'The workbench paused briefly. Your session is still open.' : 'Bàn thí nghiệm vừa chậm lại. Bạn có thể tiếp tục thao tác.'}
    </div>, document.body)}
    {reason && createPortal(<dialog ref={dialog} role="alertdialog" aria-labelledby="reset-title"
      aria-describedby="reset-warning" onClose={() => setReason(null)}
      className="m-auto max-w-[min(26rem,90vw)] rounded-2xl border border-slate-600 bg-slate-900 p-5 text-sm text-slate-100 shadow-xl backdrop:bg-black/55">
      <h2 id="reset-title" className="font-bold text-base">{reason === 'graphics'
        ? (en ? '3D display interrupted' : 'Mất kết nối đồ họa 3D')
        : title + '?'}</h2>
      <p id="reset-warning" className="my-3">{en
        ? 'Reset clears the current samples, equipment, spills and undo history. This cannot be undone.'
        : 'Đặt lại sẽ dọn mẫu, dụng cụ, vết tràn và lịch sử thao tác trên bàn. Bạn không thể hoàn tác.'}</p>
      <div className="flex justify-end gap-2">
        <button autoFocus className="rounded-lg border border-slate-500 px-3 py-2" onClick={() => dialog.current?.close()}>
          {en ? 'Keep session' : 'Giữ phiên này'}
        </button>
        <button className="rounded-lg bg-sky-700 px-3 py-2 font-bold text-white" onClick={() => {
          useAppStore.getState().resetWorkbench();
          dialog.current?.close();
          if (reason !== 'manual') location.reload();
        }}>{title}</button>
      </div>
    </dialog>, document.body)}
  </>;
}
