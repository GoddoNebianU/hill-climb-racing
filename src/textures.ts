import Phaser from 'phaser';
import { VEHICLE_IDS, VEHICLES, type VehicleId } from './progression';

export const TEX = {
  sky: 'hcd-sky',
  sun: 'hcd-sun',
  clouds: 'hcd-clouds',
  hillsFar: 'hcd-hills-far',
  hillsNear: 'hcd-hills-near',
  coin: 'hcd-coin',
  fuel: 'hcd-fuel',
  wheel: 'hcd-wheel',
  head: 'hcd-head',
  particle: 'hcd-particle',
} as const;

export interface VehicleTexture {
  key: string;
  w: number;
  h: number;
  /** Image offset from the physics body centre (the art has a taller cabin). */
  offsetY: number;
}

/** Extra canvas above the collision box for roll cages, cabins and drivers. */
export const VEHICLE_HEADROOM = 26;

/** One canvas per vehicle, sized to its physics body so art and collision agree. */
export const VEHICLE_TEX: Record<VehicleId, VehicleTexture> = VEHICLE_IDS.reduce(
  (acc, id) => {
    acc[id] = {
      key: `hcd-vehicle-${id}`,
      w: VEHICLES[id].bodyW,
      h: VEHICLES[id].bodyH + VEHICLE_HEADROOM,
      offsetY: -VEHICLE_HEADROOM / 2,
    };
    return acc;
  },
  {} as Record<VehicleId, VehicleTexture>,
);

export const WHEEL_TEX_SIZE = 64;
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

function paintTub(ctx: Ctx, x: number, y: number, w: number, h: number, r: number, colors: [string, string, string], stroke: string): void {
  roundRect(ctx, x, y, w, h, r);
  const paint = ctx.createLinearGradient(0, y, 0, y + h);
  paint.addColorStop(0, colors[0]);
  paint.addColorStop(0.45, colors[1]);
  paint.addColorStop(1, colors[2]);
  ctx.fillStyle = paint;
  ctx.fill();
  ctx.lineWidth = 1.4;
  ctx.strokeStyle = stroke;
  ctx.stroke();
}

function drawWheel(ctx: Ctx): void {
  const c = WHEEL_TEX_SIZE / 2;

  ctx.beginPath();
  ctx.arc(c, c, 30, 0, Math.PI * 2);
  const tire = ctx.createRadialGradient(c - 8, c - 10, 5, c, c, 30);
  tire.addColorStop(0, '#353b49');
  tire.addColorStop(1, '#14171f');
  ctx.fillStyle = tire;
  ctx.fill();
  ctx.lineWidth = 1.6;
  ctx.strokeStyle = '#0b0e14';
  ctx.stroke();

  // Chunky off-road tread.
  ctx.strokeStyle = '#454d5e';
  ctx.lineWidth = 2.6;
  for (let i = 0; i < 14; i++) {
    const a = (i / 14) * Math.PI * 2;
    ctx.beginPath();
    ctx.arc(c, c, 26, a - 0.08, a + 0.08);
    ctx.stroke();
  }

  ctx.beginPath();
  ctx.arc(c, c, 15.5, 0, Math.PI * 2);
  const rim = ctx.createLinearGradient(c - 10, c - 12, c + 10, c + 12);
  rim.addColorStop(0, '#e8eff8');
  rim.addColorStop(1, '#8f9db2');
  ctx.fillStyle = rim;
  ctx.fill();
  ctx.strokeStyle = '#65748c';
  ctx.lineWidth = 1.2;
  ctx.stroke();

  ctx.strokeStyle = '#77869d';
  ctx.lineWidth = 2.2;
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2;
    ctx.beginPath();
    ctx.moveTo(c + Math.cos(a) * 5, c + Math.sin(a) * 5);
    ctx.lineTo(c + Math.cos(a) * 13, c + Math.sin(a) * 13);
    ctx.stroke();
  }

  ctx.beginPath();
  ctx.arc(c, c, 4.4, 0, Math.PI * 2);
  ctx.fillStyle = '#556378';
  ctx.fill();

  ctx.beginPath();
  ctx.arc(c, c, 27.5, Math.PI * 1.06, Math.PI * 1.42);
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.16)';
  ctx.lineWidth = 2.2;
  ctx.stroke();
}

