/* Cây thông 3D – kịch bản:
   1. Cây trống, kéo ngôi sao lên đỉnh, đèn sáng
   2. Ảnh xếp thành một tập bên trái, cây và tập ảnh tách ra hai bên
   3. Từng ảnh vào giữa, to dần, đứng yên cho mọi người xem, nhỏ lại, tự gói thành món đồ 3D, cây xoay lại đón món đồ
   4. Cây lùi sang phải, lời cảm ơn gõ dần bên trái. Người xem tự xoay, phóng to, bấm vào món đồ để xem ảnh
   Chữ và thời gian chỉnh trong noi-dung.js */
const CONFIG = window.NOI_DUNG;
const $ = id => document.getElementById(id);

const calm = matchMedia('(prefers-reduced-motion:reduce)').matches;
const TAU = Math.PI * 2, clamp = (v, a, b) => Math.max(a, Math.min(b, v)), mix = (a, b, t) => a + (b - a) * t;
const rngOf = s => () => { s = s + 0x6D2B79F5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
const E = {
  io: t => t < .5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2,
  sine: t => .5 - Math.cos(Math.PI * t) / 2,
  out: t => 1 - Math.pow(1 - t, 3),
  in: t => t * t * t,
  back: t => 1 + 2.3 * Math.pow(t - 1, 3) + 1.3 * Math.pow(t - 1, 2),
  lin: t => t
};

/* ---------- Đồng hồ & chuyển động ---------- */
let W = 0, H = 0, DPR = 1, now = 0;
const tweens = new Set();
function tween(o, to, ms, ease = E.io, delay = 0) {
  return new Promise(done => tweens.add({ o, to, ms, ease, t: -delay, from: null, done }));
}
const wait = ms => tween({}, {}, ms);
function stepTweens(dt) {
  for (const w of [...tweens]) {
    w.t += dt; if (w.t < 0) continue;
    if (!w.from) { w.from = {}; for (const k in w.to) w.from[k] = w.o[k]; }
    const p = w.ms ? Math.min(1, w.t / w.ms) : 1, e = w.ease(p);
    for (const k in w.to) w.o[k] = mix(w.from[k], w.to[k], e);
    if (p >= 1) { tweens.delete(w); w.done(); }
  }
}

const cv = $('scene'), ov = $('over'), cx = ov.getContext('2d'), view = T3.view;
const wrapA = a => a - TAU * Math.round(a / TAU);

/* ---------- Trạng thái ---------- */
const tree = { x: 0, y: 0, h: 0, light: 0 };
const pile = { x: 0, y: 0 };
const star = { x: 0, y: 0, r: 40, rot: -.25, placed: false, drag: false, glow: 0, lock: 0 };
let mode = 'center', dim = { a: 0 };
let queue = [];            // ảnh chờ lên cây
const hung = [];           // món đã treo
let active = null;         // ảnh đang trình diễn
const flying = [];         // món đang bay
const parts = [];
let gift = null, playing = false, hurry = false, hover = null, viewing = null, ornamentNo = 0, cap = 0, slots = [], letterSeen = false;

/* ---------- Bố cục ---------- */
const CAPS = [30, 60, 90, 140, 210, 320, 480];
const AR = .79;            // tỉ lệ ngang/cao của cây
const STAR = 10.12;        // độ cao đặt ngôi sao
const portrait = () => W < H;
const cardSize = () => clamp(Math.min(W, H) * .22, 84, 200);
function layout(m) {
  const c = cardSize(), P = portrait(), base = P ? H * .87 : H * .922;
  const grow = clamp(Math.log(cap / 30) / Math.log(4), 0, 1);           // càng nhiều ảnh cây càng lớn
  let h = Math.min(H * (P ? .66 : .73) * mix(.92, 1, grow), W * .97 / AR);
  if (m === 'apart' && P) h = Math.min(h, W * .72 / AR);
  const w = h * AR;
  if (m === 'letter') return P ? { tree: { x: W / 2, y: H * .49, h: Math.min(H * .41, W * .9 / AR) }, pile: { x: -c, y: base - c } }
    : { tree: { x: Math.max(W * .7, W - w * .5 - W * .075 - 52), y: base, h: Math.min(h, W * .46 / AR) }, pile: { x: -c, y: base - c } };
  if (m === 'apart') return { tree: { x: W - w / 2 - W * .015, y: base, h }, pile: { x: Math.max(c * .68, W * .1), y: P ? base - c * .8 : H * .56 } };
  if (m === 'beside') { const x = P ? W - w * .5 + w * .1 : W / 2 + c * .4; return { tree: { x, y: base, h }, pile: { x: Math.max(c * .66, x - w * .47 - c * .5), y: base - c * .75 } }; }
  return { tree: { x: W / 2, y: base, h }, pile: { x: -c, y: base - c } };
}
async function goto(m, ms) { mode = m; const l = layout(m); await Promise.all([tween(tree, l.tree, ms), tween(pile, l.pile, ms)]); }

/* Chỗ treo khắp mọi phía của cây, xếp so le theo từng vòng */
function makeSlots(n) {
  const R = rngOf(77 + n); let s = 1.3, out;
  for (; s > .16; s -= .02) {
    out = []; let row = 0;
    for (let y = 8.75; y > 1.2 + s * .92; y -= s * 1.04, row++) {
      const r = T3.env(y - s * .62) * .95 + .14, k = Math.max(2, Math.floor(TAU * r / (s * 1.06)));
      for (let i = 0; i < k; i++) { const a = (i + row * .5 + (R() - .5) * .22) / k * TAU, yy = y + (R() - .5) * s * .16; const pos = new THREE.Vector3(Math.sin(a) * r, yy, Math.cos(a) * r); if (!Do.onLock(pos, s)) out.push({ a, y: yy, size: s, pos }); }
    }
    if (out.length >= n) break;
  }
  // mỗi món chọn chỗ xa các món đã treo nhất; vài món đầu ưu tiên mặt trước
  const left = out, order = []; let cur = left.splice(left.reduce((b, p, i) => Math.abs(wrapA(p.a - .35)) + Math.abs(p.y - 5) * .4 < Math.abs(wrapA(left[b].a - .35)) + Math.abs(left[b].y - 5) * .4 ? i : b, 0), 1)[0];
  while (cur) {
    order.push(Object.assign(cur, { by: null })); let bi = -1, bd = -1; const lead = order.length < 10;
    left.forEach((p, i) => { let d = 99; for (const q of order) d = Math.min(d, p.pos.distanceToSquared(q.pos)); d = Math.sqrt(d) * (.85 + R() * .3); if (lead) d = Math.min(d, 2.6) * (1.15 + Math.cos(p.a - .35)); if (d > bd) { bd = d; bi = i; } });
    cur = bi < 0 ? null : left.splice(bi, 1)[0];
  }
  return order;
}
function ensureCap(n, animate) {
  const want = CAPS.find(c => c >= n) || Math.ceil(n * 1.3); if (want <= cap) return;
  cap = want; slots = makeSlots(cap);
  for (const o of [...hung, ...flying]) {   // món cũ dời sang chỗ gần nhất
    let b = null, bd = 1e9; const at = hung.includes(o) ? o.g.position : o.slot.pos;
    for (const s of slots) if (!s.by) { const d = s.pos.distanceTo(at); if (d < bd) { bd = d; b = s; } }
    b.by = o; o.slot = b; if (hung.includes(o)) { tween(o.g.position, { x: b.pos.x, y: b.pos.y, z: b.pos.z }, 900); tween(o, { a: o.a + wrapA(b.a - o.a), size: b.size }, 900); }
  }
  const l = layout(mode); if (animate) tween(tree, { h: l.tree.h }, 900); else Object.assign(tree, l.tree);
}
/* chọn chỗ trống sao cho hai món cùng loại không nằm cạnh nhau */
function pickSlot(kind) {
  const same = slots.filter(s => s.by && s.by.kind === kind); let b = null, bd = -1;
  for (const s of slots.filter(s => !s.by).slice(0, same.length ? 6 : 1)) { let d = 1e9; for (const q of same) d = Math.min(d, q.pos.distanceTo(s.pos)); if (d > bd) { bd = d; b = s; } }
  return b;
}
const body = (o, k = .52) => { const p = o.g.position; return new THREE.Vector3(p.x, p.y - o.size * k, p.z); };
const spot = o => T3.project(body(o));
const pxSize = o => o.size * T3.pxAt(T3.depth(o.g.position));
const seen = o => T3.facing(o.a, o.g.position.y - o.size * .5);

/* ảnh vuông dán lên món đồ */
function texture(ph) {
  if (ph.tex !== undefined) return ph.tex; const n = hung.length + queue.length, s = n > 140 ? 192 : n > 60 ? 320 : 512, c = mk(s, s), g = c.getContext('2d', { willReadFrequently: false }), k = Math.max(s / ph.w, s / ph.h);
  g.imageSmoothingQuality = 'high'; g.drawImage(ph.img, (s - ph.w * k) / 2, (s - ph.h * k) / 2, ph.w * k, ph.h * k);
  try { g.getImageData(0, 0, 1, 1); ph.tex = T3.texture(c); } catch (e) { ph.tex = null; } return ph.tex;   // mở bằng file:// thì ảnh trong thư mục photos không dán được
}
/* đếm mỗi loại món đang có bao nhiêu, rồi chọn loại ít gặp nhất: hết cả 23 loại mới lặp lại */
const isMon = m => m >= 0 && m < Mon.order.length;
function tally(more = []) { const c = Mon.order.map(() => 0); for (const o of [...hung, ...flying]) c[Mon.order.indexOf(o.kind)]++; for (const p of [...queue, ...more]) if (isMon(p.mon)) c[p.mon]++; return c; }
function rarest(c, ok = () => true) { let b = [], n = 1e9; c.forEach((v, i) => { if (!ok(i)) return; if (v < n) { n = v; b = []; } if (v === n) b.push(i); }); return b[Math.floor(Math.random() * b.length)]; }
function makeOrnament(ph) {
  const no = ornamentNo++, tex = texture(ph), i = isMon(ph.mon) ? ph.mon : rarest(tally(), k => tex || !Mon.hasPhoto(k));
  const g = new THREE.Group(), m = Mon.make(no, i, tex); g.add(m); g.rotation.order = 'YXZ'; g.visible = false; T3.add(g);
  const kind = Mon.order[i], slot = pickSlot(kind), o = { ph, no, kind, g, m, slot, k: 0, sx: .02, sy: 1.1, spin: 0, p: Math.random() * TAU, sway: 0, a: slot.a, size: slot.size };
  slot.by = o; flying.push(o); return o;
}

/* đổi món của một ảnh đã treo */
function swapKind(o, i) { if (!isMon(i) || Mon.order[i] === o.kind) return; o.g.remove(o.m); o.m = Mon.make(o.no, i, texture(o.ph)); o.g.add(o.m); o.kind = Mon.order[i]; o.sway = .4; }

const mk = (w, h) => { const c = document.createElement('canvas'); c.width = Math.max(1, Math.round(w)); c.height = Math.max(1, Math.round(h)); return c; };
function resize() {
  W = innerWidth; H = innerHeight; DPR = Math.min(devicePixelRatio || 1, 2); ov.width = Math.round(W * DPR); ov.height = Math.round(H * DPR); T3.resize(W, H); redraw = true;
  const l = layout(mode); Object.assign(tree, l.tree); Object.assign(pile, l.pile); if (!star.placed && !star.drag) homeStar();
  if (gift?.open) { const L = gift.L = lookRect(gift.im); $('lookBox').style.cssText = `width:${L.w}px;height:${L.view}px;top:${L.top}px`; Object.assign(active, { x: W / 2, y: L.top + L.h / 2, w: L.w, h: L.h }); gift.q = gift.b.querySelector('img').getBoundingClientRect(); }
}
function homeStar() { star.r = clamp(tree.h * .075, 26, 54); star.x = portrait() ? W * .17 : Math.max(star.r * 2, tree.x - tree.h * .62); star.y = portrait() ? tree.y - tree.h * .56 : tree.y - tree.h * .55; }
const tipW = () => new THREE.Vector3(0, STAR, 0), tip = () => T3.project(tipW());

/* ---------- Vẽ lớp 2D phía trên: ảnh, gói quà, tên người gửi ---------- */
function starPath(g, r, k = .46) { g.beginPath(); for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + i * Math.PI / 5, q = i % 2 ? r * k : r; g.lineTo(Math.cos(a) * q, Math.sin(a) * q); } g.closePath(); }
function cover(img, x, y, w, h) {
  const iw = img.naturalWidth || img.width, ih = img.naturalHeight || img.height, k = Math.max(w / iw, h / ih), sw = w / k, sh = h / k;
  cx.drawImage(img, (iw - sw) / 2, (ih - sh) / 2, sw, sh, x, y, w, h);
}
/* Lời chúc và tên người gửi, viết ở mép dưới tấm ảnh */
function caption(ph, w) {
  if (!ph.ten && !ph.loi) return null; const key = Math.round(w);
  if (ph.cap && ph.cap.key === key) return ph.cap;
  const fs = clamp(w * .052, 19, 31), lines = []; cx.save(); cx.font = `700 ${fs}px Charm, cursive`;
  let cur = ''; for (const wd of (ph.loi || '').split(/\s+/).filter(Boolean)) { const t = cur ? cur + ' ' + wd : wd; if (cur && cx.measureText(t).width > w * .94) { lines.push(cur); cur = wd; } else cur = t; } if (cur) lines.push(cur);
  if (lines.length > 4) { lines.length = 4; lines[3] += '…'; } cx.restore();
  return ph.cap = { key, fs, lines, h: lines.length * fs * 1.25 + (ph.ten ? 26 : 0) + 10 };
}
const pick = (ph, w) => (w * DPR > 340 && ph.img.complete) ? ph.img : ph.thumb;
function drawCard(ph, x, y, w, h, rot, edge = 1, lift = 0, capW = 0) {
  const b = clamp(Math.min(w, h) * .055, 4, 16) * edge, cap = capW && lift > .16 ? caption(ph, capW) : null, k = cap ? clamp((lift - .15) / .85, 0, 1) : 0, ext = cap ? cap.h * k : 0; y -= ext / 2;
  cx.save(); cx.translate(x, y); cx.rotate(rot);
  cx.shadowColor = 'rgba(6,10,34,.55)'; cx.shadowBlur = (6 + lift * 34) * DPR; cx.shadowOffsetY = (3 + lift * 14) * DPR;
  cx.fillStyle = '#fffaf0'; cx.fillRect(-w / 2 - b, -h / 2 - b, w + b * 2, h + b * 2 + ext);
  cx.shadowColor = 'transparent'; cover(pick(ph, Math.max(w, h)), -w / 2, -h / 2, w, h);
  if (cap) {
    cx.globalAlpha = clamp((k - .7) / .3, 0, 1); cx.textAlign = 'center'; cx.textBaseline = 'top'; cx.fillStyle = '#1a2350'; cx.font = `700 ${cap.fs}px Charm, cursive`; let ty = h / 2 + b * .8;
    for (const l of cap.lines) { cx.fillText(l, 0, ty); ty += cap.fs * 1.25; }
    if (ph.ten) { cx.fillStyle = '#c92a38'; cx.font = '600 15px "Be Vietnam Pro", sans-serif'; cx.fillText(ph.ten, 0, ty + 5); }
  }
  cx.restore();
}
function drawPile() {
  const n = Math.min(queue.length, 9);
  for (let i = n - 1; i >= 0; i--) {
    const ph = queue[i]; if (ph.in <= 0) continue;
    const d = fit(ph, cardSize()), e = E.back(clamp(ph.in, 0, 1)), a = ph.tilt;
    drawCard(ph, pile.x + a * 34 * (i ? 1 : .2) + (1 - e) * -W * .3, pile.y - (n - 1 - i) * 1.5 + ph.tilt2 * 12 + (1 - e) * H * .25, d.w, d.h, a * (i ? 1 : .35) + (1 - e) * 1.2);
  }
}
const fit = (ph, box, boxH = box) => { const k = Math.min(box / ph.w, boxH / ph.h); return { w: ph.w * k, h: ph.h * k }; };

