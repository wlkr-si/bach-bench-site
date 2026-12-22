import type { Timeline } from './vault';

const spectrum = ['#ff5a36', '#ff9d1f', '#e8c81a', '#2fc56b', '#1fa3ff', '#4a63ff', '#a24bff'];
const steps = 120;
const beamReach = 9;
export const darkPage = matchMedia('(prefers-color-scheme: dark)');

export type Run = { from: number; to: number; level: number };

export function noteRuns(notes: Timeline['notes']): Run[] {
  if (!notes.length) return [];
  const pitches = notes.map(([, pitch]) => pitch);
  const low = Math.min(...pitches);
  const high = Math.max(...pitches);
  const key = (step: number, pitch: number) => step * 200 + pitch;
  const held = new Set(notes.map(([step, pitch]) => key(step, pitch)));
  return notes.filter(([step, pitch]) => !held.has(key(step - 1, pitch))).map(([from, pitch]) => {
    let to = from + 1;
    while (held.has(key(to, pitch))) to++;
    return { from, to, level: (high - pitch) / Math.max(1, high - low) };
  });
}

function addSpectrum(gradient: CanvasGradient) {
  spectrum.forEach((colour, index) => gradient.addColorStop(0.08 + (index / (spectrum.length - 1)) * 0.84, colour));
  return gradient;
}

function drawBeam(width: number, height: number, strength: number) {
  const beam = document.createElement('canvas');
  beam.width = Math.max(1, Math.ceil(width));
  beam.height = Math.max(1, Math.ceil(height));
  const context = beam.getContext('2d')!;
  context.fillStyle = addSpectrum(context.createLinearGradient(0, 0, beam.width, 0));
  context.fillRect(0, 0, beam.width, beam.height);
  context.globalCompositeOperation = 'destination-in';
  const across = context.createLinearGradient(0, 0, beam.width, 0);
  across.addColorStop(0, 'transparent');
  across.addColorStop(0.5, `rgb(0 0 0 / ${strength})`);
  across.addColorStop(1, 'transparent');
  context.fillStyle = across;
  context.fillRect(0, 0, beam.width, beam.height);
  const down = context.createLinearGradient(0, 0, 0, beam.height);
  down.addColorStop(0, 'transparent');
  down.addColorStop(0.35, '#000');
  down.addColorStop(0.65, '#000');
  down.addColorStop(1, 'transparent');
  context.fillStyle = down;
  context.fillRect(0, 0, beam.width, beam.height);
  return beam;
}

export function drawRoll(canvas: HTMLCanvasElement, runs: Run[], beam: number | null) {
  const scale = Math.min(2, devicePixelRatio || 1);
  const width = canvas.clientWidth;
  const height = canvas.clientHeight;
  if (!width) return;
  if (canvas.width !== Math.round(width * scale) || canvas.height !== Math.round(height * scale)) {
    canvas.width = Math.round(width * scale);
    canvas.height = Math.round(height * scale);
  }
  const context = canvas.getContext('2d')!;
  context.setTransform(scale, 0, 0, scale, 0, 0);
  context.clearRect(0, 0, width, height);
  const unit = width / steps;
  const thick = width < 480 ? 1.5 : 2;
  const drawNotes = (fill: string | CanvasGradient) => {
    context.fillStyle = fill;
    for (const { from, to, level } of runs) {
      context.fillRect(from * unit, 3 + level * (height - 6 - thick), Math.max(1.5, (to - from) * unit - 1), thick);
    }
  };
  const dark = darkPage.matches;
  drawNotes(dark ? 'rgb(247 247 247 / 50%)' : 'rgb(1 1 1 / 46%)');
  if (beam === null) return;
  const reach = Math.max(28, beamReach * unit);
  const left = beam * width - reach;
  context.save();
  context.beginPath();
  context.rect(left, 0, reach * 2, height);
  context.clip();
  context.clearRect(left, 0, reach * 2, height);
  context.drawImage(drawBeam(reach * 2, height, dark ? 0.5 : 0.3), left, 0);
  drawNotes(addSpectrum(context.createLinearGradient(left, 0, left + reach * 2, 0)));
  context.restore();
}
