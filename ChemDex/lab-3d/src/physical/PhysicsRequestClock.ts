import { MAX_FRAME_SECONDS, MAX_SIMULATED_FRAME_SECONDS } from '../core/clock';

/** One worker message can carry several 30 Hz periods. The worker still
 * advances each of its 120 Hz ticks. Preserve the elapsed simulated time
 * across speed changes even when an earlier request is still in flight. */
export class PhysicsRequestClock {
  private pending_s = 0;
  private simulated_s = 0;
  reset() { this.pending_s = this.simulated_s = 0; }

  accumulate(seconds: number, paused: boolean, timeScale = 1) {
    if (paused) { this.reset(); return; }
    if (!Number.isFinite(seconds) || seconds <= 0 || !Number.isFinite(timeScale) || timeScale < 0.1 || timeScale > 8) return;
    this.pending_s += seconds;
    this.simulated_s += seconds * timeScale;
  }
  get ready() { return this.pending_s + 1e-12 >= 1 / 30; }
  takeBatch(defaultScale = 1, limit = MAX_FRAME_SECONDS) {
    if (this.pending_s <= 0) return { seconds: 0, timeScale: defaultScale };
    const timeScale = Math.max(0.1, Math.min(8, this.simulated_s / this.pending_s));
    const seconds = Math.min(limit, this.pending_s, MAX_SIMULATED_FRAME_SECONDS / timeScale);
    this.pending_s -= seconds;
    this.simulated_s -= seconds * timeScale;
    if (this.pending_s < 1e-12) this.reset();
    return { seconds, timeScale };
  }

  /** Offline callers may request just one publication period. */
  take() { return this.takeBatch(1, 1 / 30).seconds; }
}