/* ---------- Giấy gói ---------- */
const PAPERS = [['#c92a38', '#ffe3a0', 'dot'], ['#1f7f62', '#fff4dc', 'stripe'], ['#fff1d6', '#c92a38', 'star'], ['#33509f', '#eaf1ff', 'flake'], ['#d9628d', '#fff4f4', 'dot'], ['#e2a432', '#8c2331', 'stripe']]
  .map(([a, b, k]) => {
    const c = mk(48, 48), g = c.getContext('2d'); g.fillStyle = a; g.fillRect(0, 0, 48, 48); g.fillStyle = g.strokeStyle = b;
    const at = (x, y) => { g.save(); g.translate(x, y); if (k === 'dot') { g.beginPath(); g.arc(0, 0, 4.5, 0, TAU); g.fill(); } if (k === 'star') { starPath(g, 7.5); g.fill(); } if (k === 'flake') { g.lineWidth = 2; for (let i = 0; i < 3; i++) { g.rotate(Math.PI / 3); g.beginPath(); g.moveTo(-7, 0); g.lineTo(7, 0); g.stroke(); } } g.restore(); };
    if (k === 'stripe') { g.fillRect(8, 0, 7, 48); g.fillRect(32, 0, 7, 48); } else { at(12, 12); at(36, 36); }
    return { c, ribbon: k === 'star' ? '#1f7f62' : a === '#c92a38' ? '#ffe3a0' : '#c92a38' };
  });
/* Bức ảnh vuông tự gấp 4 góc vào giữa, rồi thắt ruy băng. f: 0..1 */
function drawFold(A) {
  const a = A.w / 2, d = a / Math.SQRT2, f = A.fold, pp = PAPERS[A.no % PAPERS.length], src = pick(A.ph, A.w);
  const pat = cx.createPattern(pp.c, 'repeat'), rot = E.io(clamp(f / .7, 0, 1)) * Math.PI / 4;
  cx.save(); cx.translate(A.x, A.y); cx.rotate(A.rot + rot); cx.scale(A.sx, A.sy);
  cx.shadowColor = 'rgba(6,10,34,.5)'; cx.shadowBlur = 16 * DPR; cx.shadowOffsetY = 7 * DPR;
  cx.save(); cx.rotate(Math.PI / 4); cx.fillStyle = '#fffaf0'; cx.fillRect(-d, -d, d * 2, d * 2); cx.restore(); cx.shadowColor = 'transparent';
  cx.save(); cx.beginPath(); cx.moveTo(0, -a); cx.lineTo(a, 0); cx.lineTo(0, a); cx.lineTo(-a, 0); cx.clip(); cover(src, -a, -a, a * 2, a * 2); cx.restore();
  const flap = (k, back) => {
    const t = E.sine(clamp((f - k * .11) / .3, 0, 1)), c = Math.cos(t * Math.PI); if ((c < 0) !== back) return;
    const q = Math.PI / 4 + k * Math.PI / 2; cx.save(); cx.rotate(q); cx.translate(0, -d); cx.scale(1, c || .001);
    cx.beginPath(); cx.moveTo(-d - .5, .5); cx.lineTo(d + .5, .5); cx.lineTo(0, -d - .5); cx.closePath();
    if (c > 0) { cx.save(); cx.clip(); cx.translate(0, d); cx.rotate(-q); cover(src, -a, -a, a * 2, a * 2); cx.restore(); }
    else { cx.save(); cx.scale(d / 110, d / 110); cx.fillStyle = pat; cx.fill(); cx.restore(); cx.strokeStyle = 'rgba(60,10,30,.28)'; cx.lineWidth = 1.2; cx.stroke(); }
    cx.fillStyle = `rgba(20,10,40,${(1 - Math.abs(c)) * .45 + (c < 0 ? .05 * k : 0)})`; cx.fill(); cx.restore();
  };
  for (let k = 0; k < 4; k++) flap(k, false);
  for (let k = 0; k < 4; k++) flap(k, true);
  cx.rotate(-Math.PI / 4); // từ đây trục thẳng theo gói quà
  const r = E.out(clamp((f - .66) / .18, 0, 1)), b = E.back(clamp((f - .8) / .2, 0, 1));
  if (r > 0) { cx.fillStyle = pp.ribbon; const w = d * .26; cx.fillRect(-w / 2, -d * r, w, d * 2 * r); cx.fillRect(-d * r, -w / 2, d * 2 * r, w); }
  if (f > .8) {
    cx.save(); cx.rotate(Math.PI / 2); cx.scale(b * d / 60, b * d / 60); cx.fillStyle = pp.ribbon; cx.strokeStyle = 'rgba(50,10,30,.45)'; cx.lineWidth = 2;
    for (const s of [-1, 1]) { cx.beginPath(); cx.moveTo(0, 0); cx.bezierCurveTo(s * 10, -34, s * 46, -34, s * 40, -8); cx.bezierCurveTo(s * 40, 12, s * 14, 10, 0, 0); cx.fill(); cx.stroke(); cx.beginPath(); cx.moveTo(0, 0); cx.lineTo(s * 30, 32); cx.lineTo(s * 14, 34); cx.closePath(); cx.fill(); cx.stroke(); }
    cx.beginPath(); cx.arc(0, 0, 9, 0, TAU); cx.fill(); cx.stroke(); cx.restore();
  }
  cx.restore();
}

