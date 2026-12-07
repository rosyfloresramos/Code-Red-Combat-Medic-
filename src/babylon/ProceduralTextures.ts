import * as BABYLON from '@babylonjs/core';
import { SkyTheme } from '../types/game';

function makeCanvas(size: number): [HTMLCanvasElement, CanvasRenderingContext2D] {
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;
  return [canvas, ctx];
}

export function createAsphaltTexture(scene: BABYLON.Scene): BABYLON.DynamicTexture {
  const size = 512;
  const tex = new BABYLON.DynamicTexture('asphaltTex', size, scene, true);
  const ctx = tex.getContext();

  ctx.fillStyle = '#1f2830';
  ctx.fillRect(0, 0, size, size);

  // Aggregate noise & wet tire wear variation
  for (let i = 0; i < 9000; i++) {
    const x = Math.random() * size;
    const y = Math.random() * size;
    const v = 22 + Math.floor(Math.random() * 28);
    ctx.fillStyle = `rgb(${v},${v + 5},${v + 9})`;
    ctx.fillRect(x, y, 2, 2);
  }

  // Subtle wet patches
  for (let i = 0; i < 12; i++) {
    const x = Math.random() * size;
    const y = Math.random() * size;
    const r = 30 + Math.random() * 65;
    const grad = ctx.createRadialGradient(x, y, 4, x, y, r);
    grad.addColorStop(0, 'rgba(12, 18, 24, 0.45)');
    grad.addColorStop(1, 'rgba(12, 18, 24, 0)');
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
  }

  // Subtle surface cracks
  ctx.strokeStyle = 'rgba(10, 14, 18, 0.7)';
  ctx.lineWidth = 1.4;
  for (let c = 0; c < 6; c++) {
    let cx = Math.random() * size;
    let cy = Math.random() * size;
    ctx.beginPath();
    ctx.moveTo(cx, cy);
    for (let s = 0; s < 8; s++) {
      cx += (Math.random() - 0.5) * 44;
      cy += (Math.random() - 0.5) * 44;
      ctx.lineTo(cx, cy);
    }
    ctx.stroke();
  }

  tex.update();
  tex.wrapU = BABYLON.Texture.WRAP_ADDRESSMODE;
  tex.wrapV = BABYLON.Texture.WRAP_ADDRESSMODE;
  tex.uScale = 14;
  tex.vScale = 12;
  return tex;
}

export function createConcreteTexture(scene: BABYLON.Scene): BABYLON.DynamicTexture {
  const size = 256;
  const tex = new BABYLON.DynamicTexture('concreteTex', size, scene, true);
  const ctx = tex.getContext();

  ctx.fillStyle = '#4f5a61';
  ctx.fillRect(0, 0, size, size);

  for (let i = 0; i < 3500; i++) {
    const x = Math.random() * size;
    const y = Math.random() * size;
    const v = 58 + Math.floor(Math.random() * 44);
    ctx.fillStyle = `rgb(${v},${v + 4},${v + 7})`;
    ctx.fillRect(x, y, 2, 2);
  }

  // Formwork panel lines & grime
  ctx.strokeStyle = 'rgba(26, 33, 38, 0.45)';
  ctx.lineWidth = 2;
  ctx.strokeRect(2, 2, size - 4, size / 2 - 4);
  ctx.strokeRect(2, size / 2 + 2, size - 4, size / 2 - 4);

  // Weathering bottom dirt gradient
  const grime = ctx.createLinearGradient(0, size * 0.55, 0, size);
  grime.addColorStop(0, 'rgba(18, 22, 24, 0)');
  grime.addColorStop(1, 'rgba(18, 22, 24, 0.42)');
  ctx.fillStyle = grime;
  ctx.fillRect(0, 0, size, size);

  tex.update();
  tex.wrapU = BABYLON.Texture.WRAP_ADDRESSMODE;
  tex.wrapV = BABYLON.Texture.WRAP_ADDRESSMODE;
  return tex;
}

