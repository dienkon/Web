/**
 * SIMULATION CLOCK & FIXED-TIMESTEP ACCUMULATOR
 * Main Loop Specification (§2):
 * - Fixed physical substep DT_SIM = 1/120 s (~8.33 ms)
 * - Accept slow foreground frames down to 2 FPS at 1x, 4 FPS at 8x and cap long interruptions
 * - Bounded work per call; retain exceptional backlog instead of dropping it
 * - Supported application time scale 0.1x–8x
 * - Pausing support
 */

// Bound the cost of a slow frame to 240 physics ticks at 120 Hz.
export const MAX_FRAME_SECONDS = 0.5;
export const MAX_SIMULATED_FRAME_SECONDS = 2;
export function acceptedFrameSeconds(frameDt: number, timeScale = 1): number {
  if (!Number.isFinite(frameDt) || frameDt <= 0 || !Number.isFinite(timeScale) || timeScale <= 0) return 0;
  // A suspended tab / debugger stop is not time spent doing the experiment.
  if (frameDt >= 1) return 0.1;
  return Math.min(frameDt, MAX_FRAME_SECONDS, MAX_SIMULATED_FRAME_SECONDS / timeScale);
}
export function simulationFrameDt(frameDt: number, state: { timeScale: number; isSimulationPaused: boolean }): number {
  if (state.isSimulationPaused || !Number.isFinite(state.timeScale) || state.timeScale <= 0) return 0;
  const dt = acceptedFrameSeconds(frameDt, state.timeScale) * state.timeScale;
  return Number.isFinite(dt) ? dt : 0;
}

/** Group rendering frames into chemistry commits at up to 20 Hz. We accumulate
 * simulated seconds at the speed of each frame, before any slider change.
 * A long foreground frame is integrated in bounded slices, never one giant dt. */
export class BenchFrameClock {
  private elapsed = 0;
  private simulated = 0;
  private epoch = -1;
  advance(delta: number, state: { timeScale: number; isSimulationPaused: boolean; pourEpoch: number },
    integrate: (seconds: number) => void) {
    if (this.epoch !== state.pourEpoch) {
      this.elapsed = this.simulated = 0;
      this.epoch = state.pourEpoch;
    }
    const dt = simulationFrameDt(delta, state);
    if (dt <= 0) return;
    this.elapsed += dt / state.timeScale;
    this.simulated += dt;
    if (this.elapsed < 0.05 - 1e-10) return;
    const total = this.simulated;
    this.elapsed = this.simulated = 0;
    const count = Math.max(1, Math.ceil(total / 0.25 - 1e-10));
    for (let i = 0; i < count; i++) integrate(total / count);
  }
}

export class SimClock {
  public static readonly DT_SIM: number = 1.0 / 120.0; // 120 Hz internal physics substep
  public static readonly MAX_SUBSTEPS: number = 240;   // Retains backlog beyond this work limit

  public accumulator: number = 0;
  public timeScale: number = 1.0;
  public isPaused: boolean = false;
  public totalSimTime: number = 0; // Simulated seconds elapsed
  public totalTicks: number = 0;   // Number of DT_SIM steps executed

  constructor(timeScale: number = 1.0) {
    this.timeScale = timeScale;
  }

  public setTimeScale(scale: number): void {
    if (Number.isFinite(scale) && scale >= 0.1 && scale <= 8) this.timeScale = scale;
  }

  public setPaused(paused: boolean): void {
    this.isPaused = paused;
  }

  public reset(): void {
    this.accumulator = 0;
    this.totalSimTime = 0;
    this.totalTicks = 0;
  }

  /**
   * Advances accumulator by frameDt and executes substep callback for each DT_SIM slice.
   * Returns the number of substeps actually executed in this frame.
   */
  public tick(frameDt: number, onSubstep: (dt: number, totalTime: number) => void): number {
    const delta = simulationFrameDt(frameDt, { timeScale: this.timeScale, isSimulationPaused: this.isPaused });
    if (delta <= 0) return 0;

    // The shared clock already limited the foreground frame budget.
    this.accumulator += delta;

    let stepsExecuted = 0;
    while (this.accumulator + 1e-12 >= SimClock.DT_SIM && stepsExecuted < SimClock.MAX_SUBSTEPS) {
      this.totalTicks++;
      this.totalSimTime += SimClock.DT_SIM;
      onSubstep(SimClock.DT_SIM, this.totalSimTime);
      this.accumulator = Math.max(0, this.accumulator - SimClock.DT_SIM);
      stepsExecuted++;
    }

    return stepsExecuted;
  }
}

export const defaultClock = new SimClock();
