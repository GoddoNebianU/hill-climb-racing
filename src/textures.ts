import Phaser from 'phaser';

export const TEX = {
  sky: 'hcd-sky',
  sun: 'hcd-sun',
  clouds: 'hcd-clouds',
  hillsFar: 'hcd-hills-far',
  hillsNear: 'hcd-hills-near',
  coin: 'hcd-coin',
  fuel: 'hcd-fuel',
  wheel: 'hcd-wheel',
  car: 'hcd-car',
  truck: 'hcd-truck',
  head: 'hcd-head',
  particle: 'hcd-particle',
} as const;

export const CAR_TEX_W = 120;
export const CAR_TEX_H = 52;
export const WHEEL_TEX_SIZE = 48;
export const HEAD_TEX_SIZE = 30;
export const COIN_TEX_SIZE = 28;
export const FUEL_TEX_W = 34;
export const FUEL_TEX_H = 44;

type Ctx = CanvasRenderingContext2D;

function makeTexture(
  scene: Phaser.Scene,
  key: string,
  width: number,
  height: number,
  draw: (ctx: Ctx) => void,
  scale = 2,
): void {
  if (scene.textures.exists(key)) return;
  const texture = scene.textures.createCanvas(key, Math.ceil(width * scale), Math.ceil(height * scale));
  if (!texture) return;
  const ctx = texture.getContext();
  ctx.save();
  ctx.scale(scale, scale);
  draw(ctx);
  ctx.restore();
  texture.refresh();
}

function roundRect(ctx: Ctx, x: number, y: number, w: number, h: number, r: number): void {
  const radius = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + radius, y);
  ctx.arcTo(x + w, y, x + w, y + h, radius);
  ctx.arcTo(x + w, y + h, x, y + h, radius);
  ctx.arcTo(x, y + h, x, y, radius);
  ctx.arcTo(x, y, x + w, y, radius);
  ctx.closePath();
}

/* ------------------------------------------------------------------ */
/* Environment                                                         */
/* ------------------------------------------------------------------ */

function drawSky(ctx: Ctx): void {
  const gradient = ctx.createLinearGradient(0, 0, 0, 512);
  gradient.addColorStop(0, '#071324');
  gradient.addColorStop(0.32, '#14324f');
  gradient.addColorStop(0.58, '#2e5674');
  gradient.addColorStop(0.76, '#7d6a6c');
  gradient.addColorStop(0.88, '#d78a55');
  gradient.addColorStop(1, '#f2bd72');
  ctx.fillStyle = gradient;
  ctx.fillRect(0, 0, 16, 512);
}

function drawSun(ctx: Ctx): void {
  const gradient = ctx.createRadialGradient(128, 128, 8, 128, 128, 116);
  gradient.addColorStop(0, 'rgba(255, 247, 214, 1)');
  gradient.addColorStop(0.17, 'rgba(255, 236, 170, 0.98)');
  gradient.addColorStop(0.32, 'rgba(255, 205, 118, 0.6)');
  gradient.addColorStop(0.58, 'rgba(255, 184, 96, 0.2)');
  gradient.addColorStop(0.82, 'rgba(255, 170, 90, 0.05)');
  gradient.addColorStop(1, 'rgba(255, 170, 90, 0)');
  ctx.fillStyle = gradient;
  ctx.fillRect(0, 0, 256, 256);
}

function drawClouds(ctx: Ctx): void {
  let seed = 731;
  const rand = () => {
    seed = (seed * 16807) % 2147483647;
    return seed / 2147483647;
  };

  for (let i = 0; i < 7; i++) {
    const cx = 120 + rand() * 784;
    const cy = 52 + rand() * 150;
    const base = 26 + rand() * 20;
    const puffs = 6;
    for (let p = 0; p < puffs; p++) {
      const px = cx + (p - (puffs - 1) / 2) * base * 0.8;
      const py = cy + Math.sin(p * 1.9 + i) * base * 0.22;
      const size = base * (0.85 + rand() * 0.45);
      const gradient = ctx.createRadialGradient(px, py, size * 0.05, px, py, size);
      gradient.addColorStop(0, 'rgba(255, 235, 206, 0.22)');
      gradient.addColorStop(0.65, 'rgba(228, 212, 202, 0.14)');
      gradient.addColorStop(1, 'rgba(228, 212, 202, 0)');
      ctx.fillStyle = gradient;
      ctx.beginPath();
      ctx.arc(px, py, size, 0, Math.PI * 2);
      ctx.fill();
    }
  }
}