export function createBuildingFacadeTexture(
  scene: BABYLON.Scene,
  tone: 'slate' | 'warm'
): BABYLON.DynamicTexture {
  const size = 512;
  const tex = new BABYLON.DynamicTexture(`facade_${tone}`, size, scene, true);
  const ctx = tex.getContext();

  ctx.fillStyle = tone === 'slate' ? '#36434d' : '#43484c';
  ctx.fillRect(0, 0, size, size);

  // Horizontal concrete slab seams
  for (let y = 0; y < size; y += 64) {
    ctx.fillStyle = 'rgba(20, 26, 31, 0.55)';
    ctx.fillRect(0, y, size, 4);
    ctx.fillStyle = 'rgba(95, 110, 120, 0.16)';
    ctx.fillRect(0, y + 4, size, 2);
  }

  // Vertical cladding ribs
  for (let x = 0; x < size; x += 64) {
    ctx.fillStyle = 'rgba(18, 24, 29, 0.35)';
    ctx.fillRect(x, 0, 3, size);
  }

  // Subtle scorch/soot streaks
  for (let i = 0; i < 8; i++) {
    const x = Math.random() * size;
    const y = Math.random() * size;
    const grad = ctx.createRadialGradient(x, y, 5, x, y, 55);
    grad.addColorStop(0, 'rgba(12, 14, 16, 0.38)');
    grad.addColorStop(1, 'rgba(12, 14, 16, 0)');
    ctx.fillStyle = grad;
    ctx.fillRect(x - 55, y - 55, 110, 110);
  }

  // Micro grain
  for (let i = 0; i < 4000; i++) {
    ctx.fillStyle = Math.random() > 0.5 ? 'rgba(255,255,255,0.03)' : 'rgba(0,0,0,0.06)';
    ctx.fillRect(Math.random() * size, Math.random() * size, 2, 2);
  }

  tex.update();
  tex.wrapU = BABYLON.Texture.WRAP_ADDRESSMODE;
  tex.wrapV = BABYLON.Texture.WRAP_ADDRESSMODE;
  tex.uScale = 2;
  tex.vScale = 2;
  return tex;
}

export function createHazardStripeTexture(scene: BABYLON.Scene): BABYLON.DynamicTexture {
  const size = 256;
  const tex = new BABYLON.DynamicTexture('hazardTex', size, scene, true);
  const ctx = tex.getContext();

  ctx.fillStyle = '#c88c32';
  ctx.fillRect(0, 0, size, size);

  ctx.fillStyle = '#181e22';
  for (let i = -size; i < size * 2; i += 48) {
    ctx.beginPath();
    ctx.moveTo(i, 0);
    ctx.lineTo(i + 24, 0);
    ctx.lineTo(i + 24 - size, size);
    ctx.lineTo(i - size, size);
    ctx.closePath();
    ctx.fill();
  }

  // Weathering scuffs
  for (let i = 0; i < 600; i++) {
    ctx.fillStyle = 'rgba(25, 30, 34, 0.28)';
    ctx.fillRect(Math.random() * size, Math.random() * size, 4, 2);
  }

  tex.update();
  tex.wrapU = BABYLON.Texture.WRAP_ADDRESSMODE;
  tex.wrapV = BABYLON.Texture.WRAP_ADDRESSMODE;
  return tex;
}

export function createCamoTexture(scene: BABYLON.Scene): BABYLON.DynamicTexture {
  const size = 256;
  const tex = new BABYLON.DynamicTexture('camoTex', size, scene, true);
  const ctx = tex.getContext();

  ctx.fillStyle = '#4c5740';
  ctx.fillRect(0, 0, size, size);

  const patches = ['#3a4431', '#636c51', '#2e3328', '#595543'];
  for (let i = 0; i < 160; i++) {
    ctx.fillStyle = patches[i % patches.length];
    ctx.fillRect(
      Math.random() * size,
      Math.random() * size,
      8 + Math.random() * 22,
      5 + Math.random() * 14
    );
  }

  tex.update();
  return tex;
}

