export const UNREPORTED = 'Unreported';
const LAB_SLOTS = ['Anthropic','OpenAI','xAI','Cursor','Google','Meta','DeepSeek','Mistral','Alibaba','Moonshot','Zhipu','Amazon','NVIDIA','Tencent','Microsoft','Reka','MiniMax','Xiaomi','StepFun','Meituan','ByteDance'];
const SHAPES = ['sun','circle','cross','square','triangle','diamond','star','hexagon','triangleDown','plus','ring','squareO','diamondO','triangleO','hexagonO','starO','plusO','crossO','triangleDownO','hourglass','dome'];
const HUES = ['#e36b40','#337aef','#bb4cb5','#0bad87','#b88410','#8a7cf0','#e0567a','#4fa83d'];
const NEUTRAL = { slot: LAB_SLOTS.length, color: '#858585', shape: 'dash' };
const RECORDED = new Map([['0.16021', 'Moonshot'], ['Mistral AI', 'Mistral'], ['Moonshot AI', 'Moonshot']]);
const OLD_SLUGS = new Map([['mistralai', 'mistral'], ['moonshotai', 'moonshot'], ['016021', 'moonshot']]);
export const slug = s => s.toLowerCase().replace(/[^a-z0-9]+/g, '');
const LABS = new Map(LAB_SLOTS.map((name, slot) => [slug(name), {
  name, slug: slug(name), slot, color: HUES[(slot + (slot >= 8 ? 3 : 0)) % HUES.length], shape: SHAPES[slot],
}]));
export function labName(recorded){
  const name = String(recorded ?? '').trim(), renamed = RECORDED.get(name);
  if (renamed) return renamed;
  return !name || Number.isFinite(Number(name)) || slug(name) === slug(UNREPORTED) ? UNREPORTED : LABS.get(slug(name))?.name ?? name;
}
export const labSlug = linked => OLD_SLUGS.get(linked) ?? linked;
export const labIdentity = name => LABS.get(slug(name)) ?? { name, slug: slug(name), ...NEUTRAL };