function drawHills(
  ctx: Ctx,
  width: number,
  height: number,
  baseY: number,
  fill: string,
  edge: string,
  seed: number,
): void {
  const rand = (n: number) => Math.sin(seed * 12.9898 + n * 78.233) * 43758.5453;
  const phase = (n: number) => Math.abs(rand(n) % 1) * Math.PI * 2;

  const ridgeY = (x: number): number => {
    const t = (x / width) * Math.PI * 2;
    return (
      baseY +
      Math.sin(t * 2 + phase(1)) * 30 +
      Math.sin(t * 5 + phase(2)) * 16 +
      Math.sin(t * 9 + phase(3)) * 8 +
      Math.sin(t * 17 + phase(4)) * 3
    );
  };

  ctx.beginPath();
  ctx.moveTo(0, ridgeY(0));
  const steps = 240;
  for (let i = 1; i <= steps; i++) {
    const x = (i / steps) * width;
    ctx.lineTo(x, ridgeY(x));
  }
  ctx.lineTo(width, height);
  ctx.lineTo(0, height);
  ctx.closePath();
  ctx.fillStyle = fill;
  ctx.fill();

  ctx.beginPath();
  for (let i = 0; i <= steps; i++) {
    const x = (i / steps) * width;
    const y = ridgeY(x);
    if (i === 0) ctx.moveTo(x, y);
    else ctx.lineTo(x, y);
  }
  ctx.strokeStyle = edge;
  ctx.lineWidth = 1.5;
  ctx.stroke();
}

/* ------------------------------------------------------------------ */
/* Items                                                               */
/* ------------------------------------------------------------------ */

function drawCoin(ctx: Ctx): void {
  const cx = COIN_TEX_SIZE / 2;
  const cy = COIN_TEX_SIZE / 2;
  const gradient = ctx.createRadialGradient(cx - 4, cy - 5, 2, cx, cy, 13);
  gradient.addColorStop(0, '#fff5c2');
  gradient.addColorStop(0.5, '#ffd95e');
  gradient.addColorStop(1, '#e2a11f');

  ctx.beginPath();
  ctx.arc(cx, cy, 13, 0, Math.PI * 2);
  ctx.fillStyle = gradient;
  ctx.fill();
  ctx.lineWidth = 1.6;
  ctx.strokeStyle = '#a9700d';
  ctx.stroke();

  ctx.beginPath();
  ctx.arc(cx, cy, 9, 0, Math.PI * 2);
  ctx.strokeStyle = 'rgba(255, 250, 214, 0.75)';
  ctx.lineWidth = 1.2;
  ctx.stroke();

  // Embossed bolt so the spin reads clearly.
  ctx.beginPath();
  ctx.moveTo(cx + 1.2, cy - 6.5);
  ctx.lineTo(cx - 4.2, cy + 1.2);
  ctx.lineTo(cx - 0.6, cy + 1.2);
  ctx.lineTo(cx - 1.6, cy + 6.6);
  ctx.lineTo(cx + 4.4, cy - 1.8);
  ctx.lineTo(cx + 0.6, cy - 1.8);
  ctx.closePath();
  ctx.fillStyle = '#b47c0e';
  ctx.fill();
}