/* ---------- Bụi sao ---------- */
function burst(x, y, n, pow = 1, col) {
  if (calm) n = Math.ceil(n / 4);
  for (let i = 0; i < n; i++) { const a = Math.random() * TAU, v = (.04 + Math.random() * .22) * pow; parts.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - .05, t: 0, life: 600 + Math.random() * 800, r: 3 + Math.random() * 6, c: col || ['#ffe08a', '#fff6dc', '#ffb84d', '#ff8f8f'][i % 4] }); }
}
function drawParts(dt) {
  for (let i = parts.length - 1; i >= 0; i--) {
    const p = parts[i]; p.t += dt; if (p.t > p.life) { parts.splice(i, 1); continue; }
    p.x += p.vx * dt; p.y += p.vy * dt; p.vy += .00016 * dt; p.vx *= .985; p.vy *= .985;
    const k = 1 - p.t / p.life, r = p.r * k; cx.globalAlpha = k; cx.fillStyle = p.c; cx.beginPath();
    for (let j = 0; j < 8; j++) { const a = j * Math.PI / 4 + p.t / 400, q = j % 2 ? r * .3 : r; cx.lineTo(p.x + Math.cos(a) * q, p.y + Math.sin(a) * q); } cx.fill();
  }
  cx.globalAlpha = 1;
}


/* rút gọn tên cho vừa bề ngang món đồ */
function shortName(ph, s) {
  const k = Math.round(s / 6); if (ph.sn && ph.sn[0] === k) return ph.sn[1];
  const ok = t => cx.measureText(t).width <= Math.max(s * 1.02, 40); let t = ph.ten;
  while (!ok(t) && t.includes(' ')) t = t.slice(0, t.lastIndexOf(' '));
  if (!ok(t)) { while (t.length > 1 && !ok(t + '…')) t = t.slice(0, -1); t += '…'; }
  ph.sn = [k, t]; return t;
}
function drawNames() {
  for (const o of hung) if (o.ph.ten && o !== viewing?.o) {
    const f = seen(o), s = pxSize(o); if (o !== hover && (f < .3 || s < 34)) continue;
    const [x, y] = T3.project(body(o, 1.12)), fs = clamp(s * .2, 10, 20); if (x < -60 || x > W + 60 || y < -20 || y > H + 20) continue;
    cx.globalAlpha = o === hover ? 1 : clamp((f - .3) * 4, 0, 1); cx.font = `600 ${fs}px "Be Vietnam Pro", sans-serif`; const t = o === hover ? o.ph.ten : shortName(o.ph, s);
    cx.textAlign = 'center'; cx.textBaseline = 'middle'; cx.lineJoin = 'round'; cx.lineWidth = 4; cx.strokeStyle = 'rgba(5,28,32,.9)'; cx.strokeText(t, x, y); cx.fillStyle = '#fff6e2'; cx.fillText(t, x, y);
  }
  const h = Do.hover, t = h && CONFIG.nhan?.[h]; if (t) { const [x, y] = Do.at(h), fs = clamp(H * .022, 13, 18), dy = T3.pxAt(view.zz ? T3.depth(Do.lockAt()) : view.D) * (h === 'chest' ? .95 : .78); cx.globalAlpha = 1; label(t, clamp(x, 70, W - 70), Math.min(y + dy, H - 14), fs); }
  if (ho.t > 0) { const [x, y] = Do.noelTop(), fs = clamp(H * .025, 14, 21); cx.globalAlpha = clamp(Math.min(ho.t, 2900 - ho.t) / 250, 0, 1); bubble(CONFIG.noel, x, y - 16, fs); }
  cx.globalAlpha = 1;
}
const ho = { t: 0 };
function label(t, x, y, fs) { cx.font = `600 ${fs}px "Be Vietnam Pro", sans-serif`; cx.textAlign = 'center'; cx.textBaseline = 'middle'; cx.lineJoin = 'round'; cx.lineWidth = 5; cx.strokeStyle = 'rgba(8,14,44,.9)'; cx.strokeText(t, x, y); cx.fillStyle = '#ffe9b0'; cx.fillText(t, x, y); }
function bubble(t, x, y, fs) {
  cx.font = `700 ${fs * 1.25}px Charm, cursive`; cx.textAlign = 'center'; cx.textBaseline = 'middle'; const w = cx.measureText(t).width + fs * 1.8, h = fs * 2.5; const tx = x, lo = portrait() ? 8 : letterK * W * .535 + 8; x = clamp(x, w / 2 + lo, W - w / 2 - 8); y = Math.max(h + 6, y);
  cx.fillStyle = '#fffaf0'; cx.beginPath(); cx.roundRect(x - w / 2, y - h, w, h, h * .42); const q = clamp(tx, x - w / 2 + h * .5, x + w / 2 - h * .5); cx.moveTo(q - 10, y - 1); cx.lineTo(q, y + 13); cx.lineTo(q + 10, y - 1); cx.fill(); cx.fillStyle = '#a81f2b'; cx.fillText(t, x, y - h / 2 + 1);
}

/* ---------- Điều khiển: xoay, phóng to, thu nhỏ ---------- */
const canMove = () => star.placed && !playing && !viewing && !gift && $('gate').hidden && !document.querySelector('dialog[open]');
const propAt = (x, y) => canMove() ? Do.hit(x, y, view.z < .35) : null;
let zt = 0, anchor = null, vyaw = 0, vp = 0, idle = 0; const ZMIN = -.13;
function touchView() { idle = 0; if (!$('hint').dataset.used) { $('hint').dataset.used = 1; setTimeout(() => $('hint').classList.remove('on'), 6000); } }
let zoomAt = null;
function zoomBy(d, x, y) {
  if (!canMove()) return; touchView(); zt = clamp(zt + d, ZMIN, 1);
  if (d > 0 && !(anchor && zoomAt && view.z > .02 && Math.hypot(x - zoomAt[0], y - zoomAt[1]) < 14)) {   // lăn tiếp mà chuột đứng yên thì vẫn bám đúng món đã trỏ vào
    zoomAt = [x, y]; const o = hitOrn(x, y), p = Do.hit(x, y, false) ? Do.lockAt() : o ? body(o) : T3.hitTree(x, y); if (p) anchor = { a: Math.atan2(p.x, p.z), y: p.y }; else if (view.z < .1) anchor = { a: view.yaw, y: 5 }; }
}
function turn(dx, dy, ms = 0) {   // kéo tay: mặt cây đi theo ngón tay
  const zz = view.zz || 0, r = Math.max(.7, T3.env(view.ty)), k = mix(.0062, view.wpp / r, zz); view.yaw -= dx * k; if (ms > 0) vyaw = mix(vyaw, clamp(-dx * k / ms, -.0035, .0035), .5);
  view.pitch = clamp(view.pitch + dy * mix(.0042, .0011, zz), -.24, 1.15); if (zz > 0) { view.ty = clamp(view.ty + dy * view.wpp * zz, 1.2, 9.8); if (anchor) anchor = null; } touchView();
}
function stepView(dt) {
  idle += dt; const z0 = view.z, d = zt - view.z;
  if (Math.abs(d) > .0004) {
    view.z += d * (1 - Math.exp(-dt / 110)); if (anchor && view.z > z0) { const s = z => Math.exp(-z * 3.4), f = clamp((1 - s(view.z) / s(z0)) * 2.4, 0, 1); if (z0 < .03) view.ty = 5; view.ty += (anchor.y - view.ty) * f; view.yaw += wrapA(anchor.a - view.yaw) * f; }
    if (view.z < .02) view.ty += (5 - view.ty) * .1;
  } else view.z = zt;
  if (!drag.on) { view.yaw += vyaw * dt; vyaw *= Math.exp(-dt / 280); if (Math.abs(vyaw) < 1e-6) vyaw = 0; }
  // không ai chạm thì cây tự xoay chậm để khoe hết các mặt
  if (!calm && star.placed && !playing && !viewing && !gift && !hover && !Do.hover && !window.Vault?.shown && idle > 3500 && view.z < .12) { const k = clamp((idle - 3500) / 1500, 0, 1); if (hung.length > 11) view.yaw += dt * .00012 * k; else view.yaw += (.35 + Math.sin((idle - 3500) / 5200) * .75 - view.yaw - TAU * Math.round((.35 - view.yaw) / TAU)) * (1 - Math.exp(-dt / 1600)) * k; }
  // không cho máy quay chui vào trong món đồ
  let need = 0; if (view.z > .3) for (const o of hung) { const y = o.g.position.y - o.size * .5, dy = Math.abs(y - view.ty), da = Math.abs(wrapA(o.a - view.yaw)); if (da < 1 && dy < o.size * .8 && da * T3.env(y) < o.size * .75) need = Math.max(need, o.size * 1.3 + .35); }
  if (view.z > .3) { const y = Do.LOCK.y - .7, da = Math.abs(wrapA(Do.LOCK.a - view.yaw)); if (da < 1 && Math.abs(y - view.ty) < 1 && da * T3.env(y) < .95) need = Math.max(need, 1.75); }
  view.push = (view.push || 0) + (need - (view.push || 0)) * (1 - Math.exp(-dt / 160));
  const far = view.z > .1; document.body.classList.toggle('close', far); $('btnOut').disabled = zt <= ZMIN + .001; $('btnIn').disabled = zt >= .999;
}
const resetView = ms => { zt = 0; vyaw = 0; anchor = null; return Promise.all([tween(view, { z: 0, pitch: -.1, ty: 5 }, ms), wait(ms)]); };
const turnTo = (a, ms) => tween(view, { yaw: view.yaw + wrapA(a - view.yaw) }, ms, E.sine);