/* ------------------------------------------------------------------ */
/* Vehicles                                                            */
/* ------------------------------------------------------------------ */

/** Classic open-top CJ: low tub, roll cage, spare wheel at the tail. */
function drawJeep(ctx: Ctx, w: number, h: number): void {
  const bottom = h - 6;

  ctx.fillStyle = '#6b7280';
  roundRect(ctx, 0, bottom - 6, 10, 4.5, 2);
  ctx.fill();
  ctx.fillStyle = '#20242c';
  roundRect(ctx, 0, bottom - 6.5, 4, 5.5, 2);
  ctx.fill();

  // Underbody rail.
  roundRect(ctx, 8, bottom - 16, w - 16, 14, 6);
  ctx.fillStyle = '#241a26';
  ctx.fill();

  // Tall tub + hood: the solid body fills most of the collision box.
  paintTub(ctx, 8, bottom - 32, w - 16, 22, 7, ['#ff8b6a', '#f04c3e', '#bf2a26'], '#681414');
  ctx.fillStyle = '#d8362f';
  ctx.beginPath();
  ctx.moveTo(w - 58, bottom - 31);
  ctx.lineTo(w - 6, bottom - 25);
  ctx.lineTo(w - 6, bottom - 14);
  ctx.lineTo(w - 58, bottom - 13);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = '#681414';
  ctx.lineWidth = 1.3;
  ctx.stroke();

  // Bonnet vents + racing stripe.
  ctx.fillStyle = 'rgba(255, 246, 226, 0.92)';
  roundRect(ctx, 18, bottom - 28, w - 32, 3.4, 1.7);
  ctx.fill();
  ctx.fillStyle = 'rgba(255, 211, 90, 0.9)';
  roundRect(ctx, 18, bottom - 24, w - 32, 1.4, 0.7);
  ctx.fill();
  ctx.strokeStyle = 'rgba(120, 24, 20, 0.55)';
  ctx.lineWidth = 1;
  for (let i = 0; i < 4; i++) {
    ctx.beginPath();
    ctx.moveTo(w - 50 + i * 9, bottom - 30);
    ctx.lineTo(w - 48 + i * 9, bottom - 25);
    ctx.stroke();
  }

  // Spare wheel on the tailgate.
  ctx.beginPath();
  ctx.arc(15, bottom - 22, 8, 0, Math.PI * 2);
  ctx.fillStyle = '#1a1d24';
  ctx.fill();
  ctx.strokeStyle = '#4a5265';
  ctx.lineWidth = 1.6;
  ctx.stroke();

  // Cockpit, seat, driver torso.
  ctx.fillStyle = '#1d2430';
  roundRect(ctx, 33, bottom - 41, 12, 18, 3);
  ctx.fill();
  roundRect(ctx, 47, bottom - 48, 16, 24, 5);
  const suit = ctx.createLinearGradient(47, bottom - 48, 63, bottom - 24);
  suit.addColorStop(0, '#4d6f9d');
  suit.addColorStop(1, '#2c4568');
  ctx.fillStyle = suit;
  ctx.fill();

  // Roll cage and windscreen frame.
  ctx.strokeStyle = '#2c2131';
  ctx.lineWidth = 4.2;
  ctx.lineJoin = 'round';
  ctx.beginPath();
  ctx.moveTo(29, bottom - 32);
  ctx.lineTo(30, bottom - 45);
  ctx.lineTo(46, bottom - 53);
  ctx.lineTo(64, bottom - 53);
  ctx.lineTo(70, bottom - 45);
  ctx.lineTo(70, bottom - 32);
  ctx.stroke();
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(70, bottom - 43);
  ctx.lineTo(76, bottom - 33);
  ctx.stroke();

  // Steering arm.
  ctx.strokeStyle = '#3c5a82';
  ctx.lineWidth = 3.6;
  ctx.beginPath();
  ctx.moveTo(58, bottom - 36);
  ctx.lineTo(73, bottom - 28);
  ctx.stroke();

  // Front strut + bumper + headlight.
  ctx.strokeStyle = '#3a2b33';
  ctx.lineWidth = 3.2;
  ctx.beginPath();
  ctx.moveTo(w - 20, bottom - 26);
  ctx.lineTo(w - 16, bottom - 15);
  ctx.stroke();
  ctx.fillStyle = '#2b2833';
  roundRect(ctx, w - 6, bottom - 18, 6, 8, 2.5);
  ctx.fill();
  ctx.beginPath();
  ctx.arc(w - 12, bottom - 20, 3.4, 0, Math.PI * 2);
  ctx.fillStyle = '#ffe6a3';
  ctx.fill();

  ctx.strokeStyle = 'rgba(255, 255, 255, 0.35)';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(18, bottom - 30);
  ctx.lineTo(w - 18, bottom - 30);
  ctx.stroke();
}

