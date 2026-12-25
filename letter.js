/* Sau khi trái tim mở: ổ khóa nổ khói hồng thành hộp quà, lá thư bay ra, lời cám ơn viết tay,
   mở thư, lời mời, rồi tờ lịch nằm trong trái tim hoa hồng.
   Chữ và ngày chỉnh trong noi-dung.js, phần "thu". V là các đồ nghề của vault.js. */
window.Story = V => {
  const T = THREE, S = CONFIG.thu, box = V.box, { A, K, F } = V, root = $('story'), hit = $('sHit'), tip = $('sTip'), GOLD = Mon.kit.GOLD, { Kit, sph, extrude, tube, box: block, heartShape } = Mon.kit;
  const st = { on: false, step: '', seen: false }, G = { s: 0, open: 0, y: 0, shake: 0, spin: 0 }, N = { s: 0, x: 0, y: 0, z: 0, rx: 0, ry: 0, rz: 0, flap: 0, seal: 1, card: 0, dim: 1 }, I = { lock: 1, key: 0, flash: 0 }, view = { x: .5, y: .5, w: .9, h: .7 };
  let key, L, scene, gift = null, env = null, smoke = [], flash, onHit = null, hitObj = null, run = 0;
  const rng = s => () => (s = s * 16807 % 2147483647) / 2147483647;
  const tex = (w, h, f, srgb = true) => { const c = mk(w, h); f(c.getContext('2d'), w, h); const t = new T.CanvasTexture(c); if (srgb) t.colorSpace = T.SRGBColorSpace; t.anisotropy = 8; return t; };

  /* ---------- Hộp quà đỏ, nơ trái tim ---------- */
  function makeGift() {
    const g = new T.Group(), lid = new T.Group(), b = new Kit(), l = new Kit(), R = '#d3122c', P = '#ffd9e0';
    b.add('gloss', R, block(1.3, .95, 1.3, .05), [0, .475, 0]).add('satin', P, new T.BoxGeometry(1.315, .93, .24), [0, .475, 0]).add('satin', P, new T.BoxGeometry(.24, .93, 1.315), [0, .475, 0]);
    for (const [x, y] of [[-.42, .7], [.42, .28], [-.4, .24], [.42, .72]]) for (const s of [1, -1]) b.add('satin', '#ff9db0', extrude(heartShape(.17), .008, .006, 14), [x, y, s * .655]).add('satin', '#ff9db0', extrude(heartShape(.17), .008, .006, 14), [s * .655, y, x], [0, Math.PI / 2, 0]);
    l.add('gloss', '#e01a36', block(1.42, .24, 1.42, .05), [0, .12, 0]).add('satin', P, new T.BoxGeometry(1.435, .245, .24), [0, .12, 0]).add('satin', P, new T.BoxGeometry(.24, .245, 1.435), [0, .12, 0]);
    // nơ: hai cánh hình trái tim, nút thắt là trái tim đỏ
    for (const s of [1, -1]) { const h = heartShape(.92).getSpacedPoints(60).slice(0, 60).map(q => [q.x, q.y, 0]), m = new T.Matrix4().compose(new T.Vector3(s * .36, .55, 0), new T.Quaternion().setFromEuler(new T.Euler(0, 0, -s * 1.2)), new T.Vector3(1, 1, 1)); for (const z of [-.075, -.025, .025, .075]) l.add('satin', z % .05 ? P : '#ffc3cf', tube(h.map(q => { const v = new T.Vector3(q[0], q[1], z).applyMatrix4(m); return [v.x, v.y, v.z]; }), .036, 120, 8, true)); l.add('satin', P, block(.17, .62, .05, .02), [s * .3, .27, .5], [-1.25, 0, s * .5]); }
    l.add('gloss', '#e01a36', extrude(heartShape(.36), .12, .06, 20), [0, .47, .06]); g.add(Do.group(b)); lid.position.y = .93; lid.add(Do.group(l)); g.add(lid); return { g, lid };
  }

  /* ---------- Lá thư giấy nâu, niêm phong bằng sáp ---------- */
  function makeEnvelope({ paper = '#a06c3c', inner: lining = '#cda06a', wax: w1 = '#7a4a2e', wax2: w2 = '#9a6644' } = {}) {
    const W = 2.7, H = 1.82, w = W / 2, h = H / 2, g = new T.Group();
    const weave = (base, a) => (c, X, Y) => { c.fillStyle = base; c.fillRect(0, 0, X, Y); const R = rng(17); for (let y = 0; y < Y; y += 4) for (let x = (y / 4 % 2) * 3; x < X; x += 6) { const v = R(); c.fillStyle = v < .5 ? `rgba(60,28,8,${a * (.35 + v)})` : `rgba(255,226,184,${a * (v - .2)})`; c.fillRect(x, y, 4, 2); } const q = c.createLinearGradient(0, 0, X, Y); q.addColorStop(0, 'rgba(255,235,200,.16)'); q.addColorStop(.5, 'rgba(255,235,200,0)'); q.addColorStop(1, 'rgba(70,30,6,.22)'); c.fillStyle = q; c.fillRect(0, 0, X, Y); };
    const map = tex(1024, 690, weave(paper, .42)), inner = tex(512, 345, weave(lining, .24)), bump = tex(1024, 690, weave('#808080', .9), false), M = (m, o = {}) => new T.MeshStandardMaterial({ map: m, bumpMap: bump, bumpScale: 1.1, roughness: .88, envMapIntensity: .55, side: T.DoubleSide, ...o });
    const flat = (pts, m, z) => { const s = new T.Shape(); pts.forEach((p, i) => p.length === 2 ? s[i ? 'lineTo' : 'moveTo'](...p) : s.quadraticCurveTo(...p)); s.closePath(); const q = new T.ShapeGeometry(s, 16), u = q.attributes.uv, p = q.attributes.position; for (let i = 0; i < u.count; i++) u.setXY(i, p.getX(i) / W + .5, p.getY(i) / H + .5); const me = new T.Mesh(q, m); me.position.z = z; return me; };
    const dark = o => new T.MeshBasicMaterial({ color: '#2a1204', transparent: true, opacity: o, depthWrite: false });
    g.add(flat([[-w, -h], [w, -h], [w, h], [-w, h]], M(inner), -.03));
    const card = flat([[-w * .93, -h * .92], [w * .93, -h * .92], [w * .93, h * .9], [-w * .93, h * .9]], new T.MeshStandardMaterial({ color: '#fff7ec', roughness: .9, side: T.DoubleSide }), -.015); g.add(card);
    const pocket = [[-w, h], [-.12, .06], [0, -.02, .12, .06], [w, h], [w, -h], [-w, -h]]; g.add(flat(pocket, M(map), .012)); const fold = flat([[-w, -h], [-.05, -.08], [.05, -.08], [w, -h], [w - .03, -h], [0, -.13], [-w + .03, -h]], dark(.13), .015); g.add(fold);
    // nắp thư: gấp từ mép trên, hai bên vát rồi bo tròn ở giữa
    const flap = new T.Group(); flap.position.set(0, h, .03); const fp = [[-w, 0], [-w * .955, -.3], [-.3, -1.04], [0, -1.24, .3, -1.04], [w * .955, -.3], [w, 0]], shade = flat(fp.map(p => p.map((v, i) => i % 2 ? v * 1.028 - .012 : v * 1.004)), dark(.3), -.006); flap.add(shade); const face = flat(fp, M(map, { side: T.FrontSide }), 0), backs = flat(fp, M(inner, { side: T.BackSide }), -.002); for (const m of [face, backs]) { const u = m.geometry.attributes.uv, p = m.geometry.attributes.position; for (let i = 0; i < u.count; i++) u.setXY(i, p.getX(i) / W + .5, 1 + p.getY(i) / H); } flap.add(face, backs); g.add(flap);
    // con dấu sáp: mép chảy không đều, ở giữa dập trái tim và dây leo
    const sg = new T.Group(); sg.position.set(0, -1.0, .02); const R = rng(23), ph = [R() * 6, R() * 6, R() * 6], blob = (r, k) => { const s = new T.Shape(); for (let i = 0; i <= 72; i++) { const a = i / 72 * TAU, q = r * (1 + k * (.045 * Math.sin(a * 3 + ph[0]) + .035 * Math.sin(a * 5 + ph[1]) + .025 * Math.sin(a * 8 + ph[2]))); s[i ? 'lineTo' : 'moveTo'](Math.cos(a) * q, Math.sin(a) * q); } return s; };
    const wax = new T.MeshPhysicalMaterial({ color: w1, roughness: .36, metalness: .5, clearcoat: .55, clearcoatRoughness: .3, envMapIntensity: 1.15 }), wax2 = wax.clone(); wax2.color.set(w2); const add = (q, m, z = 0) => { const x = new T.Mesh(q, m); x.position.z = z; sg.add(x); };
    add(extrude(blob(.33, 1), .035, .045, 8), wax, .03); add(new T.TorusGeometry(.262, .026, 12, 60), wax2, .1); add(new T.CylinderGeometry(.25, .25, .02, 48).rotateX(Math.PI / 2), wax, .082); add(extrude(heartShape(.24), .012, .012, 18).translate(0, .012, 0), wax2, .1);
    for (const s of [1, -1]) for (const [x, y, r, a, k] of [[.13, .1, .07, 2.4, 5.4], [.15, -.05, .06, 1.2, 5], [.07, -.15, .06, .2, 4.6], [.05, .17, .045, 3, 4.8]]) { const p = []; for (let i = 0; i <= 18; i++) { const t = i / 18, b = a + t * k, q = r * (1 - t * .78); p.push([s * (x + Math.cos(b) * q), y + Math.sin(b) * q, .1]); } add(tube(p, .0085, 36, 6), wax2); }
    flap.add(sg); return { g, flap, seal: sg, card };
  }

  function init() {
    if (gift) return; ({ key, L, scene } = V); gift = makeGift(); env = makeEnvelope(); env.g.rotation.order = 'YXZ'; scene.add(gift.g, env.g);
    const puff = tex(128, 128, c => { const R = rng(7); for (let i = 0; i < 46; i++) { const a = R() * TAU, d = Math.sqrt(R()) * 38, r = 8 + R() * 13, x = 64 + Math.cos(a) * d, y = 64 + Math.sin(a) * d, v = 255 - Math.max(0, (y - 52) * 1.3) - R() * 18 | 0, q = c.createRadialGradient(x, y - r * .2, 0, x, y, r); q.addColorStop(0, `rgba(${v},${v},${v},.5)`); q.addColorStop(.7, `rgba(${v},${v},${v},.2)`); q.addColorStop(1, `rgba(${v},${v},${v},0)`); c.fillStyle = q; c.fillRect(0, 0, 128, 128); } });
    smoke = Array.from({ length: 96 }, (_, i) => { const m = new T.Sprite(new T.SpriteMaterial({ map: puff, color: ['#ff8fb4', '#ffb3cc', '#ff6f9f', '#ffd3e0'][i % 4], transparent: true, depthWrite: false, opacity: 0 })); m.visible = false; m.renderOrder = 6; scene.add(m); return { m, t: 9e9 }; });
    flash = new T.Sprite(new T.SpriteMaterial({ map: st.flashTex = tex(128, 128, c => { const q = c.createRadialGradient(64, 64, 0, 64, 64, 64); q.addColorStop(0, '#fff'); q.addColorStop(.25, 'rgba(255,226,236,.9)'); q.addColorStop(1, 'rgba(255,130,170,0)'); c.fillStyle = q; c.fillRect(0, 0, 128, 128); }), blending: T.AdditiveBlending, transparent: true, depthWrite: false, depthTest: false, opacity: 0 })); flash.renderOrder = 7; scene.add(flash);
  }
  function thump(pow) {
    if (sound && ac) try { const t = ac.currentTime, n = ac.sampleRate * .9 | 0, b = ac.createBuffer(1, n, ac.sampleRate), d = b.getChannelData(0); for (let i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / n, 2.6); const s = ac.createBufferSource(), f = ac.createBiquadFilter(), v = ac.createGain(); s.buffer = b; f.type = 'lowpass'; f.frequency.setValueAtTime(900, t); f.frequency.exponentialRampToValueAtTime(90, t + .8); v.gain.value = .55 * pow; s.connect(f).connect(v).connect(ac.destination); s.start(t); } catch (e) { }
  }
  function blink(p) { I.flash = 1; tween(I, { flash: 0 }, 620, E.out); flash.position.copy(p).setZ(p.z + .6); }
  function boom(p, n = 96, pow = 1) {
    blink(p); smoke.slice(0, n).forEach((o, i) => { const a = Math.random() * TAU, b = Math.random() * Math.PI, s = (.7 + Math.random() * 3.4) * pow; o.p = p.clone(); o.v = new T.Vector3(Math.cos(a) * Math.sin(b) * s, Math.cos(b) * s * .9 + .25, Math.sin(a) * Math.sin(b) * s * .6); o.t = -Math.random() * 90; o.l = 1500 + Math.random() * 1500; o.s = (.26 + Math.random() * .46) * pow; o.r = Math.random() * 6; o.w = Math.random() * .8 - .4; });
    thump(pow);
  }

  /* ---------- Mỗi khung hình ---------- */
  function step(dt) {
    const w = now / 1000; L.g.scale.multiplyScalar(Math.max(.001, I.lock)); L.g.visible = I.lock > .02;
    gift.g.visible = G.s > .01; gift.g.scale.setScalar(Math.max(.001, G.s)); gift.g.position.set(0, G.y + Math.sin(w * 1.9) * .03 - .3, 0); gift.g.rotation.set(0, -.5 + Math.sin(w * .8) * .12 + G.spin, G.shake); gift.lid.position.set(G.open * .9, .93 + Math.sin(G.open * Math.PI * .8) * 1.5, -G.open * .5); gift.lid.rotation.set(-G.open * 1.6, 0, -G.open * 2.6); gift.lid.scale.setScalar(Math.max(.001, 1 - Math.max(0, G.open - .6) * 2.5)); if (!G.open) gift.lid.rotation.z = Math.max(0, Math.sin(w * 2.2) - .9) * Math.sin(w * 40) * .25;
    env.g.visible = N.s > .01; env.g.scale.setScalar(Math.max(.001, N.s)); env.g.position.set(N.x, N.y + Math.sin(w * 1.4) * .035, N.z); env.g.rotation.set(N.rx + Math.sin(w * 1.1) * .03, N.ry + Math.sin(w * .8) * .09 * (1 - Math.min(1, N.flap * 2)), N.rz + Math.sin(w * .9) * .015);
    env.flap.rotation.x = -N.flap * Math.PI * 1.035; env.flap.position.z = mix(.03, -.034, clamp(N.flap * 2 - 1, 0, 1)); env.seal.scale.setScalar(Math.max(.001, N.seal)); env.card.position.y = N.card * 1.25; env.card.position.z = -.015;
    for (const o of smoke) { if (o.t > (o.l || 0)) { o.m.visible = false; continue; } o.t += dt; if (o.t < 0) continue; const k = o.t / o.l, s = dt / 1000; o.v.multiplyScalar(Math.exp(-s * 2.1)); o.v.y += s * .16; o.p.addScaledVector(o.v, s); o.m.visible = true; o.m.position.copy(o.p); o.m.scale.setScalar(o.s * (.5 + 2.1 * (1 - Math.pow(1 - k, 2.4)))); o.m.material.rotation = o.r + k * o.w; o.m.material.opacity = Math.min(1, k * 14) * Math.pow(1 - k, 1.35) * .95; }
    flash.visible = I.flash > .01; flash.material.opacity = I.flash; flash.scale.setScalar(1.5 + (1 - I.flash) * 6);
    // vùng bấm bám theo món đang nổi
    if (hitObj) { const [x, y] = V.px(hitObj.position.clone().setY(hitObj.position.y + (hitObj === gift.g ? .55 : 0))), r = V.ppu() * (hitObj === gift.g ? 1.9 : 2.9), h = V.ppu() * (hitObj === gift.g ? 1.9 : 2); hit.style.cssText = `left:${x - r / 2}px;top:${y - h / 2}px;width:${r}px;height:${h}px`; }
    if (st.step === 'heart' || st.fade > 0) { st.fade -= dt; rose.step(dt); } if (end.on) end.step(dt);
    if (st.step === 'ask') growYes(dt);
  }
  const rect = () => ({ x: (view.x - view.w / 2) * box.clientWidth, y: (view.y - view.h / 2) * box.clientHeight, w: view.w * box.clientWidth, h: view.h * box.clientHeight });
  const P = () => box.clientWidth < box.clientHeight, look = (o, ms) => tween(view, o, ms, E.io);
  const ask = (t, obj, label, f) => { tip.textContent = t; tip.classList.toggle('on', !!t); hitObj = obj; hit.hidden = !obj; if (obj) { hit.setAttribute('aria-label', label); onHit = f; } };
  hit.onclick = () => { const f = onHit; f && f(); };
  const show = id => { for (const s of ['tale', 'note', 'ask', 'cal']) { const e = $(s); if (s === id) { e.hidden = false; requestAnimationFrame(() => requestAnimationFrame(() => e.classList.add('on'))); } else if (!e.hidden) { e.classList.remove('on'); setTimeout(() => { if (!e.classList.contains('on')) e.hidden = true; }, 600); } } };
  const alive = r => r === run && st.on;

  /* ---------- 1. Ổ khóa nổ thành hộp quà ---------- */
  async function start(fromLock) {
    init(); const r = ++run; st.on = true; root.hidden = false; box.classList.add('story'); Object.assign(G, { s: 0, open: 0, y: 0, shake: 0, spin: 0 }); Object.assign(N, { s: 0, x: 0, y: 0, z: 0, rx: 0, ry: 0, rz: 0, flap: 0, seal: 1, card: 0 }); Object.assign(view, { x: .5, y: .5, w: .92, h: .74 }); show(''); ask('', null); st.step = 'gift';
    if (fromLock) {
      I.lock = 1; K.float = 0; tween(A, { yaw: 0 }, 800); tween(K, { s: 0 }, 520, E.in).then(() => key.g.visible = false); await wait(650); if (!alive(r)) return;   // chìa tan vào trong ổ
      // trái tim đập nhanh dần, phồng lên, rung rồi nổ
      for (let i = 0; i < 9; i++) { const k = i / 8, up = 1.05 + k * .17, ms = mix(190, 60, k); ting([48 + i], .07); V.click(150 + i * 14, .16, .09); tween(A, { glow: 1 + k * .5, shake: (i % 2 ? 1 : -1) * k * .07 }, ms); await tween(I, { lock: up }, ms, E.out); await tween(I, { lock: 1 + k * .09 }, ms * .9, E.sine); if (!alive(r)) return; }
      tween(A, { shake: 0 }, 60); await tween(I, { lock: .82 }, 110, E.in); await tween(I, { lock: 1.36 }, 90, E.out); I.lock = 0; A.glow = 1; boom(new T.Vector3(0, .4, 1)); V.rain(new T.Vector3(0, .5, 1), 40, 1.4); tween(F, { cy: .42, h: 2.9, w: 2.9 }, 500); await wait(170);
    } else { I.lock = 0; key.g.visible = false; Object.assign(F, { cy: .42, h: 2.9, w: 2.9 }); boom(new T.Vector3(0, .4, .8), 30, .8); }
    ting([72, 76, 79, 84, 88], .07, .09); G.spin = -2.4; tween(G, { spin: 0 }, 1200, E.out); await tween(G, { s: 1 }, 900, E.back); if (!alive(r)) return; ask(S.bamQua, gift.g, S.bamQua, openGift); hit.focus({ preventScroll: true });
  }

  /* ---------- 2. Mở hộp quà, lá thư bay ra, lời cám ơn chạy bên cạnh ---------- */
  async function openGift() {
    const r = run; ask('', null); for (const a of [.06, -.06, .05, -.03, 0]) await tween(G, { shake: a }, 70, E.sine); if (!alive(r)) return;
    ting([79, 83, 86, 91], .07, .08); tween(G, { open: 1 }, 1100, E.out); boom(new T.Vector3(0, 1, .4), 22, .7); V.rain(new T.Vector3(0, .9, .3), 18, .9); await wait(180); Object.assign(N, { s: .15, y: .3, z: .1, ry: -1.6, rx: -.4 }); tween(N, { s: .8, ry: 0, rx: 0 }, 1100, E.out); await tween(N, { y: 1.15, z: .9 }, 800, E.out); if (!alive(r)) return;
    tween(G, { s: 0, y: -1.2 }, 650, E.in); const p = P(); tween(F, { cy: 0, h: 2.3, w: 3.05 }, 1200); look(p ? { x: .5, y: .2, w: .86, h: .27 } : { x: .245, y: .5, w: .4, h: .6 }, 1200); tween(N, { x: 0, z: 0, s: 1, rz: p ? 0 : -.07 }, 1200); await tween(N, { y: 0 }, 1200, E.io); if (!alive(r)) return; tale();
  }
  let typed = null;
  function tale() {
    rose.warm(); st.step = 'tale'; show('tale'); const e = $('taleText'), end = $('taleEnd'), t = [...S.camOn], a = document.createElement('span'), b = document.createElement('i'), r = run; let n = 0; const t0 = now + 500; e.replaceChildren(a, b); e.setAttribute('aria-label', S.camOn); b.textContent = S.camOn; end.classList.remove('on'); V.put(end, S.bamThu); let fast = false, touched = false; const sc = $('tale'); sc.onwheel = sc.ontouchmove = () => touched = true; sc.onclick = () => fast = true; ask('', env.g, 'Lá thư', () => fast = true);
    const cur = document.createElement('u'); cur.textContent = '\u200b';
    const go = () => { if (!alive(r) || st.step !== 'tale') return; const k = fast ? t.length : clamp(Math.floor((now - t0) / (S.tocDo || 42)), 0, t.length); if (k !== n) { n = k; V.put(a, t.slice(0, n).join('')); b.textContent = t.slice(n).join(''); if (!touched) { const q = a.getBoundingClientRect().bottom - sc.getBoundingClientRect().bottom + 70; if (q > 0) sc.scrollTop += q; } } if (n < t.length) return requestAnimationFrame(go); end.classList.add('on'); if (!touched) sc.scrollTo({ top: sc.scrollHeight, behavior: 'smooth' }); ting([84, 88, 91], .05, .1); ask('', env.g, S.bamThu.replace(/❤/g, ''), openLetter); }; go();
  }

  /* ---------- 3. Mở niêm phong ---------- */
  const dial = V.makeDial($('dial2'));
  async function openLetter() {
    const r = run; ask('', null); show(''); st.step = 'letter'; tween(F, { cy: .35, h: 3.1, w: 3.2 }, 900); look({ x: .5, y: .5, w: .92, h: .8 }, 900); await tween(N, { rz: 0, x: 0, y: -.25 }, 900); if (!alive(r)) return;
    // con dấu bật ra, nắp thư lật lên, tấm thiệp trượt lên
    for (const s of [1.12, .96, 1.1]) await tween(N, { seal: s }, 80, E.sine); V.click(900, .2, .07); tween(N, { seal: 0 }, 260, E.in); boom(V.at3(env.seal), 10, .35); V.rain(V.at3(env.seal), 8, .5); await wait(180); await tween(N, { flap: 1 }, 900, E.io); if (!alive(r)) return; ting([76, 79, 83], .05, .1); await tween(N, { card: 1 }, 900, E.out); if (!alive(r)) return;
    V.put($('noteAsk'), S.cauHoi); V.put($('noteHint'), S.goiY); V.hints($('noteHints'), S.goiYThem, st.miss || 0); $('noteMsg').textContent = ''; show('note'); tween(N, { y: -2.6, s: .8 }, 900, E.in); st.step = 'note'; dial[0].el.focus({ preventScroll: true });
  }
  $('noteGo').onclick = async () => {
    if (st.step !== 'note' || V.busy()) return; if (!V.right(S.ngay, dial)) { $('noteMsg').textContent = S.saiNgay; V.hints($('noteHints'), S.goiYThem, st.miss = (st.miss || 0) + 1); const n = $('note'); n.classList.remove('no'); void n.offsetWidth; n.classList.add('no'); V.click(300, .1, .08); return; } st.miss = 0;
    ting([72, 76, 79, 84, 88, 91], .07, .1); V.rain(new T.Vector3(0, .3, .5), 40, 1.3); invite();
  };

  /* ---------- 4. Lời mời: "có" lớn dần thật chậm, "không" chạy trốn ---------- */
  const yes = $('yes'), no = $('no'); let grow = 1, at = null;
  function invite() { st.step = 'ask'; N.s = 0; V.put($('askText'), S.loiMoi); V.put(yes, S.co); V.put(no, S.khong); grow = 1; at = null; no.style.cssText = ''; yes.style.scale = 1; show('ask'); setTimeout(() => yes.focus({ preventScroll: true }), 50); }
  function growYes(dt) { grow = Math.min(P() ? 1.28 : 2, grow * Math.exp(dt / 1000 * .0045)); yes.style.scale = grow.toFixed(4); }
  function flee(x, y) {
    const W = box.clientWidth, H = box.clientHeight, w = no.offsetWidth, h = no.offsetHeight, q = $('askText').getBoundingClientRect(), Y = yes.getBoundingClientRect(); if (!at) { const o = no.getBoundingClientRect(); at = [o.left, o.top]; no.style.cssText = `position:fixed;left:0;top:0;margin:0;transition:none;transform:translate(${at[0]}px,${at[1]}px)`; void no.offsetWidth; no.style.transition = ''; }
    let best = null, bs = -1; for (let i = 0; i < 40; i++) { const a = 14 + Math.random() * (W - w - 28), b = 14 + Math.random() * (H - h - 28), over = (r, m) => a < r.right + m && a + w > r.left - m && b < r.bottom + m && b + h > r.top - m; if (over(Y, 18) || over(q, 6) || (a < 80 && b < 80)) continue; const d = Math.hypot(a + w / 2 - x, b + h / 2 - y), k = Math.min(d, 420) - Math.hypot(a - at[0], b - at[1]) * .12; if (d > 170 && k > bs) { bs = k; best = [a, b]; } }
    if (!best) best = [x < W / 2 ? W - w - 16 : 16, y < H / 2 ? H - h - 16 : 90]; at = best; no.style.transform = `translate(${at[0]}px,${at[1]}px) rotate(${(Math.random() - .5) * 16}deg)`; V.click(1500, .03, .03);
  }
  root.addEventListener('pointermove', e => { if (st.step !== 'ask' || e.pointerType === 'touch') return; const r = no.getBoundingClientRect(), dx = Math.max(r.left - e.clientX, 0, e.clientX - r.right), dy = Math.max(r.top - e.clientY, 0, e.clientY - r.bottom); if (Math.hypot(dx, dy) < 62) flee(e.clientX, e.clientY); });
  no.tabIndex = -1; no.onpointerdown = e => { e.preventDefault(); flee(e.clientX, e.clientY); }; no.onclick = e => { e.preventDefault(); flee(e.clientX || 0, e.clientY || 0); }; no.onfocus = () => { no.blur(); };
  yes.onclick = () => { if (st.step !== 'ask') return; ting([72, 76, 79, 84, 88, 91, 96], .08, .09); V.rain(new T.Vector3(0, .2, .5), 46, 1.5); calendar(); };

  /* ---------- 5. Lịch hẹn trong trái tim hoa hồng ---------- */
  const today = () => { const d = new Date(); return new Date(d.getFullYear(), d.getMonth(), d.getDate()); }, two = n => String(n).padStart(2, '0'), DOW = ['Chủ Nhật', 'Thứ Hai', 'Thứ Ba', 'Thứ Tư', 'Thứ Năm', 'Thứ Sáu', 'Thứ Bảy'];
  const feast = d => { const a = `${two(d.getDate())}/${two(d.getMonth() + 1)}`; return S.ngayLe[`${a}/${d.getFullYear()}`] || S.ngayLe[a] || ''; };
  let months = [], page = 0, picked = null;
  function calendar() {
    st.fade = 0;     const d = today(); months = [0, 1, 2].map(i => new Date(d.getFullYear(), d.getMonth() + i, 1)); if (![...Array(32)].some((_, i) => { const q = new Date(d.getFullYear(), d.getMonth(), d.getDate() + i); return q.getMonth() === d.getMonth(); })) months.shift(); page = 0; picked = null; st.step = 'heart'; V.put($('calHead'), S.lichMo); draw(0); pickInfo(); show('cal'); rose.start(); setTimeout(() => $('calNext').focus({ preventScroll: true }), 60);
  }
  function sheet(m) {
    const p = document.createElement('div'), h = document.createElement('h3'), y = document.createElement('small'), g = document.createElement('div'), d0 = today(); p.className = 'sheet'; p.append(rose.art(m.getMonth())); h.textContent = 'Tháng ' + (m.getMonth() + 1); y.textContent = m.getFullYear(); g.className = 'days';
    for (const t of ['CN', 'T2', 'T3', 'T4', 'T5', 'T6', 'T7']) { const s = document.createElement('b'); s.textContent = t; g.append(s); } for (let i = 0; i < m.getDay(); i++) g.append(document.createElement('span'));
    for (let i = 1; ; i++) { const d = new Date(m.getFullYear(), m.getMonth(), i); if (d.getMonth() !== m.getMonth()) break; const b = document.createElement('button'), f = feast(d); b.type = 'button'; b.innerHTML = `<svg viewBox="0 0 24 22" aria-hidden="true"><path d="M12 21C5 15 1 11 1 6.500A5.500 5.500 0 0 1 12 4.500 5.500 5.500 0 0 1 23 6.500C23 11 19 15 12 21Z"/></svg><span>${i}</span>`; b.disabled = d < d0; if (f) { b.classList.add('le'); b.title = f; } b.setAttribute('aria-label', `${DOW[d.getDay()]} ${i} tháng ${m.getMonth() + 1}${f ? ', ' + f : ''}`); if (picked && +picked === +d) b.classList.add('chon'); b.onclick = () => { picked = d; for (const q of g.querySelectorAll('.chon')) q.classList.remove('chon'); b.classList.add('chon'); ting([84, 91], .05, .06); pickInfo(); }; g.append(b); }
    p.append(h, y, g); return p;
  }
  function draw(dir) {
    const w = $('pages'), old = w.lastElementChild, n = sheet(months[page]); if (old && dir) { if (dir > 0) { w.insertBefore(n, old); old.inert = true; old.classList.add('up'); setTimeout(() => old.remove(), 650); } else { n.classList.add('down'); w.append(n); requestAnimationFrame(() => requestAnimationFrame(() => n.classList.remove('down'))); old.inert = true; setTimeout(() => old.remove(), 650); } V.click(3200, .05, .09); } else w.replaceChildren(n);
    $('calPrev').disabled = !page; $('calNext').disabled = page === months.length - 1;
  }
  $('calPrev').onclick = () => { if (page) { page--; draw(-1); } }; $('calNext').onclick = () => { if (page < months.length - 1) { page++; draw(1); } };
  const say = d => `${DOW[d.getDay()]}, ngày ${d.getDate()} tháng ${d.getMonth() + 1} năm ${d.getFullYear()}`;
  const low = d => say(d).replace(/^Thứ/, 'thứ');
  function pickInfo() { const f = picked && feast(picked); $('calInfo').textContent = picked ? say(picked) + (f ? ` (${f})` : '') : 'Trái tim mờ là ngày có dịp đặc biệt'; $('calOk').disabled = !picked; }
  /* chốt ngày: tờ lịch được gói lại và ông già Noel tới chở đi (finale.js) */
  const seal = () => { if (!picked) return; ting([72, 76, 79, 84, 88, 91, 96], .08, .1); rose.burst(); const w = $('wall').getBoundingClientRect(); st.step = 'end'; st.fade = 700; Object.assign(view, { x: .5, y: .5, w: 1, h: 1 }); show(''); end.start(picked, rose.art(picked.getMonth()), w); };
  $('calOk').onclick = seal; $('again').onclick = () => { end.stop(); I.lock = 0; const p = picked; calendar(); if (p) { const k = months.findIndex(m => m.getMonth() === p.getMonth()); picked = p; page = Math.max(0, k); draw(0); pickInfo(); } };
  $('replay').onclick = () => { end.stop(); st.step = 'end'; const h = box.clientHeight * .37; end.start(picked, rose.art(picked.getMonth()), { left: box.clientWidth / 2 - h * .36, top: box.clientHeight * .28, width: h * .72, height: h }); };
  $('send').onclick = async () => {
    const t = S.tinNhan.replace('{ngay}', low(picked)); if (navigator.share && matchMedia('(pointer:coarse)').matches) try { return await navigator.share({ text: t }); } catch (e) { if (e.name === 'AbortError') return; }
    try { await navigator.clipboard.writeText(t); $('sendMsg').textContent = 'Đã chép tin nhắn. Bạn dán vào Zalo hay Messenger để gửi nhé.'; } catch (e) { $('sendMsg').textContent = 'Chép tin nhắn này để gửi nhé: ' + t; }
  };
  const end = window.Finale(V, { makeGift, makeEnvelope, flashTex: () => st.flashTex, flash: blink, say: d => low(d), tip: t => { tip.textContent = t; tip.classList.toggle('on', !!t); }, done() { V.put($('doneText'), S.hen.replace('{ngay}', low(picked))); $('sendMsg').textContent = ''; $('send').textContent = S.nutGui; const e = $('end'); e.hidden = false; requestAnimationFrame(() => requestAnimationFrame(() => e.classList.add('on'))); $('send').focus({ preventScroll: true }); } });
  V.boomSound = thump;

  /* đổi cỡ cửa sổ hoặc xoay điện thoại */
  addEventListener('resize', () => { if (!st.on) return; if (st.step === 'tale') Object.assign(view, P() ? { x: .5, y: .2, w: .86, h: .27 } : { x: .245, y: .5, w: .4, h: .6 }); if (st.step === 'heart') rose.size(); if (st.step === 'ask') { at = null; no.style.cssText = ''; } });
  const rose = RoseHeart($('rose'), () => $('wall').getBoundingClientRect());
  return { start, step, rect, dial, get on() { return st.on; }, get flat() { return st.step === 'heart'; }, get live() { return end.live; }, stop() { run++; end.stop(); st.fade = 0; st.on = false; st.step = ''; root.hidden = true; box.classList.remove('story'); hitObj = null; hit.hidden = true; for (const s of ['tale', 'note', 'ask', 'cal']) { $(s).hidden = true; $(s).classList.remove('on'); } if (gift) { gift.g.visible = env.g.visible = flash.visible = false; for (const o of smoke) { o.t = 9e9; o.m.visible = false; } } I.lock = 1; }, test: { end, N, G, I, st, dial, pick: () => picked, flee: () => at } };
};