/* ---------- Khung hình ---------- */
let last = 0, letterK = 0, redraw = true;
function frame(ts) {
  const real = ts - (last || ts), dt = Math.min(50, real); last = ts; now += dt; stepTweens(dt); stepView(dt); T3.place(tree); T3.light(tree.light);
  letterK += ((mode === 'letter' && CONFIG.letter ? 1 : 0) - letterK) * (1 - Math.exp(-dt / 350)); if (ho.t > 0) ho.t -= dt; Do.place(W, H, tree, letterK); Do.step(now, dt, view.yaw, window.Vault); Village.step(now, dt, view.yaw);
  // ngôi sao: trước khi đặt thì nằm trên mặt phẳng màn hình
  const D = view.D; if (star.placed && star.lock >= 1) { T3.star(tipW(), 1.25, view.yaw, 0, star.glow + (calm ? 0 : Math.sin(now / 700) * .06)); const p = tip(); star.x = p[0]; star.y = p[1]; }
  else { const [tx, ty] = tip(), sx = mix(star.x, tx, star.lock), sy = mix(star.y, ty, star.lock) + (star.placed || star.drag || calm ? 0 : Math.sin(now / 480) * 5); T3.star(T3.at(sx, sy, D), mix(star.r * (star.drag ? 1.12 : 1) / .52 / T3.pxAt(D), 1.25, star.lock), view.yaw + (star.drag || star.placed ? 0 : Math.sin(now / 700) * .5), star.rot, star.glow); }
  for (const o of hung) {
    o.sway *= Math.exp(-dt / 1100); const r = Math.sin(now / 260 + o.p) * o.sway + (calm ? 0 : Math.sin(now / 1500 + o.p) * .03); o.hv = (o.hv || 0) + ((o === hover ? 1 : 0) - (o.hv || 0)) * (1 - Math.exp(-dt / 90));
    o.g.rotation.set(-.04 + r * .4, o.a + r * .5 + (calm ? 0 : Math.sin(now / 1900 + o.p * 2) * .06), r); o.g.scale.setScalar(o.size * (1 + o.hv * .12)); o.g.visible = o !== viewing?.o && T3.facing(o.a, o.g.position.y) > -.42;
  }
  for (const o of flying) if (o.go) {
    const e = o.k, d0 = view.s * .62, p0 = T3.at(o.x0, o.y0 - o.s0 * .5, d0), k0 = o.s0 / T3.pxAt(d0), p1 = o.slot.pos; o.g.visible = true;
    o.g.position.lerpVectors(p0, p1, e); o.g.position.y += Math.sin(e * Math.PI) * 1.1; const f = Math.sin(e * Math.PI) * 1.3, rr = Math.hypot(p1.x, p1.z) || 1; o.g.position.x += p1.x / rr * f; o.g.position.z += p1.z / rr * f;
    o.g.scale.setScalar(mix(k0, o.slot.size, e)); o.g.scale.x *= o.sx; o.g.scale.y *= o.sy; o.g.rotation.set(0, view.yaw + wrapA(o.slot.a - view.yaw) * e + (1 - o.sx) * 5 + E.io(e) * TAU, Math.sin(e * TAU) * .3);
    if (e > 0 && e < .97 && !calm && Math.random() < .6) { const q = T3.project(o.g.position); parts.push({ x: q[0], y: q[1] + 14, vx: (Math.random() - .5) * .05, vy: .02, t: 0, life: 700, r: 5, c: '#ffe08a' }); }
  }
  if (!window.Vault?.shown || redraw || Vault.live) { T3.draw(now, real); redraw = false; }   // đang mở rương thì cây phía sau đứng yên cho nhẹ máy

  cx.setTransform(DPR, 0, 0, DPR, 0, 0); cx.clearRect(0, 0, W, H);
  if (!star.placed) { // đường dẫn tới ngọn cây
    const [tx, ty] = tip(), pulse = 1 + .07 * Math.sin(now / 260), r = 1.25 * .52 * T3.pxAt(D) * 1.12;
    cx.save(); cx.strokeStyle = '#fff3cf'; cx.lineWidth = 2.5; cx.lineCap = 'round'; cx.setLineDash([2, 11]); cx.lineDashOffset = calm ? 0 : -now / 45; cx.globalAlpha = star.drag ? .3 : .85;
    cx.beginPath(); cx.moveTo(star.x, star.y - star.r * 1.2); cx.quadraticCurveTo(star.x, ty - r * .3, tx - r * 1.5, ty); cx.stroke();
    cx.setLineDash([6, 6]); cx.lineDashOffset = 0; cx.globalAlpha = 1; cx.translate(tx, ty); cx.scale(pulse, pulse); starPath(cx, r); cx.lineWidth = 5; cx.strokeStyle = 'rgba(12,20,49,.75)'; cx.stroke(); cx.lineWidth = 2.5; cx.strokeStyle = '#ffe08a'; cx.stroke(); cx.restore();
  }
  if (!playing) drawNames();
  drawPile();
  if (dim.a > 0) { cx.fillStyle = `rgba(8,13,38,${dim.a})`; cx.fillRect(0, 0, W, H); }
  if (active && !gift?.open) active.fold > 0 ? drawFold(active) : drawCard(active.ph, active.x, active.y, active.w, active.h, active.rot, active.edge, active.lift, active.capW);
  drawParts(dt); requestAnimationFrame(frame);
}

/* ---------- Âm thanh ---------- */
const music = $('music'); music.volume = CONFIG.volume; let sound = true, ac = null;
function ting(notes, g = .09, gap = .07) {
  if (!sound) return;
  try {
    ac = ac || new (window.AudioContext || window.webkitAudioContext)(); if (ac.state === 'suspended') ac.resume();
    notes.forEach((n, i) => [1, 2.76].forEach((m, j) => { const o = ac.createOscillator(), v = ac.createGain(), t = ac.currentTime + i * gap; o.frequency.value = 440 * 2 ** ((n - 69) / 12) * m; v.gain.setValueAtTime(0, t); v.gain.linearRampToValueAtTime(g / (1 + j * 3), t + .005); v.gain.exponentialRampToValueAtTime(.0001, t + 1.1 / (1 + j)); o.connect(v).connect(ac.destination); o.start(t); o.stop(t + 1.2); }));
  } catch (e) { }
}
const startMusic = () => { if (sound && music.paused) music.play().catch(() => { }); };
$('btnMusic').onclick = () => { sound = !sound; $('btnMusic').textContent = sound ? 'Tắt nhạc' : 'Bật nhạc'; $('btnMusic').setAttribute('aria-pressed', sound); sound ? startMusic() : music.pause(); };

/* ---------- Chữ ---------- */
function title(h, p) { const t = $('title'); if (!h) return t.classList.remove('on'); t.children[0].textContent = h; t.children[1].textContent = p || ''; t.classList.add('on'); }
let toastT; function toast(m, ms = 3200) { const t = $('toast'); t.textContent = m; t.classList.add('on'); clearTimeout(toastT); toastT = setTimeout(() => t.classList.remove('on'), ms); }

