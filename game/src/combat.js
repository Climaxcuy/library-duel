// combat.js — hitbox, hitstop, block, knockback, KO.
// Murni logika pertarungan: tidak menggambar apa pun (itu tugas render.js).

export const GROUND_Y = 640;
export const GRAVITY = 0.85;
export const ARENA_LEFT = 70;
export const ARENA_RIGHT = 1210;
export const ROUND_TIME = 60;

// Mulai satu jurus: petarung masuk state 'attack' dengan timer frame jurus itu.
export function startAttack(f, moveKey) {
  const move = f.def.moves[moveKey];
  if (!move || f.state === 'attack' || f.state === 'hit' || f.ko) return false;
  f.attack = move;
  f.attackT = 0;
  f.attackDidHit = false;
  f.state = 'attack';
  f.stateT = 0;
  return true;
}

// Apakah jurus sedang dalam jendela aktif (bisa mengenai)?
export function attackIsActive(f) {
  if (!f.attack) return false;
  return f.attackT >= f.attack.startup && f.attackT < f.attack.startup + f.attack.active;
}

// Kotak tubuh petarung (untuk dicek tabrakan).
export function bodyBox(f) {
  return { x: f.x - f.def.width / 2, y: GROUND_Y + f.y - f.def.height, w: f.def.width, h: f.def.height };
}

// Kotak serangan jarak dekat di depan petarung.
export function attackBox(f) {
  const m = f.attack;
  const reach = m.reach;
  const front = f.facing === 1 ? f.x + f.def.width / 2 : f.x - f.def.width / 2 - reach;
  return {
    x: front,
    y: GROUND_Y + f.y - m.height - 30,
    w: reach,
    h: m.height,
  };
}

export function boxesOverlap(a, b) {
  return a.x < b.x + b.w && a.x + a.w > b.x && a.y < b.y + b.h && a.y + a.h > b.y;
}

// Terapkan satu pukulan ke target. Mengembalikan 'hit' | 'block' | 'none'.
// onEvent dipakai main.js untuk spark/suara/shake (callback, bukan gambar).
export function applyHit(att, def, move, game, onEvent) {
  const blocked = def.blocking && def.onGround && def.facing !== att.facing;
  if (blocked) {
    def.hp = Math.max(0, def.hp - 1); // chip damage kecil
    def.vx = att.facing * 2.5;
    def.blockFlashT = 8;
    onEvent({ type: 'block', x: def.x - att.facing * (def.def.width / 2 + 6), y: GROUND_Y + def.y - 110 });
    return 'block';
  }
  def.hp = Math.max(0, def.hp - move.dmg);
  def.vx = att.facing * move.knock;
  def.vy = -2;
  def.state = 'hit';
  def.stateT = 0;
  def.flashT = 6;
  game.hitstop = move.hitstop + (game.variant.hitstopBonus || 0);
  onEvent({
    type: 'hit', x: def.x - att.facing * (def.def.width / 2),
    y: GROUND_Y + def.y - 110, color: move.color, big: move.dmg >= 11,
  });
  if (def.hp <= 0) {
    def.ko = true;
    def.state = 'ko';
    def.stateT = 0;
    onEvent({ type: 'ko', x: def.x, y: GROUND_Y + def.y - 100 });
  }
  return 'hit';
}

