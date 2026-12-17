import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { getTorontoTime } from '../utils/torontoTime.js';

const DEG = Math.PI / 180;
const TWO_PI = Math.PI * 2;
const MM = 0.1; // 1 mm = 0.1 world units (21mm case radius = 2.1 world units)

// Exact Calibre 5.2 Pivot Axes (in mm)
const AXES = {
  centre: [0, 0],
  barrel: [5.2451, 6.2509],
  third: [-2.3927, -5.3383],
  fourth: [0, -9.6],
  escape: [-3.6178, -10.9168],
  fork: [-6.4757, -9.2668],
  balance: [-9.8532, -7.3168],
  minuteWheel: [-5.6382, -2.0521],
  crownWheel: [12.4659, 1.1948]
};

// Exact Calibre 5.2 Non-Linear Staggered Explode Curve
const SPAN_MAX = 71;
const EXP_WINDOW = 0.45;
const BU = [-64, -58, -52, -47, -40, -36, -32, -30, -26, -22, -20, -18, -16, -15, -14, -12, -10, 0, 11, 12, 13, 14, 15, 17, 20, 26, 28.5, 33, 35, 37, 44, 48, 52];
const XU = [-100, -94, -87, -80, -73, -67.5, -61.5, -57, -50, -43.5, -39, -34.5, -30, -26, -22, -17.5, -13, 0, 10, 12.5, 15, 17.5, 20, 24, 29, 37, 40.5, 46, 49.5, 53, 61, 65.5, 70];

function mapExplodeZ(z) {
  const n = BU.length;
  if (z <= BU[0]) return XU[0] + (z - BU[0]);
  if (z >= BU[n - 1]) return XU[n - 1] + (z - BU[n - 1]);
  let i = 1;
  while (z > BU[i]) i++;
  return XU[i - 1] + ((XU[i] - XU[i - 1]) * (z - BU[i - 1])) / (BU[i] - BU[i - 1]);
}

const quintic = (t) => t * t * t * (t * (t * 6 - 15) + 10);

function partCurve(u) {
  if (u <= 0) return 0;
  if (u >= 1) return 1;
  if (u < 0.84) return 1.011 * quintic(1 - Math.pow(1 - u / 0.84, 1.3));
  const k = (u - 0.84) / 0.16;
  return 1 + 0.011 * (1 - k * k * (3 - 2 * k));
}

function twistBell(u) {
  const k = (u - 0.1) / 0.74;
  if (k <= 0 || k >= 1) return 0;
  const b = 4 * k * (1 - k);
  return b * b;
}

function makeFinishTex(kind) {
  if (kind === 'alligatorColor' || kind === 'alligatorBump') {
    const W = 512, H = 1024;
    const c = document.createElement('canvas');
    c.width = W;
    c.height = H;
    const g = c.getContext('2d');
    const isColor = kind === 'alligatorColor';
    g.fillStyle = isColor ? '#03060e' : '#181818';
    g.fillRect(0, 0, W, H);

    const colWidths = [56, 76, 124, 124, 76, 56];
    let xCursor = 0;
    for (let ci = 0; ci < colWidths.length; ci++) {
      const cw = colWidths[ci];
      const isCenter = ci === 2 || ci === 3;
      const rowH = isCenter ? 62 : 42;
      const rows = Math.ceil(H / rowH) + 1;
      for (let ri = -1; ri < rows; ri++) {
        const jitterY = Math.sin(ri * 1.9 + ci * 2.7) * 4 + (ci % 2) * (rowH * 0.35);
        const sx = xCursor + 3.5;
        const sy = ri * rowH + jitterY + 3.5;
        const sw = cw - 7;
        const sh = rowH - 7;
        const rad = isCenter ? 10 : 14;

        if (isColor) {
          const shade = 0.88 + 0.24 * Math.sin(ri * 3.1 + ci * 1.7);
          const rg = g.createRadialGradient(sx + sw * 0.48, sy + sh * 0.45, 2, sx + sw * 0.5, sy + sh * 0.5, Math.max(sw, sh) * 0.72);
          const r1 = Math.round(14 * shade), g1 = Math.round(32 * shade), b1 = Math.round(74 * shade);
          const r2 = Math.round(7 * shade), g2 = Math.round(16 * shade), b2 = Math.round(40 * shade);
          rg.addColorStop(0, `rgb(${r1},${g1},${b1})`);
          rg.addColorStop(0.75, `rgb(${r2},${g2},${b2})`);
          rg.addColorStop(1, '#040915');
          g.fillStyle = rg;
        } else {
          const bg = g.createRadialGradient(sx + sw * 0.5, sy + sh * 0.5, 2, sx + sw * 0.5, sy + sh * 0.5, Math.max(sw, sh) * 0.68);
          bg.addColorStop(0, '#f2f2f2');
          bg.addColorStop(0.72, '#b8b8b8');
          bg.addColorStop(1, '#2a2a2a');
          g.fillStyle = bg;
        }
        g.beginPath();
        g.roundRect(sx, sy, sw, sh, rad);
        g.fill();
      }
      xCursor += cw;
    }
    const tex = new THREE.CanvasTexture(c);
    tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
    if (isColor) tex.colorSpace = THREE.SRGBColorSpace;
    tex.anisotropy = 8;
    return tex;
  }

  const S = 512;
  const c = document.createElement('canvas');
  c.width = S;
  c.height = S;
  const g = c.getContext('2d');
  const half = S / 2;

  if (kind === 'geneva') {
    const stripes = 10, w = S / stripes;
    g.save();
    g.translate(half, half);
    g.rotate(0.52);
    g.translate(-S, -S);
    for (let i = 0; i < stripes * 3; i++) {
      const grd = g.createLinearGradient(i * w, 0, (i + 1) * w, 0);
      grd.addColorStop(0, '#555555');
      grd.addColorStop(0.14, '#f0f0f0');
      grd.addColorStop(0.5, '#bebebe');
      grd.addColorStop(0.86, '#f6f6f6');
      grd.addColorStop(1, '#4c4c4c');
      g.fillStyle = grd;
      g.fillRect(i * w, 0, w + 1, S * 3);
    }
    g.restore();
  } else if (kind === 'perlage') {
    g.fillStyle = '#9a9a9a';
    g.fillRect(0, 0, S, S);
    const step = 24;
    for (let y = 0; y <= S + step; y += step * 0.74) {
      const ox = (Math.round(y / (step * 0.74)) % 2) * (step * 0.5);
      for (let x = -step; x <= S + step; x += step) {
        const rg = g.createRadialGradient(x + ox, y, 1, x + ox, y, step * 0.55);
        rg.addColorStop(0, '#f5f5f5');
        rg.addColorStop(0.62, '#b4b4b4');
        rg.addColorStop(1, '#686868');
        g.fillStyle = rg;
        g.beginPath();
        g.arc(x + ox, y, step * 0.55, 0, TWO_PI);
        g.fill();
      }
    }
  } else if (kind === 'sunray') {
    g.fillStyle = '#888888';
    g.fillRect(0, 0, S, S);
    g.save();
    g.translate(half, half);
    for (let i = 0; i < 720; i++) {
      g.rotate(TWO_PI / 720);
      g.strokeStyle = i % 2 === 0 ? 'rgba(255,255,255,0.28)' : 'rgba(0,0,0,0.28)';
      g.lineWidth = 1.1;
      g.beginPath();
      g.moveTo(2, 0);
      g.lineTo(S, 0);
      g.stroke();
    }
    g.restore();
  } else if (kind === 'snailed') {
    g.fillStyle = '#949494';
    g.fillRect(0, 0, S, S);
    for (let r = 2; r < S * 0.72; r += 3.5) {
      g.strokeStyle = Math.floor(r / 3.5) % 2 === 0 ? 'rgba(255,255,255,0.34)' : 'rgba(25,25,25,0.34)';
      g.lineWidth = 1.3;
      g.beginPath();
      g.arc(half, half, r, 0, TWO_PI);
      g.stroke();
    }
  }

  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  if (kind === 'geneva' || kind === 'perlage') tex.repeat.set(0.075, 0.075);
  else {
    tex.repeat.set(1 / 38, 1 / 38);
    tex.offset.set(0.5, 0.5);
  }
  return tex;
}

function latheZ(profile, segs = 72) {
  const pts = profile.map(([r, z]) => new THREE.Vector2(Math.max(0, r), z));
  const geo = new THREE.LatheGeometry(pts, segs);
  geo.rotateX(Math.PI / 2);
  return geo;
}

function extrudeMM(shape, depth, z0, bevel = 0.035) {
  const b = Math.min(bevel, depth * 0.35);
  const geo = new THREE.ExtrudeGeometry(shape, {
    depth: Math.max(0.01, depth - 2 * b),
    bevelEnabled: b > 0.003,
    bevelThickness: b,
    bevelSize: b,
    bevelSegments: 2,
    curveSegments: 28
  });
  geo.translate(0, 0, z0 + b);
  const pos = geo.attributes.position;
  const uv = geo.attributes.uv;
  for (let i = 0; i < pos.count; i++) uv.setXY(i, pos.getX(i), pos.getY(i));
  uv.needsUpdate = true;
  return geo;
}