/* ---------- Kho ảnh ---------- */
let db = null;
const openDB = () => new Promise(r => { try { const q = indexedDB.open('cay-thong-anh', 1); q.onupgradeneeded = () => q.result.createObjectStore('photos', { keyPath: 'id', autoIncrement: true }); q.onsuccess = () => r(q.result); q.onerror = () => r(null); } catch (e) { r(null); } });
const tx = (m, f) => new Promise((r, j) => { if (!db) return r(null); const t = db.transaction('photos', m), q = f(t.objectStore('photos')); t.oncomplete = () => r(q.result); t.onerror = t.onabort = () => j(t.error); });
const loadImg = src => new Promise((r, j) => { const i = new Image(); i.onload = () => r(i); i.onerror = j; i.src = src; });
async function toPhoto(src, id) {
  const img = await loadImg(src), w = img.naturalWidth, h = img.naturalHeight, k = Math.min(1, 360 / Math.min(w, h)), thumb = mk(w * k, h * k);
  const g = thumb.getContext('2d'); g.imageSmoothingQuality = 'high'; g.drawImage(img, 0, 0, thumb.width, thumb.height);
  return { img, w, h, thumb, id, sid: null, ten: '', loi: '', mon: -1, in: 0, tilt: (Math.random() - .5) * .42, tilt2: Math.random() - .5 };
}
/* Thu nhỏ ảnh tải lên cho nhẹ (cạnh dài tối đa 1800px) */
async function shrink(file, px = 1800, q = .88) {
  const url = URL.createObjectURL(file);
  try {
    const i = await loadImg(url), k = Math.min(1, px / Math.max(i.naturalWidth, i.naturalHeight)), c = mk(i.naturalWidth * k, i.naturalHeight * k), g = c.getContext('2d');
    g.fillStyle = '#fff'; g.fillRect(0, 0, c.width, c.height); g.imageSmoothingQuality = 'high'; g.drawImage(i, 0, 0, c.width, c.height);
    return await new Promise((r, j) => c.toBlob(b => b ? r(b) : j(), 'image/jpeg', q));
  } finally { URL.revokeObjectURL(url); }
}
/* Ảnh để sẵn trong thư mục photos: 1.jpg, 2.jpg… hoặc "anh (1).jpg", "anh (2).jpg"… */
async function folderPhotos() {
  const out = [];
  for (let n = 1; n < 1000; n++) {
    const tries = await Promise.all(['jpg', 'jpeg', 'png', 'webp'].flatMap(e => [`photos/${n}.${e}`, `photos/anh%20(${n}).${e}`]).map(s => toPhoto(s, null).catch(() => null)));
    const hit = tries.find(Boolean); if (!hit) break; out.push(hit);
  }
  return out;
}
function countLabel() { const n = queue.length + hung.length + flying.length + (active && !viewing ? 1 : 0); $('btnUp').textContent = !star.placed && n ? `Tải ảnh lên (${n} ảnh)` : 'Tải ảnh lên'; }
/* ---------- Cây chung ---------- */
const known = new Set(); let sending = 0, rev = 0, syncing = false;
async function fromStore(r) {
  const url = await CHUNG.image(r.id), p = await toPhoto(url, null); p.sid = r.id; p.ten = String(r.ten || '').slice(0, 24); p.loi = String(r.loi || '').slice(0, 140); p.mon = Number.isInteger(r.mon) ? r.mon : -1; known.add(r.id); return p;
}
/* tải nhiều ảnh cùng lúc nhưng giữ đúng thứ tự */
async function fetchAll(rows, tick) {
  const out = Array(rows.length); let i = 0, n = 0;
  await Promise.all(Array.from({ length: 4 }, async () => { while (i < rows.length) { const k = i++; for (let t = 0; t < 2 && !out[k]; t++) try { out[k] = await fromStore(rows[k]); } catch (e) { } tick && tick(++n); } }));
  return out.filter(Boolean);
}
/* cứ 10 giây xem có ai vừa treo hoặc gỡ ảnh không */
async function sync() {
  if (syncing || sending || document.hidden) return; syncing = true; const v = rev;
  try {
    const rows = await CHUNG.list(); if (v !== rev || sending) return; const ids = new Set(rows.map(r => r.id));
    for (const o of [...hung]) if (o.ph.sid && !ids.has(o.ph.sid) && viewing?.o !== o) takeDown(o);
    queue = queue.filter((p, i) => !p.sid || ids.has(p.sid) || (playing && i === 0));
    const fresh = await fetchAll(rows.filter(r => !known.has(r.id))); if (!fresh.length) return;
    queue.push(...fresh); const who = [...new Set(fresh.map(p => p.ten).filter(Boolean))];
    toast(`${who.length ? who.slice(0, 3).join(', ') : 'Có người'} vừa thêm ${fresh.length} ảnh`, 4000); countLabel(); if (star.placed && !viewing) play();
  } catch (e) { } finally { syncing = false; }
}
function takeDown(o) { hung.splice(hung.indexOf(o), 1); o.slot.by = null; if (o.ph.sid) known.delete(o.ph.sid); const [x, y] = spot(o); T3.remove(o.g); if (o.ph.tex) { o.ph.tex.dispose(); o.ph.tex = null; } burst(x, y, 16, .8); }

/* ---------- Bảng treo ảnh: tên, lời chúc, chọn món quà ---------- */
const dlg = $('dlg'); let draft = [], cur = 0, editing = null, pics = [];
const isImg = f => f.type.startsWith('image/') || /\.(jpe?g|png|webp|gif|bmp|avif|heic)$/i.test(f.name);
const monName = d => (d.auto ? 'Ngẫu nhiên: ' : '') + Mon.names[Mon.order[d.mon]];
/* Mỗi ảnh có tên, lời chúc và món quà riêng. Ảnh chưa mở tới thì lấy theo ảnh liền trước;
   mở tới ảnh nào thì ảnh đó giữ bản riêng, sửa không đụng tới ảnh khác. */
const said = i => { for (; i >= 0; i--) if (draft[i].own) return draft[i].own; return { ten: CHUNG.name, loi: '' }; };
const others = () => draft.filter((_, i) => i !== cur);
function fillMons() {
  const box = $('mons'); if (box.children.length) return;
  const item = (i, name, pic) => { const l = document.createElement('label'), r = document.createElement('input'); r.type = 'radio'; r.name = 'mon'; r.value = i; l.title = name; r.setAttribute('aria-label', name); l.append(r, pic); box.append(l); return r; };
  const q = document.createElement('span'); q.textContent = 'Ngẫu nhiên'; try { pics = T3.thumbs(); } catch (e) { }
  item(-1, 'Ngẫu nhiên, ưu tiên món chưa có trên cây', q).onclick = () => { const d = draft[cur], c = tally(others()); if (editing) c[Mon.order.indexOf(editing.kind)]--; d.auto = true; d.mon = rarest(c, i => i !== d.mon); showMon(); };
  pics.forEach((c, i) => item(i, Mon.names[Mon.order[i]], c).onchange = () => { Object.assign(draft[cur], { mon: i, auto: false }); showMon(); });
}
function badge(d) { const c = d.el.querySelector('canvas'); c.width = c.height = 112; if (pics[d.mon]) c.getContext('2d').drawImage(pics[d.mon], 0, 0); d.el.setAttribute('aria-label', `Ảnh ${draft.indexOf(d) + 1}, ${Mon.names[Mon.order[d.mon]]}`); d.el.title = Mon.names[Mon.order[d.mon]]; }
function showMon() { const d = draft[cur]; $('monName').textContent = monName(d); $('mons').querySelector(`input[value="${d.auto ? -1 : d.mon}"]`).checked = true; badge(d); }
function showPic(i) {
  const d = draft[i]; d.own ||= { ...said(i) }; cur = i; $('ten').value = d.own.ten; $('loi').value = d.own.loi; showMon();
  draft.forEach((q, k) => q.el.setAttribute('aria-pressed', k === i)); if (draft.length > 1) d.el.scrollIntoView({ block: 'nearest', inline: 'center' });
  $('dlgAt').textContent = `Ảnh ${i + 1}/${draft.length}`; $('dlgPrev').disabled = !i; $('dlgNext').disabled = i === draft.length - 1;
}
function openDlg(list) {
  draft = list; fillMons(); const many = draft.length > 1;
  $('dlgPics').replaceChildren(...draft.map((d, i) => { const b = document.createElement('button'), im = new Image(); b.type = 'button'; im.alt = ''; im.src = d.src; b.append(im, document.createElement('canvas')); b.onclick = () => showPic(i); d.el = b; return b; })); draft.forEach(badge);
  $('dlgPics').classList.toggle('many', many); $('dlgNav').hidden = !many; $('monMix').hidden = !many && !editing; $('monMix').textContent = editing ? 'Đổi ngẫu nhiên quà của cả cây' : `Ngẫu nhiên cho cả ${draft.length} ảnh`;
  $('dlgHead').textContent = editing ? 'Sửa ảnh này' : many ? `Treo ${draft.length} ảnh lên cây` : 'Treo ảnh lên cây'; $('dlgOk').textContent = editing ? 'Lưu' : many ? `Treo cả ${draft.length} ảnh` : 'Treo lên cây';
  $('ten').required = CHUNG.on; $('tenLb').textContent = CHUNG.on ? 'Tên của bạn' : 'Tên người gửi (không bắt buộc)'; dlg.showModal(); dlg.scrollTop = 0; showPic(0);
}
function askSend(files) {
  const ok = [...files].filter(isImg); if (!ok.length || dlg.open) return; editing = null; const c = tally(), list = [];
  for (const f of ok) { const m = rarest(c); c[m]++; list.push({ f, src: URL.createObjectURL(f), mon: m, auto: true }); } openDlg(list);
}
$('ten').oninput = () => draft[cur].own.ten = $('ten').value; $('loi').oninput = () => draft[cur].own.loi = $('loi').value;
$('ten').onkeydown = e => { if (e.key === 'Enter' && !e.isComposing) { e.preventDefault(); $('loi').focus(); } };
$('dlgPrev').onclick = () => showPic(cur - 1); $('dlgNext').onclick = () => showPic(cur + 1); $('dlgNo').onclick = () => dlg.close();
dlg.addEventListener('close', () => { for (const d of draft) if (d.f) URL.revokeObjectURL(d.src); });
$('monMix').onclick = () => {
  if (editing) { dlg.close(); return mixTree(); }
  const c = tally(); for (const d of draft) { d.auto = true; d.mon = rarest(c); c[d.mon]++; badge(d); } showMon();
};
$('dlgForm').onsubmit = e => {
  e.preventDefault(); const items = draft.map((d, i) => { const t = said(i); return { f: d.f, info: { ten: t.ten.trim(), loi: t.loi.trim(), mon: d.mon } }; });
  if (CHUNG.on) { const i = items.findIndex(t => !t.info.ten); if (i >= 0) { showPic(i); $('ten').value = ''; $('ten').reportValidity(); return; } }
  if (!editing) CHUNG.name = items[items.length - 1].info.ten; dlg.close(); if (editing) return saveEdit(editing, items[0].info); (CHUNG.on ? sendAll : saveAll)(items);
};
/* sửa ảnh đã treo (chỉ khi ảnh nằm trên máy này) */
const store = (id, info) => id == null ? null : tx('readwrite', s => { const q = s.get(id); q.onsuccess = () => { if (q.result) s.put(Object.assign(q.result, info)); }; return q; }).catch(() => toast('Trình duyệt không cho lưu thay đổi này.'));
function saveEdit(o, info) { Object.assign(o.ph, info); o.ph.sn = null; swapKind(o, info.mon); store(o.ph.id, info); closeView(); }
async function mixTree() {
  await closeView(); const c = Mon.order.map(() => 0), list = hung.filter(o => !o.ph.sid); for (const o of hung) if (o.ph.sid) c[Mon.order.indexOf(o.kind)]++;
  for (const o of list.sort((a, b) => b.g.position.y - a.g.position.y)) { const near = list.filter(q => q !== o && q.fresh && q.g.position.distanceTo(o.g.position) < 2.2).map(q => Mon.order.indexOf(q.kind)), t = texture(o.ph), ok = i => t || !Mon.hasPhoto(i), low = Math.min(...c.filter((_, i) => ok(i))); let m = rarest(c, i => ok(i) && !near.includes(i)); if (m === undefined || c[m] > low + 1) m = rarest(c, ok); c[m]++; swapKind(o, m); o.ph.mon = m; o.fresh = true; o.sway = .4; store(o.ph.id, { mon: m }); await wait(24); }
  for (const o of list) delete o.fresh; ting([79, 83, 86, 91, 95], .07, .08); toast(`Đã đổi quà cho ${list.length} ảnh, mỗi loại xuất hiện đều nhau.`);
}
$('btnEdit').onclick = () => { if (!viewing || viewing.closing) return; const o = viewing.o; editing = o; openDlg([{ src: o.ph.img.src, mon: Mon.order.indexOf(o.kind), auto: false, own: { ten: o.ph.ten, loi: o.ph.loi } }]); };
const asData = b => new Promise((r, j) => { const f = new FileReader(); f.onload = () => r(f.result); f.onerror = j; f.readAsDataURL(b); });
async function sendAll(items) {
  let ok = 0, bad = 0, err = null; sending++;
  for (const { f, info } of items) {
    toast(`Đang gửi ảnh ${ok + bad + 1}/${items.length}…`, 60000);
    try {
      let blob, data; try { for (const [px, q] of [[1400, .82], [1200, .72], [900, .65]]) { blob = await shrink(f, px, q); data = await asData(blob); if (data.length < 880000) break; } } catch (e) { bad++; continue; }
      const sid = await CHUNG.add(data, info.ten, info.loi, info.mon); rev++; known.add(sid);
      const p = await toPhoto(URL.createObjectURL(blob), null); Object.assign(p, info, { sid }); queue.push(p); ok++; countLabel(); if (star.placed && !viewing) play();
    } catch (e) { err = e; break; }
  }
  sending--; rev++;
  toast(err ? `${ok ? `Đã treo ${ok} ảnh. ` : ''}${CHUNG.say(err)}` : `Đã gửi ${ok} ảnh, mọi người sẽ cùng thấy.` + (bad ? ` ${bad} ảnh không đọc được, hãy đổi sang JPG hoặc PNG.` : ''), err || bad ? 6000 : 3500);
}
/* không bật cây chung: ảnh lưu trong trình duyệt này */
async function saveAll(items) {
  let ok = 0, bad = 0, unsaved = false; toast(`Đang thêm ${items.length} ảnh…`, 60000);
  for (const { f, info } of items) {
    try {
      const blob = await shrink(f); let id = null; try { id = await tx('readwrite', s => s.add({ blob, ...info })); } catch (e) { } if (id == null) unsaved = true;
      queue.push(Object.assign(await toPhoto(URL.createObjectURL(blob), id), info)); ok++;
    } catch (e) { bad++; }
  }
  toast((ok ? `Đã thêm ${ok} ảnh.` : '') + (bad ? ` ${bad} ảnh không đọc được, hãy đổi sang JPG hoặc PNG.` : '') + (unsaved ? ' Trình duyệt không cho lưu nên ảnh chỉ có trong lần mở này.' : ''), bad || unsaved ? 6000 : 3000);
  countLabel(); if (star.placed && !viewing) play();
}
const addFiles = files => { if ($('gate').hidden) askSend(files); };
$('btnShare').onclick = async () => {
  const url = CHUNG.link(), text = 'Vào trang trí cây thông cùng mình nhé!';
  if (navigator.share && matchMedia('(pointer:coarse)').matches) return navigator.share({ title: document.title, text, url }).catch(() => { });
  try { await navigator.clipboard.writeText(url); toast('Đã chép link mời. Dán vào Zalo hay Messenger để gửi.'); } catch (e) { prompt('Chép link này gửi cho mọi người:', url); }
};
/* hỏi mã cho tới khi vào được cây */
async function enter() {
  for (; ;) {
    if (CHUNG.code) try { const r = await CHUNG.list(); $('gate').hidden = true; return r; } catch (e) { $('gateErr').textContent = CHUNG.say(e); }
    $('gate').hidden = false; $('ma').value = CHUNG.code; $('ma').focus();
    await new Promise(r => $('gateForm').onsubmit = e => { e.preventDefault(); r(); }); $('gateErr').textContent = 'Đang mở…'; CHUNG.code = $('ma').value;
  }
}
async function loadShared() {
  const rows = await enter(); $('btnShare').hidden = false;
  if (rows.length) toast(`Đang lấy ảnh 0/${rows.length}…`, 60000);
  const got = await fetchAll(rows, n => toast(`Đang lấy ảnh ${n}/${rows.length}…`, 60000));
  toast(got.length < rows.length ? `${rows.length - got.length} ảnh chưa tải được, trang sẽ tự thử lại.` : rows.length ? `Cây đang có ${got.length} ảnh của mọi người` : 'Cây còn trống, bạn là người đầu tiên!', 3000);
  setInterval(sync, 10000); document.addEventListener('visibilitychange', () => document.hidden || sync()); return got;
}

