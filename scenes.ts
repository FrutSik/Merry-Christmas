import type * as T from 'three';
declare const THREE: typeof T;
const R = Math.random, V = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);
type G = CanvasRenderingContext2D;
function tex(w: number, h: number, draw: (g: G) => void): T.CanvasTexture {
  const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d')!);
  const t = new THREE.CanvasTexture(c); t.encoding = THREE.sRGBEncoding; return t;
}
const std = (color: number, roughness = 0.8, metalness = 0, map: T.Texture | null = null) => new THREE.MeshStandardMaterial({ color, roughness, metalness, map });
const glow = tex(64, 64, g => { const q = g.createRadialGradient(32, 32, 0, 32, 32, 32); q.addColorStop(0, '#fff'); q.addColorStop(0.2, '#ffd27a'); q.addColorStop(1, 'rgba(255,150,40,0)'); g.fillStyle = q; g.fillRect(0, 0, 64, 64); });
// настоящая еловая лапа: тысячи иголок на прозрачной картинке
const branch = (snow: boolean): T.CanvasTexture => tex(512, 256, g => {
  const twig = (x: number, y: number, a: number, len: number, n: number): void => {
    g.strokeStyle = '#3b2616'; g.lineWidth = n; g.beginPath(); g.moveTo(x, y); g.lineTo(x + Math.cos(a) * len, y + Math.sin(a) * len); g.stroke();
    for (let d = 0; d < len; d += 3) for (const s of [-1, 1]) {
      const px = x + Math.cos(a) * d, py = y + Math.sin(a) * d, b = a + s * (0.6 + R() * 0.5), l = 18 + R() * 14;
      g.strokeStyle = `hsl(${135 + R() * 30} ${30 + R() * 20}% ${14 + R() * R() * 34}%)`; g.lineWidth = 2;
      g.beginPath(); g.moveTo(px, py); g.lineTo(px + Math.cos(b) * l, py + Math.sin(b) * l); g.stroke();
    }
    if (snow) for (let d = 10; d < len; d += 9) { g.fillStyle = `rgba(232,241,255,${0.55 + R() * 0.45})`; g.beginPath(); g.ellipse(x + Math.cos(a) * d, y + Math.sin(a) * d - 5, 5 + R() * 10, 3 + R() * 4, a, 0, 7); g.fill(); }
  };
  for (let x = 50; x < 390; x += 62) for (const s of [-1, 1]) twig(x, 128, s * (0.55 + R() * 0.2), 130 - x * 0.22, 3);
  twig(0, 128, 0, 480, 6);
});
const card = (map: T.Texture) => new THREE.MeshStandardMaterial({ map, alphaTest: 0.4, side: THREE.DoubleSide, roughness: 1 });

interface View { canvas: HTMLCanvasElement; renderer: T.WebGLRenderer; scene: T.Scene; camera: T.PerspectiveCamera; seen: boolean; tick: (now: number) => void; }
const views: View[] = [];
function view(section: HTMLElement): View {
  const canvas = document.createElement('canvas'); canvas.className = 'bg3d'; section.prepend(canvas);
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true });
  renderer.setPixelRatio(Math.min(devicePixelRatio, 1.3)); renderer.outputEncoding = THREE.sRGBEncoding;
  const v: View = { canvas, renderer, scene: new THREE.Scene(), camera: new THREE.PerspectiveCamera(45, 0.55, 0.1, 80), seen: false, tick: () => {} };
  new IntersectionObserver(e => { v.seen = e[0].isIntersecting; }, { threshold: 0.05 }).observe(canvas);
  views.push(v); return v;
}
const sprite = (s: T.Scene, x: number, y: number, z: number, size: number): T.Sprite => {
  const o = new THREE.Sprite(new THREE.SpriteMaterial({ map: glow, depthWrite: false, blending: THREE.AdditiveBlending }));
  o.position.set(x, y, z); o.scale.setScalar(size); s.add(o); return o;
};
const add = (s: T.Scene, geo: T.BufferGeometry, m: T.Material, x: number, y: number, z: number): T.Mesh => {
  const o = new THREE.Mesh(geo, m); o.position.set(x, y, z); s.add(o); return o;
};
const pages = document.querySelectorAll<HTMLElement>('section'), dummy = new THREE.Object3D();

