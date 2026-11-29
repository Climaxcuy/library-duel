// render.js — gambar petarung, stage, efek, dan HUD di canvas 2D.
// Semua gambar prosedural (bentuk + warna); tidak ada aset luar.

import { GROUND_Y } from './combat.js';
import { makeRng } from './fighters.js';

const W = 1280, H = 800;

// Data stage yang di-seed sekali per varian: rak buku + debu cahaya.
function buildStage(variant) {
  const rng = makeRng(20261129);
  const books = [];
  for (let shelf = 0; shelf < 3; shelf++) {
    const y = 120 + shelf * 130;
    let x = 30;
    while (x < 1250) {
      const w = 14 + rng() * 22;
      const h = 78 + rng() * 28;
      const lean = rng() < 0.08 ? (rng() - 0.5) * 0.3 : 0;
      books.push({ x, y, w, h, color: variant.bookPalette[Math.floor(rng() * variant.bookPalette.length)], lean });
      x += w + 2;
    }
  }
  const dust = [];
  for (let i = 0; i < 70; i++) {
    dust.push({ x: rng() * W, y: 90 + rng() * 480, r: 0.8 + rng() * 2.2, s: 0.1 + rng() * 0.35, ph: rng() * 6.28 });
  }
  return { books, dust };
}

export function createRenderer(canvas) {
  const ctx = canvas.getContext('2d');
  let stage = null;
  let stageKey = '';

  function ensureStage(variant) {
    if (stageKey !== variant.name) { stage = buildStage(variant); stageKey = variant.name; }
  }

  function rr(x, y, w, h, r) {
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.arcTo(x + w, y, x + w, y + h, r);
    ctx.arcTo(x + w, y + h, x, y + h, r);
    ctx.arcTo(x, y + h, x, y, r);
    ctx.arcTo(x, y, x + w, y, r);
    ctx.closePath();
  }

  // ---- STAGE ----
  function drawStage(game, t) {
    const v = game.variant;
    ensureStage(v);
    // Dinding
    ctx.fillStyle = v.wall;
    ctx.fillRect(0, 0, W, H);
    // Berkas cahaya miring
    ctx.fillStyle = v.beam;
    ctx.beginPath();
    ctx.moveTo(580, 90); ctx.lineTo(700, 90); ctx.lineTo(820, GROUND_Y); ctx.lineTo(620, GROUND_Y); ctx.closePath(); ctx.fill();
    ctx.beginPath();
    ctx.moveTo(600, 90); ctx.lineTo(660, 90); ctx.lineTo(740, GROUND_Y); ctx.lineTo(680, GROUND_Y); ctx.closePath(); ctx.fill();
    // Rak buku
    for (const b of stage.books) {
      ctx.save();
      ctx.translate(b.x + b.w / 2, b.y + b.h);
      ctx.rotate(b.lean);
      ctx.fillStyle = b.color;
      ctx.fillRect(-b.w / 2, -b.h, b.w, b.h);
      ctx.fillStyle = 'rgba(255,255,255,0.18)';
      ctx.fillRect(-b.w / 2, -b.h + 8, b.w, 4);
      ctx.restore();
    }
    for (let s = 0; s < 3; s++) {
      const y = 120 + s * 130 + 92;
      ctx.fillStyle = v.shelf; ctx.fillRect(20, y, 1240, 16);
      ctx.fillStyle = v.shelfEdge; ctx.fillRect(20, y + 14, 1240, 3);
    }
    // Jendela lengkung di atas rak — digambar sesudah buku supaya cahayanya tembus
    ctx.save();
    ctx.globalAlpha = 0.9;
    ctx.fillStyle = v.windowGlow;
    ctx.beginPath();
    ctx.moveTo(560, 92); ctx.lineTo(720, 92); ctx.lineTo(720, 300);
    ctx.quadraticCurveTo(640, 240, 560, 300);
    ctx.closePath(); ctx.fill();
    ctx.strokeStyle = 'rgba(20,10,5,0.85)'; ctx.lineWidth = 8; ctx.stroke();
    ctx.beginPath(); ctx.moveTo(640, 92); ctx.lineTo(640, 285); ctx.moveTo(560, 190); ctx.lineTo(720, 190); ctx.stroke();
    ctx.restore();
    // Debu cahaya melayang
    ctx.fillStyle = v.dust;
    for (const d of stage.dust) {
      const yy = d.y + Math.sin(t * 0.0004 + d.ph) * 12;
      const xx = d.x + Math.sin(t * 0.0002 + d.ph * 2) * 8;
      ctx.globalAlpha = 0.25 + 0.35 * Math.abs(Math.sin(t * 0.001 + d.ph));
      ctx.beginPath(); ctx.arc(xx, yy, d.r, 0, 6.29); ctx.fill();
    }
    ctx.globalAlpha = 1;
    // Lantai kayu + karpet merah
    ctx.fillStyle = v.floor; ctx.fillRect(0, GROUND_Y, W, H - GROUND_Y);
    ctx.fillStyle = v.floorLine;
    for (let i = 0; i < 9; i++) ctx.fillRect(0, GROUND_Y + 18 + i * 18, W, 2);
    ctx.fillStyle = '#6e1f1f'; ctx.fillRect(180, GROUND_Y, 920, 160);
    ctx.fillStyle = '#8e2f2f'; ctx.fillRect(180, GROUND_Y, 920, 8);
    ctx.fillStyle = '#c9a227'; ctx.fillRect(180, GROUND_Y + 148, 920, 4);
    // Lilin di rak bawah kiri/kanan
    for (const cx of [90, 1190]) {
      ctx.fillStyle = '#f5e6c8'; ctx.fillRect(cx - 5, GROUND_Y - 42, 10, 42);
      ctx.fillStyle = v.candle;
      ctx.beginPath(); ctx.arc(cx, GROUND_Y - 50, 7 + Math.sin(t * 0.01 + cx) * 1.5, 0, 6.29); ctx.fill();
    }
  }

  // ---- PETARUNG ----
  function drawFighter(f, t) {
    const d = f.def;
    const flash = f.flashT > 0;
    const x = f.x, feetY = GROUND_Y + f.y;
    ctx.save();
    ctx.translate(x, feetY);
    // Bayangan (tak berskala — selalu di lantai)
    ctx.fillStyle = 'rgba(0,0,0,0.35)';
    ctx.beginPath(); ctx.ellipse(0, 4, 58, 10, 0, 0, 6.29); ctx.fill();
    // Skala gambar prosedural ke ukuran hitbox (seni digambar ~206px librarian / ~176px ghost)
    const s = d.height / (d.id === 'librarian' ? 206 : 176);
    ctx.scale(f.facing * s, s);
    const bob = f.state === 'walk' ? Math.sin(f.walkCycle * 6) * 3 : 0;
    const lean = f.state === 'hit' ? -0.22 : f.state === 'attack' && f.attack ? 0.14 : 0;
    ctx.rotate(lean);
    ctx.translate(0, bob);
    if (flash) { ctx.globalAlpha = 0.6; }

    if (d.id === 'librarian') drawLibrarian(f, t);
    else drawGhost(f, t);
    ctx.restore();

    // Nama jurus melayang saat menyerang (digeser menjauh dari tengah agar tak bertumpuk)
    if (f.state === 'attack' && f.attack && f.attackT < 20) {
      ctx.save();
      ctx.font = 'bold 17px Georgia, serif';
      ctx.textAlign = 'center';
      ctx.fillStyle = f.attack.color;
      ctx.strokeStyle = 'rgba(0,0,0,0.7)'; ctx.lineWidth = 4;
      const ty = feetY - d.height - 30;
      const tx = x + (f === game.p1 ? -80 : 80);
      ctx.strokeText(f.attack.name.toUpperCase(), tx, ty);
      ctx.fillText(f.attack.name.toUpperCase(), tx, ty);
      ctx.restore();
    }
  }

  function drawLibrarian(f, t) {
    const d = f.def;
    const attacking = f.state === 'attack' && f.attack;
    const blocking = f.state === 'block';
    const armExt = attacking ? Math.sin(Math.min(1, f.attackT / Math.max(1, f.attack.startup)) * 1.57) : 0;
    // KO: pustakawan terjatuh miring, topi terlepas
    if (f.ko) { ctx.translate(0, 88); ctx.rotate(-0.14); ctx.scale(1.3, 0.45); }
    // Jubah
    ctx.fillStyle = d.robe;
    ctx.beginPath();
    ctx.moveTo(-34, 0); ctx.lineTo(-26, -150); ctx.lineTo(26, -150); ctx.lineTo(34, 0);
    ctx.closePath(); ctx.fill();
    ctx.fillStyle = d.robeDark;
    ctx.beginPath(); ctx.moveTo(-34, 0); ctx.lineTo(-26, -150); ctx.lineTo(-8, -150); ctx.lineTo(-14, 0); ctx.closePath(); ctx.fill();
    // Trim emas
    ctx.fillStyle = d.trim; ctx.fillRect(-34, -6, 68, 6);
    ctx.fillRect(-26, -150, 52, 5);
    // Kepala + topi lebar
    ctx.fillStyle = d.skin;
    ctx.beginPath(); ctx.arc(4, -168, 17, 0, 6.29); ctx.fill();
    ctx.fillStyle = d.hat;
    ctx.beginPath(); ctx.ellipse(4, -180, 34, 8, 0, 0, 6.29); ctx.fill();
    ctx.fillRect(-12, -206, 32, 28);
    // Kacamata
    ctx.strokeStyle = '#1a1a1a'; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.arc(12, -170, 6, 0, 6.29); ctx.arc(24, -170, 6, 0, 6.29); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(18, -170); ctx.lineTo(18, -170); ctx.stroke();
    // Janggut putih
    ctx.fillStyle = '#e8e2d4';
    ctx.beginPath(); ctx.moveTo(-6, -158); ctx.lineTo(16, -158); ctx.lineTo(6, -138); ctx.closePath(); ctx.fill();
    // Lengan + buku / bookmark
    const armY = blocking ? -150 : -128;
    const armX = blocking ? 8 : 30 + armExt * 55;
    ctx.strokeStyle = d.robe; ctx.lineWidth = 12; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(18, -140); ctx.lineTo(armX, armY); ctx.stroke();
    if (blocking) {
      // Buku diangkat jadi tameng
      ctx.fillStyle = d.book;
      ctx.save(); ctx.translate(armX, armY - 14); ctx.rotate(-0.2);
      ctx.fillRect(-6, -22, 34, 44);
      ctx.fillStyle = '#f5e6c8'; ctx.fillRect(-2, -18, 26, 36);
      ctx.restore();
      if (f.blockFlashT > 0) {
        ctx.strokeStyle = '#ffe9a8'; ctx.lineWidth = 3;
        ctx.beginPath(); ctx.arc(armX + 10, armY - 14, 30, 0, 6.29); ctx.stroke();
      }
    } else if (attacking && f.attack.key === 'special') {
      ctx.fillStyle = d.book;
      ctx.save(); ctx.translate(armX, armY); ctx.rotate(armExt * 0.6);
      ctx.fillRect(-8, -14, 30, 20);
      ctx.restore();
    } else {
      // Bookmark emas di tangan
      ctx.fillStyle = d.trim;
      ctx.save(); ctx.translate(armX, armY); ctx.rotate(armExt * 1.2 - 0.4);
      ctx.fillRect(-3, -26, 7, 34);
      ctx.beginPath(); ctx.moveTo(-3, 8); ctx.lineTo(4, 8); ctx.lineTo(0.5, 14); ctx.closePath(); ctx.fill();
      ctx.restore();
      if (attacking && attackIsActiveFrame(f)) {
        ctx.strokeStyle = 'rgba(255,215,106,0.85)'; ctx.lineWidth = 4;
        ctx.beginPath(); ctx.arc(armX + 10, armY - 8, 42, -1.2, 1.2); ctx.stroke();
      }
    }
    // Tumpukan buku di punggung
    ctx.fillStyle = '#5a1f1f'; ctx.fillRect(-40, -120, 14, 40);
    ctx.fillStyle = '#1f4d5a'; ctx.fillRect(-40, -84, 14, 34);
  }

  function attackIsActiveFrame(f) {
    return f.attack && f.attackT >= f.attack.startup && f.attackT < f.attack.startup + f.attack.active;
  }

  function drawGhost(f, t) {
    const d = f.def;
    const attacking = f.state === 'attack' && f.attack;
    const blocking = f.state === 'block';
    const wob = Math.sin(t * 0.006) * 4;
    const floatY = f.ko ? 0 : Math.sin(t * 0.003 + 2) * 5;
    const armExt = attacking ? Math.sin(Math.min(1, f.attackT / Math.max(1, f.attack.startup)) * 1.57) : 0;
    ctx.translate(0, floatY);
    // KO: hantu gepeng miring di lantai, mata pusing
    if (f.ko) { ctx.translate(0, 92); ctx.rotate(0.12); ctx.scale(1.35, 0.42); }
    // Tubuh tinta bergelombang
    ctx.fillStyle = d.robe;
    ctx.beginPath();
    ctx.moveTo(-36, 0);
    ctx.bezierCurveTo(-44, -70, -30 + wob, -130, -16, -158);
    ctx.bezierCurveTo(-6, -176, 18, -176, 26, -156);
    ctx.bezierCurveTo(38, -120, 44, -60, 36, 0);
    ctx.lineTo(24, -14); ctx.lineTo(12, 0); ctx.lineTo(0, -14); ctx.lineTo(-12, 0); ctx.lineTo(-24, -14);
    ctx.closePath(); ctx.fill();
    // Kilau tinta
    ctx.fillStyle = 'rgba(183,140,255,0.25)';
    ctx.beginPath(); ctx.ellipse(-12, -120, 10, 34, 0.3, 0, 6.29); ctx.fill();
    // Mata putih besar
    ctx.fillStyle = '#fff';
    ctx.beginPath(); ctx.ellipse(-6, -148, 9, 12, 0, 0, 6.29); ctx.fill();
    ctx.beginPath(); ctx.ellipse(16, -148, 9, 12, 0, 0, 6.29); ctx.fill();
    ctx.fillStyle = '#120a24';
    const look = attacking ? 3 : 0;
    ctx.beginPath(); ctx.arc(-4 + look, -146, 4, 0, 6.29); ctx.fill();
    ctx.beginPath(); ctx.arc(18 + look, -146, 4, 0, 6.29); ctx.fill();
    // Mulut tinta
    ctx.fillStyle = '#0a0618';
    ctx.beginPath(); ctx.ellipse(6, -126, 8, f.state === 'hit' ? 10 : 4, 0, 0, 6.29); ctx.fill();
    // Tetes tinta jatuh
    ctx.fillStyle = d.robeDark;
    for (const [dx, dy] of [[-28, -30], [20, -18], [30, -44]]) {
      ctx.beginPath(); ctx.arc(dx, dy + Math.sin(t * 0.004 + dx) * 4, 4, 0, 6.29); ctx.fill();
    }
    // Lengan + pena bulu / cakar
    const armY = blocking ? -140 : -118;
    const armX = blocking ? 10 : 28 + armExt * 60;
    ctx.strokeStyle = d.robe; ctx.lineWidth = 11; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(20, -130); ctx.lineTo(armX, armY); ctx.stroke();
    if (blocking) {
      ctx.fillStyle = 'rgba(183,140,255,0.35)';
      ctx.beginPath(); ctx.arc(armX, armY - 10, 26, 0, 6.29); ctx.fill();
      if (f.blockFlashT > 0) {
        ctx.strokeStyle = '#d0a8ff'; ctx.lineWidth = 3;
        ctx.beginPath(); ctx.arc(armX, armY - 10, 32, 0, 6.29); ctx.stroke();
      }
    } else if (attacking && f.attack.key === 'special') {
      ctx.fillStyle = '#d0a8ff';
      ctx.save(); ctx.translate(armX, armY); ctx.rotate(0.5);
      ctx.beginPath(); ctx.ellipse(0, 0, 6, 16, 0, 0, 6.29); ctx.fill();
      ctx.restore();
    } else {
      // Cakar tinta — hanya terlihat saat menyerang; saat diam tangannya bulat
      if (attacking) {
        ctx.strokeStyle = '#e8ddff'; ctx.lineWidth = 3;
        for (let i = -1; i <= 1; i++) {
          ctx.beginPath(); ctx.moveTo(armX, armY + i * 7);
          ctx.lineTo(armX + 22 + armExt * 14, armY + i * 9); ctx.stroke();
        }
      } else {
        ctx.fillStyle = '#cfc4ff';
        ctx.beginPath(); ctx.arc(armX, armY, 7, 0, 6.29); ctx.fill();
      }
      if (attacking && attackIsActiveFrame(f)) {
        ctx.strokeStyle = 'rgba(183,140,255,0.9)'; ctx.lineWidth = 4;
        ctx.beginPath(); ctx.arc(armX + 14, armY, 40, -1.1, 1.1); ctx.stroke();
      }
    }
    // Pena bulu melayang di belakang
    ctx.save(); ctx.translate(-34, -100 + Math.sin(t * 0.005) * 6); ctx.rotate(-0.5 + Math.sin(t * 0.004) * 0.15);
    ctx.fillStyle = '#cfc4ff';
    ctx.beginPath(); ctx.ellipse(0, 0, 5, 18, 0, 0, 6.29); ctx.fill();
    ctx.restore();
  }

  // ---- PROYEKTIL & PARTIKEL ----
  function drawProjectiles(game) {
    for (const pr of game.projectiles) {
      ctx.save();
      ctx.translate(pr.x, pr.y);
      ctx.rotate(pr.vx > 0 ? 0.3 : Math.PI - 0.3);
      if (pr.move.key === 'special' && pr.owner.def.id === 'librarian') {
        // Buku berputar + jejak emas supaya terbaca sebagai proyektil
        ctx.strokeStyle = 'rgba(255, 233, 168, 0.7)'; ctx.lineWidth = 4;
        ctx.beginPath(); ctx.moveTo(-pr.size, 0); ctx.lineTo(-pr.size - 46, 0); ctx.stroke();
        ctx.rotate((performance.now() * 0.02) % 6.28);
        ctx.fillStyle = '#a83c3c'; ctx.fillRect(-22, -15, 44, 30);
        ctx.fillStyle = '#f5e6c8'; ctx.fillRect(-17, -11, 34, 22);
        ctx.fillStyle = '#c9a227'; ctx.fillRect(-22, -15, 6, 30);
        ctx.fillStyle = '#8e2f2f'; ctx.fillRect(8, -15, 14, 30);
      } else {
        // Bola tinta
        ctx.fillStyle = '#b78cff';
        ctx.beginPath(); ctx.arc(0, 0, pr.size / 2, 0, 6.29); ctx.fill();
        ctx.fillStyle = '#e8ddff';
        ctx.beginPath(); ctx.arc(-4, -4, 5, 0, 6.29); ctx.fill();
        ctx.fillStyle = 'rgba(183,140,255,0.5)';
        ctx.beginPath(); ctx.arc(-pr.size, 0, 5, 0, 6.29); ctx.fill();
      }
      ctx.restore();
    }
  }

  function drawParticles(game) {
    for (const p of game.particles) {
      const life = p.life / p.maxLife;
      ctx.globalAlpha = Math.max(0, life);
      if (p.kind === 'spark') {
        ctx.strokeStyle = p.color; ctx.lineWidth = 3;
        ctx.beginPath(); ctx.moveTo(p.x, p.y);
        ctx.lineTo(p.x - p.vx * 2.5, p.y - p.vy * 2.5); ctx.stroke();
      } else if (p.kind === 'ring') {
        ctx.strokeStyle = p.color; ctx.lineWidth = 4;
        ctx.beginPath(); ctx.arc(p.x, p.y, (1 - life) * 70 + 8, 0, 6.29); ctx.stroke();
      } else if (p.kind === 'ink') {
        ctx.fillStyle = p.color;
        ctx.beginPath(); ctx.arc(p.x, p.y, p.size * life + 1, 0, 6.29); ctx.fill();
      }
    }
    ctx.globalAlpha = 1;
  }

  // ---- HUD ----
  function bar(x, y, w, h, frac, color, flip) {
    ctx.fillStyle = 'rgba(0,0,0,0.6)';
    rr(x - 3, y - 3, w + 6, h + 6, 6); ctx.fill();
    ctx.fillStyle = '#3a0d0d'; rr(x, y, w, h, 4); ctx.fill();
    const fw = Math.max(0, w * frac);
    ctx.fillStyle = color;
    if (flip) { rr(x + w - fw, y, fw, h, 4); ctx.fill(); }
    else { rr(x, y, fw, h, 4); ctx.fill(); }
    ctx.fillStyle = 'rgba(255,255,255,0.35)';
    ctx.fillRect(x + (flip ? w - fw : 0), y, fw, 4);
  }

  function drawHUD(game) {
    const { p1, p2 } = game;
    // Panel atas
    ctx.fillStyle = 'rgba(10,6,3,0.55)';
    ctx.fillRect(0, 0, W, 86);
    // Nama + health
    ctx.font = 'bold 22px Georgia, serif'; ctx.textAlign = 'left';
    ctx.fillStyle = '#ffd76a';
    ctx.fillText('PUSTAKAWAN  ·  P1', 40, 30);
    ctx.textAlign = 'right';
    ctx.fillStyle = '#b78cff';
    ctx.fillText('HANTU TINTA  ·  P2', 1240, 30);
    bar(40, 38, 480, 22, p1.hp / 100, '#e8b13c', false);
    bar(760, 38, 480, 22, p2.hp / 100, '#8f6bff', true);
    // Pip ronde
    for (let i = 0; i < 2; i++) {
      ctx.fillStyle = p1.wins > i ? '#ffd76a' : 'rgba(255,255,255,0.25)';
      ctx.beginPath(); ctx.arc(60 + i * 26, 74, 8, 0, 6.29); ctx.fill();
      ctx.fillStyle = p2.wins > i ? '#b78cff' : 'rgba(255,255,255,0.25)';
      ctx.beginPath(); ctx.arc(1220 - i * 26, 74, 8, 0, 6.29); ctx.fill();
    }
    // Timer
    ctx.fillStyle = '#f5e6c8';
    ctx.beginPath(); ctx.arc(640, 46, 30, 0, 6.29); ctx.fill();
    ctx.fillStyle = '#1a120a';
    ctx.font = 'bold 30px Georgia, serif'; ctx.textAlign = 'center';
    ctx.fillText(String(Math.max(0, Math.ceil(game.timer))), 640, 56);
    // Judul game kecil di tengah bawah panel
    ctx.fillStyle = '#f5e6c8';
    ctx.font = 'bold 15px Georgia, serif';
    ctx.fillText('L I B R A R Y   D U E L', 640, 82);
    // Banner fase
    if (game.banner) {
      ctx.save();
      ctx.textAlign = 'center';
      ctx.font = 'bold 84px Georgia, serif';
      ctx.fillStyle = game.bannerColor || '#ffd76a';
      ctx.strokeStyle = 'rgba(0,0,0,0.8)'; ctx.lineWidth = 10;
      ctx.strokeText(game.banner, 640, 360);
      ctx.fillText(game.banner, 640, 360);
      if (game.bannerSub) {
        ctx.font = 'bold 28px Georgia, serif';
        ctx.fillStyle = '#f5e6c8';
        ctx.strokeText(game.bannerSub, 640, 410);
        ctx.fillText(game.bannerSub, 640, 410);
      }
      ctx.restore();
    }
    // Hint kontrol saat menu / pause
    if (game.phase === 'menu' || game.phase === 'paused') {
      ctx.save();
      ctx.textAlign = 'center';
      ctx.fillStyle = 'rgba(0,0,0,0.55)';
      ctx.fillRect(0, 0, W, H);
      ctx.fillStyle = '#ffd76a';
      ctx.font = 'bold 96px Georgia, serif';
      ctx.fillText('LIBRARY DUEL', 640, 250);
      ctx.fillStyle = '#f5e6c8';
      ctx.font = '28px Georgia, serif';
      ctx.fillText('Pustakawan  vs  Hantu Tinta — duel di perpustakaan tua', 640, 310);
      ctx.font = '22px Georgia, serif';
      ctx.fillText('P1:  A/D gerak · W lompat · S block · F slash · R slam · G book throw', 640, 400);
      ctx.fillText('P2:  ←/→ gerak · ↑ lompat · ↓ block · K claw · ; lunge · L ink bolt', 640, 436);
      ctx.fillText('Best of 3 · 60 detik · KO atau habis waktu', 640, 472);
      ctx.fillStyle = game.phase === 'paused' ? '#ff9d4d' : '#ffd76a';
      ctx.font = 'bold 30px Georgia, serif';
      const blink = Math.floor(performance.now() / 500) % 2 === 0;
      if (blink) ctx.fillText(game.phase === 'paused' ? 'PAUSED — tekan P untuk lanjut' : 'Klik / tekan Enter untuk mulai', 640, 560);
      ctx.restore();
    }
    if (game.phase === 'matchEnd') {
      ctx.save();
      ctx.textAlign = 'center';
      ctx.fillStyle = 'rgba(0,0,0,0.45)';
      ctx.fillRect(0, 0, W, H);
      ctx.restore();
    }
  }

  // ---- FRAME UTAMA ----
  return {
    draw(game, t) {
      const v = game.variant;
      ctx.save();
      // Shake + zoom punch kamera
      const sh = game.shake || 0;
      const dx = sh ? (Math.random() - 0.5) * sh * 2 : 0;
      const dy = sh ? (Math.random() - 0.5) * sh * 2 : 0;
      const zoom = 1 + (game.zoomPunch || 0);
      ctx.translate(W / 2 + dx, H / 2 + dy);
      ctx.scale(zoom, zoom);
      ctx.translate(-W / 2, -H / 2);
      drawStage(game, t);
      drawProjectiles(game);
      // Urutan gambar: yang lebih jauh (y lebih kecil) dulu — di sini selalu p1 lalu p2.
      drawFighter(game.p1, t);
      drawFighter(game.p2, t);
      drawParticles(game);
      ctx.restore();
      drawHUD(game);
    },
  };
}