/* ---------- Lời cảm ơn, gõ dần từng chữ ---------- */
let typing = null;
function letterIn() {
  const L = CONFIG.letter, box = $('letter'); if (!L) return; box.hidden = false; requestAnimationFrame(() => box.classList.add('on')); $('btnLetter').textContent = 'Ẩn lời cảm ơn';
  if (letterSeen) return; letterSeen = true;
  for (const [id, src] of [['ltPhoto', L.photo]]) { const im = $(id); if (src) { im.onerror = () => im.hidden = true; im.src = src; im.hidden = false; } }
  fanIn(); const showPhoto = () => { $('badge')?.classList.add('in'); $('ltPhoto').classList.add('in'); };
  const els = [[$('ltHead'), L.head], [$('ltSub'), L.sub], [$('ltBody'), L.body], [$('ltEnd'), L.end]], all = [];
  for (const [e, t] of els) { const a = document.createElement('span'), b = document.createElement('i'); b.setAttribute('aria-hidden', 'true'); e.replaceChildren(a, b); e.setAttribute('aria-label', t); a.setAttribute('aria-hidden', 'true'); b.textContent = t; all.push([a, b, [...t]]); }
  if (calm) { for (const [a, b, t] of all) { a.textContent = t.join(''); b.textContent = ''; } showPhoto(); return; }
  let i = 0, n = 0, t0 = now; box.classList.add('typing');
  const step = () => { const [a, b, t] = all[i]; const want = typing.fast ? t.length : clamp(Math.floor((now - t0) / CONFIG.typeMs), 0, t.length); if (want !== n) { n = want; a.textContent = t.slice(0, n).join(''); b.textContent = t.slice(n).join(''); if (portrait()) { const r = a.getBoundingClientRect(), q = box.getBoundingClientRect(); if (r.bottom > q.bottom - 30 && !box.dataset.touch) box.scrollTop += r.bottom - q.bottom + 60; } } if (n >= t.length) { i++; n = 0; t0 = now + 260; if (i === 3) showPhoto(); if (i >= all.length) { if (portrait() && !box.dataset.touch) box.scrollTo({ top: box.scrollHeight, behavior: 'smooth' }); typing = null; box.classList.remove('typing'); return; } } requestAnimationFrame(step); };
  typing = { fast: false }; step();
}
function letterOut() { $('letter').classList.remove('on'); $('btnLetter').textContent = 'Lời cảm ơn'; }
$('letter').addEventListener('click', e => { if (e.target.closest('.card')) return; if (typing) typing.fast = true; }); for (const e of ['wheel', 'touchstart']) $('letter').addEventListener(e, () => $('letter').dataset.touch = 1, { passive: true });
$('btnLetter').onclick = () => { if (playing || viewing || gift) return; const on = $('letter').classList.contains('on') && view.z < .1; if (on) { letterOut(); goto('center', 900); } else { resetView(700); letterIn(); goto('letter', 900); } };