/** Long pickup: bed, cab, hood, cargo crate. */
function drawPickup(ctx: Ctx, w: number, h: number): void {
  const bottom = h - 6;

  ctx.fillStyle = '#20242c';
  roundRect(ctx, 0, bottom - 7, 5, 6, 2);
  ctx.fill();
  ctx.fillStyle = '#6b7280';
  roundRect(ctx, 0, bottom - 7.5, 11, 5, 2);

  // Chassis rail.
  roundRect(ctx, 7, bottom - 13, w - 14, 12, 5);
  ctx.fillStyle = '#1b2230';
  ctx.fill();

  // Bed.
  paintTub(ctx, 8, bottom - 24, 74, 15, 4, ['#4b9be0', '#2f78b6', '#1f5688'], '#12324f');
  // Cargo crate.
  roundRect(ctx, 16, bottom - 35, 18, 12, 2);
  ctx.fillStyle = '#b98a54';
  ctx.fill();
  ctx.strokeStyle = '#6e4b28';
  ctx.lineWidth = 1.2;
  ctx.stroke();
  ctx.strokeStyle = '#8a6236';
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(16, bottom - 29.5);
  ctx.lineTo(34, bottom - 29.5);
  ctx.stroke();

  // Cab.
  ctx.beginPath();
  ctx.moveTo(80, bottom - 12);
  ctx.lineTo(80, bottom - 31);
  ctx.quadraticCurveTo(82, bottom - 41, 92, bottom - 42);
  ctx.lineTo(112, bottom - 42);
  ctx.lineTo(121, bottom - 25);
  ctx.lineTo(121, bottom - 12);
  ctx.closePath();
  const cab = ctx.createLinearGradient(0, bottom - 42, 0, bottom - 12);
  cab.addColorStop(0, '#4b9be0');
  cab.addColorStop(1, '#2a6aa8');
  ctx.fillStyle = cab;
  ctx.fill();
  ctx.lineWidth = 1.4;
  ctx.strokeStyle = '#12324f';
  ctx.stroke();

  // Hood.
  paintTub(ctx, 119, bottom - 24, w - 129, 14, 4, ['#3f8fcf', '#2a6aa8', '#1f5688'], '#12324f');

  // Windscreen, side window, door.
  ctx.fillStyle = '#17334d';
  ctx.beginPath();
  ctx.moveTo(106, bottom - 38);
  ctx.lineTo(114, bottom - 38);
  ctx.lineTo(119, bottom - 27);
  ctx.lineTo(106, bottom - 27);
  ctx.closePath();
  ctx.fill();
  roundRect(ctx, 84, bottom - 37, 18, 9, 2);
  ctx.fillStyle = '#17334d';
  ctx.fill();
  ctx.strokeStyle = 'rgba(10, 28, 45, 0.7)';
  ctx.lineWidth = 1.1;
  ctx.beginPath();
  ctx.moveTo(84, bottom - 25);
  ctx.lineTo(84, bottom - 12);
  ctx.stroke();
  ctx.fillStyle = '#cfe6ff';
  roundRect(ctx, 89, bottom - 19, 8, 2.4, 1.2);
  ctx.fill();

  // Driver seen through the side window.
  ctx.fillStyle = '#1d2430';
  roundRect(ctx, 80, bottom - 38, 6, 22, 2);
  ctx.fill();
  roundRect(ctx, 87, bottom - 35, 12, 20, 4);
  const driver = ctx.createLinearGradient(87, bottom - 35, 99, bottom - 15);
  driver.addColorStop(0, '#5879a8');
  driver.addColorStop(1, '#2f4a70');
  ctx.fillStyle = driver;
  ctx.fill();

  // Front bumper and headlight.
  ctx.fillStyle = '#2b2833';
  roundRect(ctx, w - 7, bottom - 14, 7, 10, 3);
  ctx.fill();
  ctx.beginPath();
  ctx.arc(w - 13, bottom - 18, 3.6, 0, Math.PI * 2);
  ctx.fillStyle = '#ffe6a3';
  ctx.fill();

  ctx.strokeStyle = 'rgba(255, 255, 255, 0.3)';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(11, bottom - 22);
  ctx.lineTo(74, bottom - 22);
  ctx.moveTo(122, bottom - 22);
  ctx.lineTo(w - 12, bottom - 22);
  ctx.stroke();
}

