const f1 = n => Math.round(n * 10) / 10;

function poly(n, R, rot, inner){ const pts = [], m = inner ? n * 2 : n; for (let i = 0; i < m; i++){ const a = rot + i * Math.PI * 2 / m, rad = inner && i % 2 ? inner : R; pts.push(`${f1(Math.cos(a) * rad)},${f1(Math.sin(a) * rad)}`); } return 'M' + pts.join('L') + 'Z'; }
export function shapePath(shape, s){
  const base = shape.replace(/O$/, '');
  switch (base){
    case 'circle': case 'ring': { const r = base === 'ring' ? s * .95 : s; return `M${-r},0a${r},${r} 0 1,0 ${2 * r},0a${r},${r} 0 1,0 ${-2 * r},0Z`; }
    case 'square': { const h = s * .88; return `M${f1(-h)},${f1(-h)}H${f1(h)}V${f1(h)}H${f1(-h)}Z`; }
    case 'sun': return poly(8, s * 1.4, -Math.PI / 2, s * .74);
    case 'star': return poly(5, s * 1.5, -Math.PI / 2, s * .72);
    case 'triangle': return poly(3, s * 1.5, -Math.PI / 2).replace(/,(-?[\d.]+)/g, (_, y) => ',' + f1(+y + s * .25));
    case 'triangleDown': return poly(3, s * 1.5, Math.PI / 2).replace(/,(-?[\d.]+)/g, (_, y) => ',' + f1(+y - s * .25));
    case 'diamond': return poly(4, s * 1.28, -Math.PI / 2);
    case 'hexagon': return poly(6, s * 1.1, 0);
    case 'hourglass': { const x = s * 1.05, y = s * 1.2, n = s * .22; return `M${f1(-x)},${f1(-y)}H${f1(x)}L${f1(n)},0L${f1(x)},${f1(y)}H${f1(-x)}L${f1(-n)},0Z`; }
    case 'dome': { const r = s * 1.25, y = f1(s * .62); return `M${f1(-r)},${y}a${f1(r)},${f1(r)} 0 0 1 ${f1(2 * r)},0Z`; }
    case 'dash': { const x = s * 1.25, y = s * .42; return `M${f1(-x)},${f1(-y)}H${f1(x)}V${f1(y)}H${f1(-x)}Z`; }
    case 'cross': case 'plus': {
      const a = s * 1.25, t = s * .5, P = [[-t,-a],[t,-a],[t,-t],[a,-t],[a,t],[t,t],[t,a],[-t,a],[-t,t],[-a,t],[-a,-t],[-t,-t]];
      const rot = base === 'cross' ? Math.PI / 4 : 0, c = Math.cos(rot), si = Math.sin(rot);
      return 'M' + P.map(([x, y]) => `${f1(x * c - y * si)},${f1(x * si + y * c)}`).join('L') + 'Z';
    }
  }
  return shapePath('circle', s);
}
export const isOutline = shape => shape === 'ring' || shape.endsWith('O');