/* ---------- Chùm ba ảnh xòe: trỏ vào thì bay chéo lên và phát sáng, bấm thì mở như mở quà ---------- */
const fan = $('fan'); let fanT = 0;
(CONFIG.letter?.fan || []).forEach((f, i) => {
  const b = document.createElement('button'), im = new Image(), c = document.createElement('span'); b.type = 'button'; b.className = 'card c' + i; b.setAttribute('aria-label', 'Mở ảnh: ' + f.name);
  im.onerror = () => { b.remove(); fan.hidden = !fan.children.length; }; im.src = f.thumb || f.src; im.alt = ''; im.draggable = false; c.textContent = f.name;   // không có ảnh thì bỏ thẻ
  b.append(im, c); b.onclick = e => { if (e.pointerType === 'touch' && !fan.classList.contains('open')) { ting([79, 83, 86], .035, .09); return fan.classList.add('open'); } openGift(b, f); }; fan.append(b);
});
fan.hidden = !fan.children.length;
const fanIn = () => { mouse.still = [mouse.x, mouse.y]; [...fan.children].forEach((b, i) => setTimeout(() => b.classList.add('in'), 400 + [1, 0, 2].indexOf(i) * 220)); };
// chỉ bung khi người xem thật sự đưa chuột tới, không bung vì chuột đang nằm sẵn ở đó
const mouse = { x: 0, y: 0, still: null }; addEventListener('pointermove', e => { mouse.x = e.clientX; mouse.y = e.clientY; if (mouse.still && Math.hypot(e.clientX - mouse.still[0], e.clientY - mouse.still[1]) > 4) mouse.still = null; }, true);
const fanOpen = e => { if (e.pointerType !== 'mouse' || mouse.still || !e.target.closest('.card')) return; clearTimeout(fanT); if (!fan.classList.contains('open')) { ting([79, 83, 86], .035, .09); fan.classList.add('open'); } };
fan.addEventListener('pointerover', fanOpen); fan.addEventListener('pointermove', fanOpen); fan.addEventListener('pointerenter', () => clearTimeout(fanT));
addEventListener('pointerdown', e => { if (e.pointerType === 'touch' && !gift && !e.target.closest('#fan')) fan.classList.remove('open'); }, true);
fan.addEventListener('pointerleave', e => { if (e.pointerType === 'touch') return; clearTimeout(fanT); fanT = setTimeout(() => fan.classList.remove('open'), 220); });
/* khung hiển thị ảnh khi mở: ảnh dài thì rộng vừa mắt đọc và cuộn được */
function lookRect(im) {
  const r = im.naturalWidth / im.naturalHeight, top = Math.max(18, H * .035), mh = H - top - 84, mw = W * .94; let w = Math.min(mw, mh * r); if (r < .75) w = Math.min(mw, Math.max(w, 640));
  return { w, h: w / r, top, view: Math.min(mh, w / r) };
}
async function openGift(b, f) {
  if (gift || playing || viewing) return; gift = { b }; fan.classList.add('open');
  const q = b.querySelector('img').getBoundingClientRect(); let im; try { im = await loadImg(f.src); await im.decode(); } catch (e) { gift = null; return toast('Chưa mở được ảnh này.'); }
  const L = lookRect(im), ph = { img: im, thumb: im, w: im.naturalWidth, h: im.naturalHeight }, s = Math.min(W, H) * (portrait() ? .62 : .46), k0 = q.width;
  Object.assign(gift, { L, q, im }); document.body.classList.add('viewing', 'gift'); vyaw = 0; hover = null; ting([67, 74], .05, .1);
  const A = active = { ph, no: [2, 0, 4][[...fan.children].indexOf(b)] ?? 0, x: q.left + k0 / 2, y: q.top + k0 / 2, w: k0, h: k0, rot: 0, edge: 0, lift: 0, fold: 1, sx: 1, sy: 1, capW: 0 };
  // gói quà bay ra giữa, lắc nhẹ
  tween(dim, { a: .66 }, 500); await tween(A, { x: W / 2, y: H * .46, w: s, h: s }, 650, E.io);
  for (const r of [.07, -.07, .05, 0]) await tween(A, { rot: r, sx: 1 + Math.abs(r) * .5, sy: 1 - Math.abs(r) * .4 }, 95, E.sine);
  await tween(A, { sx: 1.07, sy: .93 }, 110, E.sine); burst(A.x, A.y, 40, 1.4); ting([79, 83, 86, 91, 95], .07, .07); tween(A, { sx: 1, sy: 1 }, 260, E.back);
  // tháo nơ, bung bốn góc giấy rồi mở rộng thành ảnh đầy đủ
  await tween(A, { fold: 0 }, 1250, E.lin); burst(A.x, A.y, 46, 2);
  await tween(A, { w: L.w, h: L.h, y: L.top + L.h / 2, edge: 1, lift: 1 }, 620, E.io);
  const box = $('lookBox'), e = box.firstElementChild; e.src = f.src; e.alt = f.name; box.style.cssText = `width:${L.w}px;height:${L.view}px;top:${L.top}px`; box.scrollTop = 0; $('look').setAttribute('aria-label', f.name); $('look').hidden = false; try { await e.decode(); } catch (_) { } $('look').classList.add('on'); setTimeout(() => { if (gift) gift.open = true; }, 170); $('lookClose').focus({ preventScroll: true });
}
async function closeGift() {
  if (!gift || $('look').hidden || gift.closing) return; const g = gift; g.closing = true; g.open = false; const y = $('lookBox').scrollTop; $('look').classList.remove('on'); $('look').hidden = true; if (active) active.y -= y;
  tween(dim, { a: 0 }, 480); if (active) await tween(active, { x: g.q.left + g.q.width / 2, y: g.q.top + g.q.height / 2, w: g.q.width, h: g.q.width * g.L.h / g.L.w, lift: 0 }, 460, E.io);
  active = null; gift = null; idle = 0; document.body.classList.remove('viewing', 'gift'); g.b.focus({ preventScroll: true }); if (!g.b.matches(':hover')) fan.classList.remove('open'); if (!playing && queue.length) play();
}
$('lookClose').onclick = closeGift; $('look').onclick = e => { if (e.target === $('look')) closeGift(); };
if (CONFIG.badge?.src) { const f = $('badge'), [im, c] = f.children, b = document.createElement('b'); im.onerror = () => f.remove(); im.src = CONFIG.badge.src; im.alt = ''; b.textContent = CONFIG.badge.text; c.append(b, document.createElement('u')); for (let i = 0; i < 4; i++) f.append(document.createElement('s')); f.hidden = false; }

/* cảnh cuối: cây sang phải, lời cảm ơn bên trái */
const nutRuong = an => { for (const id of ['btnChest', 'btnLock']) if ($(id)) $(id).hidden = an || !CONFIG.ruong; };
async function finale() {
  const L = !!CONFIG.letter; await goto(L ? 'letter' : 'center', 1300);
  if (playing) return;                                   // bạn bè vừa gửi thêm ảnh trong lúc cây đang trượt sang phải
  if (L) letterIn(); else title(CONFIG.endTitle, CONFIG.endHint); $('btnLetter').hidden = !L; $('zoom').hidden = false; nutRuong(false);
  $('hint').textContent = hung.length ? (matchMedia('(pointer:coarse)').matches ? CONFIG.hintTouch : CONFIG.hintMouse) : CONFIG.emptyHint; $('hint').classList.add('on'); clearTimeout(finale.t); finale.t = setTimeout(() => $('hint').classList.remove('on'), 14000); document.body.classList.add('free'); $('btnUp').classList.toggle('call', !hung.length); idle = 0;
}

/* ---------- Kịch bản chính ---------- */
let skip = null;
async function play() {
  if (playing || !star.placed || gift) return; if (!queue.length) { if (!hung.length || !$('letter').classList.contains('on')) finale(); return; }
  playing = true; hover = null; if (viewing) await closeView();
  title(''); letterOut(); document.body.classList.remove('free'); nutRuong(true); $('hint').classList.remove('on'); $('zoom').hidden = $('btnLetter').hidden = true; $('btnUp').classList.remove('call'); $('btnReplay').hidden = true;
  ensureCap(hung.length + queue.length, true); if (view.z !== 0 || view.pitch !== -.1) resetView(800);
  // ảnh xếp thành tập bên trái cây
  await goto('beside', 900);
  const stack = () => queue.filter(p => p.in === 0).map((p, i) => { p.in = .001; return tween(p, { in: 1 }, 650, E.lin, Math.min(i, 12) * 90); });
  await Promise.all(stack()); await wait(450);
  // tách về hai phía
  await goto('apart', 1300); await wait(200);
  let lastFly = null;
  while (queue.length) {
    ensureCap(hung.length + flying.length + queue.length, true); stack(); skipBtn();
    if (hurry) { lastFly = quick(queue.shift()); await wait(110); } else lastFly = await show(queue[0]);
  }
  await lastFly.done; await wait(300); hurry = false; skipBtn(); ting([79, 83, 86, 91], .08, .11); $('btnReplay').hidden = false; for (const o of hung) o.sway = .12;
  playing = false; if (queue.length) return play(); turnTo(.35, 1600); finale();
}
const bigFit = ph => { const t = ph.ten || ph.loi, P = portrait(); return fit(ph, P ? W * .86 : W * .56, H * (P ? (t ? .56 : .66) : (t ? .64 : .8))); };
/* "Xem luôn": ảnh còn lại bay thẳng lên cây */
function quick(ph) { const o = makeOrnament(ph); Object.assign(o, { go: true, x0: pile.x, y0: pile.y, s0: cardSize() * .7, sx: 1, sy: 1 }); return { done: land(o) }; }
/* ảnh nào cũng diễn đúng moiAnh giây: chuyển động (hiện to, nhỏ lại, gấp quà) hơn 2 giây, còn lại là đứng yên để ngắm */
async function show(ph) {
  const all = clamp(+CONFIG.moiAnh || 5, .8, 20) * 1000, k = Math.min(1.3, all / 2800), hold = all - 1680 * k;
  const d = fit(ph, cardSize()), big = bigFit(ph); try { await ph.img.decode(); } catch (e) { }
  const o = makeOrnament(ph); queue.shift(); ph.in = 1;
  const A = active = { ph, no: o.no, x: pile.x + ph.tilt * 7, y: pile.y + ph.tilt2 * 12, w: d.w, h: d.h, rot: ph.tilt * .35, edge: 1, lift: 0, fold: 0, sx: 1, sy: 1, capW: Math.max(big.w, 240) };
  // vào giữa, từ từ to ra
  tween(dim, { a: .5 }, 480 * k);
  await tween(A, { x: W / 2, y: H / 2, w: big.w, h: big.h, rot: 0, lift: 1 }, 480 * k, E.sine);
  // đứng yên để mọi người xem (bấm vào ảnh để qua nhanh)
  await Promise.race([wait(hold), new Promise(r => skip = r)]); skip = null;
  // nhỏ lại kích thước ban đầu, cây xoay mặt có chỗ trống về phía người xem
  tween(dim, { a: .12 }, 330 * k); turnTo(o.slot.a + .35, 900 * k);
  await tween(A, { w: d.w, h: d.h, lift: .15 }, 330 * k, E.sine);
  // tự gói lại
  const q = cardSize() * .92; await tween(A, { w: q, h: q, edge: 0 }, 100 * k, E.sine);
  ting([74, 76], .03, .25); await tween(A, { fold: 1 }, 450 * k, E.lin);
  await tween(A, { sx: 1.14, sy: .84 }, 70 * k, E.sine); await tween(A, { sx: .02, sy: 1.12 }, 80 * k, E.in);
  // biến thành món đồ 3D
  Object.assign(o, { go: true, x0: A.x, y0: A.y, s0: q * 1.25 }); active = null; burst(A.x, A.y, 34, 1.3); ting([79, 86, 91], .06, .05); tween(dim, { a: 0 }, 500);
  await tween(o, { sx: 1, sy: 1 }, 170 * k, E.back);
  return { done: land(o) };          // không chờ bay xong, ảnh kế tiếp vào luôn
}
function land(o) {
  return tween(o, { k: 1 }, CONFIG.flyMs, E.io).then(() => {
    flying.splice(flying.indexOf(o), 1); o.g.position.copy(o.slot.pos); Object.assign(o, { a: o.slot.a, size: o.slot.size, sway: .38 }); hung.push(o);
    const [x, y] = spot(o); burst(x, y, 14, .7); ting([[67, 71, 74, 76, 79, 83, 86][o.no % 7] + 12], .07);
  });
}

