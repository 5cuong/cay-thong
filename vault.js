/* Rương báu và ổ khóa trái tim. Câu hỏi, ngày đúng và lời nhắn chỉnh trong noi-dung.js.
   Đúng ngày: rương mở, lấy được một chìa rồi đóng lại. Tra chìa vào ổ: đúng thì mở, sai thì chìa gãy và rương đổi câu hỏi. Mở xong thì chuyện tiếp ở letter.js. */
window.Vault = (() => {
  const T = THREE, R = CONFIG.ruong, O = CONFIG.oKhoa, box = $('vault'), cvs = $('vCv'), hud = $('keys'), FOV = 26, TAN = Math.tan(FOV * Math.PI / 360);
  const me = { shown: false, opened: false, keys: 0 }; let q = 0, lq = 0, miss = 0, mode = 'chest', busy = false, ready = false, R3 = null, scene, cam, C, L, key, hearts = [], raf = 0, prev = 0, stage = { x: 0, y: 0, w: 1, h: 1 }, W2 = 1, H2 = 1, still = false, tale = null;
  const F = { cy: .85, h: 2.5, w: 2.6 }, A = { open: 0, lock: 0, shake: 0, yaw: 0, glow: 0, warp: 1 }, K = { on: false, float: 0, turn: 0, s: 1, x: 0, y: 1.86 }, ke = { k: 0, run: 0, done: null, all: null };
  const stepE = t => t * t * (3 - 2 * t);

  /* ---------- Cảnh riêng: rương, ổ khóa, chìa ---------- */
  function init() {
    if (R3) return true;
    try { R3 = new T.WebGLRenderer({ canvas: cvs, antialias: true, alpha: true, powerPreference: 'high-performance' }); } catch (e) { return false; }
    R3.toneMapping = T.ACESFilmicToneMapping; R3.toneMappingExposure = 1.12; scene = new T.Scene(); cam = new T.PerspectiveCamera(FOV, 1, .1, 60);
    const es = new T.Scene(), b = (c, i, p, s) => { const m = new T.Mesh(new T.BoxGeometry(...s), new T.MeshBasicMaterial({ color: new T.Color(c).multiplyScalar(i) })); m.position.set(...p); es.add(m); };
    es.add(new T.Mesh(new T.SphereGeometry(20), new T.MeshBasicMaterial({ color: '#3a2f55', side: T.BackSide }))); b('#fff4e0', 9, [-6, 7, 8], [5, 3, .2]); b('#ffd9a0', 6, [9, 2, 5], [.2, 7, 3]); b('#ffe9c8', 5, [-10, 0, 2], [.2, 6, 2]); b('#c9d6ff', 3, [0, 12, 0], [12, .2, 12]); b('#ff9fb0', 2, [0, -9, 4], [12, .2, 8]); b('#ffffff', 7, [3, 5, 9], [1, 1, .2]);
    const pm = new T.PMREMGenerator(R3); scene.environment = pm.fromScene(es, .02).texture; scene.environmentIntensity = .75; pm.dispose();
    scene.add(new T.HemisphereLight('#c9ccff', '#5a3a44', .7)); const d = new T.DirectionalLight('#fff0d8', 2.1); d.position.set(-3, 5, 6); scene.add(d); const e = new T.DirectionalLight('#ffb27a', 1.2); e.position.set(5, 3, -4); scene.add(e);
    C = Do.chest(); L = Do.lock(); key = Do.key(); scene.add(C.g, L.g, key.g); key.g.rotation.order = 'YXZ'; key.g.visible = false; hearts.geo = Do.heartGeo(.5); hearts.mat = ['#e0142e', '#ff6f8f', '#ffd166'].map(c => new T.MeshStandardMaterial({ color: c, roughness: .3, metalness: .1, emissive: c, emissiveIntensity: .25 }));
    return true;
  }
  function size() {
    if (!R3) return; W2 = box.clientWidth; H2 = box.clientHeight; fit(); if (ke.done || !$('ke').hidden) seat(); R3.setPixelRatio(Math.min(devicePixelRatio || 1, 2)); R3.setSize(W2, H2, false); cam.aspect = W2 / H2;
  }
  function fit() { if (tale?.on) return stage = tale.rect(); const r = $('vStage').getBoundingClientRect(); stage = { x: r.left, y: r.top, w: r.width, h: Math.max(60, r.height) }; if (ke.k && !tall()) { stage.x += r.width * .02 * ke.k; stage.w *= 1 - .54 * ke.k; } }
  const tall = () => W2 < H2;
  const ppu = () => Math.min(stage.h / F.h, stage.w / F.w);
  /* đặt máy quay sao cho vật nằm gọn giữa khoảng trống của màn hình */
  function aim() { if (tale?.on || ke.k !== ke.was) { ke.was = ke.k; fit(); } const u = ppu(), D = H2 / (2 * TAN) / u; cam.position.set(0, F.cy + D * .13, D * .99); cam.lookAt(0, F.cy, 0); cam.setViewOffset(W2, H2, W2 / 2 - (stage.x + stage.w / 2), H2 / 2 - (stage.y + stage.h / 2), W2, H2); cam.updateMatrixWorld(); }
  const v0 = new T.Vector3(), v1 = new T.Vector3();
  const at = (x, y, z) => { v0.set(x / W2 * 2 - 1, 1 - y / H2 * 2, .5).unproject(cam).sub(cam.position).normalize(); return cam.position.clone().addScaledVector(v0, (z - cam.position.z) / v0.z); };
  const px = p => { v1.copy(p).project(cam); return [(v1.x + 1) / 2 * W2, (1 - v1.y) / 2 * H2]; };
  function rain(p, n, pow = 1) { for (let i = 0; i < n; i++) { const m = new T.Mesh(hearts.geo, hearts.mat[i % 3]); m.position.copy(p); const a = Math.random() * TAU, s = (.8 + Math.random() * 1.7) * pow; m.userData = { v: new T.Vector3(Math.cos(a) * s, .8 + Math.random() * 2.3 * pow, Math.sin(a) * s * .5 + .4), r: Math.random() * 5 - 2.5, t: 0, l: 1700 + Math.random() * 1300, s: .12 + Math.random() * .22 }; scene.add(m); hearts.push(m); } }
  function loop(ts) {
    raf = requestAnimationFrame(loop); const dt = Math.min(50, ts - (prev || ts)); prev = ts; for (const d of drums) d.step(dt); if (!R3) return; if (tale.on) for (const d of tale.dial) d.step(dt);
    const w = now / 1000; C.g.visible = mode === 'chest'; L.g.visible = mode === 'lock'; aim();
    if (mode === 'chest') { C.open(A.open); C.g.rotation.y = -.42 + Math.sin(w * .7) * .07 + A.shake * .5; C.g.rotation.z = A.shake; C.g.position.y = Math.abs(A.shake) * .5; }
    else { L.open(A.lock); L.g.rotation.y = A.yaw + Math.sin(w * .8) * .09 * (busy ? .2 : 1); L.g.rotation.z = A.shake; L.g.position.y = -.05; const b = 1 + Math.pow(Math.max(0, Math.sin(w * 3.4)), 6) * .018; L.g.scale.setScalar(b); L.red.emissiveIntensity = .05 + A.glow * .55 + (b - 1) * 4; }
    if (tale.on) tale.step(dt);
    if (K.float) { key.g.position.set(K.x, K.y + Math.sin(w * 2) * .05, .1); key.g.rotation.set(0, w * 1.25, .12); }
    key.g.scale.setScalar(Math.max(.001, K.s));
    for (let i = hearts.length - 1; i >= 0; i--) { const m = hearts[i], u = m.userData, s = dt / 1000; u.t += dt; if (u.t > u.l) { scene.remove(m); hearts.splice(i, 1); continue; } u.v.y -= 2.4 * s; u.v.multiplyScalar(1 - .5 * s); m.position.addScaledVector(u.v, s); m.rotation.set(.2, u.t / 1000 * u.r, Math.sin(u.t / 300 + u.r) * .4); m.scale.setScalar(u.s * Math.min(1, u.t / 120) * Math.min(1, (u.l - u.t) / 500)); }
    if (!tale.flat || hearts.length || !still) { R3.render(scene, cam); still = tale.flat && !hearts.length; } if (!tale.flat) still = false;   // tới phần lịch thì chỉ còn trái tim hoa hồng cần vẽ
  }

  /* ---------- Ổ xoay số ---------- */
  function click(f = 1800, g = .05, d = .03) { if (!sound || !ac) return; try { const t = ac.currentTime, n = Math.floor(ac.sampleRate * d), b = ac.createBuffer(1, n, ac.sampleRate), a = b.getChannelData(0); for (let i = 0; i < n; i++) a[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / n, 3); const s = ac.createBufferSource(), v = ac.createGain(), l = ac.createBiquadFilter(); s.buffer = b; l.type = 'bandpass'; l.frequency.value = f; l.Q.value = 1.2; v.gain.value = g * 4; s.connect(l).connect(v).connect(ac.destination); s.start(t); } catch (e) { } }
  class Drum {
    constructor(el, name, vals, i) {
      this.el = el; this.vals = vals; this.p = i; this.to = i; this.v = 0; this.last = i; this.n = vals.length; el.tabIndex = 0; el.setAttribute('role', 'spinbutton'); el.setAttribute('aria-label', name); el.setAttribute('aria-valuemin', +vals[0]); el.setAttribute('aria-valuemax', +vals[this.n - 1]);
      const cap = document.createElement('small'), w = document.createElement('div'); cap.textContent = name; w.className = 'win'; const roll = this.roll = document.createElement('div'); roll.className = 'roll'; this.cells = Array.from({ length: 9 }, () => { const s = document.createElement('span'); roll.append(s); return s; }); w.append(roll); el.append(w, cap); this.win = w; this.show();
      w.onpointerdown = e => { if (busy) return; try { w.setPointerCapture(e.pointerId); } catch (_) { } this.g = { y: e.clientY, p: this.p, m: 0, t: e.timeStamp, v: 0, id: e.pointerId }; el.focus({ preventScroll: true }); };
      w.onpointermove = e => { const g = this.g; if (!g || g.id !== e.pointerId) return; const dy = e.clientY - g.y, dt = Math.max(1, e.timeStamp - g.t); g.m = Math.max(g.m, Math.abs(e.clientY - (g.y0 ??= g.y))); g.v = mix(g.v, -dy / this.h() / dt, .5); this.p -= dy / this.h(); this.to = this.p; g.y = e.clientY; g.t = e.timeStamp; };
      const up = e => { const g = this.g; if (!g || g.id !== e.pointerId) return; this.g = null; if (g.m < 5) { const r = w.getBoundingClientRect(), k = Math.round((e.clientY - r.top - r.height / 2) / this.h()); this.to = Math.round(this.p) + clamp(k, -1, 1); return; } const v = e.timeStamp - g.t > 80 ? 0 : g.v; this.to = Math.round(this.p + clamp(v * 190, -9, 9)); };
      w.onpointerup = up; w.onpointercancel = up;
      w.addEventListener('wheel', e => { e.preventDefault(); if (busy) return; const d = e.deltaY * (e.deltaMode === 1 ? 33 : 1); this.acc = (this.acc || 0) + d; if (Math.abs(this.acc) > 34) { this.to = Math.round(this.to) + Math.sign(this.acc); this.acc = 0; } }, { passive: false });
      el.onkeydown = e => { const k = { ArrowUp: 1, ArrowDown: -1, PageUp: 5, PageDown: -5 }[e.key]; if (busy) return; if (k) { e.preventDefault(); this.to = Math.round(this.to) + k; } else if (/^\d$/.test(e.key)) { const t = performance.now(); this.typed = (t - (this.tt || 0) < 1200 ? this.typed : '') + e.key; this.tt = t; const i = this.vals.findIndex(v => +v === +this.typed); if (i >= 0) this.set(i); } };
    }
    vary(vals, i) { if (vals.join() === this.vals.join()) return; this.vals = vals; this.n = vals.length; this.p = this.to = this.last = i; this.v = 0; this.g = this.shown = null; this.el.setAttribute('aria-valuemin', +vals[0]); this.el.setAttribute('aria-valuemax', +vals[this.n - 1]); this.show(); }
    h() { return this.win.clientHeight / 2.75; }
    set(i) { const c = Math.round(this.to), d = ((i - c) % this.n + this.n) % this.n; this.to = c + (d > this.n / 2 ? d - this.n : d); }
    get value() { return +this.vals[((Math.round(this.to) % this.n) + this.n) % this.n]; }
    step(dt) { if (!this.g) { const d = this.to - this.p; if (d) this.p = Math.abs(d) < .002 ? this.to : this.p + d * (1 - Math.exp(-dt / 75)); } const r = Math.round(this.p); if (r !== this.last) { this.last = r; click(2300, .035, .022); } this.show(); }
    show() {
      if (this.p === this.shown && this.hh === this.win.clientHeight) return; this.shown = this.p; this.hh = this.win.clientHeight; const h = this.h(), a = 25 * Math.PI / 180, rad = h / 2 / Math.tan(a / 2), c = Math.round(this.p);
      this.cells.forEach((s, j) => { const i = c + j - 4, t = (i - this.p) * a, k = Math.cos(t); s.textContent = this.vals[(i % this.n + this.n) % this.n]; s.style.height = h + 'px'; s.style.marginTop = -h / 2 + 'px'; s.style.transform = `translateY(${Math.sin(t) * rad}px) scaleY(${Math.max(0, k)})`; s.style.visibility = k > .05 ? '' : 'hidden'; s.style.setProperty('--k', Math.max(0, k).toFixed(3)); });
      this.el.setAttribute('aria-valuenow', this.value);
    }
  }
  const pad = n => String(n).padStart(2, '0'), range = (a, b) => Array.from({ length: b - a + 1 }, (_, i) => pad(a + i)), y0 = CONFIG.namTu || 2020, y1 = CONFIG.namDen || 2030;
  const makeDial = el => [['Ngày', range(1, 31), 0], ['Tháng', range(1, 12), 0], ['Năm', range(y0, y1), Math.floor((y1 - y0) / 2)]].map((a, i) => { const d = document.createElement('div'); d.className = 'drum'; d.dataset.k = i; el.append(d); return new Drum(d, ...a); });
  const drums = makeDial($('dial')), right = (d, drums_ = drums) => { const drums = drums_; const [a, b, c] = String(d).split(/\D+/).map(Number); return drums[0].value === a && drums[1].value === b && drums[2].value === c; };

  /* ---------- Chữ và nút ---------- */
  const heart = '<svg class="hrt" viewBox="0 0 24 22" aria-hidden="true"><path d="M12 21C5 15 1 11 1 6.500A5.500 5.500 0 0 1 12 4.500 5.500 5.500 0 0 1 23 6.500C23 11 19 15 12 21Z"/></svg>';
  function put(el, t) { el.replaceChildren(); String(t || '').split(/❤️|❤|♥/).forEach((s, i) => { if (i) el.insertAdjacentHTML('beforeend', heart); el.append(s); }); }
  /* gợi ý: sai n lần thì hiện n dòng đầu, dòng mới nhất hiện dần */
  function hints(el, list, n) { const L = (list || []).slice(0, n); while (el.children.length > L.length) el.lastChild.remove(); L.forEach((t, i) => { let li = el.children[i]; if (li?.dataset.t === t) return; if (!li) el.append(li = document.createElement('li')); li.dataset.t = t; put(li, t); }); if (me.shown) requestAnimationFrame(size); }
  const years = Q => { const [a, b] = Q?.nam || [y0, y1]; drums[2].vary(range(a, b), Math.floor((b - a) / 2)); }, lockMiss = [];
  const say = (t, bad) => { $('vMsg').textContent = t || ''; $('vMsg').classList.toggle('bad', !!bad); };
  function btn(go, back) { for (const [id, b] of [['vGo', go], ['vBack', back]]) { $(id).hidden = !b; if (b) { $(id).textContent = b[0]; $(id).onclick = () => busy || b[1](); } } }
  function count(d) { me.keys += d; hud.hidden = !me.keys && !d; hud.querySelector('b').textContent = me.keys; hud.setAttribute('aria-label', `Bạn đang giữ ${me.keys} chìa khóa`); hud.classList.toggle('none', !me.keys); hud.classList.remove('pop'); void hud.offsetWidth; hud.classList.add('pop'); }
  const dial = on => { $('dial').hidden = !on; requestAnimationFrame(size); };
  const hudAt = () => { const r = hud.getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height * .4]; };
  function resetKey() { K.float = 0; K.s = 1; K.x = 0; K.y = 1.86; key.g.visible = false; key.top.position.set(0, 0, 0); key.top.rotation.set(0, 0, 0); key.low.position.set(0, 0, 0); key.low.rotation.set(0, 0, 0); key.g.rotation.set(0, 0, 0); }

  /* ---------- Rương: mỗi lần mở chỉ lấy được một chìa ---------- */
  const DONE = R.layXong || 'Hãy cầm chìa này đi tìm chiếc ổ khóa đặc biệt', NOKEY = O.chuaCoChia || 'Hãy đi tìm chiếc chìa khóa ❤';
  function toChest() {
    mode = 'chest'; ready = false; resetKey(); Object.assign(A, { open: 0, shake: 0 }); Object.assign(F, { cy: .74, h: 2.0, w: 2.5 }); const Q = R.cauHoi[q % R.cauHoi.length]; say(''); hints($('vHints'), [], 0);
    if (me.keys || me.opened) { put($('vHead'), me.opened ? 'Ổ khóa đặc biệt đã được mở rồi ❤' : DONE); put($('vAsk'), ''); dial(false); return btn(['Đóng', () => box.close()]); }   // đang giữ chìa thì rương không mở nữa
    put($('vHead'), R.tieuDe); put($('vAsk'), Q.hoi); hints($('vHints'), Q.goiY, miss); years(Q); dial(true); btn(['Mở rương', tryChest]);
  }
  async function tryChest() {
    if (!right(R.cauHoi[q % R.cauHoi.length].ngay)) {
      const Q = R.cauHoi[q % R.cauHoi.length], out = miss >= (Q.goiY || []).length && R.cauHoi.length > 1; busy = true; say(out ? '' : 'Chưa đúng ngày rồi, bạn thử lại nhé.', true); if (!out) hints($('vHints'), Q.goiY, ++miss);
      click(300, .12, .09); for (const r of [.05, -.05, .035, -.02, 0]) await tween(A, { shake: r }, 70, E.sine); busy = false; if (out && me.shown) { q++; miss = 0; toChest(); say(R.doiCau || 'Chưa đúng rồi, mình thử sang câu khác nhé.', true); } return;
    }
    busy = true; say(''); btn(); dial(false); hints($('vHints'), [], 0); put($('vAsk'), 'Đúng rồi!'); click(900, .12, .06); await tween(A, { shake: .025 }, 90); await tween(A, { shake: 0 }, 90); const Q = R.cauHoi[q % R.cauHoi.length], tale1 = Q.chuyen && room(Q); ting([67, 72, 76, 79, 84], .07, .12); if (!tale1) tween(F, { cy: 1.27, h: 3.2, w: 2.7 }, 900); await tween(A, { open: 1 }, 1300, E.back);
    rain(new T.Vector3(0, 1.1, 0), 14, .7); await rise(); if (tale1) { if (!me.shown || !await tell(Q)) return; } put($('vAsk'), 'Bấm vào chìa khóa để lấy'); btn(['Lấy chìa khóa', take]); ready = true; busy = false;
  }
  async function rise() { const { x, y } = K; resetKey(); Object.assign(K, { x, y }); key.g.visible = true; K.s = .05; key.g.position.set(0, .8, .1); tween(K, { s: .92 }, 650, E.back); tween(key.g.position, { x: K.x }, 700, E.io); await tween(key.g.position, { y: K.y }, 700, E.out); K.float = 1; }
  /* Câu chuyện của mỗi câu hỏi: rương dạt sang trái (màn hình đứng thì chìa dạt sang trái), chữ chạy từng chữ bên phải chìa khóa */
  function room(Q) {
    const e = $('ke'), S = [], cut = t => window.Intl?.Segmenter ? [...new Intl.Segmenter('vi').segment(t)].map(s => s.segment) : [...t], t = Q.chuyen.replace(/{ngay}/g, '\u0001' + Q.ngay + '\u0002'); let big = false; e.replaceChildren(); e.setAttribute('aria-label', t.replace(/[\u0001\u0002]/g, ''));
    t.split(/(\s+)/).forEach(w => { if (!w.trim()) return e.append(w && ' '); const o = document.createElement('span'); o.className = 'tu'; for (const c of cut(w.replace(/❤️|♥/g, '❤'))) { if (c === '\u0001') { big = true; continue; } if (c === '\u0002') { big = false; continue; } const s = document.createElement('span'); s.className = 'chu' + (big ? ' ngay' : ''); if (c === '❤') s.innerHTML = heart; else s.textContent = c; o.append(s); S.push(s); } e.append(o); });
    ke.S = S; ke.done = null; e.hidden = false; e.classList.remove('xong'); box.classList.add('ke'); 
    const k0 = ke.k, f0 = { ...F }; e.style.fontSize = ''; seat(); K.y = ke.y; ke.k = k0; Object.assign(F, f0); tween(ke, { k: 1 }, 1000, E.io); tween(F, ke.F, 1000, E.io); return true;
  }
  /* đo chỗ trống bên phải chìa rồi đặt đoạn chữ vào đó, dài quá thì thu cỡ chữ */
  function seat() {
    const e = $('ke'), k = ke.k, f = { ...F }, T = tall(), G = v => { ke.k = 1; Object.assign(F, v); K.y = v.ky; fit(); aim(); return px(new T3(K.x, v.ky, .1)); }, T3 = THREE.Vector3; e.style.fontSize = ''; K.x = T ? -.98 : 0; let g = T ? { cy: 1.6, h: 4.5, w: 2.75, ky: 2.7 } : { cy: 1.27, h: 3.2, w: 2.7, ky: 1.86 }, p, bot;
    if (T) { ke.k = 1; const s = $('vStage').getBoundingClientRect(), n = s.height / Math.min(s.height / g.h, s.width / g.w); g.cy = n / 2 - .22; g.ky = Math.min(3.3, (n - .22 + 2) / 2 + .1); }   // rương nằm sát đáy, chừa phần trên cho chữ
    const lay = () => { p = G(g); const u = ppu(), x = p[0] + u * (T ? .42 : 1.25); e.style.left = x + 'px'; e.style.width = Math.min(620, W2 - x - (T ? 14 : W2 * .05)) + 'px'; bot = T ? px(new T3(0, 2.0, -.5))[1] : stage.y + stage.h; };
    lay(); const top0 = $('vStage').getBoundingClientRect().top + (T ? 12 : 0); let n = parseFloat(getComputedStyle(e).fontSize); while (e.offsetHeight > bot - top0 && n > 13) e.style.fontSize = (n -= .5) + 'px';
    e.style.top = clamp(p[1] - e.offsetHeight * (T ? .5 : .38), top0, Math.max(top0, bot - e.offsetHeight)) + 'px'; const { ky, ...v } = g; ke.F = v; ke.y = ky; ke.k = k; Object.assign(F, k === 1 ? v : f); fit(); aim();
  }
  function tell() {
    const S = ke.S, r = ++ke.run, ms = R.tocDoChuyen || 46; put($('vAsk'), ''); $('vAsk').textContent = '\u00a0'; let i = 0, t = now + 250; ke.all = () => { t = -1e9; };
    return new Promise(res => { const go = () => { if (r !== ke.run || !me.shown) return res(false); while (i < S.length && now >= t) { const c = S[i++], s = c.textContent, end = c === c.parentNode.lastChild; c.classList.add('ra'); t += ms + (end && /[.!?]/.test(s) ? 420 : end && s === ',' ? 170 : !s || /\p{Extended_Pictographic}/u.test(s) ? 380 : 0); } if (i < S.length) return requestAnimationFrame(go); ke.all = null; ke.done = true; $('ke').classList.add('xong'); ting([84, 88], .04, .1); setTimeout(() => res(r === ke.run && me.shown), 350); }; go(); });
  }
  function hush() { ke.run++; ke.all = ke.done = null; const e = $('ke'); e.classList.add('tan'); setTimeout(() => { e.hidden = true; e.classList.remove('tan'); box.classList.remove('ke'); }, 420); }
  async function take() {
    if (!ready || busy) return; busy = true; ready = false; K.float = 0; btn(); if (hud.hidden) { hud.hidden = false; hud.classList.add('none'); hud.querySelector('b').textContent = 0; } ting([84, 88, 91], .06, .06);
    hush(); const p = at(...hudAt(), 1.2); tween(key.g.rotation, { y: key.g.rotation.y + 5, z: .3 }, 700); tween(K, { s: .22 }, 700, E.in); await tween(key.g.position, { x: p.x, y: p.y, z: p.z }, 700, E.io); key.g.visible = false; count(1); ting([91, 96], .05, .07);
    // lấy xong thì nắp rương sập lại
    await wait(200); tween(ke, { k: 0 }, 900, E.io); tween(F, { cy: .74, h: 2.0, w: 2.5 }, 900); await tween(A, { open: 0 }, 620, E.in); click(260, .2, .12); for (const r of [.03, -.02, 0]) await tween(A, { shake: r }, 60, E.sine);
    put($('vHead'), DONE); put($('vAsk'), ''); btn(['Đi tìm ổ khóa', () => box.close()]); busy = false;
  }

  /* ---------- Ổ khóa trái tim ---------- */
  function toLock() {
    mode = 'lock'; ready = false; resetKey(); Object.assign(A, { lock: me.opened ? 1 : 0, shake: 0, yaw: 0, glow: me.opened ? 1 : 0 }); Object.assign(F, { cy: .42, h: 2.75, w: 2.9 });
    if (me.opened) { btn(); dial(false); put($('vHead'), ''); put($('vAsk'), ''); say(''); return tale.start(false); } put($('vAsk'), ''); say(''); hints($('vHints'), [], 0); dial(!!me.keys);
    if (me.keys) { const i = lq % O.cauHoi.length, Q = O.cauHoi[i]; put($('vHead'), Q.hoi); hints($('vHints'), Q.goiY, lockMiss[i] || 0); years(Q); btn(['Tra chìa vào ổ', tryLock]); } else { put($('vHead'), NOKEY); btn(['Đóng', () => box.close()]); }
  }
  async function tryLock() {
    const Q = O.cauHoi[lq % O.cauHoi.length], ok = right(Q.ngay); busy = true; say(''); btn(); const p = at(...hudAt(), 1.6); count(-1); resetKey(); key.g.visible = true; K.s = .2; key.g.position.copy(p); key.g.rotation.set(0, -2, 0);
    // chìa bay tới trước ổ, quay mũi vào trong rồi cắm
    tween(A, { yaw: -.72 }, 900); tween(K, { s: .92 }, 800); const yaw = -.72, n = new T.Vector3(Math.sin(yaw), 0, Math.cos(yaw)), hole = new T.Vector3(0, -.025, .36).applyAxisAngle(new T.Vector3(0, 1, 0), yaw), on = d => hole.clone().addScaledVector(n, d);
    const a = on(1.25), b = on(.17); tween(key.g.rotation, { x: Math.PI / 2, y: yaw, z: 0 }, 900); await tween(key.g.position, { x: a.x, y: a.y, z: a.z }, 950, E.io); await wait(120); await tween(key.g.position, { x: b.x, y: b.y, z: b.z }, 520, E.in); click(1400, .1, .05); await wait(220);
    const turn = (r, ms, e) => Promise.all([tween(key.top.rotation, { y: r }, ms, e), tween(key.low.rotation, { y: r }, ms, e)]);
    if (ok) {
      await turn(-.5, 320, E.sine); click(1000, .1, .05); await turn(-1.57, 520, E.io); click(700, .16, .09); ting([72, 76, 79, 84, 88, 91], .08, .1); me.opened = true;
      tween(A, { glow: 1 }, 900); await tween(A, { lock: 1 }, 1000, E.back); rain(new T.Vector3(0, .4, .5), 46, 1.25); await wait(900); dial(false); hints($('vHints'), [], 0); put($('vHead'), ''); busy = false; tale.start(true); return;
    }
    // sai ngày: vòng khóa nhích lên rồi kẹt lại, chìa cố vặn rồi gãy
    await turn(-.45, 380, E.sine); tween(A, { lock: .26 }, 300, E.out); await turn(-.62, 260); for (const r of [-.7, -.6, -.74, -.62, -.8]) { A.shake = (Math.random() - .5) * .03; click(500, .05, .03); await turn(r, 75, E.sine); }
    A.shake = 0; click(2600, .3, .07); click(420, .22, .16); tween(A, { lock: 0 }, 200, E.in); const t = key.top; tween(t.rotation, { z: 1.5, x: -.9 }, 800); tween(t.position, { y: .35 }, 240, E.out).then(() => tween(t.position, { z: 3.6, y: .8 }, 720, E.in)); for (const r of [.05, -.04, .03, 0]) await tween(A, { shake: r }, 60, E.sine); await wait(560);
    const d = on(1); tween(key.low.position, { y: .55 }, 380).then(() => tween(key.low.position, { z: 3.4 }, 600, E.in)); await wait(1000); key.g.visible = false; tween(A, { yaw: 0 }, 600); q++; miss = 0; const li = lq++ % O.cauHoi.length; lockMiss[li] = (lockMiss[li] || 0) + 1; if (me.shown) hints($('vHints'), Q.goiY, lockMiss[li]);
    ting([60, 56], .07, .16); say('Chưa đúng ngày nên chìa gãy mất rồi. Rương báu vừa đổi câu hỏi mới, bạn quay lại lấy chìa khác nhé.', true); dial(false); btn(['Quay lại rương báu', toChest]); hud.hidden = true; busy = false;
  }

  /* ---------- Mở và đóng ---------- */
  me.open = async kind => {
    if (me.shown) return; if (!init()) return toast('Trình duyệt này không mở được rương 3D.'); me.shown = true; busy = false; startMusic(); box.showModal(); box.append(hud); kind === 'lock' ? toLock() : toChest(); size(); prev = 0; raf = requestAnimationFrame(loop); requestAnimationFrame(() => box.classList.add('on')); ting([74, 79], .05, .1); $('vHead').tabIndex = -1; $('vHead').focus({ preventScroll: true });
  };
  box.addEventListener('close', () => { me.shown = false; tale.stop(); resetKey(); ke.run++; ke.k = 0; ke.all = ke.done = null; $('ke').hidden = true; box.classList.remove('ke'); busy = false; box.classList.remove('on'); cancelAnimationFrame(raf); document.body.append(hud); hud.hidden = !me.keys; for (const h of hearts.splice(0)) scene.remove(h); idle = 0; });
  $('vClose').onclick = () => box.close(); hud.onclick = () => { if (!me.shown && me.keys) toast(DONE); };
  const st = $('vStage'), near = e => ready && !busy && (() => { const [x, y] = px(key.g.position.clone().setY(K.y + .09)); return Math.hypot(e.clientX - x, e.clientY - y) < Math.max(46, stage.h * .2); })();
  st.onpointermove = e => st.style.cursor = near(e) ? 'pointer' : ''; st.onclick = e => ke.all ? ke.all() : near(e) && take(); $('ke').onclick = () => ke.all?.(); $('btnChest').onclick = () => canMove() && me.open('chest'); $('btnLock').onclick = () => canMove() && me.open('lock'); addEventListener('resize', () => me.shown && size());
  tale = window.Story({ box, get scene() { return scene; }, A, K, F, get key() { return key; }, get L() { return L; }, put, hints, rain, click, px, ppu, right, makeDial, busy: () => busy, at3: o => o.getWorldPosition(new T.Vector3()) });
  Object.defineProperty(me, 'live', { get: () => tale.live });
  me.test = { tale,  A, K, drums, state: () => ({ q, lq, miss, mode, busy, ready }) };
  return me;
})();