// Satu frame logika pertarungan untuk kedua petarung + proyektil.
// input: {p1:{left,right,jump,block,light,heavy,special}, p2:{...}} (sudah di-buffer).
export function stepCombat(game, input, onEvent) {
  const { p1, p2 } = game;
  if (game.hitstop > 0) { game.hitstop--; return; }

  for (const [f, inp, foe] of [[p1, input.p1, p2], [p2, input.p2, p1]]) {
    f.stateT++;
    if (f.attack) f.attackT++;
    if (f.flashT > 0) f.flashT--;
    if (f.blockFlashT > 0) f.blockFlashT--;

    // Arah hadap selalu ke lawan saat tidak menyerang.
    if (f.state !== 'attack' && !f.ko) f.facing = foe.x >= f.x ? 1 : -1;

    if (f.ko) { f.vx *= 0.9; continue; }

    if (f.state === 'hit') {
      if (f.stateT > 12) { f.state = 'idle'; f.stateT = 0; }
    } else if (f.state === 'attack') {
      const m = f.attack;
      const total = m.startup + m.active + m.recovery;
      // Lempar proyektil tepat di akhir startup.
      if (m.projectile && !f.attackDidHit && f.attackT === m.startup) {
        f.attackDidHit = true;
        game.projectiles.push({
          x: f.x + f.facing * (f.def.width / 2 + 16),
          y: GROUND_Y + f.y - 130, vx: f.facing * m.projSpeed,
          move: m, owner: f, size: m.projSize, life: 120,
        });
        onEvent({ type: 'throw', x: f.x + f.facing * 50, y: GROUND_Y + f.y - 130, color: m.color });
      } else if (!m.projectile && attackIsActive(f) && !f.attackDidHit) {
        const box = attackBox(f);
        if (boxesOverlap(box, bodyBox(foe))) {
          f.attackDidHit = true;
          applyHit(f, foe, m, game, onEvent);
        }
      }
      if (f.attackT >= total) { f.attack = null; f.state = 'idle'; f.stateT = 0; }
    } else {
      // Bisa bergerak / block / lompat / menyerang.
      f.blocking = !!inp.block && f.onGround;
      if (f.blocking) {
        f.state = 'block';
        f.vx *= 0.6;
      } else {
        const dir = (inp.right ? 1 : 0) - (inp.left ? 1 : 0);
        f.vx = dir * f.def.walkSpeed;
        f.state = dir !== 0 ? 'walk' : 'idle';
        if (dir !== 0) f.walkCycle += 0.12;
        if (inp.jump && f.onGround) { f.vy = f.def.jumpV; f.onGround = false; f.state = 'jump'; }
        if (inp.light) startAttack(f, f.def.id === 'librarian' ? 'jab' : 'claw');
        else if (inp.heavy) startAttack(f, f.def.id === 'librarian' ? 'heavy' : 'lunge');
        else if (inp.special) startAttack(f, 'special');
      }
    }

    // Fisika sederhana.
    f.x += f.vx;
    f.y += f.vy;
    if (!f.onGround) { f.vy += GRAVITY; if (f.state !== 'attack') f.state = 'jump'; }
    if (f.y >= 0) { f.y = 0; f.vy = 0; f.onGround = true; if (f.state === 'jump') { f.state = 'idle'; f.stateT = 0; } }
    if (f.x < ARENA_LEFT) f.x = ARENA_LEFT;
    if (f.x > ARENA_RIGHT) f.x = ARENA_RIGHT;
    // Dorong badan: petarung tidak boleh menumpuk.
    const gap = (f.def.width + foe.def.width) / 2;
    if (Math.abs(f.x - foe.x) < gap && f.y === 0 && foe.y === 0) {
      const push = (gap - Math.abs(f.x - foe.x)) / 2;
      const dir = f.x < foe.x ? -1 : 1;
      f.x += dir * push; foe.x -= dir * push;
    }
    f.vx *= 0.82;
  }

  // Proyektil bergerak + tabrakan.
  for (let i = game.projectiles.length - 1; i >= 0; i--) {
    const pr = game.projectiles[i];
    pr.x += pr.vx;
    pr.life--;
    const foe = pr.owner === p1 ? p2 : p1;
    const box = { x: pr.x - pr.size / 2, y: pr.y - pr.size / 2, w: pr.size, h: pr.size };
    let dead = pr.life <= 0 || pr.x < 20 || pr.x > 1260;
    if (!dead && boxesOverlap(box, bodyBox(foe))) {
      applyHit(pr.owner, foe, pr.move, game, onEvent);
      dead = true;
    }
    if (dead) game.projectiles.splice(i, 1);
  }
}
