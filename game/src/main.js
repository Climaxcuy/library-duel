// main.js — boot + game loop + state ronde LIBRARY DUEL.
// Best-of-3, timer 60 detik, KO + layar WINNER. Satu-satunya file yang tahu fase game.

import { FIGHTERS, VARIANTS, makeFighter } from './fighters.js';
import { stepCombat, GROUND_Y, ROUND_TIME } from './combat.js';
import { createRenderer } from './render.js';
import { createInput } from './input.js';
import { createAudio } from './audio.js';
import { applyShot } from './shots.js';

const canvas = document.getElementById('game');
const params = new URLSearchParams(window.location.search);
const variantKey = params.get('variant') === 'B' ? 'B' : 'A';
const shotNum = Number(params.get('shot') || 0);

const variant = VARIANTS[variantKey];
const renderer = createRenderer(canvas);
const input = createInput();
const audio = createAudio();

const game = {
  variant,
  p1: makeFighter(FIGHTERS.librarian, 440, 1),
  p2: makeFighter(FIGHTERS.ghost, 840, -1),
  projectiles: [],
  particles: [],
  timer: ROUND_TIME,
  round: 1,
  phase: 'menu',
  phaseT: 0,
  banner: null,
  bannerSub: null,
  bannerColor: '#ffd76a',
  hitstop: 0,
  shake: 0,
  zoomPunch: 0,
  shotMode: 0,
};

function resetFighters() {
  game.p1 = makeFighter(FIGHTERS.librarian, 440, 1);
  game.p2 = makeFighter(FIGHTERS.ghost, 840, -1);
  game.p1.wins = game.p1wins; game.p2.wins = game.p2wins;
  game.projectiles = [];
  game.particles = [];
  game.timer = ROUND_TIME;
  game.hitstop = 0; game.shake = 0; game.zoomPunch = 0;
}

function startMatch() {
  game.p1wins = 0; game.p2wins = 0;
  game.round = 1;
  startRound();
}

function startRound() {
  resetFighters();
  game.phase = 'intro';
  game.phaseT = 0;
  game.banner = 'ROUND ' + game.round;
  game.bannerSub = null;
  game.bannerColor = '#f5e6c8';
  audio.round();
}

function endRound(winner) {
  winner.wins++;
  game.p1wins = game.p1.wins; game.p2wins = game.p2.wins;
  game.phase = 'roundEnd';
  game.phaseT = 0;
  game.banner = game.timer <= 0 ? 'TIME UP' : 'K.O.!';
  game.bannerSub = winner.def.name + ' MEMENANGKAN RONDE ' + game.round;
  game.bannerColor = '#ff5a4d';
  audio.ko();
}

function endMatch(winner) {
  game.phase = 'matchEnd';
  game.phaseT = 0;
  game.banner = 'WINNER';
  game.bannerSub = winner.def.name + ' MENANG ' + winner.wins + ' – ' + (winner === game.p1 ? game.p2.wins : game.p1.wins);
  game.bannerColor = winner === game.p1 ? '#ffd76a' : '#b78cff';
  audio.win();
}

// Efek visual + suara dari event combat.
function onEvent(ev) {
  if (ev.type === 'hit') {
    for (let i = 0; i < (ev.big ? 12 : 7); i++) {
      const a = Math.random() * 6.28;
      const sp = 3 + Math.random() * 5;
      game.particles.push({
        kind: 'spark', x: ev.x, y: ev.y,
        vx: Math.cos(a) * sp, vy: Math.sin(a) * sp,
        color: ev.color || '#ffd76a', life: 18, maxLife: 18,
      });
    }
    game.particles.push({ kind: 'ring', x: ev.x, y: ev.y, vx: 0, vy: 0, color: ev.color || '#ffd76a', life: 14, maxLife: 14 });
    game.shake = variant.shake;
    game.zoomPunch = variant.zoomPunch;
    audio.hit(ev.big);
  } else if (ev.type === 'block') {
    for (let i = 0; i < 5; i++) {
      const a = Math.random() * 6.28;
      game.particles.push({
        kind: 'spark', x: ev.x, y: ev.y,
        vx: Math.cos(a) * 3, vy: Math.sin(a) * 3,
        color: '#d0a8ff', life: 12, maxLife: 12,
      });
    }
    game.shake = 1;
    audio.block();
  } else if (ev.type === 'throw') {
    audio.throwBook();
  } else if (ev.type === 'ko') {
    for (let i = 0; i < 16; i++) {
      const a = Math.random() * 6.28;
      game.particles.push({
        kind: 'ink', x: ev.x, y: ev.y,
        vx: Math.cos(a) * 4, vy: Math.sin(a) * 4 - 2,
        color: '#b78cff', size: 4 + Math.random() * 5, life: 30, maxLife: 30,
      });
    }
    game.shake = variant.shake * 2;
  }
}