/* ---------- Xem lại ảnh trên cây ---------- */
async function openView(o) {
  if (playing || viewing) return; hover = null; viewing = { o }; document.body.classList.add('viewing');
  const [x, y] = spot(o), b = bigFit(o.ph), s = pxSize(o); try { await o.ph.img.decode(); } catch (e) { }
  active = { ph: o.ph, no: o.no, x, y, w: s * .6, h: s * .6 * b.h / b.w, rot: .3, edge: 1, lift: 0, fold: 0, sx: 1, sy: 1, capW: Math.max(b.w * .94, 240) };
  tween(dim, { a: .62 }, 500); $('viewer').hidden = false; $('btnEdit').hidden = !!o.ph.sid || o.ph.id == null; $('btnRemove').hidden = o.ph.sid ? !CHUNG.canRemove(o.ph.sid) : o.ph.id == null; ting([79, 86], .05);
  await tween(active, { x: W / 2, y: H * .46, w: b.w * .94, h: b.h * .94, rot: 0, lift: 1 }, 600);
}
async function closeView(remove) {
  if (!viewing || viewing.closing) return; const { o } = viewing; viewing.closing = true;
  if (remove && o.ph.sid) try { rev++; await CHUNG.remove(o.ph.sid); rev++; } catch (e) { toast(CHUNG.say(e)); remove = false; }
  $('viewer').hidden = true; document.body.classList.remove('viewing');
  const [x, y] = spot(o), s = pxSize(o); tween(dim, { a: 0 }, 450);
  await tween(active, remove ? { y: H * 1.2, rot: .5, w: active.w * .4, h: active.h * .4 } : { x, y, w: s * .5, h: s * .5 * active.h / active.w, rot: .3, lift: 0 }, 480);
  active = null; viewing = null; idle = 0;
  if (remove) { takeDown(o); if (o.ph.id != null) try { await tx('readwrite', q => q.delete(o.ph.id)); } catch (e) { } } else { o.sway = .3; ting([86], .05); }
  if (!playing && queue.length) play();
}
$('btnClose').onclick = () => closeView(); $('btnRemove').onclick = () => closeView(true);
$('btnReplay').onclick = () => location.reload();
$('btnUp').onclick = () => $('file').click(); $('file').onchange = e => { addFiles([...e.target.files]); e.target.value = ''; };
addEventListener('dragover', e => e.preventDefault()); addEventListener('drop', e => { e.preventDefault(); addFiles(e.dataTransfer.files); });
const skipBtn = () => { $('btnSkip').hidden = !(playing && !hurry && queue.length > 1); };
$('btnSkip').onclick = () => { hurry = true; skipBtn(); if (skip) skip(); };

/* ---------- Chuột và ngón tay ---------- */
const nearStar = (x, y) => !star.placed && Math.hypot(x - star.x, y - star.y) < Math.max(star.r * 1.5, 44);
function hitOrn(x, y) { let b = null, bd = 1; for (const o of hung) { if (seen(o) < .05) continue; const [ox, oy] = spot(o), r = Math.max(pxSize(o) * .52, 16), d = Math.hypot(x - ox, y - oy) / r; if (d < bd) { bd = d; b = o; } } return b; }
const drag = { on: false, pts: new Map(), moved: 0, gap: 0, tap: 0 }; let off = [0, 0];
ov.addEventListener('pointerdown', e => {
  try { ov.setPointerCapture(e.pointerId); } catch (_) { }
  if (nearStar(e.clientX, e.clientY)) { star.drag = true; off = [star.x - e.clientX, star.y - e.clientY]; tween(star, { rot: 0 }, 250); return; }
  drag.pts.set(e.pointerId, [e.clientX, e.clientY]); if (drag.pts.size === 1) { drag.moved = 0; drag.t = e.timeStamp; } drag.on = true; drag.gap = 0; vyaw = 0;
});
ov.addEventListener('pointermove', e => {
  const x = e.clientX, y = e.clientY;
  if (star.drag) { ov.style.cursor = 'grabbing'; star.x = clamp(x + off[0], 0, W); star.y = clamp(y + off[1], 0, H); if (!calm) parts.push({ x: star.x + (Math.random() - .5) * star.r, y: star.y + star.r * .4, vx: (Math.random() - .5) * .04, vy: .03, t: 0, life: 700, r: 5, c: '#ffe08a' }); return; }
  const p = drag.pts.get(e.pointerId);
  if (!p) { Do.hover = e.pointerType === 'mouse' ? propAt(x, y) : null; hover = !Do.hover && canMove() && e.pointerType === 'mouse' ? hitOrn(x, y) : null; ov.style.cursor = nearStar(x, y) ? 'grab' : hover || Do.hover || skip || viewing ? 'pointer' : canMove() ? 'grab' : ''; return; }
  const dx = x - p[0], dy = y - p[1]; drag.moved += Math.hypot(dx, dy); p[0] = x; p[1] = y; if (!canMove()) return; if (drag.last === undefined) drag.last = e.timeStamp;
  if (drag.pts.size === 1) { if (drag.moved > 5) { hover = Do.hover = null; ov.style.cursor = 'grabbing'; turn(dx, dy, clamp(e.timeStamp - drag.last, 4, 200)); } }
  else { const [a, b] = [...drag.pts.values()], g = Math.hypot(a[0] - b[0], a[1] - b[1]); if (drag.gap) { zoomBy(Math.log(g / drag.gap) * .42, (a[0] + b[0]) / 2, (a[1] + b[1]) / 2); turn(dx / 2, dy / 2); vyaw = 0; } drag.gap = g; drag.moved = 99; }
  drag.last = e.timeStamp;
});
const up = e => {
  if (star.drag) { star.drag = false; ov.style.cursor = ''; const [tx, ty] = tip(); if (Math.hypot(star.x - tx, star.y - ty) < Math.max(star.r * 1.8, 62)) placeStar(); return; }
  if (!drag.pts.delete(e.pointerId)) return; drag.gap = 0; if (drag.pts.size) return; drag.on = false; ov.style.cursor = ''; if (e.timeStamp - drag.last > 90) vyaw = 0; drag.last = undefined;
  if (e.type === 'pointercancel' || drag.moved > 7) return; vyaw = 0;
  if (viewing) return closeView(); if (skip) return skip(); if (!canMove()) return;
  const d = propAt(e.clientX, e.clientY); if (d === 'noel') { Do.hello(); ho.t = 2900; return ting([72, 76, 79, 84], .07, .13); } if (d) { Do.hover = null; return Vault.open(d); }
  const o = hitOrn(e.clientX, e.clientY); if (o) return openView(o);
  if (e.timeStamp - drag.tap < 330) { zoomBy(zt > .75 ? -zt : .38, e.clientX, e.clientY); drag.tap = 0; } else drag.tap = e.timeStamp;   // chạm hai lần để phóng to
};
ov.addEventListener('pointerup', up); ov.addEventListener('pointercancel', up); ov.addEventListener('pointerleave', () => { if (!drag.on) hover = Do.hover = null; });
ov.addEventListener('wheel', e => { e.preventDefault(); const d = e.deltaY * (e.deltaMode === 1 ? 33 : 1); zoomBy(clamp(-d, -140, 140) * (e.ctrlKey ? .006 : .00085), e.clientX, e.clientY); }, { passive: false });
$('btnIn').onclick = () => zoomBy(.2, view.sx, H * .5); $('btnOut').onclick = () => zoomBy(-.2, W / 2, H / 2); $('btnFit').onclick = () => { if (canMove()) resetView(700); };
addEventListener('keydown', e => {
  if (document.querySelector('dialog[open]')) return; if (e.key === 'Escape') return gift ? closeGift() : closeView(); if (e.target !== document.body && e.target !== ov) return;
  if (!star.placed) { if (e.key === 'Enter' || e.key === ' ') placeStar(); return; } if (!canMove()) return;
  const k = { ArrowLeft: [60, 0], ArrowRight: [-60, 0], ArrowUp: [0, 40], ArrowDown: [0, -40] }[e.key]; if (k) { e.preventDefault(); turn(...k); } if (e.key === '+' || e.key === '=') zoomBy(.12, view.sx, H / 2); if (e.key === '-') zoomBy(-.12, W / 2, H / 2);
});
async function placeStar() {
  if (star.placed) return; star.placed = true; star.lock = 0; startMusic(); title(''); $('btnUp').textContent = 'Tải ảnh lên';
  tween(star, { rot: 0 }, 300); await tween(star, { lock: 1 }, 380, E.sine);
  burst(...tip(), 60, 1.8); ting([79, 83, 86, 91, 95], .09, .08); tween(star, { glow: 1 }, 260, E.out).then(() => tween(star, { glow: .35 }, 1200));
  await tween(tree, { light: 1 }, 1800, E.sine); await ready; await wait(250); play();
}
addEventListener('resize', resize);

/* ---------- Bắt đầu ---------- */
let ready = Promise.resolve();
if (!T3.init(cv)) { $('title').classList.add('on'); $('title').children[0].textContent = 'Không mở được cây 3D'; $('title').children[1].textContent = 'Trình duyệt này đang tắt đồ họa WebGL. Hãy thử Chrome, Edge hoặc Safari bản mới.'; }
else {
  Do.build(); Village.build(); cap = CAPS[0]; slots = makeSlots(cap); resize(); requestAnimationFrame(frame); title(CONFIG.startTitle, CONFIG.startHint);
  if (window.RIENG) { for (const k of ['pointerup', 'click', 'keydown']) addEventListener(k, startMusic, true); setTimeout(placeStar, 900); }   // ngôi sao tự bay lên, nhạc bật từ lần chạm đầu tiên
  ready = (async () => {
    if (window.RIENG) return;   // trang riêng (thư mục qua-giang-sinh): không có phần ảnh
    if (CHUNG.on) queue = [...await loadShared(), ...queue]; else {
      const inFolder = await folderPhotos(); db = await openDB(); let saved = []; try { saved = await tx('readonly', s => s.getAll()) || []; } catch (e) { }
      const mine = []; for (const r of saved) try { mine.push(Object.assign(await toPhoto(URL.createObjectURL(r.blob), r.id), { ten: r.ten || '', loi: r.loi || '', mon: r.mon ?? -1 })); } catch (e) { }
      queue = [...inFolder, ...mine, ...queue];
    }
    if (!star.placed && queue.length) { ensureCap(queue.length); if (!star.drag) homeStar(); } countLabel();
  })();
}
