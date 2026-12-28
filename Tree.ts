import type * as T from 'three';
declare const THREE: typeof T;

const el = <E extends HTMLElement>(id: string): E => document.getElementById(id) as E;
const canvas = el<HTMLCanvasElement>('room'), open = el<HTMLButtonElement>('open'),
  card = el('card'), wish = el('wish'), next = el<HTMLButtonElement>('next');
const R = Math.random, V = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);

const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true });
renderer.setPixelRatio(Math.min(devicePixelRatio, 1.5));
renderer.outputEncoding = THREE.sRGBEncoding;
const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(40, 1, 0.1, 50);

function texture(w: number, h: number, draw: (g: CanvasRenderingContext2D) => void): T.CanvasTexture {
  const c = document.createElement('canvas'); c.width = w; c.height = h;
  draw(c.getContext('2d')!);
  const t = new THREE.CanvasTexture(c); t.encoding = THREE.sRGBEncoding; return t;
}
const env = texture(256, 128, g => {
  g.fillStyle = '#2a1c30'; g.fillRect(0, 0, 256, 128);
  for (let i = 0; i < 40; i++) { g.fillStyle = i % 3 ? '#ffcf8a' : '#bcd4ff'; g.beginPath(); g.arc(R() * 256, R() * 90, 1 + R() * 5, 0, 7); g.fill(); }
});
env.mapping = THREE.EquirectangularReflectionMapping;
scene.environment = env;

scene.add(new THREE.HemisphereLight(0xbcd0ff, 0x3a2418, 0.7));
const sun = new THREE.DirectionalLight(0xffe2bd, 0.9); sun.position.set(3, 5, 4); scene.add(sun);
const warm = new THREE.PointLight(0xff9d45, 0.8, 6); warm.position.set(0, 1.4, 1.6); scene.add(warm);

const mat = (color: number, roughness = 0.6, metalness = 0, map: T.Texture | null = null) =>
  new THREE.MeshStandardMaterial({ color, roughness, metalness, map });
function mesh(geo: T.BufferGeometry, m: T.Material, x = 0, y = 0, z = 0, parent: T.Object3D = scene): T.Mesh {
  const o = new THREE.Mesh(geo, m); o.position.set(x, y, z); parent.add(o); return o;
}

mesh(new THREE.CylinderGeometry(0.13, 0.17, 0.7, 12), mat(0x4a2d1c, 0.9), 0, 0.35, 0);

// хвоя: тысячи веточек одним вызовом отрисовки
const radius = (y: number) => 1.15 * (1 - (y - 0.45) / 2.65);
const N = 4200;
const needles = new THREE.InstancedMesh(new THREE.ConeGeometry(0.035, 0.27, 4), mat(0xffffff, 0.85), N);
const dummy = new THREE.Object3D(), col = new THREE.Color(), up = V(0, 1, 0);
for (let i = 0; i < N; i++) {
  const y = 0.45 + (1 - Math.sqrt(R())) * 2.55, a = R() * 6.283;
  const tier = 0.82 + 0.25 * (1 - ((y * 3.2) % 1));
  const r = radius(y) * tier * (0.45 + 0.55 * Math.sqrt(R()));
  dummy.position.set(Math.cos(a) * r, y, Math.sin(a) * r);
  dummy.quaternion.setFromUnitVectors(up, V(Math.cos(a), -0.15 + R() * 0.7, Math.sin(a)).normalize());
  dummy.updateMatrix(); needles.setMatrixAt(i, dummy.matrix);
  needles.setColorAt(i, col.setHSL(0.38 + R() * 0.04, 0.55, 0.025 + R() * 0.07));
}
scene.add(needles);

const dot = texture(64, 64, g => {
  const gr = g.createRadialGradient(32, 32, 0, 32, 32, 32);
  gr.addColorStop(0, '#fff'); gr.addColorStop(0.25, '#ffd98a'); gr.addColorStop(1, 'rgba(255,170,60,0)');
  g.fillStyle = gr; g.fillRect(0, 0, 64, 64);
});
function points(list: T.Vector3[], size: number): T.Points {
  const p = new THREE.Points(new THREE.BufferGeometry().setFromPoints(list),
    new THREE.PointsMaterial({ map: dot, size, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending }));
  scene.add(p); return p;
}
const spiral = Array.from({ length: 130 }, (_, i) => {
  const k = i / 130, y = 0.55 + k * 2.3, a = k * 38;
  return V(Math.cos(a) * radius(y) * 1.08, y, Math.sin(a) * radius(y) * 1.08);
});
const lights = points(spiral, 0.14);
const ball = new THREE.SphereGeometry(0.075, 20, 14);
const colors = [0xd8202f, 0xf2b84b, 0xe8eef7, 0x2a66c8];
for (let i = 0; i < 46; i++) {
  const y = 0.6 + (i / 46) * 2.1, a = i * 2.4;
  mesh(ball, mat(colors[i % 4], 0.18, 0.85), Math.cos(a) * radius(y), y, Math.sin(a) * radius(y));
}
const starShape = new THREE.Shape();
for (let i = 0; i < 10; i++) {
  const a = i * 0.6283 + Math.PI / 2, r = i % 2 ? 0.08 : 0.19;
  starShape[i ? 'lineTo' : 'moveTo'](Math.cos(a) * r, Math.sin(a) * r);
}
const gold = mat(0xffd066, 0.25, 0.8); gold.emissive.set(0x8a5a00);
mesh(new THREE.ExtrudeGeometry(starShape, { depth: 0.05, bevelSize: 0.015, bevelThickness: 0.015 }), gold, 0, 3.08, 0);

