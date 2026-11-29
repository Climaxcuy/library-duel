// shots.js — mode ?shot=N: adegan deterministik untuk screenshot juri.
// Setiap shot menata posisi/HP/state secara tetap, lalu window.__shotReady = true
// sesudah satu frame tergambar. Tidak ada RNG di sini: adegan sama di tiap run.

import { GROUND_Y } from './combat.js';

function place(game, p1x, p2x, p1hp, p2hp) {
  const { p1, p2 } = game;
  p1.x = p1x; p2.x = p2x;
  p1.y = 0; p2.y = 0;
  p1.hp = p1hp; p2.hp = p2hp;
  p1.facing = 1; p2.facing = -1;
  p1.state = 'idle'; p2.state = 'idle';
  p1.stateT = 0; p2.stateT = 0;
  p1.attack = null; p2.attack = null;
  p1.blocking = false; p2.blocking = false;
  p1.ko = false; p2.ko = false;
  p1.vx = 0; p2.vx = 0; p1.vy = 0; p2.vy = 0;
  game.projectiles = [];
  game.particles = [];
  game.shake = 0; game.zoomPunch = 0; game.hitstop = 0;
  game.banner = null; game.bannerSub = null;
  game.phase = 'fight';
}

export function applyShot(game, n) {
  const { p1, p2 } = game;
  if (n === 1) {
    // Cover: tengah clash, HP penuh, spark besar di antara keduanya.
    place(game, 560, 720, 100, 100);
    p1.state = 'attack'; p1.attack = p1.def.moves.jab; p1.attackT = 5;
    p2.state = 'attack'; p2.attack = p2.def.moves.claw; p2.attackT = 6;
    game.particles.push(
      { kind: 'spark', x: 640, y: GROUND_Y - 150, vx: 12, vy: -9, color: '#ffd76a', life: 12, maxLife: 30 },
      { kind: 'spark', x: 640, y: GROUND_Y - 150, vx: -12, vy: -7, color: '#ffd76a', life: 12, maxLife: 30 },
      { kind: 'spark', x: 640, y: GROUND_Y - 150, vx: 4, vy: -15, color: '#fff3c4', life: 12, maxLife: 30 },
      { kind: 'spark', x: 640, y: GROUND_Y - 150, vx: -4, vy: 13, color: '#ff9d4d', life: 12, maxLife: 30 },
      { kind: 'spark', x: 640, y: GROUND_Y - 150, vx: 14, vy: 2, color: '#fff3c4', life: 12, maxLife: 30 },
      { kind: 'spark', x: 640, y: GROUND_Y - 150, vx: -14, vy: 3, color: '#ffd76a', life: 12, maxLife: 30 },
      { kind: 'ring', x: 640, y: GROUND_Y - 150, vx: 0, vy: 0, color: '#ffd76a', life: 13, maxLife: 26 },
    );
    game.shake = 2;
  } else if (n === 2) {
    // Jurus khas: Book Throw Pustakawan sedang terbang ke arah Hantu Tinta.
    place(game, 420, 900, 100, 88);
    p1.state = 'attack'; p1.attack = p1.def.moves.special; p1.attackT = 15;
    game.projectiles.push({
      x: 640, y: GROUND_Y - 130, vx: 9, move: p1.def.moves.special,
      owner: p1, size: p1.def.moves.special.projSize, life: 100,
    });
    p2.state = 'walk'; p2.walkCycle = 0.4;
    game.particles.push(
      { kind: 'ink', x: 880, y: GROUND_Y - 150, vx: 0, vy: 0, color: '#b78cff', size: 6, life: 20, maxLife: 20 },
    );
  } else if (n === 3) {
    // Block: Hantu Tinta menahan Bookmark Slash, HP Pustakawan rendah.
    place(game, 560, 700, 24, 61);
    p1.state = 'attack'; p1.attack = p1.def.moves.jab; p1.attackT = 6;
    p2.state = 'block'; p2.blocking = true; p2.blockFlashT = 8;
    game.particles.push(
      { kind: 'spark', x: 668, y: GROUND_Y - 150, vx: 10, vy: -6, color: '#d0a8ff', life: 10, maxLife: 24 },
      { kind: 'spark', x: 668, y: GROUND_Y - 150, vx: -8, vy: -11, color: '#e8ddff', life: 10, maxLife: 24 },
      { kind: 'spark', x: 668, y: GROUND_Y - 150, vx: 3, vy: 12, color: '#d0a8ff', life: 10, maxLife: 24 },
      { kind: 'ring', x: 668, y: GROUND_Y - 150, vx: 0, vy: 0, color: '#d0a8ff', life: 10, maxLife: 20 },
    );
  } else if (n === 4) {
    // KO: Hantu Tinta KO, banner WINNER untuk Pustakawan.
    place(game, 520, 760, 57, 0);
    p2.ko = true; p2.state = 'ko'; p2.stateT = 30;
    p1.state = 'idle'; p1.wins = 2;
    game.phase = 'matchEnd';
    game.banner = 'WINNER';
    game.bannerSub = 'PUSTAKAWAN MENANG 2 – 0';
    game.bannerColor = '#ffd76a';
    game.particles.push(
      { kind: 'spark', x: 760, y: GROUND_Y - 140, vx: 8, vy: -11, color: '#ffd76a', life: 12, maxLife: 30 },
      { kind: 'spark', x: 760, y: GROUND_Y - 140, vx: -10, vy: -6, color: '#b78cff', life: 12, maxLife: 30 },
      { kind: 'spark', x: 760, y: GROUND_Y - 140, vx: 2, vy: 12, color: '#fff3c4', life: 12, maxLife: 30 },
      { kind: 'ring', x: 760, y: GROUND_Y - 130, vx: 0, vy: 0, color: '#ffd76a', life: 13, maxLife: 26 },
    );
  }
  game.timer = 60;
  game.shotMode = n;
}