function holeCircle(x, y, r) {
  const p = new THREE.Path();
  p.absarc(x, y, r, 0, TWO_PI, true);
  return p;
}

function makeGearGeo({ teeth, module, thickness, zMid, form = 'wheel', spokes = 0, hubR = 0.85, rimW = 0.48, boreR = 0.24, tipR }) {
  const pitchR = (teeth * module) / 2;
  const step = TWO_PI / teeth;
  const shape = new THREE.Shape();

  if (form === 'club') {
    const tip = tipR ?? pitchR;
    const root = tip * 0.72;
    const sc = step / (24 * DEG);
    for (let i = 0; i < teeth; i++) {
      const base = i * step;
      const pt = (rad, d) => [rad * Math.cos(base + d * DEG * sc), rad * Math.sin(base + d * DEG * sc)];
      const pts = [pt(root, -9.5), pt(tip - 0.36, -5.4), pt(tip - 0.1, -7.2), pt(tip, 0), pt(tip - 0.32, -1.8), pt(root, 4.2)];
      pts.forEach(([x, y], k) => (i === 0 && k === 0 ? shape.moveTo(x, y) : shape.lineTo(x, y)));
    }
    shape.closePath();
  } else {
    const isPin = form === 'pinion';
    const root = Math.max(0.12, pitchR - (isPin ? 1.6 : 1.48) * module);
    const tip = tipR ?? pitchR + (isPin ? 0.85 : 1.3) * module;
    const ha = ((isPin ? 0.56 : 0.72) * module) / pitchR;
    const ta = ha * 0.42;
    for (let i = 0; i < teeth; i++) {
      const b = i * step;
      const pts = [
        [root, b - step * 0.5], [root, b - ha * 1.15], [pitchR, b - ha],
        [tip, b - ta], [tip, b + ta], [pitchR, b + ha], [root, b + ha * 1.15]
      ];
      pts.forEach(([r, a], k) => {
        const x = r * Math.cos(a), y = r * Math.sin(a);
        i === 0 && k === 0 ? shape.moveTo(x, y) : shape.lineTo(x, y);
      });
    }
    shape.closePath();
  }

  if (boreR > 0) shape.holes.push(holeCircle(0, 0, boreR));

  const innerRim = (form === 'club' ? (tipR ?? pitchR) * 0.72 : pitchR - 1.48 * module) - rimW;
  if (spokes > 0 && innerRim > hubR + 0.2) {
    const sec = TWO_PI / spokes;
    const pad = Math.min(0.26, 0.22 / hubR);
    for (let s = 0; s < spokes; s++) {
      const a0 = s * sec + pad, a1 = (s + 1) * sec - pad;
      if (a1 <= a0 + 0.08) continue;
      const h = new THREE.Path();
      h.moveTo(hubR * Math.cos(a0), hubR * Math.sin(a0));
      h.absarc(0, 0, hubR, a0, a1, false);
      h.lineTo(innerRim * Math.cos(a1), innerRim * Math.sin(a1));
      h.absarc(0, 0, innerRim, a1, a0, true);
      h.closePath();
      shape.holes.push(h);
    }
  }
  return extrudeMM(shape, thickness, zMid - thickness / 2, Math.min(0.02, thickness * 0.22));
}