// вся ёлка стоит слева, возле окна и камина
const tree = new THREE.Group();
scene.children.filter(o => !(o instanceof THREE.Light)).forEach(o => tree.add(o));
tree.position.set(-0.85, 0, -0.2); tree.scale.setScalar(0.72); scene.add(tree);

// мягкие тени, чтобы ёлка и подарки стояли на полу
const shade = texture(64, 64, g => {
  const q = g.createRadialGradient(32, 32, 4, 32, 32, 32);
  q.addColorStop(0, 'rgba(0,0,0,.65)'); q.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = q; g.fillRect(0, 0, 64, 64);
});
function shadow(x: number, z: number, size: number): void {
  const o = mesh(new THREE.PlaneGeometry(size, size), new THREE.MeshBasicMaterial({ map: shade, transparent: true, depthWrite: false }), x, 0.005, z);
  o.rotation.x = -Math.PI / 2;
}
shadow(-0.85, -0.2, 1.9);

// ---- настоящая 3D-комната ----
type G2 = CanvasRenderingContext2D;
const box = (w: number, hh: number, d: number, m: T.Material, x: number, y: number, z: number): T.Mesh => mesh(new THREE.BoxGeometry(w, hh, d), m, x, y, z);
const fill = (g: G2, c: string, x: number, y: number, w: number, hh: number): void => { g.fillStyle = c; g.fillRect(x, y, w, hh); };
const specks = (g: G2, w: number, hh: number, n: number): void => { for (let i = 0; i < n; i++) fill(g, R() < 0.5 ? '#ffffff12' : '#00000033', R() * w, R() * hh, 2, 2); };
const WALL = -1.1;
const paper = texture(512, 512, g => {
  fill(g, '#123a34', 0, 0, 512, 512); specks(g, 512, 512, 6000);
  g.strokeStyle = 'rgba(226,190,112,.5)'; g.lineWidth = 2;
  for (let row = 0; row < 9; row++) for (let c = 0; c < 9; c++) {
    const x = c * 64 + (row % 2) * 32, y = row * 64, r = (row + c) % 2 ? 13 : 7;
    for (let k = 0; k < 6; k++) { g.beginPath(); g.moveTo(x, y); g.lineTo(x + Math.cos(k * 1.047) * r, y + Math.sin(k * 1.047) * r); g.stroke(); }
  }
});
mesh(new THREE.PlaneGeometry(8, 7), mat(0xffffff, 0.95, 0, paper), 0, 3.5, WALL);
const planks = texture(512, 512, g => {
  for (let x = 0; x < 512; x += 64) {
    fill(g, `hsl(22 48% ${17 + R() * 9}%)`, x, 0, 64, 512); fill(g, '#140904', x, 0, 3, 512); fill(g, '#140904', x, R() * 500, 64, 3);
    for (let i = 0; i < 14; i++) fill(g, '#00000030', x + 4 + R() * 56, 0, 1, 512);
  }
  specks(g, 512, 512, 5000);
});
mesh(new THREE.PlaneGeometry(8, 8), mat(0xffffff, 0.7, 0, planks), 0, 0, WALL + 4).rotation.x = -Math.PI / 2;
box(8, 0.16, 0.05, mat(0x2b150b, 0.5), 0, 0.08, WALL + 0.025);

// окно
const night = texture(256, 320, g => {
  const q = g.createLinearGradient(0, 0, 0, 320); q.addColorStop(0, '#0a1535'); q.addColorStop(1, '#3a5a8c'); g.fillStyle = q; g.fillRect(0, 0, 256, 320);
  for (let i = 0; i < 120; i++) fill(g, '#fff', R() * 256, R() * 270, 2 + R() * 2, 2 + R() * 2);
  g.fillStyle = '#d5e2f7'; g.beginPath(); g.moveTo(0, 270); g.quadraticCurveTo(70, 220, 140, 265); g.quadraticCurveTo(200, 240, 256, 250); g.lineTo(256, 320); g.lineTo(0, 320); g.fill();
});
mesh(new THREE.PlaneGeometry(0.9, 1.15), new THREE.MeshBasicMaterial({ map: night }), -0.85, 3.1, WALL + 0.01);
const wood = mat(0x6b4126, 0.45);
for (const [w, hh, x, y] of [[1.04, 0.08, -0.85, 3.71], [1.14, 0.1, -0.85, 2.49], [0.08, 1.2, -1.33, 3.1], [0.08, 1.2, -0.37, 3.1], [0.04, 1.15, -0.85, 3.1], [0.9, 0.04, -0.85, 3.1]]) box(w, hh, 0.09, wood, x, y, WALL + 0.05);
const velvet = mat(0x7c1421, 0.85);
for (const s of [-1, 1]) for (let i = 0; i < 4; i++)
  mesh(new THREE.CylinderGeometry(0.045, 0.07, 1.45, 12), velvet, -0.85 + s * (0.54 + i * 0.07), 3.05, WALL + 0.1);