// пожелания: зимний лес
(() => {
  const v = view(pages[2]), s = v.scene;
  s.background = tex(16, 256, g => { const q = g.createLinearGradient(0, 0, 0, 256); q.addColorStop(0, '#040a1c'); q.addColorStop(0.65, '#2b4a75'); q.addColorStop(1, '#5d7ea8'); g.fillStyle = q; g.fillRect(0, 0, 16, 256); });
  s.fog = new THREE.Fog(0x3d5c86, 8, 30);
  s.add(new THREE.HemisphereLight(0xa9c4ff, 0x223048, 0.75));
  const moon = new THREE.DirectionalLight(0xcfe0ff, 0.7); moon.position.set(3, 6, 4); s.add(moon);
  add(s, new THREE.PlaneGeometry(80, 60), std(0x7f9cc8, 0.95), 0, 0, -20).rotation.x = -Math.PI / 2;
  const spots: [number, number, number][] = [[-2.4, 0, 1.1], [2.7, -1, 1.25], [-3.3, -4, 1.3], [3.2, -5, 1.1]];
  for (let i = 0; i < 26; i++) spots.push([-9 + R() * 18, -7 - R() * 14, 0.8 + R() * 0.7]);
  const each = 130, leaves = new THREE.InstancedMesh(new THREE.PlaneGeometry(1, 0.7).translate(0.5, 0, 0), card(branch(true)), spots.length * each);
  let n = 0;
  for (const [x, z, k] of spots) {
    add(s, new THREE.CylinderGeometry(0.04 * k, 0.12 * k, 3.6 * k, 8), std(0x2e2018), x, 1.8 * k, z);
    for (let i = 0; i < each; i++) {
      const f = i / each, a = i * 2.4 + R() * 0.3;
      dummy.position.set(x, (0.5 + f * 3.5) * k, z);
      dummy.rotation.set(0, a, -0.32 + f * 0.25, 'YZX');
      dummy.scale.setScalar(((1 - f) * 1.45 + 0.22) * k); dummy.rotateX(-0.6 + (R() - 0.5) * 0.9);
      dummy.updateMatrix(); leaves.setMatrixAt(n++, dummy.matrix);
    }
  }
  s.add(leaves);
  const iron = std(0x0c0e16, 0.4, 0.8);
  add(s, new THREE.CylinderGeometry(0.035, 0.06, 1.3, 10), iron, 1.05, 0.65, 1.5);
  add(s, new THREE.CylinderGeometry(0.17, 0.11, 0.26, 6), new THREE.MeshBasicMaterial({ color: 0xffd98a }), 1.05, 1.42, 1.5);
  add(s, new THREE.ConeGeometry(0.23, 0.17, 6), iron, 1.05, 1.63, 1.5);
  const lamp = new THREE.PointLight(0xffb45a, 2, 6); lamp.position.set(1.05, 1.4, 1.7); s.add(lamp);
  sprite(s, 1.05, 1.42, 1.65, 0.8); sprite(s, 3.6, 10, -22, 4).material.color.set(0xdde8ff);
  v.tick = now => { v.camera.position.set(Math.sin(now / 5000) * 0.35, 2.1, 7.2); v.camera.lookAt(0, 2.5, 0); };
})();

