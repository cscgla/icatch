/**
 * Optional One Euro filter (Casiez et al. 2012) for 2D gaze points.
 * Off by default (NEXT_PUBLIC_GAZE_SMOOTHING=none): gazectl already applies a
 * median filter, a One Euro filter and a fixation filter before its output.
 * Turn it on only if the stream turns out to be raw/jittery.
 */

class LowPass {
  private y: number | null = null;
  filter(x: number, alpha: number): number {
    this.y = this.y === null ? x : alpha * x + (1 - alpha) * this.y;
    return this.y;
  }
  reset() {
    this.y = null;
  }
}

const alpha = (cutoffHz: number, dtS: number) => {
  const tau = 1 / (2 * Math.PI * cutoffHz);
  return 1 / (1 + tau / dtS);
};

class OneEuro1D {
  private x = new LowPass();
  private dx = new LowPass();
  private prev: number | null = null;

  constructor(
    private minCutoff: number,
    private beta: number,
    private dCutoff = 1.0,
  ) {}

  filter(value: number, dtS: number): number {
    const d = this.prev === null ? 0 : (value - this.prev) / dtS;
    this.prev = value;
    const edx = this.dx.filter(d, alpha(this.dCutoff, dtS));
    const cutoff = this.minCutoff + this.beta * Math.abs(edx);
    return this.x.filter(value, alpha(cutoff, dtS));
  }

  reset() {
    this.x.reset();
    this.dx.reset();
    this.prev = null;
  }
}

export class OneEuro2D {
  private fx: OneEuro1D;
  private fy: OneEuro1D;
  private lastT: number | null = null;

  constructor(minCutoff: number, beta: number) {
    this.fx = new OneEuro1D(minCutoff, beta);
    this.fy = new OneEuro1D(minCutoff, beta);
  }

  /** t in ms. A gap longer than 300 ms restarts the filter (no smearing across blinks). */
  filter(x: number, y: number, t: number): { x: number; y: number } {
    if (this.lastT === null || t - this.lastT > 300 || t <= this.lastT) {
      this.reset();
      this.lastT = t;
      this.fx.filter(x, 1 / 30);
      this.fy.filter(y, 1 / 30);
      return { x, y };
    }
    const dt = (t - this.lastT) / 1000;
    this.lastT = t;
    return { x: this.fx.filter(x, dt), y: this.fy.filter(y, dt) };
  }

  reset() {
    this.fx.reset();
    this.fy.reset();
    this.lastT = null;
  }
}