function drawFuel(ctx: Ctx): void {
  const w = FUEL_TEX_W;
  const h = FUEL_TEX_H;

  ctx.save();
  ctx.shadowColor = 'rgba(255, 132, 66, 0.55)';
  ctx.shadowBlur = 8;

  // Body
  roundRect(ctx, 3, 8, w - 6, h - 11, 5);
  const gradient = ctx.createLinearGradient(0, 8, 0, h);
  gradient.addColorStop(0, '#ff9450');
  gradient.addColorStop(0.45, '#f2603b');
  gradient.addColorStop(1, '#c73f28');
  ctx.fillStyle = gradient;
  ctx.fill();
  ctx.lineWidth = 1.6;
  ctx.strokeStyle = '#7e2718';
  ctx.stroke();
  ctx.restore();

  // Handle + cap
  ctx.strokeStyle = '#7e2718';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(8, 8);
  ctx.lineTo(8, 4);
  ctx.lineTo(17, 4);
  ctx.lineTo(17, 8);
  ctx.stroke();

  ctx.fillStyle = '#33241f';
  roundRect(ctx, 19, 1.5, 7, 5, 1.5);
  ctx.fill();

  // White label
  ctx.fillStyle = 'rgba(255, 248, 235, 0.94)';
  roundRect(ctx, 7, 19, w - 14, 13, 2.5);
  ctx.fill();

  // Language-neutral fuel drop, so the can reads the same in English and Chinese.
  ctx.fillStyle = '#b3341f';
  ctx.beginPath();
  ctx.moveTo(w / 2, 19.5);
  ctx.bezierCurveTo(w / 2 + 4.2, 23.5, w / 2 + 4.2, 28.2, w / 2, 29.5);
  ctx.bezierCurveTo(w / 2 - 4.2, 28.2, w / 2 - 4.2, 23.5, w / 2, 19.5);
  ctx.fill();

  ctx.fillStyle = 'rgba(255, 255, 255, 0.28)';
  roundRect(ctx, 6, 10.5, 4, h - 18, 2);
  ctx.fill();
}

/* ------------------------------------------------------------------ */
/* Car                                                                 */
/* ------------------------------------------------------------------ */

function drawWheel(ctx: Ctx): void {
  const c = WHEEL_TEX_SIZE / 2;

  ctx.beginPath();
  ctx.arc(c, c, 23, 0, Math.PI * 2);
  const tire = ctx.createRadialGradient(c - 6, c - 8, 4, c, c, 23);
  tire.addColorStop(0, '#3a4050');
  tire.addColorStop(1, '#171b24');
  ctx.fillStyle = tire;
  ctx.fill();
  ctx.lineWidth = 1.5;
  ctx.strokeStyle = '#0c1017';
  ctx.stroke();

  // Tread blocks
  ctx.strokeStyle = '#4a5265';
  ctx.lineWidth = 2.4;
  for (let i = 0; i < 10; i++) {
    const a = (i / 10) * Math.PI * 2;
    ctx.beginPath();
    ctx.arc(c, c, 19.6, a - 0.09, a + 0.09);
    ctx.stroke();
  }

  // Rim
  ctx.beginPath();
  ctx.arc(c, c, 11.5, 0, Math.PI * 2);
  const rim = ctx.createLinearGradient(c - 8, c - 10, c + 8, c + 10);
  rim.addColorStop(0, '#eef4fb');
  rim.addColorStop(1, '#9aa9bf');
  ctx.fillStyle = rim;
  ctx.fill();
  ctx.strokeStyle = '#6b7b93';
  ctx.lineWidth = 1.2;
  ctx.stroke();

  ctx.strokeStyle = '#7b8aa1';
  ctx.lineWidth = 2;
  for (let i = 0; i < 5; i++) {
    const a = (i / 5) * Math.PI * 2;
    ctx.beginPath();
    ctx.moveTo(c + Math.cos(a) * 4, c + Math.sin(a) * 4);
    ctx.lineTo(c + Math.cos(a) * 10, c + Math.sin(a) * 10);
    ctx.stroke();
  }

  ctx.beginPath();
  ctx.arc(c, c, 3.6, 0, Math.PI * 2);
  ctx.fillStyle = '#5a6a80';
  ctx.fill();

  ctx.beginPath();
  ctx.arc(c, c, 20.5, Math.PI * 1.05, Math.PI * 1.45);
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.18)';
  ctx.lineWidth = 2;
  ctx.stroke();
}

