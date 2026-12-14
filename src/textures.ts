import Phaser from 'phaser';
import { VEHICLE_IDS, VEHICLES, type VehicleId } from './vehicles';

export const TEX = {
  sky: 'hcd-sky',
  sun: 'hcd-sun',
  clouds: 'hcd-clouds',
  hillsFar: 'hcd-hills-far',
  hillsNear: 'hcd-hills-near',
  coin: 'hcd-coin',
  fuel: 'hcd-fuel',
  wheel: 'hcd-wheel',
  hoof: 'hcd-hoof',
  orb: 'hcd-orb',
  head: 'hcd-head',
  particle: 'hcd-particle',
  wings: 'hcd-wings',
  enemyCrawler: 'hcd-enemy-crawler',
  enemyFlyer: 'hcd-enemy-flyer',
  enemyGunner: 'hcd-enemy-gunner',
  npc: 'hcd-npc',
  stars: 'hcd-stars',
  planet: 'hcd-planet',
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
export const HOOF_TEX_SIZE = 34;
export const ORB_TEX_SIZE = 48;
export const WINGS_TEX_W = 132;
export const WINGS_TEX_H = 74;
export const ENEMY_TEX_SIZE = 64;
export const NPC_TEX_SIZE = 56;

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

/** Eight-legged walker: bulbous abdomen, thorax with four eyes, jointed legs. */
function drawSpider(ctx: Ctx, w: number, h: number): void {
  const cx = w / 2;
  const bottom = h - 6;

  ctx.lineCap = 'round';
  for (const dir of [-1, 1]) {
    for (let i = 0; i < 4; i++) {
      const hipX = cx + dir * (16 + i * 12);
      const hipY = bottom - 34 + i * 3;
      const kneeX = hipX + dir * (16 + i * 4);
      const kneeY = bottom - 16 + i * 3;
      const footX = cx + dir * (34 + i * 12);
      const footY = bottom - 2 + i * 3;
      ctx.strokeStyle = i % 2 === 0 ? '#241a2e' : '#33243f';
      ctx.lineWidth = 6 - i * 0.6;
      ctx.beginPath();
      ctx.moveTo(hipX, hipY);
      ctx.lineTo(kneeX, kneeY);
      ctx.lineTo(footX, footY);
      ctx.stroke();
      ctx.strokeStyle = 'rgba(176, 140, 220, 0.35)';
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.moveTo(hipX, hipY);
      ctx.lineTo(kneeX, kneeY);
      ctx.stroke();
    }
  }

  const abdomen = ctx.createRadialGradient(cx - 30, bottom - 44, 6, cx - 20, bottom - 36, 40);
  abdomen.addColorStop(0, '#7f5aa8');
  abdomen.addColorStop(0.55, '#4d2f6e');
  abdomen.addColorStop(1, '#2a183c');
  ctx.beginPath();
  ctx.ellipse(cx - 20, bottom - 36, 36, 25, -0.06, 0, Math.PI * 2);
  ctx.fillStyle = abdomen;
  ctx.fill();
  ctx.lineWidth = 1.6;
  ctx.strokeStyle = '#1c1029';
  ctx.stroke();

  ctx.fillStyle = 'rgba(255, 211, 90, 0.85)';
  for (const [dx, dy] of [
    [-32, -42],
    [-18, -50],
    [-6, -44],
    [-24, -30],
  ] as const) {
    ctx.beginPath();
    ctx.arc(cx + dx, bottom + dy, 2.6, 0, Math.PI * 2);
    ctx.fill();
  }

  const thorax = ctx.createLinearGradient(cx + 10, bottom - 48, cx + 40, bottom - 20);
  thorax.addColorStop(0, '#6a4a8e');
  thorax.addColorStop(1, '#38234f');
  ctx.beginPath();
  ctx.ellipse(cx + 28, bottom - 32, 22, 17, 0.1, 0, Math.PI * 2);
  ctx.fillStyle = thorax;
  ctx.fill();
  ctx.strokeStyle = '#1c1029';
  ctx.stroke();

  ctx.fillStyle = '#c8f7ff';
  for (const [dx, dy, r] of [
    [18, -40, 3.4],
    [28, -42, 3.4],
    [22, -32, 2.4],
    [32, -33, 2.4],
  ] as const) {
    ctx.beginPath();
    ctx.arc(cx + dx, bottom + dy, r, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.strokeStyle = '#e8d6ff';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(cx + 34, bottom - 20);
  ctx.quadraticCurveTo(cx + 40, bottom - 12, cx + 34, bottom - 8);
  ctx.moveTo(cx + 40, bottom - 20);
  ctx.quadraticCurveTo(cx + 46, bottom - 12, cx + 40, bottom - 8);
  ctx.stroke();

  // Saddle straps so the riderless walker still reads as a player vehicle.
  ctx.fillStyle = '#ffd35c';
  roundRect(ctx, cx - 14, bottom - 58, 26, 7, 3.5);
  ctx.fill();
}

/** Hoofed mount with a rider and saddle. */
function drawHorse(ctx: Ctx, w: number, h: number): void {
  const bottom = h - 6;
  const cx = w / 2;

  ctx.strokeStyle = '#3a2418';
  ctx.lineWidth = 6;
  ctx.lineCap = 'round';
  for (const [x, kneeX] of [
    [cx - 44, cx - 54],
    [cx - 20, cx - 16],
    [cx + 30, cx + 38],
    [cx + 52, cx + 62],
  ] as const) {
    ctx.beginPath();
    ctx.moveTo(x, bottom - 34);
    ctx.lineTo(kneeX, bottom - 16);
    ctx.lineTo(x + (kneeX - x) * 0.2, bottom - 2);
    ctx.stroke();
  }

  const body = ctx.createLinearGradient(0, bottom - 44, 0, bottom - 16);
  body.addColorStop(0, '#a5714a');
  body.addColorStop(0.55, '#7c4f30');
  body.addColorStop(1, '#55331e');
  ctx.beginPath();
  ctx.ellipse(cx + 4, bottom - 32, 58, 20, 0, 0, Math.PI * 2);
  ctx.fillStyle = body;
  ctx.fill();
  ctx.strokeStyle = '#3a2418';
  ctx.lineWidth = 1.4;
  ctx.stroke();

  // Neck and head at the front.
  ctx.beginPath();
  ctx.moveTo(cx + 46, bottom - 44);
  ctx.quadraticCurveTo(cx + 64, bottom - 62, cx + 74, bottom - 52);
  ctx.lineTo(cx + 66, bottom - 30);
  ctx.closePath();
  ctx.fillStyle = '#8b5a36';
  ctx.fill();
  ctx.stroke();
  ctx.beginPath();
  ctx.ellipse(cx + 76, bottom - 52, 15, 8, 0.35, 0, Math.PI * 2);
  ctx.fillStyle = '#9a6740';
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = '#241a14';
  ctx.beginPath();
  ctx.arc(cx + 80, bottom - 54, 1.8, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.moveTo(cx + 72, bottom - 60);
  ctx.lineTo(cx + 72, bottom - 66);
  ctx.lineTo(cx + 76, bottom - 60);
  ctx.fill();

  // Mane and tail.
  ctx.strokeStyle = '#241a14';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(cx + 48, bottom - 46);
  ctx.quadraticCurveTo(cx + 58, bottom - 56, cx + 70, bottom - 58);
  ctx.stroke();
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(cx - 52, bottom - 38);
  ctx.quadraticCurveTo(cx - 72, bottom - 28, cx - 64, bottom - 8);
  ctx.stroke();

  // Saddle blanket and rider.
  ctx.fillStyle = '#b3392f';
  roundRect(ctx, cx - 22, bottom - 48, 44, 12, 5);
  ctx.fill();
  ctx.fillStyle = '#2c1c12';
  roundRect(ctx, cx - 8, bottom - 44, 18, 8, 3);
  ctx.fill();
  roundRect(ctx, cx - 14, bottom - 70, 14, 24, 5);
  const suit = ctx.createLinearGradient(cx - 14, bottom - 70, cx, bottom - 46);
  suit.addColorStop(0, '#5d7fb0');
  suit.addColorStop(1, '#2d4568');
  ctx.fillStyle = suit;
  ctx.fill();
  ctx.strokeStyle = '#1d2c42';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(cx - 10, bottom - 48);
  ctx.lineTo(cx - 2, bottom - 38);
  ctx.stroke();

  ctx.fillStyle = 'rgba(255, 255, 255, 0.28)';
  roundRect(ctx, cx - 30, bottom - 42, 46, 2.4, 1.2);
  ctx.fill();
}

/** Somersault cloud: a bank of vapour with a seated rider. */
function drawCloud(ctx: Ctx, w: number, h: number): void {
  const bottom = h - 6;
  const cx = w / 2;

  const glow = ctx.createRadialGradient(cx, bottom - 24, 4, cx, bottom - 24, 74);
  glow.addColorStop(0, 'rgba(255, 255, 255, 0.95)');
  glow.addColorStop(0.55, 'rgba(214, 236, 255, 0.7)');
  glow.addColorStop(1, 'rgba(160, 200, 255, 0)');
  ctx.fillStyle = glow;
  ctx.fillRect(0, 0, w, h);

  const puffs = [
    [-48, -20, 22],
    [-20, -30, 27],
    [10, -28, 25],
    [38, -22, 21],
    [0, -14, 26],
    [-34, -10, 18],
    [30, -10, 18],
  ] as const;
  for (const [dx, dy, r] of puffs) {
    const puff = ctx.createRadialGradient(cx + dx - 6, bottom + dy - 8, 2, cx + dx, bottom + dy, r);
    puff.addColorStop(0, '#ffffff');
    puff.addColorStop(0.6, '#e4f1ff');
    puff.addColorStop(1, '#a9cdf2');
    ctx.beginPath();
    ctx.arc(cx + dx, bottom + dy, r, 0, Math.PI * 2);
    ctx.fillStyle = puff;
    ctx.fill();
  }

  ctx.fillStyle = '#f6fbff';
  roundRect(ctx, cx - 34, bottom - 44, 68, 6, 3);
  ctx.fill();

  // Rider in a golden sash.
  ctx.fillStyle = '#1d2430';
  roundRect(ctx, cx - 10, bottom - 60, 13, 20, 4);
  const robe = ctx.createLinearGradient(cx - 10, bottom - 60, cx + 8, bottom - 38);
  robe.addColorStop(0, '#ffcf6a');
  robe.addColorStop(1, '#c98a2c');
  ctx.fillStyle = robe;
  ctx.fill();
  ctx.fillStyle = '#b3392f';
  roundRect(ctx, cx - 13, bottom - 46, 20, 5, 2.5);
  ctx.fill();
  ctx.strokeStyle = '#e8b64c';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(cx + 16, bottom - 40, 7, -0.8, 1.4);
  ctx.stroke();
}

/** Alien saucer with a glass dome and three eyes. */
function drawAlien(ctx: Ctx, w: number, h: number): void {
  const bottom = h - 6;
  const cx = w / 2;

  const hull = ctx.createLinearGradient(0, bottom - 34, 0, bottom - 10);
  hull.addColorStop(0, '#8fe8c4');
  hull.addColorStop(0.5, '#46a888');
  hull.addColorStop(1, '#1f5f4b');
  ctx.beginPath();
  ctx.ellipse(cx, bottom - 24, 74, 15, 0, 0, Math.PI * 2);
  ctx.fillStyle = hull;
  ctx.fill();
  ctx.lineWidth = 1.5;
  ctx.strokeStyle = '#123d31';
  ctx.stroke();

  ctx.fillStyle = '#24423a';
  roundRect(ctx, cx - 46, bottom - 18, 92, 8, 4);
  ctx.fill();
  for (let i = 0; i < 5; i++) {
    ctx.beginPath();
    ctx.arc(cx - 32 + i * 16, bottom - 14, 2.6, 0, Math.PI * 2);
    ctx.fillStyle = i % 2 === 0 ? '#9df2c8' : '#ffd35c';
    ctx.fill();
  }

  const dome = ctx.createRadialGradient(cx - 8, bottom - 52, 3, cx, bottom - 46, 30);
  dome.addColorStop(0, 'rgba(220, 255, 255, 0.92)');
  dome.addColorStop(0.6, 'rgba(130, 220, 232, 0.55)');
  dome.addColorStop(1, 'rgba(60, 140, 170, 0.2)');
  ctx.beginPath();
  ctx.ellipse(cx, bottom - 38, 34, 22, 0, Math.PI, Math.PI * 2);
  ctx.fillStyle = dome;
  ctx.fill();
  ctx.strokeStyle = 'rgba(200, 255, 255, 0.6)';
  ctx.stroke();

  // Alien head inside the dome.
  ctx.beginPath();
  ctx.ellipse(cx, bottom - 44, 17, 14, 0, 0, Math.PI * 2);
  ctx.fillStyle = '#6fce8e';
  ctx.fill();
  for (const dx of [-7, 0, 7]) {
    ctx.beginPath();
    ctx.ellipse(cx + dx, bottom - 46, 3, 5, 0, 0, Math.PI * 2);
    ctx.fillStyle = '#10231c';
    ctx.fill();
    ctx.beginPath();
    ctx.arc(cx + dx - 0.8, bottom - 48, 1, 0, Math.PI * 2);
    ctx.fillStyle = '#e8fff2';
    ctx.fill();
  }
  ctx.strokeStyle = '#7fe2b8';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(cx - 12, bottom - 56);
  ctx.lineTo(cx - 16, bottom - 64);
  ctx.moveTo(cx + 12, bottom - 56);
  ctx.lineTo(cx + 16, bottom - 64);
  ctx.stroke();
}

/** Witch's broom: bristles aft, lacquered shaft, robed rider. */
function drawBroom(ctx: Ctx, w: number, h: number): void {
  const bottom = h - 6;
  const cx = w / 2;

  ctx.strokeStyle = '#8a5a2c';
  ctx.lineWidth = 7;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(24, bottom - 12);
  ctx.lineTo(w - 12, bottom - 22);
  ctx.stroke();
  ctx.strokeStyle = 'rgba(255, 223, 170, 0.45)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(30, bottom - 15);
  ctx.lineTo(w - 16, bottom - 24);
  ctx.stroke();

  ctx.strokeStyle = '#b98a4e';
  ctx.lineWidth = 2.4;
  for (let i = 0; i < 9; i++) {
    const y = bottom - 20 + i * 3.4;
    ctx.beginPath();
    ctx.moveTo(24, bottom - 10);
    ctx.quadraticCurveTo(8, y, -2 + (i % 3), y + 3);
    ctx.stroke();
  }
  ctx.fillStyle = '#d6a35e';
  roundRect(ctx, 12, bottom - 20, 12, 12, 4);
  ctx.fill();

  // Robe.
  ctx.beginPath();
  ctx.moveTo(cx + 30, bottom - 24);
  ctx.quadraticCurveTo(cx - 10, bottom - 34, cx - 18, bottom - 8);
  ctx.lineTo(cx + 24, bottom - 8);
  ctx.closePath();
  const robe = ctx.createLinearGradient(cx - 20, bottom - 30, cx + 30, bottom - 10);
  robe.addColorStop(0, '#7746a8');
  robe.addColorStop(1, '#3f2360');
  ctx.fillStyle = robe;
  ctx.fill();
  ctx.strokeStyle = '#28143f';
  ctx.lineWidth = 1.4;
  ctx.stroke();

  ctx.fillStyle = '#1d2430';
  roundRect(ctx, cx + 8, bottom - 54, 12, 22, 4);
  ctx.fill();
  ctx.fillStyle = '#5e3a86';
  roundRect(ctx, cx + 5, bottom - 38, 20, 12, 5);
  ctx.fill();

  // Hat brim hint behind the head sprite.
  ctx.fillStyle = '#2f1b4a';
  roundRect(ctx, cx + 2, bottom - 58, 24, 4, 2);
  ctx.fill();

  // Golden sparkle trail.
  ctx.fillStyle = 'rgba(255, 211, 92, 0.85)';
  for (const [dx, dy, r] of [
    [-4, -28, 1.8],
    [-14, -18, 2.4],
    [-2, -14, 1.4],
    [-24, -24, 1.6],
  ] as const) {
    ctx.beginPath();
    ctx.arc(cx + dx, bottom + dy, r, 0, Math.PI * 2);
    ctx.fill();
  }
}

/** Rocket car: needle nose, canopy, tail fins and exhaust bells. */
function drawRocket(ctx: Ctx, w: number, h: number): void {
  const bottom = h - 6;

  ctx.beginPath();
  ctx.moveTo(14, bottom - 12);
  ctx.lineTo(26, bottom - 30);
  ctx.quadraticCurveTo(60, bottom - 40, 104, bottom - 36);
  ctx.lineTo(w - 10, bottom - 20);
  ctx.lineTo(w - 6, bottom - 10);
  ctx.closePath();
  const hull = ctx.createLinearGradient(0, bottom - 40, 0, bottom - 10);
  hull.addColorStop(0, '#f5f9ff');
  hull.addColorStop(0.5, '#c8d6e6');
  hull.addColorStop(1, '#8d9db2');
  ctx.fillStyle = hull;
  ctx.fill();
  ctx.lineWidth = 1.4;
  ctx.strokeStyle = '#46566c';
  ctx.stroke();

  ctx.fillStyle = '#d8452f';
  ctx.beginPath();
  ctx.moveTo(w - 60, bottom - 34);
  ctx.lineTo(w - 10, bottom - 20);
  ctx.lineTo(w - 16, bottom - 26);
  ctx.lineTo(w - 58, bottom - 38);
  ctx.closePath();
  ctx.fill();

  ctx.beginPath();
  ctx.moveTo(22, bottom - 30);
  ctx.lineTo(10, bottom - 14);
  ctx.lineTo(22, bottom - 12);
  ctx.closePath();
  ctx.fillStyle = '#d8452f';
  ctx.fill();

  // Canopy.
  ctx.beginPath();
  ctx.moveTo(64, bottom - 36);
  ctx.quadraticCurveTo(72, bottom - 48, 92, bottom - 46);
  ctx.lineTo(110, bottom - 34);
  ctx.closePath();
  const glass = ctx.createLinearGradient(70, bottom - 48, 108, bottom - 34);
  glass.addColorStop(0, '#9fd8ff');
  glass.addColorStop(1, '#2c4d72');
  ctx.fillStyle = glass;
  ctx.fill();
  ctx.strokeStyle = '#24405e';
  ctx.stroke();

  ctx.fillStyle = '#1d2430';
  roundRect(ctx, 74, bottom - 46, 12, 16, 4);
  ctx.fill();
  ctx.fillStyle = '#3c5d88';
  roundRect(ctx, 76, bottom - 42, 12, 14, 4);
  ctx.fill();

  // Tail exhausts.
  for (const x of [18, 30]) {
    ctx.fillStyle = '#2b2833';
    roundRect(ctx, x, bottom - 22, 12, 10, 4);
    ctx.fill();
    ctx.fillStyle = 'rgba(255, 176, 80, 0.85)';
    ctx.beginPath();
    ctx.moveTo(x - 10, bottom - 20);
    ctx.lineTo(x + 2, bottom - 17);
    ctx.lineTo(x - 10, bottom - 12);
    ctx.closePath();
    ctx.fill();
  }

  ctx.fillStyle = '#ffd35c';
  roundRect(ctx, 54, bottom - 22, w - 78, 3, 1.5);
  ctx.fill();
  ctx.beginPath();
  ctx.arc(w - 18, bottom - 18, 3.2, 0, Math.PI * 2);
  ctx.fillStyle = '#fff6c0';
  ctx.fill();
}

const VEHICLE_PAINTERS: Record<VehicleId, (ctx: Ctx, w: number, h: number) => void> = {
  jeep: drawJeep,
  pickup: drawPickup,
  buggy: drawBuggy,
  monster: drawMonster,
  rally: drawRally,
  spider: drawSpider,
  horse: drawHorse,
  cloud: drawCloud,
  alien: drawAlien,
  broom: drawBroom,
  rocket: drawRocket,
};

/**
 * Punches wheel wells through the body canvas. The wheels render behind the
 * body, so the cutouts reveal the tyres and make them read as attached.
 */
function cutWheelArches(ctx: Ctx, id: VehicleId, w: number, h: number): void {
  const def = VEHICLES[id];
  if (def.kind === 'hover') return;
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
/* Feet, wings, creatures and sky                                      */
/* ------------------------------------------------------------------ */

function drawHoof(ctx: Ctx): void {
  const c = HOOF_TEX_SIZE / 2;
  const gradient = ctx.createLinearGradient(c - 12, c - 12, c + 10, c + 12);
  gradient.addColorStop(0, '#5a4636');
  gradient.addColorStop(1, '#241a14');
  ctx.beginPath();
  ctx.arc(c, c, 14, 0, Math.PI * 2);
  ctx.fillStyle = gradient;
  ctx.fill();
  ctx.lineWidth = 2;
  ctx.strokeStyle = '#140e0a';
  ctx.stroke();
  ctx.strokeStyle = 'rgba(255, 223, 180, 0.35)';
  ctx.lineWidth = 1.4;
  ctx.beginPath();
  ctx.moveTo(c - 6, c + 2);
  ctx.quadraticCurveTo(c, c + 7, c + 6, c + 2);
  ctx.stroke();
}

function drawOrb(ctx: Ctx): void {
  const c = ORB_TEX_SIZE / 2;
  const glow = ctx.createRadialGradient(c, c, 2, c, c, c - 1);
  glow.addColorStop(0, 'rgba(255, 255, 255, 1)');
  glow.addColorStop(0.35, 'rgba(190, 232, 255, 0.85)');
  glow.addColorStop(0.7, 'rgba(120, 180, 255, 0.35)');
  glow.addColorStop(1, 'rgba(90, 140, 255, 0)');
  ctx.fillStyle = glow;
  ctx.beginPath();
  ctx.arc(c, c, c - 1, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = 'rgba(220, 244, 255, 0.8)';
  ctx.lineWidth = 1.4;
  ctx.beginPath();
  ctx.ellipse(c, c, c * 0.55, c * 0.24, -0.4, 0, Math.PI * 2);
  ctx.stroke();
}

function drawWings(ctx: Ctx): void {
  const cx = WINGS_TEX_W / 2;
  const cy = WINGS_TEX_H / 2 + 6;
  for (const dir of [-1, 1]) {
    ctx.save();
    ctx.translate(cx, cy);
    ctx.scale(dir, 1);
    const wing = ctx.createLinearGradient(6, -20, 62, 20);
    wing.addColorStop(0, 'rgba(255, 250, 214, 0.95)');
    wing.addColorStop(0.55, 'rgba(255, 226, 140, 0.7)');
    wing.addColorStop(1, 'rgba(255, 200, 90, 0.05)');
    ctx.fillStyle = wing;
    ctx.beginPath();
    ctx.moveTo(0, -6);
    ctx.quadraticCurveTo(26, -34, 60, -20);
    ctx.quadraticCurveTo(40, -8, 58, 4);
    ctx.quadraticCurveTo(32, 4, 44, 16);
    ctx.quadraticCurveTo(20, 12, 10, 22);
    ctx.quadraticCurveTo(12, 6, 0, -6);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = 'rgba(255, 244, 200, 0.55)';
    ctx.lineWidth = 1.2;
    ctx.stroke();
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.35)';
    for (let i = 0; i < 3; i++) {
      ctx.beginPath();
      ctx.moveTo(6, -2 + i * 6);
      ctx.quadraticCurveTo(24, -12 + i * 9, 46 - i * 2, -10 + i * 12);
      ctx.stroke();
    }
    ctx.restore();
  }
  const core = ctx.createRadialGradient(cx, cy, 1, cx, cy, 14);
  core.addColorStop(0, 'rgba(255, 255, 255, 0.9)');
  core.addColorStop(1, 'rgba(255, 220, 120, 0)');
  ctx.fillStyle = core;
  ctx.beginPath();
  ctx.arc(cx, cy, 14, 0, Math.PI * 2);
  ctx.fill();
}

function drawEnemyCrawler(ctx: Ctx): void {
  const c = ENEMY_TEX_SIZE / 2;
  const y = c + 8;
  ctx.strokeStyle = '#243d20';
  ctx.lineWidth = 4;
  ctx.lineCap = 'round';
  for (const dir of [-1, 1]) {
    for (let i = 0; i < 2; i++) {
      ctx.beginPath();
      ctx.moveTo(c + dir * (8 + i * 10), y - 4);
      ctx.lineTo(c + dir * (20 + i * 8), y + 12);
      ctx.stroke();
    }
  }
  const body = ctx.createRadialGradient(c - 6, y - 10, 4, c, y, 22);
  body.addColorStop(0, '#e8ffd8');
  body.addColorStop(0.45, '#a4e070');
  body.addColorStop(1, '#3f7a2c');
  ctx.beginPath();
  ctx.ellipse(c, y - 2, 22, 18, 0, 0, Math.PI * 2);
  ctx.fillStyle = body;
  ctx.fill();
  ctx.strokeStyle = '#243d20';
  ctx.lineWidth = 1.6;
  ctx.stroke();
  for (const dx of [-7, 7]) {
    ctx.beginPath();
    ctx.arc(c + dx, y - 8, 4.4, 0, Math.PI * 2);
    ctx.fillStyle = '#101a12';
    ctx.fill();
    ctx.beginPath();
    ctx.arc(c + dx - 1, y - 9.4, 1.4, 0, Math.PI * 2);
    ctx.fillStyle = '#ffffff';
    ctx.fill();
  }
  ctx.strokeStyle = '#101a12';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(c - 8, y + 6);
  ctx.quadraticCurveTo(c, y + 11, c + 8, y + 6);
  ctx.stroke();
}

function drawEnemyFlyer(ctx: Ctx): void {
  const c = ENEMY_TEX_SIZE / 2;
  const body = ctx.createRadialGradient(c - 6, c - 12, 3, c, c, 26);
  body.addColorStop(0, 'rgba(255, 255, 255, 0.98)');
  body.addColorStop(0.55, 'rgba(198, 236, 255, 0.85)');
  body.addColorStop(1, 'rgba(120, 180, 240, 0)');
  ctx.fillStyle = body;
  ctx.beginPath();
  ctx.moveTo(c, c - 26);
  ctx.quadraticCurveTo(c + 24, c - 8, c + 18, c + 10);
  ctx.quadraticCurveTo(c + 10, c + 6, c + 6, c + 18);
  ctx.quadraticCurveTo(c, c + 10, c - 6, c + 18);
  ctx.quadraticCurveTo(c - 12, c + 6, c - 18, c + 10);
  ctx.quadraticCurveTo(c - 24, c - 8, c, c - 26);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#1a2a3e';
  ctx.beginPath();
  ctx.arc(c - 7, c - 6, 3.2, 0, Math.PI * 2);
  ctx.arc(c + 7, c - 6, 3.2, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.5)';
  ctx.lineWidth = 1.4;
  ctx.beginPath();
  ctx.arc(c, c, 24, -1.2, -0.2);
  ctx.stroke();
}

function drawEnemyGunner(ctx: Ctx): void {
  const c = ENEMY_TEX_SIZE / 2;
  const bottom = ENEMY_TEX_SIZE - 4;
  ctx.fillStyle = '#4a2b1c';
  roundRect(ctx, c - 12, bottom - 26, 10, 18, 4);
  ctx.fill();
  roundRect(ctx, c + 2, bottom - 26, 10, 18, 4);
  ctx.fill();
  ctx.fillStyle = '#c47a3c';
  roundRect(ctx, c - 15, bottom - 42, 30, 22, 8);
  ctx.fill();
  ctx.strokeStyle = '#5a341a';
  ctx.lineWidth = 1.6;
  ctx.stroke();
  ctx.fillStyle = '#e8c090';
  ctx.beginPath();
  ctx.arc(c, bottom - 46, 9, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#20242c';
  roundRect(ctx, c - 11, bottom - 56, 22, 8, 4);
  ctx.fill();
  ctx.fillStyle = '#ffb36b';
  ctx.beginPath();
  ctx.arc(c - 4, bottom - 45, 1.8, 0, Math.PI * 2);
  ctx.arc(c + 4, bottom - 45, 1.8, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#2b2833';
  roundRect(ctx, c + 12, bottom - 40, 18, 7, 3);
  ctx.fill();
  ctx.fillStyle = '#ff6a5a';
  ctx.beginPath();
  ctx.arc(c + 30, bottom - 36, 3, 0, Math.PI * 2);
  ctx.fill();
}

function drawNpc(ctx: Ctx): void {
  const c = NPC_TEX_SIZE / 2;
  const bottom = NPC_TEX_SIZE - 2;
  ctx.fillStyle = 'rgba(0, 0, 0, 0.22)';
  ctx.beginPath();
  ctx.ellipse(c, bottom - 1, 16, 4, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#e8c8a0';
  ctx.beginPath();
  ctx.arc(c, bottom - 34, 9, 0, Math.PI * 2);
  ctx.fill();
  const robe = ctx.createLinearGradient(c - 12, bottom - 28, c + 12, bottom - 4);
  robe.addColorStop(0, '#f4f0e6');
  robe.addColorStop(1, '#b9b0c8');
  ctx.beginPath();
  ctx.moveTo(c - 12, bottom - 4);
  ctx.quadraticCurveTo(c - 10, bottom - 28, c, bottom - 28);
  ctx.quadraticCurveTo(c + 10, bottom - 28, c + 12, bottom - 4);
  ctx.closePath();
  ctx.fillStyle = robe;
  ctx.fill();
  ctx.strokeStyle = 'rgba(90, 80, 110, 0.6)';
  ctx.lineWidth = 1.2;
  ctx.stroke();
  ctx.strokeStyle = '#8a6a3c';
  ctx.lineWidth = 2.4;
  ctx.beginPath();
  ctx.moveTo(c + 16, bottom - 2);
  ctx.lineTo(c + 16, bottom - 40);
  ctx.stroke();
  ctx.fillStyle = '#ffd35c';
  ctx.beginPath();
  ctx.arc(c + 16, bottom - 42, 3.2, 0, Math.PI * 2);
  ctx.fill();
}

function drawStars(ctx: Ctx): void {
  let seed = 4177;
  const rand = (): number => {
    seed = (seed * 16807) % 2147483647;
    return seed / 2147483647;
  };
  for (let i = 0; i < 240; i++) {
    const x = rand() * 1024;
    const y = rand() * 600;
    const r = 0.6 + rand() * 1.8;
    const alpha = 0.25 + rand() * 0.75;
    ctx.fillStyle = `rgba(${220 + Math.floor(rand() * 35)}, ${228 + Math.floor(rand() * 27)}, 255, ${alpha})`;
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
  }
}

function drawPlanet(ctx: Ctx): void {
  const c = 128;
  const disc = ctx.createRadialGradient(c - 34, c - 38, 10, c, c, 118);
  disc.addColorStop(0, 'rgba(255, 255, 255, 0.95)');
  disc.addColorStop(0.5, 'rgba(205, 226, 255, 0.92)');
  disc.addColorStop(0.86, 'rgba(120, 152, 214, 0.9)');
  disc.addColorStop(1, 'rgba(70, 96, 160, 0)');
  ctx.fillStyle = disc;
  ctx.beginPath();
  ctx.arc(c, c, 118, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = 'rgba(110, 150, 210, 0.3)';
  for (const [dx, dy, rx, ry] of [
    [-36, -30, 26, 14],
    [24, 8, 32, 18],
    [-8, 46, 22, 10],
    [44, -44, 16, 9],
  ] as const) {
    ctx.beginPath();
    ctx.ellipse(c + dx, c + dy, rx, ry, 0.3, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.strokeStyle = 'rgba(230, 245, 255, 0.35)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(c, c, 116, -2.4, -1.1);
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
  makeTexture(scene, TEX.hoof, HOOF_TEX_SIZE, HOOF_TEX_SIZE, drawHoof);
  makeTexture(scene, TEX.orb, ORB_TEX_SIZE, ORB_TEX_SIZE, drawOrb);
  makeTexture(scene, TEX.head, HEAD_TEX_SIZE, HEAD_TEX_SIZE, drawHead);
  makeTexture(scene, TEX.particle, 32, 32, drawParticle, 1);
  makeTexture(scene, TEX.wings, WINGS_TEX_W, WINGS_TEX_H, drawWings);
  makeTexture(scene, TEX.enemyCrawler, ENEMY_TEX_SIZE, ENEMY_TEX_SIZE, drawEnemyCrawler);
  makeTexture(scene, TEX.enemyFlyer, ENEMY_TEX_SIZE, ENEMY_TEX_SIZE, drawEnemyFlyer);
  makeTexture(scene, TEX.enemyGunner, ENEMY_TEX_SIZE, ENEMY_TEX_SIZE, drawEnemyGunner);
  makeTexture(scene, TEX.npc, NPC_TEX_SIZE, NPC_TEX_SIZE, drawNpc);
  makeTexture(scene, TEX.stars, 1024, 600, drawStars, 1);
  makeTexture(scene, TEX.planet, 256, 256, drawPlanet, 1);

  for (const id of VEHICLE_IDS) {
    const tex = VEHICLE_TEX[id];
    makeTexture(scene, tex.key, tex.w, tex.h, (ctx) => {
      VEHICLE_PAINTERS[id](ctx, tex.w, tex.h);
      cutWheelArches(ctx, id, tex.w, tex.h);
    });
  }
}