/** Dune buggy: exposed tube frame, engine at the tail, tiny seat. */
function drawBuggy(ctx: Ctx, w: number, h: number): void {
  const bottom = h - 6;

  // Skid plate.
  roundRect(ctx, 10, bottom - 10, w - 20, 7, 3.5);
  ctx.fillStyle = '#2b2433';
  ctx.fill();

  // Rear engine block.
  roundRect(ctx, 8, bottom - 25, 26, 18, 4);
  const engine = ctx.createLinearGradient(8, bottom - 25, 34, bottom - 7);
  engine.addColorStop(0, '#c96a2a');
  engine.addColorStop(1, '#8a3f16');
  ctx.fillStyle = engine;
  ctx.fill();
  ctx.strokeStyle = '#5a2a0e';
  ctx.lineWidth = 1.2;
  ctx.stroke();
  ctx.strokeStyle = '#e59a4a';
  ctx.lineWidth = 1.4;
  for (let i = 0; i < 4; i++) {
    ctx.beginPath();
    ctx.moveTo(11 + i * 5, bottom - 23);
    ctx.lineTo(11 + i * 5, bottom - 10);
    ctx.stroke();
  }

  // Tube frame.
  ctx.strokeStyle = '#f2a03c';
  ctx.lineWidth = 4;
  ctx.lineJoin = 'round';
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(34, bottom - 10);
  ctx.lineTo(36, bottom - 30);
  ctx.lineTo(52, bottom - 40);
  ctx.lineTo(78, bottom - 40);
  ctx.lineTo(92, bottom - 28);
  ctx.lineTo(w - 18, bottom - 16);
  ctx.stroke();
  ctx.lineWidth = 2.6;
  ctx.beginPath();
  ctx.moveTo(50, bottom - 38);
  ctx.lineTo(54, bottom - 18);
  ctx.moveTo(80, bottom - 38);
  ctx.lineTo(88, bottom - 16);
  ctx.stroke();

  // Nose panel.
  ctx.beginPath();
  ctx.moveTo(w - 38, bottom - 24);
  ctx.lineTo(w - 8, bottom - 18);
  ctx.lineTo(w - 8, bottom - 11);
  ctx.lineTo(w - 42, bottom - 14);
  ctx.closePath();
  const nose = ctx.createLinearGradient(w - 42, bottom - 24, w - 8, bottom - 11);
  nose.addColorStop(0, '#ffb347');
  nose.addColorStop(1, '#e07a1f');
  ctx.fillStyle = nose;
  ctx.fill();
  ctx.strokeStyle = '#8a460e';
  ctx.lineWidth = 1.2;
  ctx.stroke();

  // Seat + driver.
  ctx.fillStyle = '#1d2430';
  roundRect(ctx, 52, bottom - 30, 12, 13, 3);
  ctx.fill();
  roundRect(ctx, 61, bottom - 37, 14, 19, 3);
  const suit = ctx.createLinearGradient(61, bottom - 37, 75, bottom - 18);
  suit.addColorStop(0, '#5f7fb0');
  suit.addColorStop(1, '#34507a');
  ctx.fillStyle = suit;
  ctx.fill();

  // Steering wheel.
  ctx.strokeStyle = '#20242c';
  ctx.lineWidth = 2.4;
  ctx.beginPath();
  ctx.arc(82, bottom - 26, 5, 0, Math.PI * 2);
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(82, bottom - 31);
  ctx.lineTo(82, bottom - 35);
  ctx.stroke();

  // Number plate + headlight.
  ctx.fillStyle = 'rgba(255, 248, 235, 0.92)';
  roundRect(ctx, 18, bottom - 20, 8, 6, 1.5);
  ctx.fill();
  ctx.beginPath();
  ctx.arc(w - 16, bottom - 16, 3, 0, Math.PI * 2);
  ctx.fillStyle = '#ffe6a3';
  ctx.fill();

  ctx.strokeStyle = 'rgba(255, 255, 255, 0.28)';
  ctx.lineWidth = 1.4;
  ctx.beginPath();
  ctx.moveTo(54, bottom - 39);
  ctx.lineTo(77, bottom - 39);
  ctx.stroke();
}