function drawCar(ctx: Ctx): void {
  // Chassis centre sits at the centre of this texture.
  const bodyTop = 20;

  // Rear exhaust
  ctx.fillStyle = '#6b7280';
  roundRect(ctx, 1, 27, 10, 4.5, 2);
  ctx.fill();
  ctx.fillStyle = '#20242c';
  roundRect(ctx, 0, 26.5, 4, 5.5, 2);
  ctx.fill();

  // Underbody
  roundRect(ctx, 7, 23, 104, 15, 7);
  ctx.fillStyle = '#241a26';
  ctx.fill();

  // Main tub
  roundRect(ctx, 8, bodyTop, 102, 15, 7);
  const paint = ctx.createLinearGradient(0, bodyTop, 0, bodyTop + 15);
  paint.addColorStop(0, '#ff7b5c');
  paint.addColorStop(0.45, '#f34a3d');
  paint.addColorStop(1, '#c22a26');
  ctx.fillStyle = paint;
  ctx.fill();
  ctx.lineWidth = 1.4;
  ctx.strokeStyle = '#671414';
  ctx.stroke();

  // Nose + bumper
  ctx.beginPath();
  ctx.moveTo(92, bodyTop + 1);
  ctx.lineTo(114, bodyTop + 6);
  ctx.lineTo(114, bodyTop + 15);
  ctx.lineTo(92, bodyTop + 17);
  ctx.closePath();
  ctx.fillStyle = '#d8362f';
  ctx.fill();
  ctx.strokeStyle = '#671414';
  ctx.stroke();

  ctx.fillStyle = '#2b2833';
  roundRect(ctx, 111, 26, 8, 9, 3);
  ctx.fill();

  // Racing stripe
  ctx.fillStyle = 'rgba(255, 246, 226, 0.92)';
  roundRect(ctx, 16, 25.5, 88, 4, 2);
  ctx.fill();
  ctx.fillStyle = 'rgba(255, 211, 90, 0.9)';
  roundRect(ctx, 16, 30, 88, 1.6, 0.8);
  ctx.fill();

  // Headlight
  ctx.beginPath();
  ctx.arc(106, 29, 3.6, 0, Math.PI * 2);
  ctx.fillStyle = '#ffe6a3';
  ctx.fill();
  ctx.lineWidth = 1.2;
  ctx.strokeStyle = '#8a5a16';
  ctx.stroke();

  // Roll cage
  ctx.strokeStyle = '#2c2131';
  ctx.lineWidth = 4.5;
  ctx.lineJoin = 'round';
  ctx.beginPath();
  ctx.moveTo(27, 22);
  ctx.lineTo(28, 13);
  ctx.lineTo(40, 5);
  ctx.lineTo(56, 5);
  ctx.lineTo(62, 13);
  ctx.lineTo(62, 22);
  ctx.stroke();

  // Seat + driver torso
  ctx.fillStyle = '#1d2430';
  roundRect(ctx, 34, 12, 10, 12, 3);
  ctx.fill();

  roundRect(ctx, 45, 3, 15, 23, 5);
  const suit = ctx.createLinearGradient(45, 3, 60, 26);
  suit.addColorStop(0, '#4d6f9d');
  suit.addColorStop(1, '#2c4568');
  ctx.fillStyle = suit;
  ctx.fill();

  // Arm reaching for the wheel
  ctx.strokeStyle = '#3c5a82';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(54, 14);
  ctx.lineTo(68, 20);
  ctx.stroke();

  // Front strut
  ctx.strokeStyle = '#3a2b33';
  ctx.lineWidth = 3.4;
  ctx.beginPath();
  ctx.moveTo(88, 23);
  ctx.lineTo(92, 34);
  ctx.stroke();

  // Top highlight
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.35)';
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.moveTo(16, 21);
  ctx.lineTo(88, 21);
  ctx.stroke();
}

