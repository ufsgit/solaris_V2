import { Injectable, computed, signal } from '@angular/core';

export type AppTheme = 'light' | 'dark';

const THEME_STORAGE_KEY = 'solaris_theme';
const TRANSITION_DURATION_MS = 1500;

@Injectable({ providedIn: 'root' })
export class ThemeService {
  readonly theme = signal<AppTheme>(this.resolveInitialTheme());
  readonly isDark = computed(() => this.theme() === 'dark');

  private rafId: number | null = null;

  constructor() {
    this.applyTheme(this.theme());
  }

  toggle(originX?: number, originY?: number): void {
    const next: AppTheme = this.theme() === 'dark' ? 'light' : 'dark';
    const doc = document;
    const root = doc.documentElement;

    const vw = window.innerWidth || 1280;
    const vh = window.innerHeight || 720;
    const x = originX ?? vw - 48;
    const y = originY ?? 32;

    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const startViewTransition = (doc as Document & {
      startViewTransition?: (cb: () => void) => {
        ready: Promise<void>;
        finished: Promise<void>;
      };
    }).startViewTransition?.bind(doc);

    if (reducedMotion || !startViewTransition) {
      if (!reducedMotion) {
        root.classList.add('theme-fade-fallback');
        setTimeout(() => root.classList.remove('theme-fade-fallback'), 260);
      }
      this.setTheme(next);
      return;
    }

    // Precompute low-res organic FBM noise field for fast 60fps mask generation
    const maskW = 320;
    const maskH = Math.max(140, Math.round(maskW * (vh / vw)));
    const ox = (x / vw) * maskW;
    const oy = (y / vh) * maskH;
    const maxR = Math.hypot(Math.max(ox, maskW - ox), Math.max(oy, maskH - oy));

    const { distField, noiseField } = this.buildInkFields(maskW, maskH, ox, oy);
    const canvas = document.createElement('canvas');
    canvas.width = maskW;
    canvas.height = maskH;
    const ctx = canvas.getContext('2d');
    const imgData = ctx ? ctx.createImageData(maskW, maskH) : null;

    // Start fully masked (radius 0) so the first frame doesn't flash
    if (ctx && imgData) {
      root.style.setProperty('--ink-mask', `url("${canvas.toDataURL('image/png')}")`);
    }

    root.classList.add('theme-transitioning');
    const transition = startViewTransition(() => {
      this.setTheme(next);
    });

    transition.ready
      .then(() => {
        if (!ctx || !imgData) return;
        this.animateInkCanvas(ctx, imgData, canvas, distField, noiseField, maxR);
      })
      .catch(() => {});

    transition.finished.finally(() => {
      if (this.rafId !== null) {
        cancelAnimationFrame(this.rafId);
        this.rafId = null;
      }
      root.style.removeProperty('--ink-mask');
      root.classList.remove('theme-transitioning');
    });
  }

  private setTheme(next: AppTheme): void {
    this.theme.set(next);
    this.applyTheme(next);
    try {
      localStorage.setItem(THEME_STORAGE_KEY, next);
    } catch {
      // Ignore storage errors
    }
  }

  private applyTheme(theme: AppTheme): void {
    document.documentElement.setAttribute('data-theme', theme);
  }