/** Rock crawler: tall boxy cab, oversized wheels, heavy fenders. */
function drawMonster(ctx: Ctx, w: number, h: number): void {
  const bottom = h - 6;

  // Frame rails.
  roundRect(ctx, 10, bottom - 16, w - 20, 12, 4);
  ctx.fillStyle = '#1d2a22';
  ctx.fill();

  // Body tub, sitting high above the axles.
  paintTub(ctx, 12, bottom - 40, w - 24, 26, 7, ['#7fce8f', '#3f9b5c', '#256b3d'], '#123c22');

  // Fender bulges over the axles.
  for (const cx of [w / 2 - 64, w / 2 + 64]) {
    ctx.beginPath();
    ctx.arc(cx, bottom - 14, 22, Math.PI * 1.02, Math.PI * 1.98);
    ctx.lineWidth = 8;
    ctx.strokeStyle = '#2e7c46';
    ctx.stroke();
    ctx.lineWidth = 3;
    ctx.strokeStyle = '#8fdc9f';
    ctx.stroke();
  }

  // Windows.
  ctx.fillStyle = '#17334d';
  roundRect(ctx, 34, bottom - 37, 26, 12, 3);
  ctx.fill();
  roundRect(ctx, 68, bottom - 37, 20, 12, 3);
  ctx.fill();
  ctx.strokeStyle = 'rgba(180, 224, 255, 0.28)';
  ctx.lineWidth = 1.4;
  ctx.beginPath();
  ctx.moveTo(38, bottom - 33);
  ctx.lineTo(56, bottom - 33);
  ctx.moveTo(72, bottom - 33);
  ctx.lineTo(84, bottom - 33);
  ctx.stroke();

  // Driver in the cab.
  ctx.fillStyle = '#1d2430';
  roundRect(ctx, 40, bottom - 40, 7, 24, 2);
  ctx.fill();
  roundRect(ctx, 47, bottom - 37, 14, 22, 4);
  const monsterDriver = ctx.createLinearGradient(47, bottom - 37, 61, bottom - 15);
  monsterDriver.addColorStop(0, '#6f8f6f');
  monsterDriver.addColorStop(1, '#334d38');
  ctx.fillStyle = monsterDriver;
  ctx.fill();

  // Door line + handle.
  ctx.strokeStyle = 'rgba(10, 40, 22, 0.65)';
  ctx.lineWidth = 1.2;
  ctx.beginPath();
  ctx.moveTo(62, bottom - 26);
  ctx.lineTo(62, bottom - 15);
  ctx.stroke();
  ctx.fillStyle = '#d8ffe2';
  roundRect(ctx, 66, bottom - 22, 8, 2.4, 1.2);
  ctx.fill();

  // Hood scoop + grille + headlights.
  ctx.fillStyle = '#2b2833';
  roundRect(ctx, w - 58, bottom - 40, 26, 7, 3);
  ctx.fill();
  ctx.fillStyle = '#1a1d24';
  roundRect(ctx, w - 20, bottom - 26, 10, 12, 3);
  ctx.fill();
  ctx.strokeStyle = '#9fb0c9';
  ctx.lineWidth = 1.2;
  for (let i = 0; i < 4; i++) {
    ctx.beginPath();
    ctx.moveTo(w - 18 + i * 2.4, bottom - 24);
    ctx.lineTo(w - 18 + i * 2.4, bottom - 16);
    ctx.stroke();
  }
  ctx.beginPath();
  ctx.arc(w - 26, bottom - 22, 3.4, 0, Math.PI * 2);
  ctx.fillStyle = '#ffe6a3';
  ctx.fill();
  ctx.beginPath();
  ctx.arc(w - 34, bottom - 22, 3.4, 0, Math.PI * 2);
  ctx.fill();

  // Roll bar.
  ctx.strokeStyle = '#1c2b20';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(30, bottom - 38);
  ctx.lineTo(30, bottom - 46);
  ctx.lineTo(108, bottom - 46);
  ctx.lineTo(108, bottom - 38);
  ctx.stroke();

  ctx.strokeStyle = 'rgba(255, 255, 255, 0.3)';
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.moveTo(16, bottom - 36);
  ctx.lineTo(w - 16, bottom - 36);
  ctx.stroke();
}