export function createHelipadTexture(scene: BABYLON.Scene): BABYLON.DynamicTexture {
  const size = 512;
  const tex = new BABYLON.DynamicTexture('helipadTex', size, scene, true);
  const ctx = tex.getContext();

  ctx.fillStyle = '#243138';
  ctx.fillRect(0, 0, size, size);

  // Subtle concrete ring
  ctx.strokeStyle = '#d4aa48';
  ctx.lineWidth = 14;
  ctx.beginPath();
  ctx.arc(size / 2, size / 2, size * 0.42, 0, Math.PI * 2);
  ctx.stroke();

  // Dashed outer tactical ring
  ctx.strokeStyle = '#6ec7b5';
  ctx.lineWidth = 5;
  ctx.setLineDash([18, 16]);
  ctx.beginPath();
  ctx.arc(size / 2, size / 2, size * 0.47, 0, Math.PI * 2);
  ctx.stroke();
  ctx.setLineDash([]);

  // Crisp H symbol
  ctx.fillStyle = '#e5ecef';
  const barW = 34;
  const barH = 190;
  ctx.fillRect(size / 2 - 78, size / 2 - barH / 2, barW, barH);
  ctx.fillRect(size / 2 + 44, size / 2 - barH / 2, barW, barH);
  ctx.fillRect(size / 2 - 78, size / 2 - 16, 156, 32);

  // Scuffing over paint
  for (let i = 0; i < 1400; i++) {
    ctx.fillStyle = 'rgba(20, 26, 30, 0.22)';
    ctx.fillRect(Math.random() * size, Math.random() * size, 3, 3);
  }

  tex.update();
  return tex;
}

export function createMedCrossTexture(scene: BABYLON.Scene): BABYLON.DynamicTexture {
  const size = 256;
  const tex = new BABYLON.DynamicTexture('medCrossTex', size, scene, true);
  const ctx = tex.getContext();

  ctx.fillStyle = '#3f5248';
  ctx.fillRect(0, 0, size, size);

  ctx.strokeStyle = '#27342d';
  ctx.lineWidth = 10;
  ctx.strokeRect(8, 8, size - 16, size - 16);

  // White square patch + red medical cross
  ctx.fillStyle = '#dfe7e6';
  ctx.fillRect(size / 2 - 58, size / 2 - 58, 116, 116);

  ctx.fillStyle = '#c8343c';
  ctx.fillRect(size / 2 - 16, size / 2 - 42, 32, 84);
  ctx.fillRect(size / 2 - 42, size / 2 - 16, 84, 32);

  tex.update();
  return tex;
}

export function createDustParticleTexture(scene: BABYLON.Scene): BABYLON.DynamicTexture {
  const size = 128;
  const tex = new BABYLON.DynamicTexture('dustParticleTex', size, scene, true);
  const ctx = tex.getContext();

  ctx.clearRect(0, 0, size, size);
  const grad = ctx.createRadialGradient(size / 2, size / 2, 2, size / 2, size / 2, size / 2);
  grad.addColorStop(0, 'rgba(255, 255, 255, 1)');
  grad.addColorStop(0.35, 'rgba(235, 240, 244, 0.55)');
  grad.addColorStop(1, 'rgba(200, 215, 225, 0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, size, size);

  tex.update();
  tex.hasAlpha = true;
  return tex;
}

export function createSkyDomeTexture(scene: BABYLON.Scene): BABYLON.DynamicTexture {
  const size = 512;
  const tex = new BABYLON.DynamicTexture('skyDomeTex', size, scene, true);
  const ctx = tex.getContext();

  const grad = ctx.createLinearGradient(0, 0, 0, size);
  grad.addColorStop(0, '#040912');
  grad.addColorStop(0.35, '#0b1826');
  grad.addColorStop(0.55, '#162939');
  grad.addColorStop(0.75, '#203542');
  grad.addColorStop(1, '#0d151b');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, size, size);

  // Subtle distant stars high in sky
  for (let i = 0; i < 90; i++) {
    const x = Math.random() * size;
    const y = Math.random() * (size * 0.34);
    const a = 0.15 + Math.random() * 0.45;
    ctx.fillStyle = `rgba(210, 228, 245, ${a})`;
    ctx.fillRect(x, y, 1.5, 1.5);
  }

  tex.update();
  return tex;
}