function updateParticles() {
  for (let i = game.particles.length - 1; i >= 0; i--) {
    const p = game.particles[i];
    p.x += p.vx; p.y += p.vy;
    p.vy += 0.15;
    p.life--;
    if (p.life <= 0) game.particles.splice(i, 1);
  }
  if (game.shake > 0) game.shake *= 0.86;
  if (game.shake < 0.3) game.shake = 0;
  if (game.zoomPunch > 0) game.zoomPunch *= 0.8;
  if (game.zoomPunch < 0.002) game.zoomPunch = 0;
}

// ---- LOOP UTAMA ----
let last = performance.now();
let acc = 0;
const STEP = 1000 / 60;

function frame(now) {
  requestAnimationFrame(frame);
  acc += Math.min(100, now - last);
  last = now;
  let stepped = false;
  while (acc >= STEP) {
    acc -= STEP;
    step();
    stepped = true;
  }
  if (stepped || game.phase === 'menu' || game.shotMode) {
    renderer.draw(game, now);
  }
}

function step() {
  const inp = input.poll();
  if (inp.anyKey) audio.unlock();
  game.phaseT++;

  if (game.shotMode) return; // adegan screenshot: beku, tidak ada logika.

  if (inp.pause && (game.phase === 'fight' || game.phase === 'paused')) {
    game.phase = game.phase === 'paused' ? 'fight' : 'paused';
    game.banner = null;
    return;
  }
  if (game.phase === 'paused') return;

  if (game.phase === 'menu') {
    if (inp.confirm || inp.mouseClicked) { audio.click(); startMatch(); }
    return;
  }
  if (game.phase === 'matchEnd') {
    if (game.phaseT > 60 && (inp.confirm || inp.mouseClicked)) {
      game.phase = 'menu'; game.phaseT = 0; game.banner = null;
      game.p1wins = 0; game.p2wins = 0;
      resetFighters();
    }
    return;
  }
  if (game.phase === 'intro') {
    if (game.phaseT === 55) { game.banner = 'FIGHT!'; game.bannerColor = '#ffd76a'; audio.round(); }
    if (game.phaseT > 85) { game.phase = 'fight'; game.phaseT = 0; game.banner = null; }
    return;
  }
  if (game.phase === 'roundEnd') {
    updateParticles();
    if (game.phaseT > 110) {
      const winner = game.p1.ko ? game.p2 : game.p1;
      if (winner.wins >= 2) endMatch(winner);
      else { game.round++; startRound(); }
    }
    return;
  }

  // phase === 'fight'
  if (game.hitstop === 0) game.timer -= 1 / 60;
  stepCombat(game, inp, onEvent);
  updateParticles();

  const p1ko = game.p1.hp <= 0;
  const p2ko = game.p2.hp <= 0;
  if (p1ko || p2ko) {
    endRound(p1ko && p2ko ? (game.p1.hp >= game.p2.hp ? game.p1 : game.p2) : (p1ko ? game.p2 : game.p1));
  } else if (game.timer <= 0) {
    endRound(game.p1.hp >= game.p2.hp ? game.p1 : game.p2);
  }
}

// ---- BOOT ----
if (shotNum >= 1 && shotNum <= 4) {
  applyShot(game, shotNum);
  renderer.draw(game, performance.now());
  // Satu frame lagi supaya partikel/spark tergambar penuh, lalu tandai siap.
  requestAnimationFrame(() => {
    renderer.draw(game, performance.now() + 16);
    window.__shotReady = true;
  });
} else {
  window.__shotReady = false;
  requestAnimationFrame(frame);
}
