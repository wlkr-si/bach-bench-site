import { light } from './light.mjs';
import type { Timeline } from './vault';

export const restingBars = [26, 58, 88, 64, 96, 46, 74, 34].map((height) => height / 96);
const count = restingBars.length;
const steps = 120;
const loudnessRange = 34;

const clamp = (value: number, low: number, high: number) => Math.min(high, Math.max(low, value));

export function barLevels({ notes, env }: Pick<Timeline, 'notes' | 'env'>) {
  const pitches = notes.map(([, pitch]) => pitch).sort((a, b) => a - b);
  const cuts = Array.from({ length: count - 1 }, (_, cut) => pitches[Math.floor(((cut + 1) * pitches.length) / count)] ?? 0);
  const held = new Set(notes.map(([step, pitch]) => `${step}:${pitch}`));
  const columns = Array.from({ length: steps + 1 }, () => new Float32Array(count));
  for (const [step, pitch] of notes) {
    const column = columns[step];
    if (!column) continue;
    const band = cuts.filter((cut) => pitch >= cut).length;
    const level = held.has(`${step - 1}:${pitch}`) ? columns[step - 1][band] * 0.82 : 1;
    column[band] = Math.max(column[band], level);
  }
  const peak = Math.max(...env);
  return (seconds: number) => {
    const column = columns[clamp(Math.floor(seconds * 8), 0, steps - 1)];
    const volume = env[clamp(Math.floor((seconds / 15) * env.length), 0, env.length - 1)] ?? peak;
    const loud = clamp((volume - peak + loudnessRange) / loudnessRange, 0, 1);
    return Array.from(column, (level, band) => {
      const beside = Math.max(column[band - 1] ?? 0, column[band + 1] ?? 0);
      return 0.14 + 0.86 * Math.max(level, beside * 0.42) * (0.4 + 0.6 * loud);
    });
  };
}

export function canDrawGlass() {
  const context = document.createElement('canvas').getContext('webgl2');
  return Boolean(context?.getExtension('EXT_color_buffer_float'));
}

export function createGlassBars(canvas: HTMLCanvasElement) {
  const darkPage = matchMedia('(prefers-color-scheme: dark)');
  let scene: ReturnType<typeof build> | undefined;

  function build() {
    const width = canvas.clientWidth;
    const height = canvas.clientHeight;
    const scale = Math.min(2, devicePixelRatio || 1);
    const w = Math.round(width * scale);
    const h = Math.round(height * scale);
    const step = Math.min(width * 0.112, 98);
    return {
      width, scale, w, h, step,
      radius: step * 0.29,
      field: new Float32Array(w * h),
      wall: light.page(w, h, null, darkPage.matches ? '#010101' : '#ffffff'),
    };
  }

  function draw(heights: ArrayLike<number>, sun: number[], moving: boolean) {
    if (!canvas.clientWidth) return;
    scene ??= build();
    const { width, scale, w, h, step, radius, field, wall } = scene;
    const r = radius * scale;
    const bevel = r * 1.24;
    const middle = h * 0.47;
    field.fill(0);
    for (let bar = 0; bar < count; bar++) {
      const centre = (width / 2 + (bar - (count - 1) / 2) * step - step * 0.08) * scale;
      const half = Math.max(r * 1.5, h * 0.43 * heights[bar]);
      const bottom = Math.min(h - 2, Math.ceil(middle + half));
      for (let y = Math.max(1, Math.floor(middle - half)); y <= bottom; y++) {
        const along = Math.abs((y - middle) / half);
        const wide = r * (1 - along ** 2.3);
        const lean = 1 / Math.hypot(1, (2.3 * r * along ** 1.3) / half);
        const row = (h - 1 - y) * w;
        const right = Math.min(w - 2, Math.floor(centre + wide));
        for (let x = Math.max(1, Math.ceil(centre - wide)); x <= right; x++) {
          const edge = Math.min(1, ((wide - Math.abs(x - centre)) * lean) / bevel);
          field[row + x] = bevel * Math.sqrt(1 - (1 - edge) * (1 - edge));
        }
      }
    }
    const night = darkPage.matches;
    light(canvas, {
      scale, sun, night, wall,
      height: field,
      back: 0,
      gap: radius * 0.72,
      fan: 0.38,
      disp: 0.12,
      soft: 0.8,
      glow: 0.8,
      density: moving ? 1.5 : 0.8,
      strength: night ? 0.6 : 0.85,
      stain: night ? [0.002, 0.001, 0.0005] : [0.25 / radius, 0.1 / radius, 0.085 / radius],
    });
  }

  function refresh(redraw: () => void) {
    const renew = () => {
      scene = undefined;
      redraw();
    };
    darkPage.addEventListener('change', renew);
    let width = canvas.clientWidth;
    let height = canvas.clientHeight;
    new ResizeObserver(() => {
      if (canvas.clientWidth === width && canvas.clientHeight === height) return;
      width = canvas.clientWidth;
      height = canvas.clientHeight;
      renew();
    }).observe(canvas);
  }

  return { draw, refresh };
}