/** Low rally coupe: wedge nose, spoiler, stripes. */
function drawRally(ctx: Ctx, w: number, h: number): void {
  const bottom = h - 6;

  // Splitter + underbody.
  roundRect(ctx, 8, bottom - 9, w - 16, 8, 4);
  ctx.fillStyle = '#1b2230';
  ctx.fill();

  // Cabin wedge.
  ctx.beginPath();
  ctx.moveTo(16, bottom - 9);
  ctx.lineTo(20, bottom - 25);
  ctx.quadraticCurveTo(24, bottom - 33, 38, bottom - 34);
  ctx.lineTo(86, bottom - 34);
  ctx.lineTo(104, bottom - 22);
  ctx.lineTo(w - 8, bottom - 18);
  ctx.lineTo(w - 6, bottom - 9);
  ctx.closePath();
  const paint = ctx.createLinearGradient(0, bottom - 34, 0, bottom - 9);
  paint.addColorStop(0, '#f6fbff');
  paint.addColorStop(0.5, '#dfeaf4');
  paint.addColorStop(1, '#b9cbdd');
  ctx.fillStyle = paint;
  ctx.fill();
  ctx.lineWidth = 1.4;
  ctx.strokeStyle = '#5e7288';
  ctx.stroke();

  // Teal racing stripe.
  ctx.fillStyle = '#1fa3a3';
  roundRect(ctx, 24, bottom - 20, w - 42, 4, 2);
  ctx.fill();
  ctx.fillStyle = 'rgba(31, 163, 163, 0.5)';
  roundRect(ctx, 24, bottom - 15, w - 42, 2, 1);
  ctx.fill();

  // Windows.
  ctx.fillStyle = '#1b2f42';
  ctx.beginPath();
  ctx.moveTo(44, bottom - 31);
  ctx.lineTo(66, bottom - 31);
  ctx.lineTo(72, bottom - 22);
  ctx.lineTo(44, bottom - 22);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = 'rgba(190, 230, 255, 0.3)';
  ctx.lineWidth = 1.4;
  ctx.beginPath();
  ctx.moveTo(48, bottom - 27);
  ctx.lineTo(64, bottom - 27);
  ctx.stroke();

  // Driver in the cabin.
  ctx.fillStyle = '#1d2430';
  roundRect(ctx, 50, bottom - 33, 6, 20, 2);
  ctx.fill();
  roundRect(ctx, 55, bottom - 31, 12, 18, 4);
  const rallyDriver = ctx.createLinearGradient(55, bottom - 31, 67, bottom - 13);
  rallyDriver.addColorStop(0, '#e2eef8');
  rallyDriver.addColorStop(1, '#9fb4c8');
  ctx.fillStyle = rallyDriver;
  ctx.fill();

  // Door + handle.
  ctx.strokeStyle = 'rgba(94, 114, 136, 0.7)';
  ctx.lineWidth = 1.1;
  ctx.beginPath();
  ctx.moveTo(88, bottom - 22);
  ctx.lineTo(90, bottom - 11);
  ctx.stroke();
  ctx.fillStyle = '#5e7288';
  roundRect(ctx, 92, bottom - 18, 7, 2.2, 1.1);
  ctx.fill();

  // Rear spoiler.
  ctx.strokeStyle = '#24313f';
  ctx.lineWidth = 3.4;
  ctx.beginPath();
  ctx.moveTo(16, bottom - 24);
  ctx.lineTo(10, bottom - 30);
  ctx.lineTo(4, bottom - 30);
  ctx.stroke();
  ctx.fillStyle = '#24313f';
  roundRect(ctx, 0, bottom - 32, 12, 3.5, 1.5);
  ctx.fill();

  // Headlight + tail light.
  ctx.beginPath();
  ctx.arc(w - 12, bottom - 15, 3, 0, Math.PI * 2);
  ctx.fillStyle = '#ffe6a3';
  ctx.fill();
  ctx.beginPath();
  ctx.arc(20, bottom - 15, 2.4, 0, Math.PI * 2);
  ctx.fillStyle = '#ff6a5a';
  ctx.fill();

  // Roof scoop.
  ctx.fillStyle = '#dfeaf4';
  roundRect(ctx, 50, bottom - 38, 14, 4, 2);
  ctx.fill();
  ctx.strokeStyle = '#5e7288';
  ctx.lineWidth = 1;
  ctx.stroke();

  ctx.strokeStyle = 'rgba(255, 255, 255, 0.5)';
  ctx.lineWidth = 1.4;
  ctx.beginPath();
  ctx.moveTo(24, bottom - 24);
  ctx.lineTo(44, bottom - 24);
  ctx.stroke();
}