  private resolveInitialTheme(): AppTheme {
    try {
      const stored = localStorage.getItem(THEME_STORAGE_KEY);
      if (stored === 'light' || stored === 'dark') {
        return stored;
      }
    } catch {
      // Ignore storage errors
    }

    if (
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-color-scheme: dark)').matches
    ) {
      return 'dark';
    }
    return 'light';
  }

  private animateInkCanvas(
    ctx: CanvasRenderingContext2D,
    imgData: ImageData,
    canvas: HTMLCanvasElement,
    distField: Float32Array,
    noiseField: Float32Array,
    maxR: number
  ): void {
    if (this.rafId !== null) {
      cancelAnimationFrame(this.rafId);
    }

    const root = document.documentElement;
    const pixels = imgData.data;
    const len = distField.length;
    const startTime = performance.now();

    const step = (now: number) => {
      const elapsed = now - startTime;
      const t = Math.min(1, elapsed / TRANSITION_DURATION_MS);
      const eased = this.cubicBezierEase(t, 0.65, 0.05, 0.36, 1);

      // Expand radius slightly beyond maxR so all tendrils & splatters clear the corner
      const radius = eased * (maxR * 1.45);
      // Taper noise amplitude at start and end for clean entry & full coverage
      const envelope = Math.sin(Math.min(1, t * 1.04) * Math.PI);
      const noiseAmp = maxR * (0.26 + 0.16 * envelope);

      for (let i = 0; i < len; i++) {
        const threshold = distField[i] - noiseField[i] * noiseAmp;
        const diff = radius - threshold;
        const p = i * 4;
        if (diff >= 1.5) {
          pixels[p] = 255;
          pixels[p + 1] = 255;
          pixels[p + 2] = 255;
          pixels[p + 3] = 255;
        } else if (diff <= -1.5) {
          pixels[p + 3] = 0;
        } else {
          const alpha = Math.round(((diff + 1.5) / 3) * 255);
          pixels[p] = 255;
          pixels[p + 1] = 255;
          pixels[p + 2] = 255;
          pixels[p + 3] = alpha;
        }
      }

      ctx.putImageData(imgData, 0, 0);
      root.style.setProperty('--ink-mask', `url("${canvas.toDataURL('image/png')}")`);

      if (t < 1) {
        this.rafId = requestAnimationFrame(step);
      } else {
        this.rafId = null;
      }
    };

    this.rafId = requestAnimationFrame(step);
  }

  private buildInkFields(
    w: number,
    h: number,
    ox: number,
    oy: number
  ): { distField: Float32Array; noiseField: Float32Array } {
    const total = w * h;
    const distField = new Float32Array(total);
    const noiseField = new Float32Array(total);
    const seed = Math.random() * 1000;

    for (let y = 0; y < h; y++) {
      for (let x = 0; x < w; x++) {
        const idx = y * w + x;
        const dx = x - ox;
        const dy = y - oy;
        const dist = Math.hypot(dx, dy);
        const angle = Math.atan2(dy, dx);

        // 4-octave FBM noise for organic ragged edge, wispy tendrils & detached droplets
        const n1 = this.valueNoise2D(x * 0.024 + seed, y * 0.024 + seed);
        const n2 = this.valueNoise2D(x * 0.055 + seed * 1.7, y * 0.055 + seed * 1.7);
        const n3 = this.valueNoise2D(x * 0.12 + seed * 2.3, y * 0.12 + seed * 2.3);
        const n4 = this.valueNoise2D(x * 0.24 + seed * 3.1, y * 0.24 + seed * 3.1);

        const fbm = n1 * 0.52 + n2 * 0.26 + n3 * 0.14 + n4 * 0.08;
        // Directional tendrils radiating from origin
        const tendril = Math.sin(angle * 6 + n1 * 4.5) * 0.18;

        distField[idx] = dist;
        noiseField[idx] = fbm * 2 - 1 + tendril; // centered around [-1.18, 1.18]
      }
    }

    return { distField, noiseField };
  }

  private valueNoise2D(x: number, y: number): number {
    const xi = Math.floor(x);
    const yi = Math.floor(y);
    const xf = x - xi;
    const yf = y - yi;

    const u = xf * xf * xf * (xf * (xf * 6 - 15) + 10);
    const v = yf * yf * yf * (yf * (yf * 6 - 15) + 10);

    const a = this.hash2D(xi, yi);
    const b = this.hash2D(xi + 1, yi);
    const c = this.hash2D(xi, yi + 1);
    const d = this.hash2D(xi + 1, yi + 1);

    const x1 = a + (b - a) * u;
    const x2 = c + (d - c) * u;
    return x1 + (x2 - x1) * v;
  }

  private hash2D(x: number, y: number): number {
    const n = Math.sin(x * 127.1 + y * 311.7) * 43758.5453123;
    return n - Math.floor(n);
  }

  private cubicBezierEase(
    t: number,
    x1: number,
    y1: number,
    x2: number,
    y2: number
  ): number {
    if (t <= 0) return 0;
    if (t >= 1) return 1;

    const sampleX = (u: number) =>
      3 * (1 - u) * (1 - u) * u * x1 + 3 * (1 - u) * u * u * x2 + u * u * u;
    const sampleY = (u: number) =>
      3 * (1 - u) * (1 - u) * u * y1 + 3 * (1 - u) * u * u * y2 + u * u * u;

    let lo = 0;
    let hi = 1;
    let u = t;
    for (let i = 0; i < 12; i++) {
      u = (lo + hi) / 2;
      const x = sampleX(u);
      if (Math.abs(x - t) < 1e-4) break;
      if (x < t) lo = u;
      else hi = u;
    }
    return sampleY(u);
  }
}
