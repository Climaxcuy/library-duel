// fighters.js — data petarung LIBRARY DUEL: jurus, reach, recovery, warna, siluet.
// Satu-satunya tempat angka pertarungan tinggal; combat.js hanya membaca tabel ini.

// Seeded RNG (mulberry32) — deterministik: dua run menghasilkan dunia yang sama.
export function makeRng(seed) {
  let a = seed >>> 0;
  return function () {
    a |= 0; a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// Dua varian tampilan + tuning. Varian dipilih lewat ?variant=A|B (default A).
// A "Golden Dusk": palet hangat, kamera zoom tipis saat kena.
// B "Midnight Ink": palet dingin bulan, shake lebih kuat, hitstop lebih berat.
export const VARIANTS = {
  A: {
    name: 'Golden Dusk',
    wall: '#2b1d12', shelf: '#4a2f1c', shelfEdge: '#6b4423',
    floor: '#3a2415', floorLine: '#5a3a20', windowGlow: 'rgba(255, 190, 90, 0.55)',
    beam: 'rgba(255, 205, 110, 0.10)', dust: 'rgba(255, 220, 150, 0.7)',
    candle: '#ffb347', shake: 3, zoomPunch: 0.02, hitstopBonus: 0,
    bookPalette: ['#8e2f2f', '#2f5d8e', '#3f7a3a', '#b8860b', '#6a3d9a', '#a34d1f'],
  },
  B: {
    name: 'Midnight Ink',
    wall: '#141226', shelf: '#241d3d', shelfEdge: '#3a2f5e',
    floor: '#1a1626', floorLine: '#2e2547', windowGlow: 'rgba(140, 170, 255, 0.5)',
    beam: 'rgba(150, 180, 255, 0.09)', dust: 'rgba(190, 205, 255, 0.6)',
    candle: '#9db8ff', shake: 6, zoomPunch: 0.0, hitstopBonus: 2,
    bookPalette: ['#3d2b6e', '#1f4d6e', '#274d3a', '#5e4a1f', '#6e2b4d', '#2b3d6e'],
  },
};

// Satu jurus: reach (px jangkauan), damage, frame startup/active/recovery,
// hitstop (frame beku saat kena), knockback (px dorongan), dan tinggi serangan.
export const MOVES = {
  librarian: {
    jab:     { key: 'jab',     name: 'Bookmark Slash', reach: 120, dmg: 6,  startup: 4,  active: 4, recovery: 10, hitstop: 3, knock: 4,  height: 110, color: '#ffd76a' },
    heavy:   { key: 'heavy',   name: 'Shelf Slam',     reach: 145, dmg: 13, startup: 12, active: 5, recovery: 22, hitstop: 6, knock: 10, height: 160, color: '#ff9d4d' },
    special: { key: 'special', name: 'Book Throw',     reach: 999, dmg: 9,  startup: 14, active: 2, recovery: 26, hitstop: 4, knock: 6,  height: 60,  color: '#ffe9a8', projectile: true, projSpeed: 9, projSize: 44 },
  },
  ghost: {
    claw:    { key: 'claw',    name: 'Ink Claw',       reach: 115, dmg: 6,  startup: 5,  active: 4, recovery: 11, hitstop: 3, knock: 4,  height: 110, color: '#b78cff' },
    lunge:   { key: 'lunge',   name: 'Ink Lunge',      reach: 190, dmg: 11, startup: 10, active: 6, recovery: 20, hitstop: 5, knock: 11, height: 125, color: '#8f6bff' },
    special: { key: 'special', name: 'Ink Bolt',       reach: 999, dmg: 9,  startup: 16, active: 2, recovery: 28, hitstop: 4, knock: 6,  height: 60,  color: '#d0a8ff', projectile: true, projSpeed: 8, projSize: 40 },
  },
};

// Data petarung: ukuran tubuh, warna, dan siluet (digambar prosedural di render.js).
export const FIGHTERS = {
  librarian: {
    id: 'librarian', name: 'PUSTAKAWAN', title: 'Penjaga Rak Tua',
    width: 82, height: 250, walkSpeed: 4.2, jumpV: -16.5,
    robe: '#7a4a21', robeDark: '#54301a', trim: '#ffd76a', skin: '#f2c89b',
    hat: '#5a3413', book: '#8e2f2f', accent: '#ffd76a',
    moves: MOVES.librarian,
  },
  ghost: {
    id: 'ghost', name: 'HANTU TINTA', title: 'Arwah Buku Terbuang',
    width: 92, height: 235, walkSpeed: 4.6, jumpV: -17.5,
    robe: '#2c2350', robeDark: '#1a1433', trim: '#b78cff', skin: '#cfc4ff',
    hat: '#241c44', book: '#3d2b6e', accent: '#b78cff',
    moves: MOVES.ghost,
  },
};

// Keadaan awal satu petarung di arena.
export function makeFighter(def, x, facing) {
  return {
    def, x, y: 0, vx: 0, vy: 0, facing,
    hp: 100, wins: 0,
    state: 'idle', stateT: 0,
    attack: null, attackT: 0, attackDidHit: false,
    blocking: false, onGround: true, ko: false,
    walkCycle: 0, flashT: 0, blockFlashT: 0,
  };
}