function drawTruck(ctx: Ctx): void {
  // Pickup body: low bed on the left, cab over the driver, long hood right.
  ctx.fillStyle = '#6b7280';
  roundRect(ctx, 1, 27, 10, 4.5, 2);
  ctx.fill();
  ctx.fillStyle = '#20242c';
  roundRect(ctx, 0, 26.5, 4, 5.5, 2);
  ctx.fill();

  // Chassis rail
  roundRect(ctx, 7, 24, 106, 13, 5);
  ctx.fillStyle = '#1b2230';
  ctx.fill();

  // Bed
  roundRect(ctx, 8, 22, 40, 15, 4);
  const bed = ctx.createLinearGradient(0, 22, 0, 37);
  bed.addColorStop(0, '#3f8fcf');
  bed.addColorStop(1, '#255f95');
  ctx.fillStyle = bed;
  ctx.fill();
  ctx.lineWidth = 1.4;
  ctx.strokeStyle = '#12324f';
  ctx.stroke();

  // Cargo crate in the bed
  roundRect(ctx, 15, 12, 16, 11, 2);
  ctx.fillStyle = '#b98a54';
  ctx.fill();
  ctx.strokeStyle = '#6e4b28';
  ctx.lineWidth = 1.2;
  ctx.stroke();
  ctx.strokeStyle = '#8a6236';
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(15, 17.5);
  ctx.lineTo(31, 17.5);
  ctx.stroke();

  // Cab
  ctx.beginPath();
  ctx.moveTo(42, 37);
  ctx.lineTo(42, 18);
  ctx.quadraticCurveTo(43, 9, 52, 8);
  ctx.lineTo(67, 8);
  ctx.lineTo(76, 21);
  ctx.lineTo(76, 37);
  ctx.closePath();
  const cab = ctx.createLinearGradient(0, 8, 0, 37);
  cab.addColorStop(0, '#4b9be0');
  cab.addColorStop(1, '#2a6aa8');
  ctx.fillStyle = cab;
  ctx.fill();
  ctx.lineWidth = 1.4;
  ctx.strokeStyle = '#12324f';
  ctx.stroke();

  // Hood
  roundRect(ctx, 74, 21, 39, 15, 4);
  const hood = ctx.createLinearGradient(0, 21, 0, 36);
  hood.addColorStop(0, '#3f8fcf');
  hood.addColorStop(1, '#235b91');
  ctx.fillStyle = hood;
  ctx.fill();
  ctx.strokeStyle = '#12324f';
  ctx.stroke();

  // Windshield + side window
  ctx.fillStyle = '#17334d';
  ctx.beginPath();
  ctx.moveTo(63, 11);
  ctx.lineTo(71, 11);
  ctx.lineTo(75, 20);
  ctx.lineTo(63, 20);
  ctx.closePath();
  ctx.fill();
  roundRect(ctx, 47, 12, 13, 8, 2);
  ctx.fillStyle = '#17334d';
  ctx.fill();

  // Door line + handle
  ctx.strokeStyle = 'rgba(10, 28, 45, 0.7)';
  ctx.lineWidth = 1.2;
  ctx.beginPath();
  ctx.moveTo(46, 22);
  ctx.lineTo(46, 35);
  ctx.stroke();
  ctx.fillStyle = '#cfe6ff';
  roundRect(ctx, 51, 26, 7, 2.5, 1.2);
  ctx.fill();

  // Front bumper, headlight
  ctx.fillStyle = '#2b2833';
  roundRect(ctx, 111, 25, 8, 10, 3);
  ctx.fill();
  ctx.beginPath();
  ctx.arc(106, 29, 3.6, 0, Math.PI * 2);
  ctx.fillStyle = '#ffe6a3';
  ctx.fill();
  ctx.lineWidth = 1.2;
  ctx.strokeStyle = '#8a5a16';
  ctx.stroke();

  // Bed rail highlight
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.32)';
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.moveTo(10, 23);
  ctx.lineTo(47, 23);
  ctx.moveTo(76, 22);
  ctx.lineTo(111, 22);
  ctx.stroke();
}