// камин
const firstPart = scene.children.length;
const bricks = texture(256, 256, g => {
  fill(g, '#8d8174', 0, 0, 256, 256);
  for (let row = 0; row < 6; row++) for (let x = -(row % 2) * 40; x < 256; x += 80) {
    const y = row * 43 + 3, l = 68 + R() * 12;
    const q = g.createLinearGradient(x, y, x + 20, y + 40); q.addColorStop(0, `hsl(36 28% ${l + 9}%)`); q.addColorStop(1, `hsl(30 20% ${l - 13}%)`);
    g.fillStyle = q; g.beginPath(); g.moveTo(x + 13, y);
    g.arcTo(x + 76, y, x + 76, y + 37, 11); g.arcTo(x + 76, y + 37, x + 3, y + 37, 11); g.arcTo(x + 3, y + 37, x + 3, y, 11); g.arcTo(x + 3, y, x + 76, y, 11); g.fill();
  }
  specks(g, 256, 256, 2600);
});
const brick = mat(0xffffff, 0.9, 0, bricks), stone = mat(0x6d645e, 0.8), dark = mat(0x0a0504, 1);
for (const x of [0.52, 1.48]) box(0.32, 1.5, 0.42, brick, x, 0.75, WALL + 0.21);
box(0.66, 0.55, 0.42, brick, 1, 1.22, WALL + 0.21);
box(0.66, 0.96, 0.02, dark, 1, 0.48, WALL + 0.03);
box(1.4, 0.1, 0.72, stone, 1, 0.05, WALL + 0.36);
box(1.46, 0.13, 0.56, wood, 1, 1.56, WALL + 0.27);
for (const s of [-1, 1]) mesh(new THREE.CylinderGeometry(0.06, 0.06, 0.5, 10), mat(0x3a1f10, 0.9), 1, 0.17 + s * 0.02, WALL + 0.34).rotation.set(0, s * 0.35, Math.PI / 2);
const tongue = texture(64, 128, g => {
  const q = g.createRadialGradient(32, 100, 2, 32, 80, 60); q.addColorStop(0, '#fff6b0'); q.addColorStop(0.35, '#ffae2b'); q.addColorStop(1, 'rgba(255,60,0,0)');
  g.fillStyle = q; g.beginPath(); g.moveTo(32, 2); g.bezierCurveTo(28, 45, 2, 70, 10, 102); g.bezierCurveTo(18, 128, 50, 128, 56, 100); g.bezierCurveTo(62, 68, 38, 48, 32, 2); g.fill();
});
const flames = [-0.14, 0, 0.14, -0.06, 0.08].map((dx, i) => {
  const f = mesh(new THREE.PlaneGeometry(0.26, i % 2 ? 0.66 : 0.48), new THREE.MeshBasicMaterial({ map: tongue, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending }), 1 + dx, 0.42, WALL + 0.3 + i * 0.012);
  return f;
});
const hearth = new THREE.PointLight(0xff7a22, 1.4, 3.5); hearth.position.set(1, 0.55, WALL + 0.75); scene.add(hearth);
for (const [x, hh] of [[0.45, 0.3], [0.62, 0.2], [1.55, 0.26]]) {
  mesh(new THREE.CylinderGeometry(0.045, 0.045, hh, 12), mat(0xeadcc0, 0.6), x, 1.63 + hh / 2, WALL + 0.32);
  const glow = new THREE.Sprite(new THREE.SpriteMaterial({ map: dot, depthWrite: false, blending: THREE.AdditiveBlending }));
  glow.position.set(x, 1.67 + hh, WALL + 0.33); glow.scale.setScalar(0.2); scene.add(glow);
}
// носки
function sock(color: string, x: number): void {
  const art = texture(128, 192, g => {
    const p = new Path2D('M26 28H84V108Q86 128 108 136Q128 150 112 170Q94 188 58 170Q26 156 26 118Z');
    g.fillStyle = color; g.fill(p); g.save(); g.clip(p);
    for (let y = 30; y < 190; y += 7) for (let px = 20; px < 128; px += 7) fill(g, '#00000030', px + (y % 14 ? 3 : 0), y, 3, 3);
    fill(g, '#f3e6cf', 0, 66, 128, 9); fill(g, '#f3e6cf', 0, 83, 128, 4); g.restore();
    for (let i = 0; i < 260; i++) { g.fillStyle = R() < 0.5 ? '#fff' : '#e6dccd'; g.beginPath(); g.arc(20 + R() * 70, 16 + R() * 24, 5, 0, 7); g.fill(); }
  });
  mesh(new THREE.PlaneGeometry(0.34, 0.51), new THREE.MeshStandardMaterial({ map: art, transparent: true, roughness: 1 }), x, 1.29, WALL + 0.56);
}
sock('#a3172a', 0.55); sock('#1f5c43', 1.45);
// щелкунчик на полке
const red = mat(0xb3152c, 0.35, 0.2), gold2 = mat(0xf2c14e, 0.3, 0.8), skin = mat(0xf0c19a, 0.7), ink = mat(0x14141c, 0.4);
for (const s of [-1, 1]) box(0.045, 0.14, 0.05, ink, 1 + s * 0.035, 1.695, WALL + 0.34);
box(0.14, 0.15, 0.09, red, 1, 1.84, WALL + 0.34); box(0.145, 0.025, 0.095, gold2, 1, 1.78, WALL + 0.34);
mesh(new THREE.SphereGeometry(0.058, 16, 12), skin, 1, 1.96, WALL + 0.34); box(0.085, 0.06, 0.03, mat(0xffffff, 0.6), 1, 1.925, WALL + 0.39);
mesh(new THREE.CylinderGeometry(0.052, 0.058, 0.11, 16), ink, 1, 2.06, WALL + 0.34); box(0.11, 0.022, 0.1, gold2, 1, 2.02, WALL + 0.34);
// хвоя на каминной полке
const swag = new THREE.InstancedMesh(new THREE.ConeGeometry(0.014, 0.13, 4), mat(0xffffff, 0.9), 600);
for (let i = 0; i < 600; i++) {
  const k = R(); dummy.position.set(0.3 + k * 1.4, 1.52 - Math.sin(k * Math.PI) * 0.09 + (R() - 0.5) * 0.06, WALL + 0.57);
  dummy.quaternion.setFromUnitVectors(up, V(R() - 0.5, R() - 0.5, R() * 0.5).normalize()); dummy.updateMatrix(); swag.setMatrixAt(i, dummy.matrix);
  swag.setColorAt(i, col.setHSL(0.38, 0.45, 0.02 + R() * 0.08));
}
scene.add(swag);
for (let i = 0; i < 6; i++) mesh(new THREE.SphereGeometry(0.035, 12, 10), i % 2 ? red : gold2, 0.45 + i * 0.22, 1.5 - Math.sin((i + 0.7) / 6.4 * Math.PI) * 0.09, WALL + 0.62);
const fireplace = new THREE.Group();
scene.children.slice(firstPart).forEach(o => fireplace.add(o));
fireplace.scale.setScalar(1.22); fireplace.position.set(-0.36, 0, -0.22 * WALL); scene.add(fireplace);