function makeLumeHaloTexture() {
  const W = 128, H = 256;
  const c = document.createElement('canvas');
  c.width = W;
  c.height = H;
  const g = c.getContext('2d');
  g.clearRect(0, 0, W, H);
  for (let i = 28; i >= 1; i--) {
    const t = i / 28;
    const alpha = Math.pow(1 - t, 2.25) * 0.14;
    g.fillStyle = `rgba(40, 255, 85, ${alpha.toFixed(4)})`;
    const bw = 20 + t * 94;
    const bh = 132 + t * 112;
    g.beginPath();
    g.roundRect((W - bw) * 0.5, (H - bh) * 0.5, bw, bh, bw * 0.5);
    g.fill();
  }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/**
 * Initializes the Calibre 5.2 3D watch WebGL scene, scroll disassembly engine,
 * and Night Lume state controller.
 */
export function initCalibreWatch({ canvas, readoutEl, onThemeChange }) {
  if (!canvas) return null;

  const DAY_LUME_COLOR = new THREE.Color('#F2F6F3');
  const NIGHT_LUME_COLOR = new THREE.Color('#4CFF72');
  const lumeMat = new THREE.MeshBasicMaterial({
    color: DAY_LUME_COLOR.clone(),
    toneMapped: false
  });

  const lumeHaloMat = new THREE.MeshBasicMaterial({
    map: makeLumeHaloTexture(),
    color: new THREE.Color('#39FF5A'),
    transparent: true,
    opacity: 0,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    toneMapped: false,
    side: THREE.DoubleSide
  });

  function createLumeStripWithHalo(w, len, zCenter, xOff = 0, yOff = 0) {
    const grp = new THREE.Group();
    const strip = new THREE.Mesh(new THREE.BoxGeometry(w, len, 0.055), lumeMat);
    strip.position.set(xOff, yOff, zCenter);
    grp.add(strip);

    const halo = new THREE.Mesh(new THREE.PlaneGeometry(w * 4.4 + 0.72, len * 1.48 + 0.85), lumeHaloMat);
    halo.position.set(xOff, yOff, zCenter + 0.04);
    halo.renderOrder = 8;
    grp.add(halo);
    return grp;
  }

  let isNightLume = false;
  let isDarkBackdrop = false;
  let targetLume = 0;
  let lumeAmount = 0;

  function notifyTheme() {
    const darkActive = isNightLume || isDarkBackdrop;
    document.documentElement.classList.toggle('dark', darkActive);
    onThemeChange?.({ isNightLume, isDarkBackdrop, darkActive });
  }

  let lastAutoNight = false;
  let manualThemeOverride = false;

  function applyNightLume(on) {
    isNightLume = on;
    isDarkBackdrop = on;
    targetLume = on ? 1 : 0;
    notifyTheme();
  }

  function toggleNightLume() {
    manualThemeOverride = true;
    if (isNightLume) {
      applyNightLume(false);
    } else {
      applyNightLume(true);
    }
  }

  function toggleStudioBackdrop() {
    manualThemeOverride = true;
    if (isNightLume) {
      isNightLume = false;
      targetLume = 0;
      isDarkBackdrop = false;
    } else {
      isDarkBackdrop = !isDarkBackdrop;
    }
    notifyTheme();
  }

  function syncTorontoSunTheme(force = false) {
    const { isNight } = getTorontoTime();
    if (force || isNight !== lastAutoNight) {
      lastAutoNight = isNight;
      if (!force) manualThemeOverride = false;
      if (!manualThemeOverride || force) {
        applyNightLume(isNight);
      }
    }
  }

  syncTorontoSunTheme(true);
  lumeAmount = targetLume;

  setInterval(() => syncTorontoSunTheme(false), 15000);
  document.addEventListener('visibilitychange', () => {
    if (!document.hidden) syncTorontoSunTheme(false);
  });

  const renderer = new THREE.WebGLRenderer({
    canvas,
    antialias: true,
    alpha: true,
    powerPreference: 'high-performance'
  });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  renderer.setSize(window.innerWidth, window.innerHeight);
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.12;
  renderer.setClearColor(0x000000, 0);

  const scene = new THREE.Scene();
  const pmrem = new THREE.PMREMGenerator(renderer);
  const roomEnv = new RoomEnvironment();
  scene.environment = pmrem.fromScene(roomEnv, 0.035).texture;
  scene.environmentIntensity = 1.15;
  roomEnv.dispose();
  pmrem.dispose();

  const keyLight = new THREE.DirectionalLight(0xfff3e2, 2.5);
  keyLight.position.set(-8, 12, 16);
  scene.add(keyLight);

  const rimLight = new THREE.DirectionalLight(0xc8e0ff, 2.1);
  rimLight.position.set(14, 9, -15);
  scene.add(rimLight);

  const backStudioLight = new THREE.DirectionalLight(0xfff6ea, 1.9);
  backStudioLight.position.set(16, 7, -12);
  scene.add(backStudioLight);

  const dialLumeLight = new THREE.PointLight(0x36ff62, 0, 5.5, 1.6);
  dialLumeLight.position.set(0, 0, 1.15);
  scene.add(dialLumeLight);

  const camera = new THREE.PerspectiveCamera(32, window.innerWidth / window.innerHeight, 0.05, 250);

  function applyCameraShift() {
    const w = Math.max(1, window.innerWidth);
    const h = Math.max(1, window.innerHeight);
    camera.aspect = w / h;
    const shiftPx = w >= 1100 ? 150 : w >= 768 ? 95 : 0;
    if (shiftPx > 0) {
      camera.setViewOffset(w, h, -shiftPx, 0, w, h);
    } else {
      camera.clearViewOffset();
    }
    camera.updateProjectionMatrix();
  }
  applyCameraShift();

  const texGeneva = makeFinishTex('geneva');
  const texPerlage = makeFinishTex('perlage');
  const texSunray = makeFinishTex('sunray');
  const texSnailed = makeFinishTex('snailed');
  const texAlligatorColor = makeFinishTex('alligatorColor');
  const texAlligatorBump = makeFinishTex('alligatorBump');

  const M = {
    steelPol: new THREE.MeshStandardMaterial({ color: 0xdedfe3, metalness: 1.0, roughness: 0.06 }),
    steelBrush: new THREE.MeshStandardMaterial({ color: 0xcfd2d8, metalness: 1.0, roughness: 0.24 }),
    rhodium: new THREE.MeshStandardMaterial({ color: 0xe8e6e2, metalness: 1.0, roughness: 0.08 }),
    germanGeneva: new THREE.MeshStandardMaterial({ color: 0xcbc0ac, metalness: 1.0, roughness: 0.23, bumpMap: texGeneva, bumpScale: 0.03 }),
    germanPerlage: new THREE.MeshStandardMaterial({ color: 0xc4b9a5, metalness: 1.0, roughness: 0.27, bumpMap: texPerlage, bumpScale: 0.028 }),
    brass: new THREE.MeshStandardMaterial({ color: 0xdca54a, metalness: 1.0, roughness: 0.20, bumpMap: texSnailed, bumpScale: 0.015 }),
    brassBack: new THREE.MeshStandardMaterial({ color: 0xc89b4b, metalness: 1.0, roughness: 0.25, bumpMap: texSnailed, bumpScale: 0.014 }),
    gold: new THREE.MeshStandardMaterial({ color: 0xf7bf56, metalness: 1.0, roughness: 0.12 }),
    blued: new THREE.MeshPhysicalMaterial({ color: 0x163ce0, metalness: 1.0, roughness: 0.12, clearcoat: 1.0, clearcoatRoughness: 0.05 }),
    spring: new THREE.MeshStandardMaterial({ color: 0x67768e, metalness: 1.0, roughness: 0.26 }),
    dialBlue: new THREE.MeshPhysicalMaterial({ color: 0x0e286b, metalness: 0.82, roughness: 0.25, bumpMap: texSunray, bumpScale: 0.014, clearcoat: 0.5, clearcoatRoughness: 0.06 }),
    dialSub: new THREE.MeshPhysicalMaterial({ color: 0x0b215a, metalness: 0.82, roughness: 0.29, bumpMap: texSnailed, bumpScale: 0.018, clearcoat: 0.45 }),
    ruby: new THREE.MeshPhysicalMaterial({ color: 0xd10a30, emissive: 0x3b020c, metalness: 0.04, roughness: 0.04, clearcoat: 1.0 }),
    sapphireFront: new THREE.MeshPhysicalMaterial({ color: 0xdcecff, metalness: 0.0, roughness: 0.02, transparent: true, opacity: 0.13, depthWrite: false, clearcoat: 1.0, clearcoatRoughness: 0.02 }),
    sapphireBack: new THREE.MeshPhysicalMaterial({
      color: 0x5662d8,
      emissive: 0x1e2568,
      emissiveIntensity: 0.42,
      metalness: 0.05,
      roughness: 0.05,
      transparent: true,
      opacity: 0.28,
      depthWrite: false,
      clearcoat: 1.0,
      clearcoatRoughness: 0.03,
      side: THREE.DoubleSide
    }),
    leather: new THREE.MeshPhysicalMaterial({
      color: 0xffffff,
      map: texAlligatorColor,
      bumpMap: texAlligatorBump,
      bumpScale: 0.065,
      metalness: 0.02,
      roughness: 0.36,
      clearcoat: 0.46,
      clearcoatRoughness: 0.18
    }),
    stitch: new THREE.MeshStandardMaterial({ color: 0x1d2b4f, roughness: 0.58, metalness: 0.0 }),
    gasket: new THREE.MeshStandardMaterial({ color: 0x14171d, roughness: 0.72, metalness: 0.0 })
  };

  const calibreRoot = new THREE.Group();
  calibreRoot.scale.setScalar(MM);
  scene.add(calibreRoot);

  const parts = [];
  function regPart({ mesh, pos = [0, 0, 0], rot = [0, 0, 0], expZ = 0, expX = 0, expY = 0, twist = 0, kin = null, axis = [0, 0, 1] }) {
    const holder = new THREE.Group();
    holder.add(mesh);
    const restQ = new THREE.Quaternion().setFromEuler(new THREE.Euler(rot[0], rot[1], rot[2]));
    holder.position.set(pos[0], pos[1], pos[2]);
    holder.quaternion.copy(restQ);
    calibreRoot.add(holder);
    const span = Math.max(Math.abs(expZ), Math.abs(expX), Math.abs(expY));
    const order = 1 - Math.min(1, span / SPAN_MAX);
    parts.push({
      holder,
      pos,
      restQ,
      expZ,
      expX,
      expY,
      twist,
      kin,
      order,
      axisVec: new THREE.Vector3(axis[0], axis[1], axis[2]).normalize()
    });
    return holder;
  }

  function makeScrew(r, h, matUse = M.blued) {
    const grp = new THREE.Group();
    grp.add(new THREE.Mesh(latheZ([[0, -h * 1.9], [r * 0.45, -h * 1.9], [r * 0.45, 0], [r, 0], [r, h], [0, h]], 20), matUse));
    const slot = new THREE.Mesh(new THREE.BoxGeometry(r * 1.9, Math.max(0.09, r * 0.24), h * 0.45), M.gasket);
    slot.position.z = h * 0.86;
    grp.add(slot);
    return grp;
  }

  function makeChaton(rOut, rIn) {
    const grp = new THREE.Group();
    grp.add(new THREE.Mesh(latheZ([[rIn, -0.25], [rOut, -0.25], [rOut, 0.06], [rIn, 0.06], [rIn, -0.25]], 28), M.gold));
    grp.add(new THREE.Mesh(latheZ([[0, -0.25], [rIn, -0.25], [rIn * 0.6, 0.1], [0, 0.12]], 24), M.ruby));
    return grp;
  }

  function makeRibbon(pts, width, z0, z1, matUse = M.steelBrush) {
    const shape = new THREE.Shape();
    const left = [], right = [], n = pts.length;
    for (let i = 0; i < n; i++) {
      const p0 = pts[Math.max(0, i - 1)], p1 = pts[Math.min(n - 1, i + 1)];
      const a = Math.atan2(p1[1] - p0[1], p1[0] - p0[0]);
      const hw = width * 0.5;
      left.push([pts[i][0] - Math.sin(a) * hw, pts[i][1] + Math.cos(a) * hw]);
      right.push([pts[i][0] + Math.sin(a) * hw, pts[i][1] - Math.cos(a) * hw]);
    }
    shape.moveTo(left[0][0], left[0][1]);
    for (let i = 1; i < n; i++) shape.lineTo(left[i][0], left[i][1]);
    for (let i = n - 1; i >= 0; i--) shape.lineTo(right[i][0], right[i][1]);
    shape.closePath();
    return new THREE.Mesh(extrudeMM(shape, z1 - z0, z0, 0.03), matUse);
  }

  // 1. Front Domed Sapphire Crystal, Gasket & Bezel
  const fCrystalPts = [];
  for (let i = 0; i <= 18; i++) {
    const r = 17.2 * (i / 18);
    fCrystalPts.push([r, 4.25 + 0.35 * (1 - (r / 17.25) ** 2)]);
  }
  fCrystalPts.push([17.25, 4.35], [17.25, 4.75]);
  for (let i = 18; i >= 0; i--) {
    const r = 17.2 * (i / 18);
    fCrystalPts.push([r, 4.75 + 0.85 * (1 - (r / 17.25) ** 2)]);
  }
  regPart({ mesh: new THREE.Mesh(latheZ(fCrystalPts, 84), M.sapphireFront), expZ: 52 });
  regPart({ mesh: new THREE.Mesh(latheZ([[17.26, 4.2], [17.48, 4.2], [17.48, 4.48], [17.26, 4.48], [17.26, 4.2]], 84), M.gasket), expZ: 48 });
  regPart({
    mesh: new THREE.Mesh(latheZ([
      [17.2, 2.5], [18.6, 2.5], [18.6, 3.0], [20.95, 3.0], [20.95, 3.55],
      [20.0, 3.78], [18.2, 4.5], [17.5, 4.35], [17.2, 2.5]
    ], 108), M.steelPol),
    expZ: 44,
    twist: 6
  });

  // 2. Arched Rhodium Leaf Hands & Blued Small-Seconds Hand
  function makeLeafHand(len, tail, w, z0, z1, lumeLen) {
    const grp = new THREE.Group();
    const hw = w * 0.72;
    const sh = new THREE.Shape();
    sh.moveTo(0, -tail);
    sh.quadraticCurveTo(hw * 0.75, len * 0.16, hw, len * 0.28);
    sh.quadraticCurveTo(hw * 0.55, len * 0.68, 0, len);
    sh.quadraticCurveTo(-hw * 0.55, len * 0.68, -hw, len * 0.28);
    sh.quadraticCurveTo(-hw * 0.75, len * 0.16, 0, -tail);
    grp.add(new THREE.Mesh(extrudeMM(sh, z1 - z0, z0, 0.03), M.rhodium));
    grp.add(new THREE.Mesh(latheZ([[0.35, z0 - 0.06], [1.2, z0 - 0.06], [1.2, z1 + 0.05], [0.35, z1 + 0.05]], 32), M.rhodium));
    grp.add(createLumeStripWithHalo(hw * 0.54, lumeLen, z1 + 0.025, 0, len * 0.44));
    return grp;
  }

  regPart({ mesh: makeLeafHand(15.6, 2.2, 1.25, 3.23, 3.39, 8.8), expZ: 37, kin: 'minuteHand' });
  regPart({ mesh: makeLeafHand(10.6, 1.8, 1.55, 2.88, 3.04, 5.6), expZ: 35, kin: 'hourHand' });

  const secGrp = new THREE.Group();
  secGrp.add(makeRibbon([[0, -1.1], [0, 3.9]], 0.24, 2.69, 2.82, M.blued));
  secGrp.add(new THREE.Mesh(latheZ([[0, 2.68], [0.38, 2.68], [0.38, 2.86], [0, 2.88]], 24), M.blued));
  secGrp.add(createLumeStripWithHalo(0.15, 2.15, 2.845, 0, 2.0));
  regPart({ mesh: secGrp, pos: [0, -9.6, 0], expZ: 33, kin: 'secondsHand' });

  // 3. Applied Indices + Sunray Royal-Blue Dial
  for (const h of [12, 1, 2, 3, 4, 5, 7, 8, 9, 10, 11]) {
    const ang = (h / 12) * TWO_PI;
    const rMid = 14.575;
    const idxGrp = new THREE.Group();
    const addBaton = (xOff, w) => {
      const b = new THREE.Mesh(new THREE.BoxGeometry(w, 2.55, 0.30), M.rhodium);
      b.position.set(xOff, 0, 2.55);
      idxGrp.add(b, createLumeStripWithHalo(w * 0.48, 1.88, 2.725, xOff, 0));
    };
    if (h === 12) {
      addBaton(-0.52, 0.66);
      addBaton(0.52, 0.66);
    } else {
      addBaton(0, 0.92);
    }
    regPart({ mesh: idxGrp, pos: [Math.sin(ang) * rMid, Math.cos(ang) * rMid, 0], rot: [0, 0, -ang], expZ: 28.5 });
  }

  const dialGrp = new THREE.Group();
  const dialFrontShape = new THREE.Shape();
  dialFrontShape.absarc(0, 0, 18.3, 0, TWO_PI, false);
  dialFrontShape.holes.push(holeCircle(0, 0, 1.15), holeCircle(0, -9.6, 4.4));
  dialGrp.add(new THREE.Mesh(extrudeMM(dialFrontShape, 0.24, 2.16, 0.025), M.dialBlue));

  const dialBackShape = new THREE.Shape();
  dialBackShape.absarc(0, 0, 18.28, 0, TWO_PI, false);
  dialBackShape.holes.push(holeCircle(0, 0, 1.15));
  dialGrp.add(new THREE.Mesh(extrudeMM(dialBackShape, 0.17, 2.0, 0.015), M.brassBack));

  const subShape = new THREE.Shape();
  subShape.absarc(0, -9.6, 4.42, 0, TWO_PI, false);
  subShape.holes.push(holeCircle(0, -9.6, 0.45));
  dialGrp.add(new THREE.Mesh(extrudeMM(subShape, 0.11, 2.15, 0.01), M.dialSub));

  const dCnv = document.createElement('canvas');
  dCnv.width = 1024;
  dCnv.height = 1024;
  const dCtx = dCnv.getContext('2d');
  const pm = 1024 / 36.6, cx = 512, cy = 512;
  dCtx.strokeStyle = 'rgba(236,240,246,0.92)';
  dCtx.fillStyle = 'rgba(238,242,248,0.95)';
  for (let i = 0; i < 60; i++) {
    const a = (i / 60) * TWO_PI - Math.PI / 2;
    const maj = i % 5 === 0;
    dCtx.lineWidth = (maj ? 0.22 : 0.10) * pm;
    dCtx.beginPath();
    dCtx.moveTo(cx + Math.cos(a) * (maj ? 16.03 : 16.25) * pm, cy + Math.sin(a) * (maj ? 16.03 : 16.25) * pm);
    dCtx.lineTo(cx + Math.cos(a) * 16.85 * pm, cy + Math.sin(a) * 16.85 * pm);
    dCtx.stroke();
  }
  const subY = cy + 9.6 * pm;
  for (let i = 0; i < 60; i++) {
    const a = (i / 60) * TWO_PI - Math.PI / 2;
    const maj = i % 5 === 0;
    dCtx.lineWidth = (maj ? 0.09 : 0.045) * pm;
    dCtx.beginPath();
    dCtx.moveTo(cx + Math.cos(a) * (4.4 - (maj ? 1.05 : 0.72)) * pm, subY + Math.sin(a) * (4.4 - (maj ? 1.05 : 0.72)) * pm);
    dCtx.lineTo(cx + Math.cos(a) * 4.08 * pm, subY + Math.sin(a) * 4.08 * pm);
    dCtx.stroke();
  }
  dCtx.textAlign = 'center';
  dCtx.textBaseline = 'middle';
  const bottomText = 'EST. 1999';
  dCtx.font = '500 14px Inter, Helvetica Neue, Arial, sans-serif';
  if ('letterSpacing' in dCtx) dCtx.letterSpacing = '0px';
  const arcR = 15.1 * pm;
  const charStep = 0.04;
  const startAng = Math.PI / 2 + ((bottomText.length - 1) * charStep) / 2;
  for (let i = 0; i < bottomText.length; i++) {
    const a = startAng - i * charStep;
    dCtx.save();
    dCtx.translate(cx + Math.cos(a) * arcR, cy + Math.sin(a) * arcR);
    dCtx.rotate(a - Math.PI / 2);
    dCtx.fillText(bottomText[i], 0, 0);
    dCtx.restore();
  }

  dCtx.font = '500 20px Inter, Helvetica Neue, Arial, sans-serif';
  const snR = 2.52 * pm;
  dCtx.fillText('60', cx, subY - snR);
  dCtx.fillText('15', cx + snR, subY);
  dCtx.fillText('30', cx, subY + snR);
  dCtx.fillText('45', cx - snR, subY);

  const dialTex = new THREE.CanvasTexture(dCnv);
  const dialPrint = new THREE.Mesh(
    new THREE.CircleGeometry(18.25, 96),
    new THREE.MeshBasicMaterial({ map: dialTex, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2 })
  );
  dialPrint.position.z = 2.42;
  dialGrp.add(dialPrint);

  const logoImg = new Image();
  logoImg.onload = () => {
    const logoW = 8.2 * pm;
    const logoH = logoW * ((logoImg.naturalHeight || 156) / (logoImg.naturalWidth || 220));
    const off = document.createElement('canvas');
    off.width = Math.round(logoW * 2);
    off.height = Math.round(logoH * 2);
    const oCtx = off.getContext('2d');
    oCtx.drawImage(logoImg, 0, 0, off.width, off.height);
    oCtx.globalCompositeOperation = 'source-in';
    oCtx.fillStyle = 'rgba(238, 242, 248, 0.95)';
    oCtx.fillRect(0, 0, off.width, off.height);
    dCtx.drawImage(off, cx - logoW / 2, cy - 7.8 * pm - logoH / 2, logoW, logoH);
    dialTex.needsUpdate = true;
  };
  logoImg.src = '/right-time-logo.svg';

  regPart({ mesh: dialGrp, expZ: 26, twist: 4 });

  // 4. Motion Works & Keyless Works
  regPart({ mesh: new THREE.Mesh(makeGearGeo({ teeth: 40, module: 0.24, thickness: 0.28, zMid: 1.62, boreR: 0.65 }), M.brass), expZ: 20, kin: 'hourHand' });
  regPart({ mesh: new THREE.Mesh(makeGearGeo({ teeth: 36, module: 0.25, thickness: 0.28, zMid: 1.25, boreR: 0.32 }), M.brass), pos: [...AXES.minuteWheel, 0], expZ: 17, kin: 'minuteWheel' });
  regPart({ mesh: new THREE.Mesh(makeGearGeo({ teeth: 12, module: 0.25, thickness: 0.45, zMid: 1.22, form: 'pinion', boreR: 0.3 }), M.steelPol), expZ: 15, kin: 'minuteHand' });
  regPart({ mesh: makeRibbon([[10.3, 5.0], [12.4, 2.2], [16.1, 4.4]], 1.4, 1.64, 1.9, M.steelBrush), expZ: 16.5 });
  regPart({ mesh: makeRibbon([[11.7, 1.45], [14.4, 3.6], [17.5, 0.5]], 1.05, 1.3, 1.6, M.steelBrush), expZ: 14 });
  regPart({ mesh: makeRibbon([[15.9, -7.15], [13.4, -6.1], [12.8, -3.1]], 0.42, 1.1, 1.4, M.steelPol), expZ: 13.5 });
  regPart({ mesh: makeRibbon([[15.3, -4.7], [13.6, -3.2], [13.0, -0.8]], 1.05, 1.05, 1.35, M.steelBrush), expZ: 13 });
  regPart({ mesh: new THREE.Mesh(makeGearGeo({ teeth: 16, module: 0.25, thickness: 0.26, zMid: 1.15, boreR: 0.32 }), M.steelBrush), pos: [10.9, 2.2, 0], expZ: 12 });
  for (const [kx, ky, kz] of [[14.4, 3.6, 19.5], [15.3, -4.7, 18.5], [15.9, -7.15, 19], [10.3, 5.0, 22], [16.1, 4.4, 22]]) {
    regPart({ mesh: makeScrew(0.55, 0.28, M.blued), pos: [kx, ky, 1.8], expZ: kz });
  }

  // 5. 316L Steel Middle Case, Lugs, Spring Bars, Crown & Stem
  const caseGrp = new THREE.Group();
  caseGrp.add(new THREE.Mesh(latheZ([
    [18.6, -5.4], [20.2, -5.4], [20.92, -4.68], [21.0, -1.1],
    [20.92, 2.55], [20.58, 3.0], [19.4, 3.0], [19.4, 3.2], [18.6, 3.2], [18.6, -5.4]
  ], 128), M.steelBrush));

  const crownTube = latheZ([[0.62, 20.4], [1.6, 20.4], [1.6, 21.9], [0.62, 21.9]], 28);
  crownTube.rotateY(Math.PI / 2);
  caseGrp.add(new THREE.Mesh(crownTube, M.steelPol));

  function makeLugMesh(sx, sy) {
    const rings = [], steps = 20;
    for (let i = 0; i <= steps; i++) {
      const t = i / steps;
      const y = 11.8 + (24.7 - 11.8) * Math.pow(t, 1.25);
      const xIn = 11.0;
      const xOut = (17.4 - 3.65 * Math.pow(t, 0.85)) - (t > 0.84 ? 0.9 * Math.pow((t - 0.84) / 0.16, 2) : 0);
      const zT = 2.55 - 5.1 * Math.pow(Math.max(0, (y - 15.15) / 9.55), 1.85);
      const zB = -4.75 - 0.45 * t + (t > 0.82 ? 0.9 * ((t - 0.82) / 0.18) : 0);
      rings.push([
        [sx * xIn, sy * y, zB], [sx * xOut, sy * y, zB],
        [sx * xOut, sy * y, zT - 0.45], [sx * (xOut - 0.55), sy * y, zT],
        [sx * (xIn + 0.22), sy * y, zT], [sx * xIn, sy * y, zT - 0.22]
      ]);
    }
    const pos = [], idx = [], nR = rings.length, nV = 6, flip = sx * sy < 0;
    for (let r = 0; r < nR; r++) for (let v = 0; v < nV; v++) pos.push(...rings[r][v]);
    for (let r = 0; r + 1 < nR; r++) {
      for (let v = 0; v < nV; v++) {
        const v2 = (v + 1) % nV;
        const a = r * nV + v, b = r * nV + v2, c = (r + 1) * nV + v2, d = (r + 1) * nV + v;
        flip ? idx.push(a, c, b, a, d, c) : idx.push(a, b, c, a, c, d);
      }
    }
    const tip = (nR - 1) * nV;
    for (let v = 1; v + 1 < nV; v++) flip ? idx.push(tip, tip + v + 1, tip + v) : idx.push(tip, tip + v, tip + v + 1);
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    g.setIndex(idx);
    g.computeVertexNormals();
    return new THREE.Mesh(g, M.steelPol);
  }
  for (const sx of [-1, 1]) for (const sy of [-1, 1]) caseGrp.add(makeLugMesh(sx, sy));
  regPart({ mesh: caseGrp, expZ: 0 });

  function makeSpringBar() {
    const geo = latheZ([
      [0, -11.3], [0.4, -11.3], [0.4, -10.6], [0.75, -10.6],
      [0.75, 10.6], [0.4, 10.6], [0.4, 11.3], [0, 11.3]
    ], 24);
    geo.rotateY(Math.PI / 2);
    return new THREE.Mesh(geo, M.steelBrush);
  }
  regPart({ mesh: makeSpringBar(), pos: [0, 22.8, -2.9], expY: 7 });
  regPart({ mesh: makeSpringBar(), pos: [0, -22.8, -2.9], expY: -7 });

  const crShape = new THREE.Shape();
  for (let i = 0; i < 216; i++) {
    const a = (i / 216) * TWO_PI;
    const r = 3.4 - 0.30 * Math.pow(1 - Math.abs(Math.sin(18 * a)), 0.55);
    i === 0 ? crShape.moveTo(r * Math.cos(a), r * Math.sin(a)) : crShape.lineTo(r * Math.cos(a), r * Math.sin(a));
  }
  crShape.closePath();
  const crGeo = extrudeMM(crShape, 3.3, -1.65, 0.24);
  crGeo.rotateY(Math.PI / 2);
  const crownCap = latheZ([[3.05, 1.5], [2.2, 1.82], [0, 1.85]], 48);
  crownCap.rotateY(Math.PI / 2);
  const crownGrp = new THREE.Group();
  crownGrp.add(new THREE.Mesh(crGeo, M.steelPol), new THREE.Mesh(crownCap, M.steelPol));

  const stemGeo = latheZ([[0, -6.35], [0.55, -6.35], [0.55, 6.35], [0, 6.35]], 24);
  stemGeo.rotateY(Math.PI / 2);
  regPart({ mesh: crownGrp, pos: [23.4, 0, 0], expX: 10 });
  regPart({ mesh: new THREE.Mesh(stemGeo, M.steelPol), pos: [15.65, 0, 0], expX: 10 });

  // 6. Navy Alligator Straps, Keepers & Pin Buckle
  function strapArc(sy, L, phi1, s) {
    const phi0 = 0.38, k = (phi1 - phi0) / L, phi = phi0 + k * s;
    return {
      y: sy * (Math.sin(phi) - Math.sin(phi0)) / k,
      z: (Math.cos(phi) - Math.cos(phi0)) / k,
      phi
    };
  }

  function buildAlligatorStrap(sy, L, phi1, isTail) {
    const grp = new THREE.Group();
    const sSteps = 44, uSteps = 16;
    const ringU = [];
    for (let i = 0; i <= uSteps; i++) ringU.push([1 - (2 * i) / uSteps, true]);
    for (let i = 1; i < uSteps; i++) ringU.push([-1 + (2 * i) / uSteps, false]);
    const nRing = ringU.length;
    const pos = [], uv = [], idx = [];

    const getHalfW = (s) => {
      let w = 10.85 + (9.0 - 10.85) * Math.min(1, s / 55);
      if (isTail && L - s < 13) w *= 1 - Math.pow(1 - Math.max(0, L - s) / 13, 1.9);
      return Math.max(0.25, w);
    };

    const evalPt = (s, uF, top) => {
      const hw = getHalfW(s);
      const { y, z, phi } = strapArc(sy, L, phi1, s);
      const padEnd = isTail ? 44 : 62;
      const padIn = Math.min(1, Math.max(0, (s - 1.5) / 7.5));
      const padOut = 1 - Math.min(1, Math.max(0, (s - 10) / (padEnd - 10))) * 0.94;
      const pad = 1.8 * padIn * padIn * (3 - 2 * padIn) * padOut;
      const edgeRound = Math.sqrt(Math.max(0.08, 1 - Math.pow(Math.max(0, (Math.abs(uF) - 0.88) / 0.12), 2)));
      const baseT = 1.5 - 0.4 * Math.min(1, s / 5);
      const h = (top ? baseT + pad * Math.pow(Math.max(0, 1 - Math.pow(Math.abs(uF) / 0.77, 2.2)), 1.2) : -baseT) * edgeRound;
      return [uF * hw, y + h * sy * Math.sin(phi), z + h * Math.cos(phi)];
    };

    for (let si = 0; si <= sSteps; si++) {
      const s = (L * si) / sSteps;
      for (let ri = 0; ri < nRing; ri++) {
        const [uF, top] = ringU[ri];
        pos.push(...evalPt(s, uF, top));
        uv.push(0.5 - uF * 0.48, s / 42);
      }
    }
    const flip = sy < 0;
    for (let si = 0; si < sSteps; si++) {
      for (let ri = 0; ri < nRing; ri++) {
        const r2 = (ri + 1) % nRing;
        const a = si * nRing + ri, b = si * nRing + r2, c = (si + 1) * nRing + r2, d = (si + 1) * nRing + ri;
        flip ? idx.push(a, c, b, a, d, c) : idx.push(a, b, c, a, c, d);
      }
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
    geo.setIndex(idx);
    geo.computeVertexNormals();
    grp.add(new THREE.Mesh(geo, M.leather));

    const stGeo = new THREE.CapsuleGeometry(0.16, 1.05, 4, 6);
    for (let s = 5.4; s < L - 6.5; s += 2.4) {
      const hw = getHalfW(s) - 1.7;
      if (hw < 1.2) break;
      const { phi } = strapArc(sy, L, phi1, s);
      for (const side of [-1, 1]) {
        const p = evalPt(s, (side * hw) / getHalfW(s), true);
        const m = new THREE.Mesh(stGeo, M.stitch);
        m.position.set(p[0], p[1], p[2] + 0.03 * Math.cos(phi));
        m.rotation.x = -sy * phi;
        grp.add(m);
      }
    }
    return grp;
  }

  regPart({ mesh: buildAlligatorStrap(1, 72, 1.15, false), pos: [0, 22.8, -2.9], expY: 75 });
  regPart({ mesh: buildAlligatorStrap(-1, 105, 1.40, true), pos: [0, -22.8, -2.9], expY: -75 });

  for (const [sK, wK] of [[61, 4.6], [47, 4.2]]) {
    const { y, z, phi } = strapArc(1, 72, 1.15, sK);
    const kShape = new THREE.Shape();
    kShape.moveTo(-9.5, -1.35);
    kShape.lineTo(9.5, -1.35);
    kShape.lineTo(9.5, 2.85);
    kShape.lineTo(-9.5, 2.85);
    kShape.closePath();
    const kHole = new THREE.Path();
    kHole.moveTo(-8.6, -0.55);
    kHole.lineTo(8.6, -0.55);
    kHole.lineTo(8.6, 2.0);
    kHole.lineTo(-8.6, 2.0);
    kHole.closePath();
    kShape.holes.push(kHole);
    const kGeo = extrudeMM(kShape, wK, -wK / 2, 0.22);
    kGeo.rotateX(Math.PI / 2);
    regPart({ mesh: new THREE.Mesh(kGeo, M.leather), pos: [0, 22.8 + y, -2.9 + z], rot: [-phi, 0, 0], expY: 75 });
  }

  const bEnd = strapArc(1, 72, 1.15, 72);
  const bShape = new THREE.Shape();
  bShape.moveTo(-10.9, -0.3);
  bShape.lineTo(-10.9, 10.6);
  bShape.quadraticCurveTo(0, 12.6, 10.9, 10.6);
  bShape.lineTo(10.9, -0.3);
  bShape.lineTo(9.1, -0.3);
  bShape.lineTo(9.1, 8.9);
  bShape.quadraticCurveTo(0, 10.4, -9.1, 8.9);
  bShape.lineTo(-9.1, -0.3);
  bShape.closePath();
  const buckleGrp = new THREE.Group();
  buckleGrp.add(new THREE.Mesh(extrudeMM(bShape, 2.1, -1.05, 0.36), M.steelPol));
  const buckleBar = latheZ([[0, -11.4], [0.7, -11.4], [0.7, 11.4], [0, 11.4]], 20);
  buckleBar.rotateY(Math.PI / 2);
  buckleGrp.add(new THREE.Mesh(buckleBar, M.steelBrush));
  const tongue = new THREE.Mesh(new THREE.BoxGeometry(1.55, 12.6, 0.9), M.steelPol);
  tongue.position.set(0, 5.8, 0.35);
  tongue.rotation.x = -0.08;
  buckleGrp.add(tongue);
  regPart({ mesh: buckleGrp, pos: [0, 22.8 + bEnd.y, -2.9 + bEnd.z], rot: [-0.55, 0, 0], expY: 84 });

  // 7. German-Silver Perlage Mainplate
  const mpGrp = new THREE.Group();
  const mpShape = new THREE.Shape();
  mpShape.absarc(0, 0, 18.3, 0, TWO_PI, false);
  mpShape.holes.push(
    holeCircle(AXES.balance[0], AXES.balance[1], 3.2),
    holeCircle(AXES.escape[0], AXES.escape[1], 1.1),
    holeCircle(0, 0, 1.15)
  );
  const stemCut = new THREE.Path();
  stemCut.moveTo(8.5, -1.9);
  stemCut.lineTo(17.2, -1.9);
  stemCut.lineTo(17.2, 1.9);
  stemCut.lineTo(8.5, 1.9);
  stemCut.closePath();
  mpShape.holes.push(stemCut);
  mpGrp.add(new THREE.Mesh(extrudeMM(mpShape, 1.5, -0.8, 0.08), M.germanPerlage));

  for (const ax of [AXES.barrel, AXES.third, AXES.fourth, AXES.fork, [0, 0]]) {
    const ch = makeChaton(0.76, 0.54);
    ch.rotation.x = Math.PI;
    ch.position.set(ax[0], ax[1], -0.82);
    mpGrp.add(ch);
  }
  regPart({ mesh: mpGrp, expZ: 0 });

  // 8. Barrel Drum, Mainspring, Arbor & Going Train
  const barrelGrp = new THREE.Group();
  barrelGrp.add(
    new THREE.Mesh(latheZ([[6.2, -2.95], [6.55, -2.95], [6.55, -0.3], [1.35, -0.3], [1.35, -0.55], [6.2, -0.55], [6.2, -2.95]], 84), M.brass),
    new THREE.Mesh(makeGearGeo({ teeth: 84, module: 0.17, thickness: 0.7, zMid: -0.85, boreR: 6.45 }), M.brass)
  );
  regPart({ mesh: barrelGrp, pos: [...AXES.barrel, 0], expZ: -10, kin: 'barrel' });

  const msPts = [];
  for (let i = 0; i <= 280; i++) {
    const u = i / 280, r = 1.42 + 4.53 * Math.pow(u, 0.82), a = u * 9.5 * TWO_PI;
    msPts.push([r * Math.cos(a), r * Math.sin(a)]);
  }
  regPart({ mesh: makeRibbon(msPts, 0.13, -2.75, -0.65, M.spring), pos: [...AXES.barrel, 0], expZ: -12, kin: 'barrel' });
  regPart({
    mesh: new THREE.Mesh(latheZ([[0, -4.75], [0.5, -4.75], [0.5, -2.9], [1.3, -2.9], [1.3, -0.6], [0.35, -0.6], [0.35, -0.2], [0, -0.2]], 36), M.steelPol),
    pos: [...AXES.barrel, 0],
    expZ: -12,
    kin: 'barrel'
  });
  regPart({
    mesh: new THREE.Mesh(latheZ([[1.35, -3.0], [6.5, -3.0], [6.5, -2.84], [1.35, -2.84], [1.35, -3.0]], 96), M.brass),
    pos: [...AXES.barrel, 0],
    expZ: -14,
    kin: 'barrel'
  });

  function makeSpokedWheel(teeth, mod, zMid, pinTeeth, pinZ, hubR, rimW) {
    const grp = new THREE.Group();
    grp.add(
      new THREE.Mesh(makeGearGeo({ teeth, module: mod, thickness: 0.24, zMid, spokes: 5, hubR, rimW, boreR: 0.25 }), M.brass),
      new THREE.Mesh(makeGearGeo({ teeth: pinTeeth, module: mod, thickness: 0.65, zMid: pinZ, form: 'pinion', boreR: 0.15 }), M.steelPol),
      new THREE.Mesh(latheZ([[0, -4.3], [0.2, -4.3], [0.2, 2.2], [0, 2.2]], 18), M.steelPol)
    );
    return grp;
  }

  regPart({ mesh: makeSpokedWheel(70, 0.10, -1.15, 10, -2.45, 0.62, 0.40), pos: [...AXES.fourth, 0], expZ: -14, kin: 'fourth' });
  regPart({ mesh: makeSpokedWheel(75, 0.115, -2.45, 10, -3.15, 0.72, 0.45), pos: [...AXES.third, 0], expZ: -18, kin: 'third' });
  regPart({ mesh: makeSpokedWheel(80, 0.13, -3.20, 12, -0.85, 1.0, 0.55), pos: [0, 0, 0], expZ: -22, kin: 'centre' });

  // 9. Escapement, Balance Wheel & Hairspring
  const escGrp = new THREE.Group();
  escGrp.add(
    new THREE.Mesh(makeGearGeo({ teeth: 15, module: 0.3, thickness: 0.18, zMid: -2.02, form: 'club', tipR: 2.86, spokes: 4, hubR: 0.5, rimW: 0.28, boreR: 0.13 }), M.steelPol),
    new THREE.Mesh(latheZ([[0, -4.05], [0.13, -4.05], [0.13, -0.25], [0, -0.25]], 16), M.steelPol)
  );
  regPart({ mesh: escGrp, pos: [...AXES.escape, 0], expZ: -16, kin: 'escape' });

  const forkBaseAngle = Math.atan2(AXES.balance[1] - AXES.fork[1], AXES.balance[0] - AXES.fork[0]);
  const forkGrp = new THREE.Group();
  forkGrp.add(
    makeRibbon([[0, 0], [3.05, 0]], 0.44, -2.15, -1.9, M.steelPol),
    makeRibbon([[-0.45, -1.62], [0.12, 0], [-0.45, 1.62]], 0.42, -2.15, -1.9, M.steelBrush)
  );
  for (const s of [-1, 1]) {
    const st = new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.22, 0.22), M.ruby);
    st.position.set(-0.52, s * 1.48, -2.02);
    st.rotation.z = s * 0.32;
    forkGrp.add(st);
  }
  regPart({ mesh: forkGrp, pos: [...AXES.fork, 0], rot: [0, 0, forkBaseAngle], expZ: -15, kin: 'fork' });

  const balGrp = new THREE.Group();
  balGrp.add(new THREE.Mesh(latheZ([[4.6, -3.15], [5.4, -3.15], [5.4, -2.6], [4.6, -2.6], [4.6, -3.15]], 84), M.gold));
  for (let i = 0; i < 3; i++) {
    const a = (i / 3) * TWO_PI;
    const sp = new THREE.Mesh(new THREE.BoxGeometry(4.65, 0.52, 0.28), M.gold);
    sp.position.set(Math.cos(a) * 2.3, Math.sin(a) * 2.3, -2.87);
    sp.rotation.z = a;
    balGrp.add(sp);
  }
  balGrp.add(new THREE.Mesh(latheZ([[0, -4.2], [0.26, -4.2], [0.26, -0.25], [0, -0.25]], 20), M.steelPol));
  const rimScGeo = new THREE.CylinderGeometry(0.23, 0.23, 0.42, 10);
  for (let i = 0; i < 16; i++) {
    const a = ((i + 0.5) / 16) * TWO_PI;
    const sc = new THREE.Mesh(rimScGeo, M.gold);
    sc.position.set(Math.cos(a) * 5.56, Math.sin(a) * 5.56, -2.87);
    sc.rotation.z = a - Math.PI / 2;
    balGrp.add(sc);
  }
  regPart({ mesh: balGrp, pos: [...AXES.balance, 0], expZ: -26, kin: 'balance' });

  const HS_N = 240;
  const hsPos = new Float32Array((HS_N + 1) * 2 * 3);
  const hsIdx = [];
  for (let i = 0; i < HS_N; i++) {
    const k = i * 2;
    hsIdx.push(k, k + 2, k + 1, k + 1, k + 2, k + 3);
  }
  const hsGeo = new THREE.BufferGeometry();
  hsGeo.setAttribute('position', new THREE.BufferAttribute(hsPos, 3));
  hsGeo.setIndex(hsIdx);
  const hsMesh = new THREE.Mesh(hsGeo, M.blued);
  hsMesh.material.side = THREE.DoubleSide;
  hsMesh.frustumCulled = false;

  function updateHairspring(theta) {
    const arr = hsGeo.attributes.position.array;
    for (let i = 0; i <= HS_N; i++) {
      const u = i / HS_N;
      const ang = 135 * DEG + (TWO_PI * 12.5 + theta) * u;
      const rad = 3.6 + (0.9 - 3.6) * u;
      const x = rad * Math.cos(ang), y = rad * Math.sin(ang);
      const o = i * 6;
      arr[o] = x;
      arr[o + 1] = y;
      arr[o + 2] = -3.44;
      arr[o + 3] = x;
      arr[o + 4] = y;
      arr[o + 5] = -3.28;
    }
    hsGeo.attributes.position.needsUpdate = true;
    hsGeo.computeVertexNormals();
  }
  updateHairspring(0);
  regPart({ mesh: hsMesh, pos: [...AXES.balance, 0], expZ: -30 });

  // 10. Côtes de Genève Bridges, Chatons, Winding Wheels & Blued Screws
  function makeHullBridge(islands, z0, z1) {
    const pts = [], n = islands.length;
    for (let i = 0; i < n; i++) {
      const c = islands[i], cn = islands[(i + 1) % n], cp = islands[(i + n - 1) % n];
      let a0 = Math.atan2(c[1] - cp[1], c[0] - cp[0]) - Math.PI / 2;
      let a1 = Math.atan2(cn[1] - c[1], cn[0] - c[0]) - Math.PI / 2;
      while (a1 < a0) a1 += TWO_PI;
      for (let s = 0; s <= 12; s++) {
        const a = a0 + ((a1 - a0) * s) / 12;
        pts.push([c[0] + c[2] * Math.cos(a), c[1] + c[2] * Math.sin(a)]);
      }
    }
    const sh = new THREE.Shape();
    sh.moveTo(pts[0][0], pts[0][1]);
    for (let i = 1; i < pts.length; i++) sh.lineTo(pts[i][0], pts[i][1]);
    sh.closePath();
    return extrudeMM(sh, z1 - z0, z0, 0.11);
  }

  regPart({ mesh: new THREE.Mesh(makeHullBridge([[...AXES.fork, 0.9], [-7.2, -13.4, 1.0]], -2.52, -2.27), M.germanGeneva), expZ: -20 });

  const trainBrGrp = new THREE.Group();
  trainBrGrp.add(new THREE.Mesh(makeHullBridge([[7.6, -5.0, 2.2], [12.9, -9.5, 2.2], [5.6, -14.6, 2.1], [...AXES.fourth, 1.85], [...AXES.third, 1.85]], -4.4, -3.4), M.germanGeneva));
  regPart({ mesh: trainBrGrp, expZ: -30, twist: 3 });

  const escCockGrp = new THREE.Group();
  escCockGrp.add(new THREE.Mesh(makeHullBridge([[...AXES.escape, 1.6], [-5.2, -14.9, 1.55]], -4.4, -3.4), M.germanGeneva));
  regPart({ mesh: escCockGrp, expZ: -30 });

  const bbGrp = new THREE.Group();
  const bbShape = new THREE.Shape();
  bbShape.absarc(0, 0, 17.85, -18 * DEG, 156 * DEG, false);
  bbShape.lineTo(-4.5, 2.5);
  bbShape.lineTo(0, -1.8);
  bbShape.lineTo(13.8, -4.8);
  bbShape.closePath();
  bbShape.holes.push(holeCircle(AXES.barrel[0], AXES.barrel[1], 0.9), holeCircle(0, 0, 0.98));
  bbGrp.add(new THREE.Mesh(extrudeMM(bbShape, 1.0, -4.4, 0.12), M.germanGeneva));
  regPart({ mesh: bbGrp, expZ: -32, twist: -3 });

  const cockGrp = new THREE.Group();
  cockGrp.add(new THREE.Mesh(makeHullBridge([[...AXES.balance, 1.9], [-14.2, 1.1, 1.75], [-15.6, -2.0, 1.75]], -4.6, -3.7), M.germanGeneva));
  cockGrp.add(makeRibbon([
    [AXES.balance[0] - 3.6, AXES.balance[1] + 4.2],
    [AXES.balance[0] - 1.8, AXES.balance[1] + 3.2],
    [AXES.balance[0] - 0.5, AXES.balance[1] + 1.8]
  ], 0.36, -4.84, -4.6, M.steelPol));
  regPart({ mesh: cockGrp, expZ: -36 });

  for (const [ax, ez] of [[AXES.centre, -35], [AXES.third, -33.5], [AXES.fourth, -33.5], [AXES.escape, -33.5], [AXES.balance, -42]]) {
    const ch = makeChaton(0.96, 0.52);
    ch.rotation.x = Math.PI;
    regPart({ mesh: ch, pos: [ax[0], ax[1], -4.42], expZ: ez });
    for (const sAng of [40 * DEG, 220 * DEG]) {
      const cSc = makeScrew(0.34, 0.18, M.blued);
      cSc.rotation.x = Math.PI;
      regPart({ mesh: cSc, pos: [ax[0] + Math.cos(sAng) * 1.18, ax[1] + Math.sin(sAng) * 1.18, -4.42], expZ: ez - 5 });
    }
  }

  regPart({ mesh: new THREE.Mesh(makeGearGeo({ teeth: 52, module: 0.215, thickness: 0.42, zMid: -4.6, boreR: 0.55 }), M.steelBrush), pos: [...AXES.barrel, 0], expZ: -40, kin: 'barrel' });
  regPart({ mesh: new THREE.Mesh(makeGearGeo({ teeth: 30, module: 0.215, thickness: 0.42, zMid: -4.6, boreR: 1.2 }), M.steelBrush), pos: [...AXES.crownWheel, 0], expZ: -40, kin: 'crownWheel' });
  regPart({ mesh: makeRibbon([[4.1, 12.8], [5.8, 12.3], [6.6, 11.6]], 0.85, -4.8, -4.4, M.steelPol), expZ: -38 });

  for (const [sx, sy, rSc, ez] of [
    [-4.3, 13.6, 0.84, -38], [4.6, 16.0, 0.84, -38.5], [14.6, 7.6, 0.84, -38], [15.6, -3.6, 0.84, -39], [-13.3, 8.2, 0.84, -38.5],
    [7.6, -5.0, 0.84, -36], [12.9, -9.5, 0.84, -36.5], [5.6, -14.6, 0.84, -36],
    [-5.2, -14.9, 0.74, -36], [-7.2, -13.4, 0.62, -26], [-14.75, -0.5, 0.90, -42],
    [AXES.barrel[0], AXES.barrel[1], 1.02, -46], [AXES.crownWheel[0], AXES.crownWheel[1], 0.76, -46], [4.1, 12.8, 0.54, -44]
  ]) {
    const sc = makeScrew(rSc, 0.36, M.blued);
    sc.rotation.x = Math.PI;
    regPart({ mesh: sc, pos: [sx, sy, -4.4], expZ: ez });
  }

  // 11. Exhibition Caseback, Violet-AR Sapphire & Case Screws
  const cbGrp = new THREE.Group();
  const cbShape = new THREE.Shape();
  cbShape.absarc(0, 0, 20.9, 0, TWO_PI, false);
  cbShape.holes.push(holeCircle(0, 0, 16.5));
  for (let i = 0; i < 6; i++) {
    const a = ((i + 0.5) / 6) * TWO_PI;
    cbShape.holes.push(holeCircle(19.6 * Math.cos(a), 19.6 * Math.sin(a), 0.52));
  }
  cbGrp.add(new THREE.Mesh(extrudeMM(cbShape, 1.2, -6.6, 0.25), M.steelPol));

  const cbCnv = document.createElement('canvas');
  cbCnv.width = 1024;
  cbCnv.height = 1024;
  const cbCtx = cbCnv.getContext('2d');
  cbCtx.fillStyle = 'rgba(18, 22, 30, 0.90)';
  cbCtx.font = '600 26px Inter, Helvetica Neue, Arial, sans-serif';
  cbCtx.textAlign = 'center';
  cbCtx.textBaseline = 'middle';
  const cbRingText = ' · RIGHT TIME INC · TORONTO · 21 JEWELS · SWISS ';
  const rText = 446;
  for (let i = 0; i < cbRingText.length; i++) {
    const a = (i / cbRingText.length) * TWO_PI - Math.PI / 2;
    cbCtx.save();
    cbCtx.translate(512 + Math.cos(a) * rText, 512 + Math.sin(a) * rText);
    cbCtx.rotate(a + Math.PI / 2);
    cbCtx.fillText(cbRingText[i], 0, 0);
    cbCtx.restore();
  }
  const cbRingMesh = new THREE.Mesh(
    new THREE.RingGeometry(16.6, 20.6, 96),
    new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(cbCnv), transparent: true, depthWrite: false, side: THREE.DoubleSide })
  );
  cbRingMesh.rotation.y = Math.PI;
  cbRingMesh.position.z = -6.62;
  cbGrp.add(cbRingMesh);
  regPart({ mesh: cbGrp, expZ: -52, twist: -9 });

  regPart({ mesh: new THREE.Mesh(latheZ([[16.29, -6.28], [16.5, -6.28], [16.5, -5.72], [16.29, -5.72], [16.29, -6.28]], 96), M.gasket), expZ: -55 });
  regPart({ mesh: new THREE.Mesh(latheZ([[0, -6.35], [16.28, -6.35], [16.28, -5.65], [0, -5.65]], 96), M.sapphireBack), expZ: -58 });

  for (let i = 0; i < 6; i++) {
    const a = ((i + 0.5) / 6) * TWO_PI;
    const sc = makeScrew(0.86, 0.42, M.steelPol);
    sc.rotation.x = Math.PI;
    regPart({ mesh: sc, pos: [19.6 * Math.cos(a), 19.6 * Math.sin(a), -6.6], expZ: -64 });
  }

  let targetScroll = 0;
  let explode = 0;

  function updateScrollTarget() {
    const maxS = Math.max(1, document.documentElement.scrollHeight - window.innerHeight);
    targetScroll = Math.max(0, Math.min(1, window.scrollY / maxS));
    if (readoutEl) readoutEl.textContent = `${Math.round(targetScroll * 100)}%`;
  }

  window.addEventListener('scroll', updateScrollTarget, { passive: true });
  window.addEventListener('resize', () => {
    renderer.setSize(window.innerWidth, window.innerHeight);
    applyCameraShift();
    updateScrollTarget();
  });
  updateScrollTarget();

  const START_POSE = {
    az: 32,
    el: 5,
    roll: 40,
    dist: 14.3,
    target: new THREE.Vector3(0.08, 0.36, -0.32)
  };

  const END_POSE = {
    az: 126,
    el: 11,
    roll: 0,
    dist: 20.2,
    target: new THREE.Vector3(0.12, -0.08, -1.37)
  };

  const camTarget = new THREE.Vector3();
  const qTmp = new THREE.Quaternion();
  const zVec = new THREE.Vector3(0, 0, 1);
  let prevT = performance.now();
  let elapsed = 0;

  function animate(now) {
    requestAnimationFrame(animate);
    const dt = Math.min(0.05, (now - prevT) / 1000);
    prevT = now;
    elapsed += dt;

    explode += (targetScroll - explode) * (1 - Math.exp(-dt * 8.0));
    if (Math.abs(targetScroll - explode) < 0.00015) explode = targetScroll;

    lumeAmount += (targetLume - lumeAmount) * (1 - Math.exp(-dt * 7.5));
    if (Math.abs(targetLume - lumeAmount) < 0.0005) lumeAmount = targetLume;

    lumeMat.color.lerpColors(DAY_LUME_COLOR, NIGHT_LUME_COLOR, lumeAmount);
    lumeHaloMat.opacity = lumeAmount * 0.92;
    lumeHaloMat.visible = lumeAmount > 0.004;
    dialLumeLight.intensity = lumeAmount * 1.45 * (1 - explode * 0.65);

    const studioDim = 1 - lumeAmount * 0.56;
    keyLight.intensity = 2.5 * studioDim;
    rimLight.intensity = 2.1 * (1 - lumeAmount * 0.35);
    backStudioLight.intensity = 1.9 * (1 - lumeAmount * 0.30);
    scene.environmentIntensity = 1.15 * (1 - lumeAmount * 0.50);

    const { totalSeconds } = getTorontoTime();
    const balAngle = (270 * DEG) * Math.sin(TWO_PI * 2.5 * totalSeconds);
    const forkRock = -(7 * DEG) * Math.max(-1, Math.min(1, balAngle / (25 * DEG)));

    const kin = {
      secondsHand: -((totalSeconds % 60) / 60) * TWO_PI,
      minuteHand: -((totalSeconds % 3600) / 3600) * TWO_PI,
      hourHand: -((totalSeconds % 43200) / 43200) * TWO_PI,
      escape: ((totalSeconds % 6) / 6) * TWO_PI,
      fourth: -((totalSeconds % 60) / 60) * TWO_PI,
      third: ((totalSeconds % 450) / 450) * TWO_PI,
      centre: -((totalSeconds % 3600) / 3600) * TWO_PI,
      barrel: ((totalSeconds % 25200) / 25200) * TWO_PI,
      crownWheel: -((totalSeconds % 25200) / 25200) * TWO_PI * 1.7,
      minuteWheel: ((totalSeconds % 3600) / 3600) * TWO_PI * (12 / 36),
      balance: balAngle,
      fork: forkRock
    };

    updateHairspring(balAngle);

    for (let i = 0; i < parts.length; i++) {
      const p = parts[i];
      const r = p.order * (1 - EXP_WINDOW);
      const u = explode <= r ? 0 : explode >= r + EXP_WINDOW ? 1 : (explode - r) / EXP_WINDOW;
      const a = Math.min(1, partCurve(u));

      p.holder.position.set(
        p.pos[0] + p.expX * a,
        p.pos[1] + p.expY * a,
        p.pos[2] + mapExplodeZ(p.expZ) * a
      );
      p.holder.quaternion.copy(p.restQ);
      if (p.kin && kin[p.kin] !== undefined) {
        p.holder.quaternion.multiply(qTmp.setFromAxisAngle(p.axisVec, kin[p.kin]));
      } else if (p.twist !== 0) {
        const tw = twistBell(u);
        if (tw > 0) p.holder.quaternion.premultiply(qTmp.setFromAxisAngle(zVec, p.twist * tw * DEG));
      }
    }

    const camEase = quintic(Math.min(1, explode / 0.82));
    const aspect = Math.max(0.5, window.innerWidth / Math.max(1, window.innerHeight));
    const d0 = START_POSE.dist * Math.max(1, 1.38 / aspect);
    const d1 = END_POSE.dist * Math.max(1, 1.58 / aspect);

    const subtleAz = Math.sin(elapsed * 0.28) * 1.4;
    const subtleEl = Math.cos(elapsed * 0.21) * 0.7;

    const az = (START_POSE.az + (END_POSE.az - START_POSE.az) * camEase + subtleAz) * DEG;
    const el = (START_POSE.el + (END_POSE.el - START_POSE.el) * camEase + subtleEl) * DEG;
    const roll = START_POSE.roll * (1 - camEase);
    const dist = Math.exp(Math.log(d0) + (Math.log(d1) - Math.log(d0)) * camEase);

    camTarget.lerpVectors(START_POSE.target, END_POSE.target, camEase);

    camera.position.set(
      camTarget.x + dist * Math.sin(az) * Math.cos(el),
      camTarget.y + dist * Math.sin(el),
      camTarget.z + dist * Math.cos(az) * Math.cos(el)
    );
    camera.up.set(0, 1, 0);
    camera.lookAt(camTarget);
    if (roll !== 0) camera.rotateZ(roll * DEG);

    renderer.toneMappingExposure = isNightLume ? 0.96 : 1.15;
    renderer.render(scene, camera);
  }

  animate(performance.now());

  return {
    toggleNightLume,
    toggleStudioBackdrop,
    updateScrollTarget
  };
}