function drawHead(ctx: Ctx): void {
  const c = HEAD_TEX_SIZE / 2;

  ctx.beginPath();
  ctx.arc(c, c, 12.5, 0, Math.PI * 2);
  const helmet = ctx.createLinearGradient(c - 8, c - 9, c + 7, c + 8);
  helmet.addColorStop(0, '#ffb657');
  helmet.addColorStop(1, '#f0602d');
  ctx.fillStyle = helmet;
  ctx.fill();
  ctx.lineWidth = 1.6;
  ctx.strokeStyle = '#7d2a13';
  ctx.stroke();

  // Visor
  ctx.save();
  ctx.beginPath();
  ctx.arc(c, c, 12.5, 0, Math.PI * 2);
  ctx.clip();
  ctx.fillStyle = '#1c2633';
  roundRect(ctx, c - 3, c - 6.5, 15, 10, 4);
  ctx.fill();
  ctx.fillStyle = 'rgba(180, 224, 255, 0.3)';
  roundRect(ctx, c + 1, c - 4.5, 7, 2, 1);
  ctx.fill();
  ctx.restore();

  // Helmet stripe
  ctx.strokeStyle = 'rgba(255, 249, 232, 0.9)';
  ctx.lineWidth = 2.4;
  ctx.beginPath();
  ctx.arc(c, c, 12.5, Math.PI * 1.12, Math.PI * 1.82);
  ctx.stroke();

  // Chin
  ctx.beginPath();
  ctx.arc(c + 7, c + 8, 4, 0, Math.PI);
  ctx.fillStyle = '#e8a879';
  ctx.fill();
}

function drawParticle(ctx: Ctx): void {
  const gradient = ctx.createRadialGradient(16, 16, 1, 16, 16, 15);
  gradient.addColorStop(0, 'rgba(255, 255, 255, 1)');
  gradient.addColorStop(0.4, 'rgba(255, 255, 255, 0.65)');
  gradient.addColorStop(1, 'rgba(255, 255, 255, 0)');
  ctx.fillStyle = gradient;
  ctx.fillRect(0, 0, 32, 32);
}

/* ------------------------------------------------------------------ */
/* Entry point                                                         */
/* ------------------------------------------------------------------ */

export function createTextures(scene: Phaser.Scene): void {
  makeTexture(scene, TEX.sky, 16, 512, drawSky, 1);
  makeTexture(scene, TEX.sun, 256, 256, drawSun, 1);
  makeTexture(scene, TEX.clouds, 1024, 320, drawClouds, 1);
  makeTexture(
    scene,
    TEX.hillsFar,
    1024,
    600,
    (ctx) => drawHills(ctx, 1024, 600, 170, '#132744', 'rgba(96, 145, 188, 0.35)', 2.1),
    1,
  );
  makeTexture(
    scene,
    TEX.hillsNear,
    1024,
    600,
    (ctx) => drawHills(ctx, 1024, 600, 210, '#1b3554', 'rgba(120, 172, 205, 0.28)', 5.7),
    1,
  );
  makeTexture(scene, TEX.coin, COIN_TEX_SIZE, COIN_TEX_SIZE, drawCoin);
  makeTexture(scene, TEX.fuel, FUEL_TEX_W, FUEL_TEX_H, drawFuel);
  makeTexture(scene, TEX.wheel, WHEEL_TEX_SIZE, WHEEL_TEX_SIZE, drawWheel);
  makeTexture(scene, TEX.car, CAR_TEX_W, CAR_TEX_H, drawCar);
  makeTexture(scene, TEX.truck, CAR_TEX_W, CAR_TEX_H, drawTruck);
  makeTexture(scene, TEX.head, HEAD_TEX_SIZE, HEAD_TEX_SIZE, drawHead);
  makeTexture(scene, TEX.particle, 32, 32, drawParticle, 1);
}
