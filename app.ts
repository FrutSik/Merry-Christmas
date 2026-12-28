export {};
const $ = <E extends Element = HTMLElement>(s: string): E => document.querySelector<E>(s)!;
const all = <E extends Element = HTMLElement>(s: string): E[] => Array.from(document.querySelectorAll<E>(s));
const R = Math.random;
type Ctx = CanvasRenderingContext2D;

const pages = all('section'), tabs = all<HTMLButtonElement>('nav button');
const veil = $('#veil');
let moving = false;
function go(i: number, from?: HTMLElement): void {
  if (moving) return; moving = true;
  const r = from?.getBoundingClientRect();
  veil.style.setProperty('--x', r ? `${r.left + r.width / 2}px` : '50%');
  veil.style.setProperty('--y', r ? `${r.top + r.height / 2}px` : '90%');
  veil.innerHTML = `<b>${['🌙', '🎄', '✨', '💌'][i]}</b>`;
  veil.className = 'in';
  setTimeout(() => { pages[i].scrollIntoView({ behavior: 'instant' }); veil.className = ''; }, 650);
  setTimeout(() => { moving = false; }, 1200);
}
tabs.forEach((t, i) => { t.onclick = () => go(i, t); });
$<HTMLButtonElement>('.hint').onclick = () => go(1);
let heroOn = true;
const io = new IntersectionObserver(list => list.forEach(e => {
  const i = pages.indexOf(e.target as HTMLElement);
  if (!i) heroOn = e.intersectionRatio > 0.1;
  if (e.intersectionRatio < 0.55) return;
  e.target.classList.add('on');
  tabs.forEach((b, k) => k === i ? b.setAttribute('aria-current', 'page') : b.removeAttribute('aria-current'));
}), { root: $('main'), threshold: [0, 0.1, 0.55] });
pages.forEach(p => io.observe(p));

function setup(c: HTMLCanvasElement, w: number, h: number): Ctx {
  const d = Math.min(devicePixelRatio || 1, 1.5), g = c.getContext('2d')!;
  c.width = w * d; c.height = h * d; g.setTransform(d, 0, 0, d, 0, 0); return g;
}
const fx = $<HTMLCanvasElement>('#c');
let x: Ctx, W = 0, H = 0;
function size(): void { W = innerWidth; H = innerHeight; x = setup(fx, W, H); fx.width = W; fx.height = H; x.setTransform(1, 0, 0, 1, 0, 0); }
size(); addEventListener('resize', size);

// снег и салют
interface Spark { x: number; y: number; vx: number; vy: number; t: number; col: string; }
let sparks: Spark[] = [], last = 0;
const flakes = Array.from({ length: 40 }, () => ({ x: R() * W, y: R() * H, r: 1 + R() * 1.8 }));
function salute(k: number): void {
  for (let j = 0; j < k; j++) setTimeout(() => {
    const px = W * (0.15 + R() * 0.7), py = H * (0.12 + R() * 0.4), col = ['#ffd27a', '#ff5c8a', '#7fd4ff', '#d7a6ff'][j % 4];
    for (let i = 0; i < 50; i++) { const a = i / 50 * 6.283, v = i % 2 ? 90 : 160; sparks.push({ x: px, y: py, vx: Math.cos(a) * v, vy: Math.sin(a) * v, t: 1.4, col }); }
    sparks = sparks.slice(-400);
  }, j * 300);
}
function draw(now: number): void {
  const dt = Math.min((now - last) / 1000, 0.05); last = now;
  x.clearRect(0, 0, W, H); x.globalAlpha = 0.7; x.fillStyle = '#fff'; x.beginPath();
  for (const s of flakes) { s.y += (14 + s.r * 12) * dt; if (s.y > H) { s.y = -5; s.x = R() * W; } x.moveTo(s.x + s.r, s.y); x.arc(s.x, s.y, s.r, 0, 6.283); }
  x.fill();
  for (const s of sparks) { s.t -= dt; s.vx *= 0.97; s.vy = s.vy * 0.97 + 90 * dt; s.x += s.vx * dt; s.y += s.vy * dt; x.globalAlpha = Math.max(0, Math.min(1, s.t)); x.fillStyle = s.col; x.fillRect(s.x - 2, s.y - 2, 4, 4); }
  sparks = sparks.filter(s => s.t > 0);
  requestAnimationFrame(draw);
}
requestAnimationFrame(draw);

