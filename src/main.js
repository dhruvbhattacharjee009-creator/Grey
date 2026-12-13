import * as THREE from 'three';
import './style.css';

// AFTERLIGHT v0.2 — Elarion's old downtown, inspired by late-1990s Seoul.
const $ = (id) => document.getElementById(id);
const ui = {
  loading: $('loading'), menu: $('menu'), hud: $('hud'), pause: $('pause-panel'),
  message: $('message-panel'), hint: $('interaction-hint'), error: $('error-panel')
};
let scene, camera, renderer, clock, player, yaw = 0, pitch = 0;
let running = false, paused = false, messageShown = false, nearBeacon = false;
let beacon, rain, rainPositions, rainVelocity;
const keys = new Set();
const moveInput = new THREE.Vector2();
const lookInput = { active: false, x: 0, y: 0 };
const colliders = [];
const clockTime = new THREE.Clock();

function mat(color, roughness = 0.92, emissive = 0x000000, intensity = 0) {
  return new THREE.MeshStandardMaterial({ color, roughness, metalness: 0.02, emissive, emissiveIntensity: intensity });
}
function box(w, h, d, material, x, y, z, options = {}) {
  const mesh = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), material);
  mesh.position.set(x, y, z);
  mesh.castShadow = false;
  mesh.receiveShadow = true;
  scene.add(mesh);
  if (options.collision) colliders.push({ minX: x - w / 2, maxX: x + w / 2, minZ: z - d / 2, maxZ: z + d / 2 });
  return mesh;
}
function cylinder(radiusTop, radiusBottom, height, material, x, y, z, segments = 8) {
  const mesh = new THREE.Mesh(new THREE.CylinderGeometry(radiusTop, radiusBottom, height, segments), material);
  mesh.position.set(x, y, z); scene.add(mesh); return mesh;
}
function cable(points, color = 0x202a2d, opacity = 0.85) {
  const geometry = new THREE.BufferGeometry().setFromPoints(points);
  const line = new THREE.Line(geometry, new THREE.LineBasicMaterial({ color, transparent: true, opacity }));
  scene.add(line); return line;
}
function signTexture(text, bg = '#142b31', fg = '#f0d5a0') {
  const canvas = document.createElement('canvas'); canvas.width = 512; canvas.height = 128;
  const ctx = canvas.getContext('2d');
  ctx.fillStyle = bg; ctx.fillRect(0, 0, 512, 128);
  ctx.strokeStyle = '#d6b77b'; ctx.lineWidth = 5; ctx.strokeRect(5, 5, 502, 118);
  ctx.fillStyle = fg; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.font = 'bold 62px sans-serif'; ctx.fillText(text, 256, 65, 480);
  const texture = new THREE.CanvasTexture(canvas); texture.colorSpace = THREE.SRGBColorSpace;
  return new THREE.MeshStandardMaterial({ map: texture, emissive: 0x24190c, emissiveIntensity: 0.28, roughness: 0.7 });
}
const signs = [
  signTexture('은하 다방', '#263d43', '#e8c99b'),
  signTexture('세운 전자', '#4b3027', '#f1c477'),
  signTexture('청춘 식당', '#294638', '#e9d5a6'),
  signTexture('비디오 대여', '#342c50', '#e6d0ff'),
  signTexture('24시 편의점', '#173d42', '#c5f0d9'),
  signTexture('사진관', '#49332d', '#f3d7c2')
];
const facadeColors = [0x77736b, 0x8b8173, 0x626c6a, 0x9a8c79, 0x596166, 0x887d70, 0x6d716d];
const windowMat = mat(0x52666a, 0.45, 0x203e42, 0.45);
const darkWindow = mat(0x18262b, 0.55);
const concrete = mat(0x6e7069), rust = mat(0x67483a), metal = mat(0x39464a);
const warmGlow = mat(0xd8b783, 0.5, 0xffb45c, 1.5);