// письмо: праздничный стол
(() => {
  const v = view(pages[3]), s = v.scene;
  s.add(new THREE.HemisphereLight(0xffe6c8, 0x2a140c, 0.75));
  const top = new THREE.DirectionalLight(0xffd9a8, 0.7); top.position.set(-2, 6, 3); s.add(top);
  s.environment = tex(128, 64, g => { g.fillStyle = '#3a2418'; g.fillRect(0, 0, 128, 64); for (let i = 0; i < 30; i++) { g.fillStyle = '#ffd9a0'; g.fillRect(R() * 128, R() * 40, 3, 3); } });
  s.environment.mapping = THREE.EquirectangularReflectionMapping;
  const linen = tex(512, 512, g => {
    g.fillStyle = '#6d1220'; g.fillRect(0, 0, 512, 512);
    for (let k = 0; k < 512; k += 3) { g.fillStyle = R() < 0.5 ? '#ffffff0d' : '#0000001c'; g.fillRect(k, 0, 1, 512); g.fillRect(0, k, 512, 1); }
    for (let k = 40; k < 512; k += 140) { g.fillStyle = '#e2bc6a55'; g.fillRect(k, 0, 5, 512); g.fillRect(0, k, 512, 5); g.fillRect(k + 11, 0, 2, 512); g.fillRect(0, k + 11, 512, 2); }
  });
  add(s, new THREE.PlaneGeometry(8, 10), std(0xffffff, 0.95, 0, linen), 0, 0, 0).rotation.x = -Math.PI / 2;
  const orange = tex(128, 128, g => {
    const dot = (r: number, c: string): void => { g.fillStyle = c; g.beginPath(); g.arc(64, 64, r, 0, 7); g.fill(); };
    dot(64, '#d9660f'); dot(56, '#ffd9a0'); dot(51, '#f08a1c');
    g.strokeStyle = '#ffd9a0'; g.lineWidth = 3;
    for (let k = 0; k < 9; k++) { g.beginPath(); g.moveTo(64, 64); g.lineTo(64 + Math.cos(k * 0.698) * 52, 64 + Math.sin(k * 0.698) * 52); g.stroke(); }
  });
  for (const [x, z] of [[-1.35, -1.55], [1.3, 2.05], [-0.15, -2.9]]) add(s, new THREE.CylinderGeometry(0.25, 0.25, 0.05, 32), std(0xffffff, 0.4, 0, orange), x, 0.3, z);
  for (const [x, z, a] of [[1.3, -1.7, 0.6], [-1.3, 1.7, -0.5]]) for (let k = 0; k < 3; k++) add(s, new THREE.CylinderGeometry(0.035, 0.035, 0.6, 10), std(0x8a4a22, 0.9), x + k * 0.075, 0.25, z).rotation.set(Math.PI / 2, 0, a);
  for (const [x, z, c] of [[0.2, 2.65, 0x1f5c43], [0.2, -2.35, 0xe8dcc4]]) {
    add(s, new THREE.BoxGeometry(0.42, 0.3, 0.42), std(c, 0.5), x, 0.2, z);
    for (const [w, d] of [[0.44, 0.08], [0.08, 0.44]]) add(s, new THREE.BoxGeometry(w, 0.31, d), std(0xd8a83a, 0.3, 0.7), x, 0.21, z);
  }
  const green = card(branch(false)), plane = new THREE.PlaneGeometry(1.8, 0.9).translate(0.9, 0, 0);
  // [x, z, поворот]: ветки по углам стола
  const lay = [[-2, -3, -0.7], [-2, -2.6, -1.25], [-1.9, -3.3, -0.15], [2, -3, -2.4], [2, -2.5, -1.9], [-2, 3, 0.7], [-1.9, 2.5, 1.2], [2, 3, 2.4], [2, 2.6, 1.9], [1.8, 3.4, 2.95]];
  lay.forEach(([x, z, a], i) => { const m = add(s, plane, green, x, 0.05 + i * 0.015, z); m.rotation.set(-Math.PI / 2, 0, a); });
  const ball = new THREE.SphereGeometry(1, 32, 24), cap = new THREE.CylinderGeometry(0.3, 0.3, 0.25, 16);
  for (const [x, z, r, c] of [[-0.9, -2.55, 0.23, 0xc4102f], [1.05, -2.2, 0.27, 0xe0a832], [-1.1, 2.3, 0.29, 0xe0a832], [-0.55, 2.75, 0.18, 0xc4102f], [0.8, -2.75, 0.14, 0xdfe6f2]]) {
    add(s, ball, std(c, 0.15, 0.85), x, r + 0.1, z).scale.setScalar(r);
    const k = add(s, cap, std(0xd8b56a, 0.3, 0.9), x, r + 0.1, z - r); k.rotation.x = Math.PI / 2; k.scale.setScalar(r * 0.8);
  }
  const scale = new THREE.ConeGeometry(0.07, 0.16, 5), brown = std(0x6b4024, 0.9);
  for (const [x, z] of [[-1.25, -1.9], [1, 2.45]]) for (let i = 0; i < 70; i++) {
    const f = i / 70, a = i * 2.4, r = Math.sin(f * 2.7 + 0.25) * 0.19;
    const m = add(s, scale, brown, x + Math.cos(a) * r, 0.22 + Math.sin(a) * r, z - 0.28 + f * 0.56);
    m.quaternion.setFromUnitVectors(V(0, 1, 0), V(Math.cos(a), Math.sin(a), -0.7).normalize());
  }
  const flames = [[1.15, 1.85, 0.7], [1.4, 1.5, 0.45]].map(([x, z, h]) => {
    add(s, new THREE.CylinderGeometry(0.13, 0.13, h, 24), std(0xf3e6cd, 0.45), x, h / 2, z);
    const l = new THREE.PointLight(0xff9d45, 0.45, 3); l.position.set(x, h + 0.25, z); s.add(l);
    return sprite(s, x, h + 0.1, z, 0.25);
  });
  for (let i = 0; i < 30; i++) sprite(s, -1.8 + R() * 3.6, 0.15, R() < 0.5 ? -3.2 + R() * 1.2 : 2 + R() * 1.4, 0.13);
  v.tick = now => {
    v.camera.position.set(Math.sin(now / 4500) * 0.2, 7.6, 2.6); v.camera.lookAt(0, 0, 0.1);
    flames.forEach((f, i) => f.scale.set(0.2 + Math.sin(now / 90 + i) * 0.02, 0.32 + Math.sin(now / 130 + i * 2) * 0.05, 1));
  };
})();