export function createSkyThemeTexture(
  scene: BABYLON.Scene,
  theme: SkyTheme
): BABYLON.DynamicTexture {
  const size = 512;
  const tex = new BABYLON.DynamicTexture(`skyTheme_${theme}`, size, scene, true);
  const ctx = tex.getContext();

  const grad = ctx.createLinearGradient(0, 0, 0, size);
  if (theme === 'night_camp') {
    grad.addColorStop(0, '#050814');
    grad.addColorStop(0.38, '#101930');
    grad.addColorStop(0.62, '#242336');
    grad.addColorStop(0.82, '#352b26');
    grad.addColorStop(1, '#181412');
  } else if (theme === 'overcast_dawn') {
    grad.addColorStop(0, '#18222c');
    grad.addColorStop(0.38, '#2d3b47');
    grad.addColorStop(0.62, '#4a5a66');
    grad.addColorStop(0.82, '#5a6870');
    grad.addColorStop(1, '#222a30');
  } else if (theme === 'alpine_twilight') {
    grad.addColorStop(0, '#0b1024');
    grad.addColorStop(0.35, '#1b2442');
    grad.addColorStop(0.58, '#363b5c');
    grad.addColorStop(0.78, '#4e526b');
    grad.addColorStop(1, '#1a2028');
  } else if (theme === 'harbor_alert') {
    grad.addColorStop(0, '#07060b');
    grad.addColorStop(0.4, '#1a1119');
    grad.addColorStop(0.65, '#3b1c1c');
    grad.addColorStop(0.84, '#4c261c');
    grad.addColorStop(1, '#150d0c');
  } else if (theme === 'rail_amber') {
    grad.addColorStop(0, '#0b0c12');
    grad.addColorStop(0.36, '#1e1d26');
    grad.addColorStop(0.62, '#3d3024');
    grad.addColorStop(0.82, '#5c4226');
    grad.addColorStop(1, '#1e1914');
  } else {
    grad.addColorStop(0, '#040912');
    grad.addColorStop(0.35, '#0b1826');
    grad.addColorStop(0.55, '#162939');
    grad.addColorStop(0.75, '#203542');
    grad.addColorStop(1, '#0d151b');
  }

  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, size, size);

  if (theme !== 'overcast_dawn') {
    const count = theme === 'harbor_alert' ? 40 : 100;
    for (let i = 0; i < count; i++) {
      const x = Math.random() * size;
      const y = Math.random() * (size * 0.34);
      const a = 0.18 + Math.random() * 0.5;
      ctx.fillStyle = `rgba(220, 232, 248, ${a})`;
      ctx.fillRect(x, y, 1.5, 1.5);
    }
  }

  tex.update();
  return tex;
}

export function createDesertDirtTexture(scene: BABYLON.Scene): BABYLON.DynamicTexture {
  const size = 512;
  const tex = new BABYLON.DynamicTexture('desertDirtTex', size, scene, true);
  const ctx = tex.getContext();

  ctx.fillStyle = '#5a4d3d';
  ctx.fillRect(0, 0, size, size);

  for (let i = 0; i < 8000; i++) {
    const x = Math.random() * size;
    const y = Math.random() * size;
    const v = 72 + Math.floor(Math.random() * 38);
    ctx.fillStyle = `rgb(${v + 12},${v},${v - 16})`;
    ctx.fillRect(x, y, 2, 2);
  }

  for (let i = 0; i < 10; i++) {
    const x = Math.random() * size;
    const y = Math.random() * size;
    const r = 28 + Math.random() * 55;
    const g = ctx.createRadialGradient(x, y, 4, x, y, r);
    g.addColorStop(0, 'rgba(65, 54, 40, 0.35)');
    g.addColorStop(1, 'rgba(65, 54, 40, 0)');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
  }

  tex.update();
  tex.wrapU = BABYLON.Texture.WRAP_ADDRESSMODE;
  tex.wrapV = BABYLON.Texture.WRAP_ADDRESSMODE;
  tex.uScale = 14;
  tex.vScale = 12;
  return tex;
}