// живые искры: складываются в слова
const magic = $<HTMLCanvasElement>('#magic'), m = magic.getContext('2d')!;
interface Dot { x: number; y: number; vx: number; vy: number; tx: number; ty: number; col: string; }
const dots: Dot[] = Array.from({ length: 900 }, (_, i) =>
  ({ x: R() * 360, y: R() * 440, vx: 0, vy: 0, tx: 180, ty: 220, col: ['#ffd27a', '#ff5c8a', '#7fd4ff', '#fff6ee'][i % 4] }));
const words = ['СЧАСТЬЯ', 'УДАЧКИ', 'ЗДОРОВЬЯ', 'ЛЮБВИ', '♥'];
let word = 0;
function form(text: string): void {
  const o = document.createElement('canvas'); o.width = 360; o.height = 440;
  const g = o.getContext('2d', { willReadFrequently: true })!;
  const big = text === '♥' ? 340 : 120;
  g.font = `900 ${big}px sans-serif`;
  const px = Math.min(big, big * 330 / g.measureText(text).width);
  g.font = `900 ${px}px sans-serif`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(text, 180, 220);
  const data = g.getImageData(0, 0, 360, 440).data, spots: [number, number][] = [];
  for (let y = 0; y < 440; y += 4) for (let x = 0; x < 360; x += 4) if (data[(y * 360 + x) * 4 + 3] > 128) spots.push([x, y]);
  if (!spots.length) return;
  dots.forEach((d, i) => { [d.tx, d.ty] = spots[Math.floor(i * spots.length / dots.length)]; d.vx += (R() - 0.5) * 16; d.vy += (R() - 0.5) * 16; });
}
let finger: [number, number] | null = null, moved = 0, seen = false;
const where = (e: PointerEvent): [number, number] => {
  const r = magic.getBoundingClientRect();
  return [(e.clientX - r.left) * 360 / r.width, (e.clientY - r.top) * 440 / r.height];
};
magic.onpointerdown = e => { magic.setPointerCapture(e.pointerId); finger = where(e); moved = 0; };
magic.onpointermove = e => { if (!finger) return; const p = where(e); moved += Math.hypot(p[0] - finger[0], p[1] - finger[1]); finger = p; };
magic.onpointerup = () => { if (moved < 12) {
    form(words[++word % words.length]);
    const tap = $('#tap');
    tap.textContent = 'Нажми ещё раз 👆';
    if (words[word % words.length] === '♥') tap.classList.add('gone');
  } finger = null; };
magic.onpointercancel = () => { finger = null; };
new IntersectionObserver(e => { seen = e[0].isIntersecting; }, { threshold: 0.05 }).observe(magic);
function spark(): void {
  requestAnimationFrame(spark);
  if (!seen) return;
  m.clearRect(0, 0, 360, 440);
  for (const d of dots) {
    d.vx = (d.vx + (d.tx - d.x) * 0.012) * 0.88; d.vy = (d.vy + (d.ty - d.y) * 0.012) * 0.88;
    if (finger) {
      const dx = d.x - finger[0], dy = d.y - finger[1], q = dx * dx + dy * dy;
      if (q < 4900) { const k = 90 / (q + 40); d.vx += dx * k; d.vy += dy * k; }
    }
    d.x += d.vx; d.y += d.vy; m.fillStyle = d.col; m.fillRect(d.x - 1.5, d.y - 1.5, 3, 3);
  }
}
form(words[0]); spark();

$<HTMLButtonElement>('#env').onclick = () => { $('#env').classList.add('open'); $('#env').parentElement!.classList.add('read'); salute(5); };

// свой фон для каждой странички
const times = <T>(n: number, make: (i: number) => T): T[] => Array.from({ length: n }, (_, i) => make(i));
const svg = (body: string): string => `<svg class="scene" viewBox="0 0 400 700" preserveAspectRatio="xMidYMid slice" aria-hidden="true">${body}</svg>`;
const grad = (id: string, ...c: string[]): string => `<linearGradient id="${id}" x1="0" y1="0" x2="0" y2="1">${c.map((v, i) => `<stop offset="${i / (c.length - 1)}" stop-color="${v}"/>`).join('')}</linearGradient>`;

let current = 0;
new MutationObserver(() => { current = tabs.findIndex(t => t.hasAttribute('aria-current')); })
  .observe($('nav'), { subtree: true, attributes: true });
addEventListener('resize', () => pages[current].scrollIntoView({ behavior: 'instant' }));