function makeBuilding(x, z, w, h, d, seed) {
  const wall = mat(facadeColors[seed % facadeColors.length]);
  box(w, h, d, wall, x, h / 2, z, { collision: true });
  box(w + 0.35, 0.35, d + 0.35, mat(0x454c4a), x, h + 0.12, z);
  // Street-facing facade, window bays, projecting shopfronts and balcony rails.
  const frontZ = z + d / 2 + 0.025;
  const floors = Math.max(2, Math.floor((h - 2) / 3.1));
  const cols = Math.max(2, Math.floor(w / 2.5));
  for (let f = 0; f < floors; f++) {
    const y = 2 + f * 3.05;
    for (let c = 0; c < cols; c++) {
      const wx = x - w / 2 + (c + 0.5) * w / cols;
      const ww = Math.min(1.18, w / cols * 0.58);
      box(ww, 1.12, 0.09, seed % 4 === 0 && f === 1 ? warmGlow : (seed + c + f) % 5 === 0 ? darkWindow : windowMat, wx, y, frontZ);
      box(ww + 0.12, 0.09, 0.16, metal, wx, y - 0.62, frontZ + 0.04);
      if ((seed + c + f) % 3 === 0) {
        box(0.08, 1.35, 0.1, metal, wx - ww / 2, y, frontZ + 0.08);
        box(0.08, 1.35, 0.1, metal, wx + ww / 2, y, frontZ + 0.08);
        box(ww + 0.2, 0.07, 0.3, metal, wx, y - 0.68, frontZ + 0.14);
      }
    }
  }
  // Shopfront at street level.
  box(w * 0.72, 2.35, 0.14, darkWindow, x, 1.35, frontZ + 0.1);
  box(w * 0.82, 0.42, 0.55, mat(0x343c3b), x, 2.75, frontZ + 0.12);
  const sign = new THREE.Mesh(new THREE.BoxGeometry(w * 0.78, 0.72, 0.16), signs[seed % signs.length]);
  sign.position.set(x, 3.25, frontZ + 0.34); scene.add(sign);
  // External air conditioners, drainpipes and rooftop clutter.
  for (let i = 0; i < Math.max(1, Math.floor(w / 5)); i++) {
    const ax = x - w * 0.34 + i * (w * 0.58 / Math.max(1, Math.floor(w / 5) - 1));
    box(0.9, 0.55, 0.72, mat(0x9a9a8c), ax, Math.min(h - 1, 5 + (i % 2) * 3), frontZ + 0.35);
    box(0.7, 0.08, 0.08, metal, ax, Math.min(h - 1, 5 + (i % 2) * 3) - 0.3, frontZ + 0.74);
  }
  box(0.13, h * 0.78, 0.13, mat(0x514b43), x + w * 0.43, h * 0.42, z + d * 0.52);
  if (seed % 3 === 0) {
    cylinder(0.8, 0.8, 1.35, mat(0x53656a), x - w * 0.22, h + 0.95, z, 12);
    box(1.9, 0.12, 1.9, rust, x - w * 0.22, h + 1.7, z);
  }
  // A few rooftop aerials and laundry lines.
  if (seed % 2 === 0) {
    box(0.08, 2.2, 0.08, metal, x + w * 0.25, h + 1.2, z);
    cable([new THREE.Vector3(x - w * .2, h + .9, z + d * .2), new THREE.Vector3(x + w * .25, h + 1.4, z + d * .2)], 0x687477, .65);
  }
}
function makeStreetFurniture() {
  // Bus stop, old payphone, vending machines and newspaper boxes.
  box(5.4, 0.12, 1.7, mat(0x596365), 8.2, 0.14, 12);
  for (const x of [5.7, 10.7]) box(0.12, 2.3, 0.12, metal, x, 1.25, 12);
  box(5.1, 0.12, 1.55, mat(0x253b42), 8.2, 2.45, 12);
  box(4.8, 1.45, 0.07, mat(0x496269, .3), 8.2, 1.2, 12.75);
  box(1.05, 2.1, 0.75, mat(0x304c4b), -6.9, 1.05, 4.6);
  box(0.8, 0.12, 0.08, warmGlow, -6.9, 1.8, 5.02);
  box(0.75, 1.8, 0.7, mat(0x9b4936), -8.4, .9, 4.5);
  box(.62, .85, .08, mat(0x182b2e), -8.4, 1.15, 4.88);
  box(1.1, 1.8, .8, mat(0x3c6257), 6.8, .9, -5.4);
  box(.82, .9, .08, mat(0x152e2a), 6.8, 1.2, -4.97);
  // Parked compact 1990s-style cars (fictional, generic silhouettes).
  for (const [x, z, color] of [[-7, -17, 0x59666b], [7.2, 27, 0x8a5a43], [-7, 48, 0x526b69]]) {
    box(2.05, .72, 4.1, mat(color), x, .72, z);
    box(1.72, .65, 2.0, mat(0x27373d, .35), x, 1.35, z - .05);
    for (const dx of [-.9, .9]) for (const dz of [-1.25, 1.25]) cylinder(.34, .34, .18, mat(0x161b1d), x + dx, .42, z + dz, 12).rotation.z = Math.PI / 2;
    box(.35, .18, .08, warmGlow, x - .72, .82, z + 2.08);
    box(.35, .18, .08, mat(0x8c342c, .4, 0x66140c, .6), x + .72, .82, z + 2.08);
  }
  // A tiny street food cart and stools.
  box(2.4, .95, 1.1, mat(0x6a4b34), 12.5, .65, -20);
  box(2.6, .12, 1.3, mat(0xb7a17a), 12.5, 1.18, -20);
  box(2.3, .55, .08, signs[2], 12.5, 1.55, -20.55);
  for (const x of [11.7, 13.1]) cylinder(.25, .25, .42, rust, x, .23, -18.9, 8);
  // Subway entrance marker, stairs and railings.
  box(3.6, .22, 2.1, mat(0x283a3d), -12.5, .16, 33);
  box(3.1, .16, .12, signs[4], -12.5, 2.35, 32.0);
  for (let i = 0; i < 5; i++) box(2.6, .13, .32, concrete, -12.5, .15 + i * .12, 33.5 + i * .38);
  for (const x of [-14, -11]) box(.09, 1.1, .09, metal, x, .8, 33);
}
function makeLamp(x, z) {
  box(.14, 4.5, .14, metal, x, 2.25, z);
  box(.9, .13, .18, warmGlow, x - .28, 4.48, z);
  const light = new THREE.PointLight(0xd9a96e, 5.5, 10, 2);
  light.position.set(x - .3, 4.15, z); scene.add(light);
}
function makeRain() {
  const count = 650;
  rainPositions = new Float32Array(count * 3); rainVelocity = new Float32Array(count);
  for (let i = 0; i < count; i++) {
    rainPositions[i * 3] = (Math.random() - .5) * 95;
    rainPositions[i * 3 + 1] = Math.random() * 38;
    rainPositions[i * 3 + 2] = (Math.random() - .5) * 95;
    rainVelocity[i] = 12 + Math.random() * 10;
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(rainPositions, 3));
  rain = new THREE.Points(geo, new THREE.PointsMaterial({ color: 0x9cb9c5, size: .075, transparent: true, opacity: .43, depthWrite: false }));
  scene.add(rain);
}
function makeCity() {
  scene.background = new THREE.Color(0x101a20);
  scene.fog = new THREE.FogExp2(0x18252b, .0145);
  scene.add(new THREE.HemisphereLight(0x9eb5bd, 0x17191a, 1.15));
  const moon = new THREE.DirectionalLight(0x9eb6c2, .65); moon.position.set(-25, 42, 20); scene.add(moon);
  box(180, 1, 180, mat(0x24292a), 0, -.58, 0);
  // Main road and narrow side streets: the old downtown grid.
  box(12, .08, 160, mat(0x171e21), 0, .02, 0);
  box(160, .08, 10, mat(0x171e21), 0, .025, 0);
  const sidewalk = mat(0x555754), curb = mat(0x77756b);
  for (const side of [-1, 1]) {
    box(3.1, .22, 160, sidewalk, side * 7.55, .04, 0);
    box(.22, .28, 160, curb, side * 6.05, .05, 0);
    for (let z = -72; z <= 72; z += 6) {
      box(1.3, .035, .12, mat(0x3e4748), side * 7.55, .17, z);
    }
  }
  for (let z = -70; z <= 70; z += 9) box(.12, .02, 2.3, mat(0x777b72), 0, .08, z, { });
  // Small side lanes crossing the central road.
  for (const z of [-54, -18, 18, 54]) {
    box(64, .07, 5.5, mat(0x202629), 0, .035, z);
    for (const side of [-1, 1]) box(64, .18, .35, curb, 0, .09, z + side * 3.0);
  }
  // Dense but readable blocks: low-rise brick/concrete villas, shops and offices.
  let seed = 1;
  for (const x of [-16, 16, -31, 31]) {
    for (const z of [-61, -42, -23, -4, 15, 34, 53, 68]) {
      if (x === -31 && z === -42) continue; // leave the signal courtyard open
      if (x === 31 && z === 34) continue; // subway forecourt
      const w = x === -16 || x === 16 ? 8 + (seed % 3) * 1.3 : 9 + (seed % 2) * 1.8;
      const d = 10 + (seed % 3) * 1.5;
      const h = 8.5 + (seed % 5) * 2.5;
      makeBuilding(x, z, w, h, d, seed++);
    }
  }
  // Signal tower, a stark landmark rising above the older neighborhood.
  box(8, 43, 8, mat(0x303b3e), -31, 21.5, -42, { collision: true });
  box(9, .5, 9, mat(0x596467), -31, 43.2, -42);
  for (let y = 5; y < 42; y += 5) box(8.3, .12, 8.3, mat(0x697679), -31, y, -42);
  beacon = new THREE.Mesh(new THREE.OctahedronGeometry(1.05, 1), new THREE.MeshStandardMaterial({ color: 0x9be4d4, emissive: 0x43d9c0, emissiveIntensity: 3 }));
  beacon.position.set(-31, 46, -42); scene.add(beacon);
  const beam = new THREE.PointLight(0x63d8c6, 38, 48, 1.8); beam.position.set(-31, 43, -42); scene.add(beam);
  makeStreetFurniture();
  for (let z = -66; z <= 66; z += 22) { makeLamp(-5.2, z); makeLamp(5.2, z + 7); }
  // Utility poles and sagging overhead wires, a defining old-neighborhood silhouette.
  for (const x of [-9.8, 9.8]) {
    for (let z = -65; z <= 65; z += 26) {
      box(.16, 7.5, .16, mat(0x3b4140), x, 3.75, z);
      box(1.8, .13, .13, metal, x, 6.9, z);
    }
    for (let z = -65; z < 65; z += 26) {
      cable([new THREE.Vector3(x, 7.05, z), new THREE.Vector3(x + .2, 6.2, z + 13), new THREE.Vector3(x, 7.05, z + 26)], 0x273235, .8);
    }
  }
  // Distant apartment blocks, softened into the night haze.
  for (const x of [-68, 68]) for (const z of [-42, 0, 42]) {
    box(12, 28, 13, mat(0x394449), x, 14, z);
    for (let f = 0; f < 7; f++) for (let c = 0; c < 3; c++) {
      box(1.1, 1.15, .08, (f + c) % 4 === 0 ? warmGlow : windowMat, x - 3.5 + c * 3.5, 4 + f * 3.2, z + 6.55);
    }
  }
  makeRain();
}
function init() {
  try {
    renderer = new THREE.WebGLRenderer({ antialias: false, powerPreference: 'low-power', alpha: false });
  } catch (error) { ui.error.classList.remove('hidden'); return; }
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.2));
  renderer.setSize(innerWidth, innerHeight);
  renderer.shadowMap.enabled = false;
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.18;
  $('app').prepend(renderer.domElement);
  scene = new THREE.Scene();
  camera = new THREE.PerspectiveCamera(72, innerWidth / innerHeight, .1, 230);
  player = new THREE.Vector3(0, 0, 10);
  camera.position.set(player.x, 1.65, player.z);
  clock = new THREE.Clock();
  makeCity();
  window.addEventListener('resize', resize);
  renderer.setAnimationLoop(animate);
  setTimeout(() => ui.loading.classList.add('done'), 1250);
}
function resize() {
  if (!camera || !renderer) return;
  camera.aspect = innerWidth / innerHeight; camera.updateProjectionMatrix();
  renderer.setSize(innerWidth, innerHeight);
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.2));
}
function startGame() {
  ui.menu.classList.add('leaving'); ui.hud.classList.remove('hidden');
  running = true; paused = false; clock.getDelta();
  if (matchMedia('(pointer:fine)').matches && innerWidth > 800) renderer.domElement.requestPointerLock?.();
}
function pauseGame() { paused = true; ui.pause.classList.remove('hidden'); document.exitPointerLock?.(); }
function resumeGame() {
  paused = false; ui.pause.classList.add('hidden');
  if (matchMedia('(pointer:fine)').matches && innerWidth > 800) renderer.domElement.requestPointerLock?.();
}
function restart() { location.reload(); }
function showMessage() {
  if (messageShown) return;
  messageShown = true; paused = true; ui.message.classList.remove('hidden'); ui.hint.classList.remove('visible');
  $('message-panel').querySelector('.message-label').textContent = 'INCOMING TRANSMISSION / 001 — EULJIRO';
  $('message-panel').querySelector('p').textContent = '“This district remembers the city before the blackout. Look for the old station beneath the blue sign.”';
  $('message-panel').querySelector('.message-secondary').textContent = '“The tower is only a relay. The answer is underground.”';
  $('hud').querySelector('.objective strong').textContent = 'Find the old station';
  $('hud').querySelector('.objective-sub').textContent = 'The signal points toward the subway entrance.';
}
function closeMessage() { ui.message.classList.add('hidden'); paused = false; }
function collides(x, z) {
  const r = .48;
  return colliders.some(c => x + r > c.minX && x - r < c.maxX && z + r > c.minZ && z - r < c.maxZ);
}
function updatePlayer(dt) {
  if (!running || paused) return;
  const forward = (keys.has('KeyW') || keys.has('ArrowUp') ? 1 : 0) - (keys.has('KeyS') || keys.has('ArrowDown') ? 1 : 0) + moveInput.y;
  const strafe = (keys.has('KeyD') || keys.has('ArrowRight') ? 1 : 0) - (keys.has('KeyA') || keys.has('ArrowLeft') ? 1 : 0) + moveInput.x;
  const v = new THREE.Vector3(strafe, 0, forward);
  if (v.lengthSq() > 1) v.normalize();
  const speed = keys.has('ShiftLeft') ? 7 : 4.8;
  const dx = (Math.sin(yaw) * v.z + Math.cos(yaw) * v.x) * speed * dt;
  const dz = (Math.cos(yaw) * v.z - Math.sin(yaw) * v.x) * speed * dt;
  const nx = THREE.MathUtils.clamp(player.x + dx, -76, 76);
  const nz = THREE.MathUtils.clamp(player.z + dz, -76, 76);
  if (!collides(nx, player.z)) player.x = nx;
  if (!collides(player.x, nz)) player.z = nz;
  camera.position.set(player.x, 1.65, player.z);
  camera.rotation.order = 'YXZ'; camera.rotation.y = yaw; camera.rotation.x = pitch;
  nearBeacon = Math.hypot(player.x + 31, player.z + 42) < 5.8;
  ui.hint.classList.toggle('visible', nearBeacon && !messageShown);
  if (rain) {
    const p = rain.geometry.attributes.position;
    for (let i = 0; i < rainVelocity.length; i++) {
      let y = p.getY(i) - rainVelocity[i] * dt;
      if (y < 0) y = 34 + Math.random() * 5;
      p.setY(i, y);
      p.setX(i, player.x + (rainPositions[i * 3] - player.x) * .0 + ((i * 17) % 95 - 47));
      p.setZ(i, player.z + ((i * 29) % 95 - 47));
    }
    p.needsUpdate = true;
    rain.position.set(0, 0, 0);
  }
  if (beacon) { beacon.rotation.y += dt * .4; beacon.position.y = 46 + Math.sin(performance.now() * .001) * .45; }
}
function animate() {
  const dt = Math.min(clock.getDelta(), .04);
  updatePlayer(dt);
  if (renderer && scene && camera) renderer.render(scene, camera);
}
function interact() { if (nearBeacon && !messageShown) showMessage(); }
$('start-button').addEventListener('click', startGame);
$('pause-button').addEventListener('click', pauseGame);
$('resume-button').addEventListener('click', resumeGame);
$('restart-button').addEventListener('click', restart);
$('interact-button').addEventListener('click', interact);
$('close-message').addEventListener('click', closeMessage);
window.addEventListener('keydown', e => {
  keys.add(e.code);
  if (e.code === 'KeyE') interact();
  if (e.code === 'Escape' && running && !paused) pauseGame();
});
window.addEventListener('keyup', e => keys.delete(e.code));
document.addEventListener('mousemove', e => {
  if (document.pointerLockElement === renderer?.domElement) {
    yaw -= e.movementX * .0022;
    pitch = THREE.MathUtils.clamp(pitch - e.movementY * .0018, -1.15, 1.15);
  }
});
const joy = $('joystick'), knob = $('joystick-knob');
let joyPointer = null;
joy.addEventListener('pointerdown', e => { joyPointer = e.pointerId; joy.setPointerCapture(e.pointerId); moveJoy(e); });
joy.addEventListener('pointermove', e => { if (e.pointerId === joyPointer) moveJoy(e); });
function moveJoy(e) {
  const r = joy.getBoundingClientRect();
  let x = (e.clientX - r.left - r.width / 2) / 42;
  let y = (e.clientY - r.top - r.height / 2) / 42;
  const length = Math.hypot(x, y);
  if (length > 1) { x /= length; y /= length; }
  moveInput.set(x, -y);
  knob.style.transform = `translate(${x * 25}px, ${y * 25}px)`;
}
function resetJoy() { joyPointer = null; moveInput.set(0, 0); knob.style.transform = 'translate(0,0)'; }
joy.addEventListener('pointerup', resetJoy);
joy.addEventListener('pointercancel', resetJoy);
document.addEventListener('pointerdown', e => {
  if (e.pointerType === 'touch' && e.clientX > innerWidth * .42 && !e.target.closest('#joystick,button')) {
    lookInput.active = true; lookInput.x = e.clientX; lookInput.y = e.clientY;
  }
});
document.addEventListener('pointermove', e => {
  if (lookInput.active && e.pointerType === 'touch') {
    const dx = e.clientX - lookInput.x, dy = e.clientY - lookInput.y;
    lookInput.x = e.clientX; lookInput.y = e.clientY;
    yaw -= dx * .006; pitch = THREE.MathUtils.clamp(pitch - dy * .004, -1.15, 1.15);
  }
});
document.addEventListener('pointerup', () => lookInput.active = false);
document.addEventListener('pointercancel', () => lookInput.active = false);
init();