// первая страничка: ночь, луна и упряжка в 3D
(() => {
  const v = view(pages[0]), s = v.scene;
  s.background = tex(16, 256, g => { const q = g.createLinearGradient(0, 0, 0, 256); q.addColorStop(0, '#03071a'); q.addColorStop(0.7, '#1d3a66'); q.addColorStop(1, '#45689a'); g.fillStyle = q; g.fillRect(0, 0, 16, 256); });
  s.add(new THREE.HemisphereLight(0x9fbcff, 0x1a1428, 0.8));
  const key = new THREE.DirectionalLight(0xffe4bc, 0.9); key.position.set(-2, 3, 6); s.add(key);
  s.add(new THREE.Points(new THREE.BufferGeometry().setFromPoints(Array.from({ length: 400 }, () => V(-15 + R() * 30, -2 + R() * 18, -12))), new THREE.PointsMaterial({ color: 0xffffff, size: 0.05 })));
  const face = tex(512, 512, g => {
    g.fillStyle = '#f4e3bd'; g.fillRect(0, 0, 512, 512);
    for (let i = 0; i < 420; i++) { g.fillStyle = `rgba(150,115,80,${0.04 + R() * 0.14})`; g.beginPath(); g.arc(R() * 512, R() * 512, i < 20 ? 18 + R() * 42 : 2 + R() * 9, 0, 7); g.fill(); }
  });
  add(s, new THREE.SphereGeometry(2.1, 48, 32), new THREE.MeshStandardMaterial({ map: face, emissive: 0xffffff, emissiveMap: face, emissiveIntensity: 0.3 }), 0, 1.9, -6);
  sprite(s, 0, 1.9, -8.5, 9).material.color.set(0x9a8a66);
  // горы: рельеф с гребнями, скалами и снегом
  const hash = (x: number, y: number): number => { const n = Math.sin(x * 127.1 + y * 311.7) * 43758.5453; return n - Math.floor(n); };
  const noise = (x: number, y: number): number => {
    const a = Math.floor(x), b = Math.floor(y), f = x - a, g = y - b, u = f * f * (3 - 2 * f), w = g * g * (3 - 2 * g);
    return (hash(a, b) * (1 - u) + hash(a + 1, b) * u) * (1 - w) + (hash(a, b + 1) * (1 - u) + hash(a + 1, b + 1) * u) * w;
  };
  const ridge = (x: number, y: number): number => { let sum = 0, amp = 0.5, k = 1; for (let o = 0; o < 5; o++, amp *= 0.5, k *= 2.1) sum += amp * (1 - Math.abs(noise(x * k, y * k) * 2 - 1)); return sum; };
  const land = new THREE.PlaneGeometry(22, 6, 220, 70).rotateX(-Math.PI / 2), pos = land.getAttribute('position') as T.BufferAttribute;
  const shades = new Float32Array(pos.count * 3), c = new THREE.Color(), stone = new THREE.Color(0x35445f), ice = new THREE.Color(0xdfeaff);
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i), z = pos.getZ(i), depth = Math.max(0, 1 - Math.abs(z) / 3);
    let peak = 0;
    for (const [px, ph, pw] of [[-3.8, 3.7, 2.4], [-1.3, 3, 2], [0.9, 2.7, 1.9], [2.9, 3.4, 2], [5.4, 4, 2.6]]) peak = Math.max(peak, ph * Math.max(0, 1 - Math.abs(x - px) / pw));
    const h = depth * (peak * (0.55 + ridge(x * 0.9, z * 0.9) * 0.6) + ridge(x * 2, z * 2) * 0.3);
    pos.setY(i, h);
    const white = Math.min(1, Math.max(0, (h - 1.5 + (noise(x * 7, z * 7) - 0.5) * 1.3 + (noise(x * 18, h * 4) - 0.5) * 0.8) * 2.2));
    c.copy(stone).lerp(ice, white).multiplyScalar(0.85 + noise(x * 25, z * 25) * 0.3).convertSRGBToLinear();
    shades.set([c.r, c.g, c.b], i * 3);
  }
  land.setAttribute('color', new THREE.BufferAttribute(shades, 3)); land.computeVertexNormals();
  add(s, land, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.95, flatShading: true }), 0, -3.4, -5);
  const side = new THREE.DirectionalLight(0x9db8ff, 0.5); side.position.set(6, 3, 0); s.add(side);
  add(s, new THREE.PlaneGeometry(40, 16), std(0x6f8ab8, 1), 0, -3.42, -2).rotation.x = -Math.PI / 2;

  // деревня на снежном холме
  const live: ((now: number) => void)[] = [];
  add(s, new THREE.SphereGeometry(1, 48, 24), std(0xbdd0ee, 0.95), 0, -3.95, -1.7).scale.set(5, 1.2, 2);
  const lit = new THREE.MeshBasicMaterial({ color: 0xffd47a }), snowy = std(0xf0f5ff, 0.8), brickred = std(0x6b2f28, 0.9);
  const soft = tex(32, 32, g => { const q = g.createRadialGradient(16, 16, 0, 16, 16, 16); q.addColorStop(0, 'rgba(225,232,245,.7)'); q.addColorStop(1, 'rgba(225,232,245,0)'); g.fillStyle = q; g.fillRect(0, 0, 32, 32); });
  function house(x: number, z: number, w: number, h: number, wall: number, turn: number): void {
    const o = new THREE.Group(); o.position.set(x, -2.95, z); o.rotation.y = turn; s.add(o);
    const part = (geo: T.BufferGeometry, m: T.Material, px: number, py: number, pz: number): T.Mesh => { const q = new THREE.Mesh(geo, m); q.position.set(px, py, pz); o.add(q); return q; };
    part(new THREE.BoxGeometry(w, h, w * 0.8), std(wall, 0.85), 0, h / 2, 0);
    const tri = new THREE.Shape(); tri.moveTo(-w * 0.62, 0); tri.lineTo(0, w * 0.55); tri.lineTo(w * 0.62, 0);
    part(new THREE.ExtrudeGeometry(tri, { depth: w * 0.94, bevelSize: 0.03, bevelThickness: 0.03 }), snowy, 0, h, -w * 0.47);
    part(new THREE.BoxGeometry(w * 0.13, w * 0.4, w * 0.13), brickred, w * 0.28, h + w * 0.4, 0);
    for (const px of [-w * 0.26, w * 0.26]) {
      part(new THREE.PlaneGeometry(w * 0.22, h * 0.32), lit, px, h * 0.6, w * 0.41);
      part(new THREE.BoxGeometry(w * 0.02, h * 0.32, 0.01), brickred, px, h * 0.6, w * 0.415);
      part(new THREE.BoxGeometry(w * 0.22, h * 0.03, 0.01), brickred, px, h * 0.6, w * 0.415);
      sprite(s, 0, 0, 0, w * 0.55).position.set(x + px, -2.95 + h * 0.6, z + w * 0.5);
    }
    part(new THREE.PlaneGeometry(w * 0.16, h * 0.34), brickred, 0, h * 0.17, w * 0.41);
    const puffs = [0, 1, 2, 3].map(() => { const p = new THREE.Sprite(new THREE.SpriteMaterial({ map: soft, transparent: true, depthWrite: false })); s.add(p); return p; });
    live.push(now => puffs.forEach((p, n) => { const k = (now / 4000 + n / 4 + x) % 1, a = (k + 1) % 1; p.position.set(x + w * 0.28 + a * 0.3, -2.95 + h + w * 0.62 + a * 0.8, z); p.scale.setScalar(0.12 + a * 0.35); p.material.opacity = 1 - a; }));
  }
  house(-1.6, -1.2, 0.95, 0.65, 0xa8443a, 0.3); house(-0.7, -2.2, 0.7, 0.55, 0x3f6e8c, 0.1);
  house(1.65, -1.3, 0.9, 0.75, 0x4a7a5a, -0.35); house(0.8, -2.3, 0.65, 0.5, 0xb87a3a, -0.1);
  // нарядная ёлка на площади
  const pine = std(0x14543f, 0.9);
  for (let j = 0; j < 4; j++) add(s, new THREE.ConeGeometry(0.42 - j * 0.08, 0.45, 20), pine, 0.05, -2.65 + j * 0.24, -1);
  const bulbs = Array.from({ length: 34 }, (_, i) => { const f = i / 34, a = i * 2.2, r = 0.4 * (1 - f * 0.85); return sprite(s, 0.05 + Math.cos(a) * r, -2.75 + f, -1 + Math.sin(a) * r, 0.13); });
  bulbs.forEach((b, i) => b.material.color.setHSL((i % 4) / 4, 1, 0.65));
  sprite(s, 0.05, -1.68, -1, 0.4);
  live.push(now => bulbs.forEach((b, i) => b.scale.setScalar(0.11 + Math.sin(now / 250 + i) * 0.04)));
  // снеговик машет рукой
  const coal = std(0x151515, 0.5);
  for (const [r, y] of [[0.24, -2.72], [0.17, -2.4], [0.12, -2.16]]) add(s, new THREE.SphereGeometry(r, 24, 18), snowy, -0.65, y, -0.4);
  add(s, new THREE.ConeGeometry(0.03, 0.14, 10), std(0xff8a2a), -0.65, -2.17, -0.24).rotation.x = Math.PI / 2;
  for (const d of [-0.045, 0.045]) add(s, new THREE.SphereGeometry(0.018, 8, 8), coal, -0.65 + d, -2.12, -0.29);
  add(s, new THREE.CylinderGeometry(0.085, 0.095, 0.15, 20), coal, -0.65, -1.99, -0.4);
  add(s, new THREE.TorusGeometry(0.12, 0.028, 10, 24), std(0xd01f30), -0.65, -2.26, -0.4).rotation.x = Math.PI / 2;
  const wave = add(s, new THREE.CylinderGeometry(0.012, 0.016, 0.34, 6).translate(0, 0.17, 0), std(0x4a2d18), -0.51, -2.4, -0.4);
  live.push(now => { wave.rotation.z = -0.8 + Math.sin(now / 220) * 0.35; });

  // немного пушистых ёлок: [x, низ, z, размер], сначала дальние, потом передние
  const spots = [[-2.7, -3.1, -3, 0.95], [-1.25, -3.05, -3.3, 0.75], [0.3, -3.05, -3.4, 0.65], [1.35, -3.05, -3.2, 0.8], [2.8, -3.1, -3, 1]];
  const each = 90, needles = new THREE.InstancedMesh(new THREE.PlaneGeometry(1, 0.7).translate(0.5, 0, 0), card(branch(true)), spots.length * each);
  (needles.material as T.MeshStandardMaterial).color.set(0xa9c0dc);
  let n = 0;
  for (const [x, y, z, k] of spots) {
    add(s, new THREE.CylinderGeometry(0.02 * k, 0.07 * k, 2 * k, 6), std(0x241a14, 1), x, y + k, z);
    for (let i = 0; i < each; i++) {
      const f = i / each;
      dummy.position.set(x, y + (0.25 + f * 1.95) * k, z);
      dummy.rotation.set(0, i * 2.4 + R() * 0.3, -0.34 + f * 0.3, 'YZX');
      dummy.scale.setScalar(((1 - f) * 0.85 + 0.14) * k); dummy.rotateX(-0.6 + (R() - 0.5) * 0.9);
      dummy.updateMatrix(); needles.setMatrixAt(n++, dummy.matrix);
    }
  }
  s.add(needles);

  // две большие ёлки ровно на краях экрана: видно по половинке
  const halves = [-1, 1].map(() => {
    const tree = new THREE.Group(), k = 1.65, count = 170;
    const leaves = new THREE.InstancedMesh(needles.geometry, needles.material, count);
    for (let i = 0; i < count; i++) {
      const f = i / count;
      dummy.position.set(0, (0.2 + f * 2) * k, 0);
      dummy.rotation.set(0, i * 2.4 + R() * 0.3, -0.34 + f * 0.3, 'YZX');
      dummy.scale.setScalar(((1 - f) * 0.62 + 0.1) * k); dummy.rotateX(-0.6 + (R() - 0.5) * 0.9);
      dummy.updateMatrix(); leaves.setMatrixAt(i, dummy.matrix);
    }
    tree.add(leaves); tree.position.set(0, -3.65, 0.3); s.add(tree); return tree;
  });
  // край считается под ширину телефона
  live.push(() => { const edge = (10 - 0.3) * Math.tan(v.camera.fov * Math.PI / 360) * v.camera.aspect; halves.forEach((tree, i) => { tree.position.x = v.camera.position.x * 0.97 + (i ? edge : -edge); }); });

  const team = new THREE.Group(); s.add(team);
  const coat = std(0x8a5a34, 0.85), dk = std(0x3a2314, 0.9), pale = std(0xf1e4cf, 0.9), red = std(0xd01f30, 0.6), gold = std(0xf2c14e, 0.3, 0.7), skin = std(0xf0bd98, 0.8);
  const ball = new THREE.SphereGeometry(1, 20, 16);
  const put = (p: T.Object3D, geo: T.BufferGeometry, m: T.Material, x: number, y: number, z: number): T.Mesh => { const o = new THREE.Mesh(geo, m); o.position.set(x, y, z); p.add(o); return o; };
  const oval = (p: T.Object3D, m: T.Material, x: number, y: number, z: number, a: number, b = a, c = a): T.Mesh => { const o = put(p, ball, m, x, y, z); o.scale.set(a, b, c); return o; };
  const stick = (p: T.Object3D, m: T.Material, a: T.Vector3, b: T.Vector3, r: number): void => {
    const d = b.clone().sub(a), o = put(p, new THREE.CylinderGeometry(r * 0.75, r, d.length(), 8), m, 0, 0, 0);
    o.position.copy(a).add(b).multiplyScalar(0.5); o.quaternion.setFromUnitVectors(V(0, 1, 0), d.normalize());
  };
  interface Leg { hip: T.Group; knee: T.Group; ph: number; front: boolean; }
  const legs: Leg[] = [], deers: T.Group[] = [];
  [0.75, 1.75, 2.75].forEach((x, i) => {
    const d = new THREE.Group(); d.position.x = x; team.add(d); deers.push(d);
    oval(d, coat, 0, 0, 0, 0.34, 0.18, 0.17); oval(d, pale, -0.31, 0.07, 0, 0.07, 0.05, 0.05);
    stick(d, coat, V(0.22, 0.03, 0), V(0.42, 0.34, 0), 0.1); oval(d, coat, 0.48, 0.38, 0, 0.14, 0.1, 0.09);
    oval(d, i === 2 ? new THREE.MeshBasicMaterial({ color: 0xff3030 }) : dk, 0.62, 0.36, 0, 0.04);
    if (i === 2) sprite(s, 0, 0, 0, 0.35).material.color.set(0xff4040), d.add(s.children[s.children.length - 1]), d.children[d.children.length - 1].position.set(0.64, 0.36, 0.05);
    for (const z of [-0.07, 0.07]) {
      oval(d, dk, 0.52, 0.41, z, 0.018);
      stick(d, pale, V(0.43, 0.45, z), V(0.34, 0.72, z * 2.4), 0.022);
      stick(d, pale, V(0.39, 0.56, z * 1.6), V(0.5, 0.68, z * 2), 0.016); stick(d, pale, V(0.36, 0.65, z * 2), V(0.24, 0.72, z * 2.6), 0.015);
    }
    for (const [lx, front] of [[0.22, true], [-0.22, false]] as [number, boolean][]) for (const z of [-0.1, 0.1]) {
      const hip = new THREE.Group(), knee = new THREE.Group(); hip.position.set(lx, -0.08, z); knee.position.y = -0.22; d.add(hip); hip.add(knee);
      stick(hip, coat, V(0, 0, 0), V(0, -0.22, 0), 0.05); stick(knee, dk, V(0, 0, 0), V(0, -0.24, 0), 0.03);
      legs.push({ hip, knee, front, ph: i * 1.4 + (front ? 0 : 3.1) + (z > 0 ? 0.4 : 0) });
    }
    oval(d, red, 0.3, 0.14, 0, 0.05, 0.15, 0.16); oval(d, gold, 0.37, 0.08, 0.15, 0.035);
  });
  const hull = new THREE.Shape();
  hull.moveTo(-0.75, 0.2); hull.bezierCurveTo(-0.9, -0.4, -0.45, -0.35, 0, -0.35); hull.bezierCurveTo(0.45, -0.35, 0.55, -0.1, 0.45, 0.12); hull.bezierCurveTo(0.3, -0.1, 0.05, 0, -0.1, 0.02); hull.bezierCurveTo(-0.45, 0.04, -0.5, 0.2, -0.75, 0.2);
  put(team, new THREE.ExtrudeGeometry(hull, { depth: 0.4, bevelSize: 0.03, bevelThickness: 0.03 }), red, -0.35, 0, -0.2);
  for (const z of [-0.2, 0.2]) {
    put(team, new THREE.TubeGeometry(new THREE.CatmullRomCurve3([V(-1.1, -0.5, z), V(-0.4, -0.56, z), V(0.1, -0.52, z), V(0.27, -0.33, z), V(0.13, -0.27, z)]), 30, 0.03, 8), gold, 0, 0, 0);
    stick(team, gold, V(-0.75, -0.53, z), V(-0.7, -0.3, z), 0.022); stick(team, gold, V(-0.1, -0.53, z), V(-0.15, -0.3, z), 0.022);
  }
  oval(team, std(0x7a4a2a), -0.82, 0.25, 0, 0.27, 0.32, 0.22);
  oval(team, red, -0.38, 0.17, 0.03, 0.23, 0.29, 0.21); oval(team, skin, -0.32, 0.54, 0.03, 0.13);
  oval(team, pale, -0.25, 0.45, 0.07, 0.12, 0.13, 0.11); oval(team, pale, -0.32, 0.63, 0.03, 0.145, 0.04, 0.145);
  put(team, new THREE.ConeGeometry(0.125, 0.3, 20), red, -0.39, 0.77, 0.03).rotation.z = 0.55; oval(team, pale, -0.48, 0.89, 0.03, 0.05);
  oval(team, dk, -0.23, 0.56, 0.13, 0.018);
  const arm = new THREE.Group(); arm.position.set(-0.3, 0.28, 0.23); team.add(arm);
  stick(arm, red, V(0, 0, 0), V(0.22, 0.28, 0), 0.065); oval(arm, pale, 0.24, 0.31, 0, 0.065);
  stick(team, gold, V(0.05, 0.05, 0), V(3, 0.1, 0), 0.008);

  const N = 90, dust = new Float32Array(N * 3).fill(99), dgeo = new THREE.BufferGeometry();
  dgeo.setAttribute('position', new THREE.BufferAttribute(dust, 3));
  s.add(new THREE.Points(dgeo, new THREE.PointsMaterial({ map: glow, size: 0.2, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending })));
  let next = 0;
  // насыщенные ночные цвета
  const done = new Set<T.Material>();
  s.traverse(o => {
    if (!(o instanceof THREE.Mesh)) return;
    const m = o.material as T.MeshStandardMaterial;
    if (!done.has(m)) { done.add(m); m.color.convertSRGBToLinear(); }
  });
  v.tick = now => {
    const t = now / 95, p = (now / 11000 + 0.45) % 1, k = 0.82;
    team.position.set(-5.8 + p * 9.6, 1.7 + p * 0.9 + Math.sin(p * 9) * 0.25, 0); team.scale.setScalar(k); team.rotation.z = 0.08 + Math.cos(p * 9) * 0.07;
    legs.forEach(l => { const a = t + l.ph, bend = Math.max(0, Math.cos(a)) * 1.3; l.hip.rotation.z = Math.sin(a) * 0.75 + (l.front ? 0.15 : -0.3); l.knee.rotation.z = l.front ? -bend : 0.45 + bend * 0.5; });
    deers.forEach((d, i) => { d.position.y = Math.sin(t * 2 + i) * 0.04 + i * 0.05; d.rotation.z = Math.sin(t + i * 1.4) * 0.07; });
    arm.rotation.z = Math.sin(now / 160) * 0.4;
    dust.set([team.position.x - 0.8 + R() * 0.2, team.position.y - 0.3 + R() * 0.3, R() * 0.2], next * 3); next = (next + 1) % N;
    for (let i = 0; i < N; i++) dust[i * 3 + 1] -= 0.005;
    dgeo.attributes.position.needsUpdate = true;
    live.forEach(f => f(now));
    v.camera.position.set(Math.sin(now / 6000) * 0.25, 1.6, 10); v.camera.lookAt(0, 1.3, 0);
  };
})();

// заранее готовим сцены, чтобы не было рывка при первом переходе
views.forEach((v, i) => setTimeout(() => {
  const w = v.canvas.clientWidth, h = v.canvas.clientHeight;
  v.renderer.setSize(w, h, false); v.camera.aspect = w / h; v.camera.updateProjectionMatrix();
  v.tick(performance.now()); v.renderer.render(v.scene, v.camera);
}, 200 + i * 500));
let previous = 0;
function frame(now: number): void {
  requestAnimationFrame(frame);
  if (now - previous < 31) return;
  previous = now;
  for (const v of views) {
    if (!v.seen) continue;
    const w = v.canvas.clientWidth, h = v.canvas.clientHeight;
    if (v.canvas.width !== Math.floor(w * v.renderer.getPixelRatio())) { v.renderer.setSize(w, h, false); v.camera.aspect = w / h; v.camera.updateProjectionMatrix(); }
    v.tick(now); v.renderer.render(v.scene, v.camera);
  }
}
requestAnimationFrame(frame);