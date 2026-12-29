// Navigation and tab suspension can interrupt a gesture without a pointerup.
export function watchInterruption(cancel: () => void, pointerId?: number) {
  const key = (event: KeyboardEvent) => { if (event.key === 'Escape') cancel(); };
  const visibility = () => { if (document.hidden) cancel(); };
  const pointer = (event: PointerEvent) => { if (event.pointerId === pointerId) cancel(); };
  window.addEventListener('keydown', key, {capture:true});
  window.addEventListener('blur', cancel);
  window.addEventListener('pagehide', cancel);
  document.addEventListener('visibilitychange', visibility);
  if (pointerId !== undefined) {
    window.addEventListener('pointercancel', pointer, {capture:true});
    window.addEventListener('lostpointercapture', pointer, {capture:true});
  }
  return () => {
    window.removeEventListener('keydown', key, {capture:true});
    window.removeEventListener('blur', cancel);
    window.removeEventListener('pagehide', cancel);
    document.removeEventListener('visibilitychange', visibility);
    window.removeEventListener('pointercancel', pointer, {capture:true});
    window.removeEventListener('lostpointercapture', pointer, {capture:true});
  };
}