const VEHICLE_PAINTERS: Record<VehicleId, (ctx: Ctx, w: number, h: number) => void> = {
  jeep: drawJeep,
  pickup: drawPickup,
  buggy: drawBuggy,
  monster: drawMonster,
  rally: drawRally,
};

/**
 * Punches wheel wells through the body canvas. The wheels render behind the
 * body, so the cutouts reveal the tyres and make them read as attached.
 */
function cutWheelArches(ctx: Ctx, id: VehicleId, w: number, h: number): void {
  const def = VEHICLES[id];
  const axleY = h - def.bodyH / 2 + def.wheelDrop;
  ctx.save();
  ctx.globalCompositeOperation = 'destination-out';
  for (const dir of [-1, 1]) {
    const axleX = w / 2 + dir * def.axleX;
    ctx.beginPath();
    ctx.arc(axleX, axleY, def.wheelRadius * 0.96, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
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
  roundRect(ctx, c - 1, c - 5, 11, 8, 3);
  ctx.fill();
  ctx.fillStyle = 'rgba(180, 224, 255, 0.3)';
  roundRect(ctx, c + 2, c - 3.5, 5, 2, 1);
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
  makeTexture(scene, TEX.head, HEAD_TEX_SIZE, HEAD_TEX_SIZE, drawHead);
  makeTexture(scene, TEX.particle, 32, 32, drawParticle, 1);

  for (const id of VEHICLE_IDS) {
    const tex = VEHICLE_TEX[id];
    makeTexture(scene, tex.key, tex.w, tex.h, (ctx) => {
      VEHICLE_PAINTERS[id](ctx, tex.w, tex.h);
      cutWheelArches(ctx, id, tex.w, tex.h);
    });
  }
}