// картины, часы, полка
function art(w: number, hh: number, x: number, y: number, draw: (g: G2) => void): void {
  box(w + 0.08, hh + 0.08, 0.05, gold2, x, y, WALL + 0.025);
  mesh(new THREE.PlaneGeometry(w, hh), mat(0xffffff, 0.8, 0, texture(128, 128, draw)), x, y, WALL + 0.053);
}
const winter = (g: G2): void => {
  fill(g, '#27406e', 0, 0, 128, 128); g.fillStyle = '#e8f0ff'; g.beginPath(); g.arc(92, 32, 13, 0, 7); g.fill();
  g.beginPath(); g.moveTo(0, 92); g.quadraticCurveTo(50, 66, 128, 90); g.lineTo(128, 128); g.lineTo(0, 128); g.fill();
  g.fillStyle = '#123b32'; for (const x of [22, 44, 100]) { g.beginPath(); g.moveTo(x, 48); g.lineTo(x + 15, 96); g.lineTo(x - 15, 96); g.fill(); }
};
art(0.46, 0.6, 1.45, 3.45, winter);
art(0.3, 0.3, 0.98, 3.55, g => { fill(g, '#f3e6cf', 0, 0, 128, 128); g.font = '90px serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('🦌', 64, 70); });
const dial = texture(128, 128, g => {
  fill(g, '#f7eeda', 0, 0, 128, 128); g.fillStyle = '#2a1a10';
  for (let i = 0; i < 12; i++) g.fillRect(63 + Math.sin(i * 0.5236) * 50 - 2, 64 - Math.cos(i * 0.5236) * 50 - 2, 5, 5);
  g.strokeStyle = '#2a1a10'; g.lineWidth = 5; g.beginPath(); g.moveTo(64, 20); g.lineTo(64, 64); g.lineTo(43, 46); g.stroke();
});
mesh(new THREE.CircleGeometry(0.2, 40), mat(0xffffff, 0.6, 0, dial), 0.3, 3.45, WALL + 0.05);
mesh(new THREE.TorusGeometry(0.21, 0.035, 10, 40), wood, 0.3, 3.45, WALL + 0.05);
box(0.52, 0.05, 0.2, wood, 0.2, 2.55, WALL + 0.1);
for (const [x, c, hh] of [[0.02, 0x1c4f9c, 0.22], [0.08, 0xb3122e, 0.26], [0.14, 0x1d7a55, 0.2]]) box(0.05, hh, 0.14, mat(c, 0.6), x, 2.575 + hh / 2, WALL + 0.1);
mesh(new THREE.ConeGeometry(0.09, 0.27, 16), mat(0x1d6b4a, 0.8), 0.34, 2.71, WALL + 0.11);
// ковёр, кружка какао, фонарь
const plaid = texture(128, 128, g => { fill(g, '#7a1a24', 0, 0, 128, 128); for (let i = 0; i < 128; i += 32) { fill(g, '#e8d3a855', i, 0, 7, 128); fill(g, '#e8d3a855', 0, i, 128, 7); } specks(g, 128, 128, 1500); });
mesh(new THREE.PlaneGeometry(1.4, 1), mat(0xffffff, 1, 0, plaid), 0.95, 0.006, 0.55).rotation.x = -Math.PI / 2;
const lathe = (pts: number[][], m: T.Material, x: number, y: number, z: number): T.Mesh => mesh(new THREE.LatheGeometry(pts.map(p => new THREE.Vector2(p[0], p[1])), 40), m, x, y, z);
const china = mat(0xc41e33, 0.18, 0.15); china.side = THREE.DoubleSide;
lathe([[0, 0], [0.15, 0], [0.14, 0.025], [0.04, 0.06], [0.03, 0.24], [0.06, 0.27], [0.23, 0.28], [0.23, 0.32], [0, 0.32]], wood, 0.65, 0, 1.05);
lathe([[0, 0], [0.08, 0], [0.14, 0.018], [0.135, 0.028], [0, 0.015]], mat(0xf4ead8, 0.2), 0.65, 0.32, 1.05);
lathe([[0, 0], [0.062, 0], [0.085, 0.03], [0.092, 0.17], [0.08, 0.17], [0.075, 0.035], [0, 0.03]], china, 0.65, 0.338, 1.05);
mesh(new THREE.TorusGeometry(0.047, 0.013, 12, 28), china, 0.748, 0.43, 1.05);
mesh(new THREE.CircleGeometry(0.081, 32), mat(0x3d1c0c, 0.15), 0.65, 0.49, 1.05).rotation.x = -Math.PI / 2;
for (const [dx, dz] of [[-0.025, 0.01], [0.028, -0.018], [0.012, 0.035]]) mesh(new THREE.CylinderGeometry(0.022, 0.022, 0.028, 16), mat(0xfff4ea, 0.9), 0.65 + dx, 0.502, 1.05 + dz).rotation.set(dx * 9, 0, dz * 9);
const mist = texture(32, 32, g => { const q = g.createRadialGradient(16, 16, 0, 16, 16, 16); q.addColorStop(0, 'rgba(255,255,255,.5)'); q.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = q; g.fillRect(0, 0, 32, 32); });
const steam = [0, 1, 2, 3].map(() => { const o = new THREE.Sprite(new THREE.SpriteMaterial({ map: mist, transparent: true, depthWrite: false })); scene.add(o); return o; });
const bronze = mat(0x5a4020, 0.3, 0.9);
for (const [y, r] of [[0.03, 0.15], [0.42, 0.14]]) mesh(new THREE.CylinderGeometry(r, r, 0.05, 6), bronze, 1.2, y, 0.8);
mesh(new THREE.ConeGeometry(0.15, 0.12, 6), bronze, 1.2, 0.5, 0.8);
mesh(new THREE.TorusGeometry(0.045, 0.01, 8, 24), bronze, 1.2, 0.6, 0.8);
for (let k = 0; k < 6; k++) box(0.014, 0.38, 0.014, bronze, 1.2 + Math.sin(k * 1.047) * 0.12, 0.23, 0.8 + Math.cos(k * 1.047) * 0.12);
mesh(new THREE.CylinderGeometry(0.11, 0.11, 0.36, 6), new THREE.MeshStandardMaterial({ color: 0xffd9a0, transparent: true, opacity: 0.18, roughness: 0.05 }), 1.2, 0.23, 0.8);
mesh(new THREE.CylinderGeometry(0.05, 0.05, 0.14, 16), mat(0xf3e6cd, 0.5), 1.2, 0.12, 0.8);
points([V(1.2, 0.23, 0.8)], 0.32);
shadow(0.65, 1.05, 0.6); shadow(1.2, 0.8, 0.55);

// венок над камином и гирлянда на стене
const leaf = new THREE.ConeGeometry(0.018, 0.17, 4);
const greens = new THREE.InstancedMesh(leaf, mat(0xffffff, 0.9), 1700);
for (let i = 0; i < 1700; i++) {
  const wreath = i < 700, k = R(), a = R() * 6.283;
  const c = wreath ? V(0.98 + Math.cos(a) * 0.34, 2.55 + Math.sin(a) * 0.34, WALL + 0.09) : V(-2 + k * 4, 4.15 - Math.sin(k * Math.PI * 2) ** 2 * 0.22, WALL + 0.09);
  dummy.position.copy(c).add(V(R() - 0.5, R() - 0.5, R() - 0.5).multiplyScalar(0.09));
  dummy.quaternion.setFromUnitVectors(up, V(R() - 0.5, R() - 0.5, R() * 0.6).normalize()); dummy.updateMatrix(); greens.setMatrixAt(i, dummy.matrix);
  greens.setColorAt(i, col.setHSL(0.38, 0.45, 0.02 + R() * 0.08));
}
scene.add(greens);
for (let i = 0; i < 9; i++) mesh(new THREE.SphereGeometry(0.035, 10, 8), mat(0xc4102f, 0.3, 0.5), 0.98 + Math.cos(i * 0.698) * 0.34, 2.55 + Math.sin(i * 0.698) * 0.34, WALL + 0.17);
points(Array.from({ length: 18 }, (_, i) => V(-1.9 + i * 0.22, 4.15 - Math.sin((i * 0.22 + 0.1) / 4 * Math.PI * 2) ** 2 * 0.22, WALL + 0.18)), 0.13);
// кадка: ёлка стоит на полу
mesh(new THREE.CylinderGeometry(0.27, 0.2, 0.4, 24), mat(0x8a2a1c, 0.5, 0.2), -0.85, 0.2, -0.2);
mesh(new THREE.TorusGeometry(0.27, 0.025, 8, 32), mat(0xf2c14e, 0.3, 0.8), -0.85, 0.4, -0.2).rotation.x = Math.PI / 2;

interface Gift { group: T.Group; lid: T.Group; }
function gift(size: number, paper: string, ribbon: number, x: number, z: number, turn: number): Gift {
  const tex = texture(128, 128, g => {
    g.fillStyle = paper; g.fillRect(0, 0, 128, 128); g.fillStyle = 'rgba(255,255,255,.35)';
    for (let i = 0; i < 25; i++) { g.beginPath(); g.arc((i % 5) * 28 + 8, Math.floor(i / 5) * 28 + 8, 3, 0, 7); g.fill(); }
  });
  const group = new THREE.Group(), lid = new THREE.Group(), p = mat(0xffffff, 0.45, 0.15, tex), rb = mat(ribbon, 0.25, 0.7);
  const h = size * 0.75, t = size * 0.04, box = (a: number, b: number, c: number) => new THREE.BoxGeometry(a, b, c);
  for (const s of [-1, 1]) {
    mesh(box(size, h, t), p, 0, h / 2, s * size / 2, group);
    mesh(box(t, h, size), p, s * size / 2, h / 2, 0, group);
    mesh(box(size * 0.16, h, t), rb, 0, h / 2, s * (size / 2 + t), group);
    mesh(box(t, h, size * 0.16), rb, s * (size / 2 + t), h / 2, 0, group);
    const bow = mesh(new THREE.TorusGeometry(size * 0.13, size * 0.04, 8, 20), rb, s * size * 0.11, size * 0.18, 0, lid);
    bow.rotation.y = s * 0.5;
  }
  mesh(box(size * 1.09, size * 0.15, size * 1.09), p, 0, 0, 0, lid);
  mesh(box(size * 1.11, size * 0.16, size * 0.16), rb, 0, 0, 0, lid);
  mesh(box(size * 0.16, size * 0.16, size * 1.11), rb, 0, 0, 0, lid);
  shadow(x, z, size * 1.8);
  lid.position.y = h; group.add(lid); group.position.set(x, 0, z); group.rotation.y = turn; scene.add(group);
  return { group, lid };
}
const big = gift(0.7, '#b3122e', 0xf2c14e, -0.4, 1.0, 0.25);
gift(0.45, '#1c4f9c', 0xe8eef7, -1.25, 0.65, -0.4);
gift(0.32, '#1d7a55', 0xd8202f, -0.72, 1.95, 0.5);
gift(0.3, '#7b3fa0', 0xf2c14e, -1.25, 1.35, 0.2);

const burst = points(Array.from({ length: 90 }, () => V(0, 0, 0)), 0.11);
burst.position.set(-0.4, 0.5, 1.0); burst.visible = false;
const dirs = Array.from({ length: 90 }, () => V((R() - 0.5) * 0.8, 0.5 + R(), (R() - 0.5) * 0.8));

const wishText = 'Этот мишка будет обнимать тебя, когда меня нет рядом. С Новым годом! 🧸❤️';
let opened = -1;
open.onclick = () => { opened = performance.now(); open.hidden = true; };
next.onclick = () => {
  const tabs = document.querySelectorAll<HTMLButtonElement>('nav button');
  tabs[2].click();
  setTimeout(() => { opened = -1; card.hidden = true; open.hidden = false; }, 900);
};

const bear = new THREE.Group();
function plush(base: string, color = 0xffffff): T.MeshStandardMaterial {
  const tx = texture(256, 256, g => {
    g.fillStyle = base; g.fillRect(0, 0, 256, 256);
    for (let n = 0; n < 7000; n++) { g.fillStyle = R() < 0.5 ? 'rgba(255,230,200,.16)' : 'rgba(60,25,5,.16)'; g.beginPath(); g.arc(R() * 256, R() * 256, 1 + R() * 1.6, 0, 7); g.fill(); }
  });
  const m = mat(color, 0.95, 0, tx); m.bumpMap = tx; m.bumpScale = 0.008; m.envMapIntensity = 0.4; return m;
}
const fur = plush('#a4672f'), cream = plush('#e3bd8e'), black = mat(0x0b0604, 0.08, 0.3), white = mat(0xffffff, 0.3), stitch = mat(0x5a3010, 1);
function part(r: number, m: T.Material, x: number, y: number, z: number, sy = 1, sz = 1, tilt = 0): T.Mesh {
  const o = mesh(new THREE.SphereGeometry(r, 36, 28), m, x, y, z, bear); o.scale.set(1, sy, sz); o.rotation.z = tilt; return o;
}
part(0.165, fur, 0, 0.19, 0, 1.12, 0.9); part(0.105, cream, 0, 0.17, 0.096, 1.15, 0.55);
part(0.182, fur, 0, 0.52, 0, 0.9, 0.94); part(0.08, cream, 0, 0.475, 0.135, 0.76, 0.78);
for (const s of [-1, 1]) {
  part(0.072, fur, s * 0.14, 0.665, -0.01, 1, 0.55); part(0.043, cream, s * 0.137, 0.66, 0.025, 1, 0.45);
  part(0.027, black, s * 0.068, 0.552, 0.155); part(0.008, white, s * 0.06, 0.563, 0.18);
  part(0.062, fur, s * 0.165, 0.285, 0.07, 1.75, 1, s * 0.6);
  part(0.085, fur, s * 0.12, 0.065, 0.1, 0.92, 1.4); part(0.055, cream, s * 0.12, 0.065, 0.212, 1, 0.25);
}
part(0.029, black, 0, 0.502, 0.195, 0.72);
mesh(new THREE.BoxGeometry(0.006, 0.032, 0.006), stitch, 0, 0.466, 0.199, bear);
for (const s of [-1, 1]) mesh(new THREE.TorusGeometry(0.018, 0.0035, 6, 16, Math.PI), black, s * 0.017, 0.453, 0.193, bear).rotation.z = Math.PI;
mesh(new THREE.TorusGeometry(0.168, 0.003, 4, 48, Math.PI), stitch, 0, 0.52, 0, bear).rotation.y = Math.PI / 2;
const satin = mat(0xc4102f, 0.3, 0.5);
for (const s of [-1, 1]) mesh(new THREE.ConeGeometry(0.042, 0.095, 20), satin, s * 0.05, 0.372, 0.16, bear).rotation.z = s * Math.PI / 2;
part(0.024, satin, 0, 0.372, 0.172);

const heart = new THREE.Shape();
heart.moveTo(0, -0.11);
heart.bezierCurveTo(-0.19, 0.01, -0.12, 0.15, 0, 0.06);
heart.bezierCurveTo(0.12, 0.15, 0.19, 0.01, 0, -0.11);
mesh(new THREE.ExtrudeGeometry(heart, { depth: 0.05, bevelSize: 0.015, bevelThickness: 0.015 }), mat(0xe8123c, 0.25, 0.3), 0, 0.25, 0.215, bear);
bear.position.set(-0.4, 0, 1.0); bear.scale.setScalar(0.8); bear.visible = false; scene.add(bear);

// меньше вызовов отрисовки: картинка та же
const skip = new Set<T.Object3D>([big.group, bear, ...flames]);
const bins = new Map<string, { m: T.MeshStandardMaterial; parts: T.BufferGeometry[]; old: T.Mesh[] }>();
scene.updateMatrixWorld(true);
(function collect(node: T.Object3D): void {
  for (const o of node.children) {
    if (skip.has(o)) continue;
    if (o instanceof THREE.Mesh && !(o instanceof THREE.InstancedMesh)) {
      const m = o.material as T.MeshStandardMaterial;
      if (!m.transparent) {
        const key = [m.type, m.color.getHex(), m.roughness, m.metalness, m.map?.uuid, m.bumpMap?.uuid, m.emissive?.getHex(), m.side, m.envMapIntensity].join();
        const bin = bins.get(key) ?? { m, parts: [], old: [] };
        const g = (o.geometry.index ? o.geometry.toNonIndexed() : o.geometry.clone()).applyMatrix4(o.matrixWorld);
        bin.parts.push(g); bin.old.push(o); bins.set(key, bin);
      }
    }
    collect(o);
  }
})(scene);
bins.forEach(({ m, parts, old }) => {
  if (parts.length < 2) return;
  const out = new THREE.BufferGeometry();
  for (const [name, size] of [['position', 3], ['normal', 3], ['uv', 2]] as [string, number][]) {
    const data = new Float32Array(parts.reduce((n, g) => n + g.getAttribute('position').count * size, 0));
    let at = 0;
    for (const g of parts) { data.set((g.getAttribute(name) as T.BufferAttribute).array as Float32Array, at); at += g.getAttribute(name).count * size; }
    out.setAttribute(name, new THREE.BufferAttribute(data, size));
  }
  old.forEach(o => o.removeFromParent()); scene.add(new THREE.Mesh(out, m));
});

let visible = false, previous = 0, slow = 0, count = 0;
new IntersectionObserver(e => { visible = e[0].isIntersecting; }, { threshold: 0.05 }).observe(canvas);
const ease = (k: number) => k * k * (3 - 2 * k), clamp = (k: number) => Math.min(1, Math.max(0, k));
function frame(now: number): void {
  requestAnimationFrame(frame);
  if (!visible) { previous = 0; return; }
  const flying = opened >= 0 && now - opened < 6000;
  if (!flying && now - previous < 31) return;
  if (previous && now - previous < 250) { slow += now - previous; count++; }
  previous = now;
  if (count === 40) {
    const ratio = renderer.getPixelRatio();
    if (slow / count > 45 && ratio > 1) { renderer.setPixelRatio(Math.max(1, ratio - 0.2)); canvas.width = 0; }
    slow = count = 0;
  }
  const w = canvas.clientWidth, h = canvas.clientHeight;
  if (canvas.width !== Math.floor(w * renderer.getPixelRatio())) { renderer.setSize(w, h, false); camera.aspect = w / h; camera.updateProjectionMatrix(); }
  const s = opened < 0 ? 0 : (now - opened) / 1000;
  const u = clamp(s / 2.8), zoom = u * u * u * (u * (u * 6 - 15) + 10), lift = ease(clamp((s - 2.9) / 1.1));
  const far = Math.max(6.8, 4.4 / camera.aspect), idle = 1 - zoom;
  const from = V(Math.sin(now / 3500) * 0.22 * idle, 3 + Math.sin(now / 5000) * 0.08 * idle, far);
  const path = new THREE.QuadraticBezierCurve3(from, V(0.75, 2.5, 4.6), V(-0.2, 2.05, 3.3));
  camera.position.copy(path.getPoint(zoom));
  camera.lookAt(V(0, 1.45, 0).lerp(V(-0.4, 0.66, 1.0), zoom));
  steam.forEach((o, n) => { const k = (now / 2600 + n / 4) % 1; o.position.set(0.65 + Math.sin(k * 7 + n) * 0.03, 0.52 + k * 0.36, 1.05); o.scale.setScalar(0.07 + k * 0.13); o.material.opacity = 1 - k; });
  flames.forEach((f, n) => { f.scale.set(1 + Math.sin(now / 90 + n * 2) * 0.1, 1 + Math.sin(now / 130 + n) * 0.18, 1); });
  hearth.intensity = 1.3 + Math.sin(now / 110) * 0.2 + Math.sin(now / 47) * 0.1;
  big.lid.position.set(-lift * 0.85, 0.525 + lift * 0.6, -lift * 0.3);
  big.lid.rotation.z = lift * 0.9;
  big.group.rotation.z = s > 2.6 && s < 2.95 ? Math.sin(s * 45) * 0.04 : 0;
  (lights.material as T.PointsMaterial).size = 0.13 + Math.sin(now / 350) * 0.025;
  bear.visible = s > 2.9;
  bear.position.y = ease(clamp((s - 3.2) / 1.3)) * 0.52;
  bear.rotation.y = Math.sin(now / 700) * 0.18;
  burst.visible = s > 3;
  if (burst.visible) {
    const pos = burst.geometry.getAttribute('position') as T.BufferAttribute;
    dirs.forEach((d, i) => { const k = (s * 0.5 + i / 90) % 1; pos.setXYZ(i, d.x * k, d.y * k, d.z * k); });
    pos.needsUpdate = true;
  }
  if (s > 4.6 && card.hidden) { card.hidden = false; wish.textContent = wishText; }
  renderer.render(scene, camera);
}
requestAnimationFrame(frame);