export function createAlpineGroundTexture(scene: BABYLON.Scene): BABYLON.DynamicTexture {
  const size = 512;
  const tex = new BABYLON.DynamicTexture('alpineGroundTex', size, scene, true);
  const ctx = tex.getContext();

  ctx.fillStyle = '#333b39';
  ctx.fillRect(0, 0, size, size);

  for (let i = 0; i < 7000; i++) {
    const x = Math.random() * size;
    const y = Math.random() * size;
    const frost = Math.random() > 0.72;
    ctx.fillStyle = frost ? 'rgba(180, 198, 210, 0.25)' : 'rgba(38, 46, 42, 0.5)';
    ctx.fillRect(x, y, 3, 2);
  }

  tex.update();
  tex.wrapU = BABYLON.Texture.WRAP_ADDRESSMODE;
  tex.wrapV = BABYLON.Texture.WRAP_ADDRESSMODE;
  tex.uScale = 12;
  tex.vScale = 12;
  return tex;
}

export function createContainerTexture(
  scene: BABYLON.Scene,
  baseHex: string
): BABYLON.DynamicTexture {
  const size = 256;
  const tex = new BABYLON.DynamicTexture(`container_${baseHex}`, size, scene, true);
  const ctx = tex.getContext();

  ctx.fillStyle = baseHex;
  ctx.fillRect(0, 0, size, size);

  for (let x = 0; x < size; x += 16) {
    ctx.fillStyle = 'rgba(0,0,0,0.22)';
    ctx.fillRect(x, 0, 5, size);
    ctx.fillStyle = 'rgba(255,255,255,0.08)';
    ctx.fillRect(x + 5, 0, 3, size);
  }

  // Rust weathering along bottom
  const rust = ctx.createLinearGradient(0, size * 0.6, 0, size);
  rust.addColorStop(0, 'rgba(60, 26, 12, 0)');
  rust.addColorStop(1, 'rgba(55, 22, 10, 0.45)');
  ctx.fillStyle = rust;
  ctx.fillRect(0, 0, size, size);

  tex.update();
  return tex;
}

export function createWoodPlankTexture(scene: BABYLON.Scene): BABYLON.DynamicTexture {
  const size = 256;
  const tex = new BABYLON.DynamicTexture('woodPlankTex', size, scene, true);
  const ctx = tex.getContext();

  ctx.fillStyle = '#533d29';
  ctx.fillRect(0, 0, size, size);

  for (let y = 0; y < size; y += 32) {
    ctx.fillStyle = 'rgba(24, 16, 10, 0.55)';
    ctx.fillRect(0, y, size, 3);
  }
  for (let i = 0; i < 1200; i++) {
    ctx.fillStyle = 'rgba(30, 20, 12, 0.22)';
    ctx.fillRect(Math.random() * size, Math.random() * size, 18, 2);
  }

  tex.update();
  return tex;
}

export function createGravelBallastTexture(scene: BABYLON.Scene): BABYLON.DynamicTexture {
  const size = 512;
  const tex = new BABYLON.DynamicTexture('gravelBallastTex', size, scene, true);
  const ctx = tex.getContext();

  ctx.fillStyle = '#38383b';
  ctx.fillRect(0, 0, size, size);

  for (let i = 0; i < 9500; i++) {
    const x = Math.random() * size;
    const y = Math.random() * size;
    const v = 42 + Math.floor(Math.random() * 44);
    const warm = Math.random() > 0.72 ? 8 : 0;
    ctx.fillStyle = `rgb(${v + warm},${v},${v - 2})`;
    ctx.fillRect(x, y, 2 + (i % 2), 2);
  }

  tex.update();
  tex.wrapU = BABYLON.Texture.WRAP_ADDRESSMODE;
  tex.wrapV = BABYLON.Texture.WRAP_ADDRESSMODE;
  tex.uScale = 14;
  tex.vScale = 12;
  return tex;
}

export function createUnusedHelper(): HTMLCanvasElement {
  const [c] = makeCanvas(1);
  return c;
}
