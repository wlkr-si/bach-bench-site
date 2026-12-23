import { createLight, type GlassLight, type GlassShape, type GlassSun } from '../components/wlkr/cut-glass-light';
import type { Timeline } from './vault';

export const restingSun: GlassSun = [0.55, -0.62];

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

const sharpest = 2;
const mostPixels = 3.6e6;
const turns = 5;

function sliver(centre: number, middle: number, half: number, radius: number) {
  const reach = 2 / turns / 3;
  const place = (side: number, turn: number) => {
    const along = side * ((turn / turns) * 2 - 1);
    const lean = -2.3 * Math.abs(along) ** 1.3 * Math.sign(along);
    return { x: centre + side * radius * (1 - Math.abs(along) ** 2.3), y: middle + half * along, across: radius * lean * reach, down: side * half * reach };
  };
  const at = (x: number, y: number) => `${x.toFixed(2)} ${y.toFixed(2)}`;
  let path = '';
  for (const side of [1, -1]) {
    let from = place(side, 0);
    if (!path) path = `M${at(from.x, from.y)}`;
    for (let turn = 1; turn <= turns; turn++) {
      const to = place(side, turn);
      path += `C${at(from.x + from.across, from.y + from.down)} ${at(to.x - to.across, to.y - to.down)} ${at(to.x, to.y)}`;
      from = to;
    }
  }
  return `${path}Z`;
}

export function barShape(width: number, height: number, heights: ArrayLike<number>): GlassShape {
  const step = Math.min(width * 0.112, 98);
  const radius = step * 0.29;
  const paths = Array.from({ length: count }, (_, bar) => {
    const centre = width / 2 + (bar - (count - 1) / 2) * step - step * 0.08;
    return sliver(centre, height * 0.47, Math.max(radius * 1.5, height * 0.43 * heights[bar]), radius);
  });
  return { width, height, paths };
}

export function createGlassBars(canvas: HTMLCanvasElement, { ready, failed }: { ready: () => void; failed: () => void }) {
  const darkPage = matchMedia('(prefers-color-scheme: dark)');
  const vivid = matchMedia('(color-gamut: p3)');
  const cut = new Float32Array(count);
  let light: GlassLight | null = null;
  let size = '';
  let rough = false;

  function shape(heights: ArrayLike<number>, moving: boolean) {
    const width = canvas.clientWidth;
    const height = canvas.clientHeight;
    const density = Math.min(sharpest, devicePixelRatio || 1, Math.sqrt(mostPixels / (width * height)));
    const now = `${width} ${height} ${density}`;
    if (now === size && !(rough && !moving) && cut.every((value, bar) => value === heights[bar])) return;
    size = now;
    rough = moving;
    cut.set(heights);
    light?.shape(
      barShape(width, height, heights),
      { width: Math.round(width * density), height: Math.round(height * density), scale: density, left: 0, top: 0, fade: [width * 0.12, height * 0.12, width * 0.12, height * 0.12].map((side) => side * density) as [number, number, number, number] },
      moving,
    );
  }

  function draw(heights: ArrayLike<number>, sun: GlassSun, moving: boolean) {
    if (!light || !canvas.clientWidth) return false;
    shape(heights, moving);
    if (!moving) return light.settle(sun, darkPage.matches);
    light.move(sun, darkPage.matches);
    return true;
  }

  async function start() {
    light = null;
    size = '';
    const made = await createLight(canvas, { space: vivid.matches ? 'display-p3' : 'srgb' });
    if (!made) return failed();
    light = made;
    shape(restingBars, true);
    await made.tune(restingSun);
    ready();
  }

  function refresh(redraw: () => void) {
    darkPage.addEventListener('change', () => {
      light?.rest();
      redraw();
    });
    new ResizeObserver(redraw).observe(canvas);
  }

  canvas.addEventListener('webglcontextlost', (event) => {
    event.preventDefault();
    light = null;
    failed();
  });
  canvas.addEventListener('webglcontextrestored', () => void start());
  void start();
  return { draw, refresh, get ready() { return Boolean(light); } };
}
