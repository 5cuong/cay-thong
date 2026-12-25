/* Đồ vật quanh gốc cây: hộp quà, xe trượt của ông già Noel, rương báu, ổ khóa trái tim, chìa khóa.
   Do.chest / Do.lock / Do.key dùng lại được trong màn hình mở rương (vault.js). */
window.Do = (() => {
  const T = THREE, TAU = Math.PI * 2, { Kit, sph, extrude, tube, box, heartShape, mats, GOLD } = Mon.kit;
  const calm = matchMedia('(prefers-reduced-motion:reduce)').matches, clamp = (v, a, b) => Math.max(a, Math.min(b, v)), mix = (a, b, t) => a + (b - a) * t, sm = t => { t = clamp(t, 0, 1); return t * t * (3 - 2 * t); };
  const rng = s => () => (s = s * 16807 % 2147483647) / 2147483647;
  const group = k => { const g = new T.Group(), m = mats(); for (const n in k.b) { const x = new T.Mesh(T.mergeGeometries(k.b[n]), m[n]); if (n === 'glass') x.renderOrder = 3; g.add(x); } return g; };
  const canvas = (w, h, f) => { const c = document.createElement('canvas'); c.width = w; c.height = h; f(c.getContext('2d'), w, h); const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; t.anisotropy = 8; return t; };
  let shadowT; const shadow = (w, d) => { shadowT ||= canvas(128, 128, g => { const r = g.createRadialGradient(64, 64, 6, 64, 64, 64); r.addColorStop(0, 'rgba(14,22,62,.72)'); r.addColorStop(.6, 'rgba(18,28,76,.38)'); r.addColorStop(1, 'rgba(18,28,76,0)'); g.fillStyle = r; g.fillRect(0, 0, 128, 128); }); const m = new T.Mesh(new T.PlaneGeometry(w, d), new T.MeshBasicMaterial({ map: shadowT, transparent: true, depthWrite: false })); m.rotation.x = -Math.PI / 2; m.position.y = .115; m.renderOrder = 1; return m; };

  /* ---------- Hộp quà ---------- */
  const WRAP = [['#c8202f', '#ffe3a8'], ['#12897b', '#fff1d6'], ['#e39a1c', '#c8202f'], ['#3559c7', '#ffdf96'], ['#d9527f', '#fff0f0'], ['#7746ba', '#ffe3a8'], ['#f3ecdc', '#c8202f'], ['#2f7d3b', '#ffd766']];
  /* thêm một hộp vào bộ khối k: x, y (đáy), z, rộng, cao, sâu, xoay, kiểu giấy */
  function gift(k, x, y, z, w, h, d, ry, c, style = 0, tilt = 0, roll = 0) {
    const [p, r] = WRAP[c % WRAP.length], q = new Kit(), dark = '#' + new T.Color(p).multiplyScalar(.62).getHexString(), light = '#' + new T.Color(p).lerp(new T.Color('#ffffff'), .5).getHexString();
    if (style === 3) { const R = w / 2; q.add('satin', p, new T.CylinderGeometry(R, R, h, 32), [0, h / 2, 0]).add('satin', r, new T.CylinderGeometry(R * 1.06, R * 1.06, h * .26, 32), [0, h * .9, 0]).add('satin', p, new T.BoxGeometry(R * 2.14, h * .265, w * .13), [0, h * .9, 0]).add('satin', p, new T.BoxGeometry(w * .13, h * .265, R * 2.14), [0, h * .9, 0]); d = w; }
    else {
      const n = style ? 10 : 1, g = new T.BoxGeometry(w, h * .8, d, n, n, n), lid = new T.BoxGeometry(w * 1.07, h * .22, d * 1.07, n, 2, n);
      const col = style === 1 ? (X, Y, Z) => Math.floor((X / w + .5 + Z / d + .5 + 4) * 5) % 2 ? p : light : style === 2 ? (X, Y, Z) => (Math.floor((X / w + .5) * n * .999) + Math.floor((Y / h + .5) * n * .999) + Math.floor((Z / d + .5) * n * .999)) % 3 === 0 ? r : p : p;
      q.add('satin', col, g, [0, h * .4, 0]).add('satin', style ? p : p, lid, [0, h * .89, 0]);
      const b = w * .15; q.add('satin', r, new T.BoxGeometry(w * 1.02, h * .8, b), [0, h * .402, 0]).add('satin', r, new T.BoxGeometry(b, h * .8, d * 1.02), [0, h * .402, 0]).add('satin', r, new T.BoxGeometry(w * 1.085, h * .225, b), [0, h * .892, 0]).add('satin', r, new T.BoxGeometry(b, h * .225, d * 1.085), [0, h * .892, 0]);
    }
    // nơ bốn cánh
    const s = Math.min(w, d) * 1.55, top = h * (style === 3 ? 1.04 : 1.02); for (let i = 0; i < 4; i++) { const a = i * TAU / 4 + .4; q.add('satin', r, new T.TorusGeometry(.1, .034, 8, 18), [Math.sin(a) * .11 * s, top + .05 * s, Math.cos(a) * .11 * s], [0, a - Math.PI / 2, .35], [1.25 * s, .8 * s, 1.5 * s]); } q.add('satin', dark === r ? p : r, sph(.055, 12, 8), [0, top + .05 * s, 0], [0, 0, 0], s);
    const m = new T.Matrix4().compose(new T.Vector3(x, y, z), new T.Quaternion().setFromEuler(new T.Euler(tilt, ry, roll, 'YXZ')), new T.Vector3(1, 1, 1)); for (const n in q.b) for (const g of q.b[n]) { g.applyMatrix4(m); (k.b[n] ||= []).push(g); } return k;
  }
  /* vòng quà quanh gốc cây, nhìn từ phía nào cũng có */
  function pile() {
    const k = new Kit(), R = rng(97), g = new T.Group(); let i = 0;
    for (let a = 0; a < TAU - .15; a += .36 + R() * .16, i++) {
      const r = 2.75 + R() * .55, w = .62 + R() * .4, h = .5 + R() * .42, d = .62 + R() * .36; gift(k, Math.sin(a) * r, .08, Math.cos(a) * r, w, h, d, a + (R() - .5) * 1.2, i * 3 + 1, i % 4);
      if (i % 2) { const r2 = r + .78 + R() * .2, b = a + .17, w2 = .4 + R() * .2; gift(k, Math.sin(b) * r2, .08, Math.cos(b) * r2, w2, w2 * (.7 + R() * .4), w2, b + R(), i * 5 + 2, (i + 2) % 4); }
      if (i % 4 === 2) gift(k, Math.sin(a) * r, .08 + h * 1.04, Math.cos(a) * r, w * .58, h * .55, d * .58, a + .6, i + 5, (i + 1) % 4);
    }
    g.add(group(k)); return g;
  }

  /* ---------- Ông già Noel và xe trượt đầy quà ---------- */
  const RED = '#c61d2c', FUR = '#fffaf0', SKIN = '#f3bd96';
  /* ống thuôn: đi theo đường cong, bán kính đổi dần. Dùng cho thân, cổ, chân, gạc, ria */
  function limb(pts, rad, seg = 30, n = 14, flat = 1) {
    const cv = new T.CatmullRomCurve3(pts.map(p => new T.Vector3(...p))), g = new T.TubeGeometry(cv, seg, 1, n), q = g.attributes.position, c = new T.Vector3(), v = new T.Vector3(), R = t => { const x = t * (rad.length - 1), k = Math.min(rad.length - 2, Math.floor(x)); return mix(rad[k], rad[k + 1], sm(x - k)); };
    for (let i = 0; i < q.count; i++) { const t = Math.floor(i / (n + 1)) / seg; cv.getPointAt(t, c); v.fromBufferAttribute(q, i).sub(c).multiplyScalar(R(t)); v.z *= flat; v.add(c); q.setXYZ(i, v.x, v.y, v.z); } g.computeVertexNormals(); return g;
  }
  /* khối tròn có rãnh sóng: râu, tóc, bao tải */
  function shag(w = 48, h = 36, f) { const g = new T.SphereGeometry(1, w, h), q = g.attributes.position; for (let i = 0; i < q.count; i++) { const p = f(q.getX(i), q.getY(i), q.getZ(i)); q.setXYZ(i, ...p); } g.computeVertexNormals(); return g; }
  const GLOVE = '#1d5a36', BOOT = '#17151b';
  /* bao quà phồng căng, miệng bao túm lại, quà thò ra ngoài */
  function sack(k, c, x, y, z, s, gifts) {
    k.add('matte', c, shag(44, 32, (a, b, d) => { const t = Math.atan2(d, a), f = 1 + .05 * Math.sin(t * 7 + b * 3) * (.4 + .6 * Math.max(0, b)) + .025 * Math.sin(t * 13); return [a * .62 * f, b * .6 - .08 * (1 - b * b) * Math.sin(t * 3) * .4, d * .56 * f]; }), [x, y, z], [0, 0, 0], s).add('matte', c, new T.TorusGeometry(.36, .1, 12, 40), [x, y + .5 * s, z], [Math.PI / 2, 0, 0], [s, s, s * 1.3]); for (let i = 0; i < 16; i++) { const a = i / 16 * TAU; k.add('matte', c, new T.CapsuleGeometry(.055, .14, 4, 8), [x + Math.cos(a) * .4 * s, y + .53 * s, z + Math.sin(a) * .4 * s], [Math.sin(a) * .7, 0, -Math.cos(a) * .7], s); }
    for (const [gx, gy, gz, w, ry, col, st, roll] of gifts) gift(k, x + gx * s, y + gy * s, z + gz * s, w * s, w * s * .9, w * s, ry, col, st, .1, roll);
  }
  /* người: ngồi trên xe, hoặc đứng (stand) thì có tay chân riêng để đi lại và đeo bao quà xanh */
  function person(stand) {
    const man = new T.Group(), b = new Kit(), BU = .56;
    b.add('matte', RED, shag(48, 34, (x, y, z) => { const f = 1 + .012 * Math.sin(Math.atan2(z, x) * 9 + y * 2); return [x * .57 * f, y * .56, z * .54 * f + Math.max(0, z) * .05 * (1 - y * y)]; }), [0, .4, 0]).add('matte', RED, new T.CylinderGeometry(.3, .5, .4, 34), [0, .72, 0]);
    b.add('fluff', FUR, limb([[0, .86, .33], [0, .68, .5], [0, .42, .6], [0, .16, .575], [0, -.04, .5]], [.07, .085, .085, .085, .08], 26, 12), [0, 0, 0]).add('fluff', FUR, new T.TorusGeometry(.26, .1, 14, 36), [0, .9, 0], [Math.PI / 2, 0, 0]);
    // thắt lưng da đen, khóa vàng to
    b.add('gloss', BOOT, new T.CylinderGeometry(.578, .572, .17, 52, 1), [0, .24, .02], [0, 0, 0], [1, 1, .99]); for (const [w, h, x, y] of [[.3, .05, 0, .11], [.3, .05, 0, -.11], [.05, .27, .125, 0], [.05, .27, -.125, 0]]) b.add('metal', GOLD, box(w, h, .055, .012), [x, .24 + y, .605]); b.add('metal', GOLD, box(.13, .032, .04, .01), [.03, .24, .62]);
    if (stand) b.add('fluff', FUR, new T.TorusGeometry(.5, .085, 14, 48), [0, -.04, 0], [Math.PI / 2, 0, 0], [1, .97, 1]);
    // cánh tay: ống áo phồng, cổ tay lông, găng xanh
    const sleeve = q => { q.add('matte', RED, limb([[0, -.08, 0], [0, .1, .02], [0, .34, .02], [0, .52, 0]], [.15, .19, .165, .135], 22, 18)).add('fluff', FUR, new T.TorusGeometry(.135, .072, 14, 28), [0, .54, 0], [Math.PI / 2, 0, 0]).add('matte', GLOVE, shag(26, 20, (x, y, z) => [x * .15, y * .175, z * .1]), [0, .74, 0]).add('matte', GLOVE, new T.CylinderGeometry(.09, .11, .12, 18), [0, .62, 0]).add('matte', GLOVE, limb([[-.09, .64, .02], [-.17, .71, .03], [-.19, .8, .03]], [.055, .058, .05], 12, 10)); return q; };
    let larm = null, feet = null; if (!stand) { const q = sleeve(new Kit()), m = new T.Matrix4().compose(new T.Vector3(-.42, .66, .1), new T.Quaternion().setFromEuler(new T.Euler(1.95, .5, .1)), new T.Vector3(1, 1, 1)); for (const n in q.b) for (const g of q.b[n]) { g.applyMatrix4(m); (b.b[n] ||= []).push(g); } gift(b, -.2, .3, .72, .3, .28, .28, .2, 3, 0); }
    else sack(b, '#1f6a35', -.34, .78, -.6, .95, [[-.12, .5, .05, .42, .4, 5, 0, .2], [.2, .46, -.1, .4, -.3, 0, 1, -.2], [.02, .62, -.22, .36, .8, 3, 2, .1], [.16, .5, .22, .32, .2, 7, 0, -.35]]);
    man.add(group(b));
    /* đầu: mặt hồng, râu tóc trắng dài có rãnh, mũ đỏ rủ một bên */
    const head = new T.Group(); head.position.set(0, .98, .03); man.add(head); const h = new Kit(), WH = '#ffffff';
    h.add('matte', SKIN, sph(.33, 34, 26), [0, .24, 0], [0, 0, 0], [1, 1.02, .97]).add('matte', '#eb8f7d', sph(.1, 20, 14), [-.17, .215, .245], [0, 0, 0], [1, .85, .62]).add('matte', '#eb8f7d', sph(.1, 20, 14), [.17, .215, .245], [0, 0, 0], [1, .85, .62]).add('matte', '#e88973', sph(.082, 22, 16), [0, .225, .355], [0, 0, 0], [1.05, .95, 1]);
    h.add('fluff', WH, shag(60, 44, (x, y, z) => { const a = Math.atan2(x, z), t = (1 - y) / 2, f = 1 + .055 * Math.sin(a * 13 + y * 5 + Math.sin(y * 7) * 1.3) * Math.sin(t * Math.PI) + .02 * Math.sin(a * 27 + y * 9), w = mix(.36, .16, Math.pow(t, 1.7)); return [x * w * f * 1.08 + Math.sin(y * 6) * .012, y * .36 - .1, z * mix(.22, .13, t) * f * (z < 0 ? .5 : 1) + .17 + t * .06]; }));
    h.add('fluff', WH, shag(44, 30, (x, y, z) => { const a = Math.atan2(x, -z), f = 1 + .05 * Math.sin(a * 11 + y * 6); return [x * .375 * f, y * .3 + .1, z * .33 * f - .06]; }));   // tóc
    for (const s of [-1, 1]) { h.add('fluff', WH, limb([[0, .165, .385], [s * .1, .15, .4], [s * .2, .115, .345], [s * .28, .15, .26], [s * .315, .2, .2]], [.05, .078, .066, .04, .012], 26, 14)).add('fluff', WH, limb([[s * .05, .392, .315], [s * .12, .42, .3], [s * .2, .385, .25]], [.024, .038, .012], 14, 10)).add('matte', SKIN, sph(.068), [s * .335, .23, .0], [0, 0, 0], [.55, 1, .8]); }
    h.add('gloss', '#8a1f2a', shag(20, 14, (x, y, z) => [x * .07, y * .032 - Math.abs(x) * -.012, z * .03]), [0, .085, .385]);
    h.add('fluff', FUR, new T.TorusGeometry(.315, .085, 16, 44), [0, .46, -.01], [Math.PI / 2 - .12, 0, 0]).add('matte', RED, limb([[0, .44, -.01], [.02, .66, -.03], [.1, .86, -.06], [.27, .93, -.08], [.4, .8, -.06], [.45, .62, -.03]], [.315, .27, .19, .12, .085, .06], 40, 26)).add('fluff', FUR, shag(24, 18, (x, y, z) => { const f = 1 + .06 * Math.sin(Math.atan2(z, x) * 7 + y * 8); return [x * .1 * f, y * .1 * f, z * .1 * f]; }), [.46, .54, -.02]);
    head.add(group(h)); const eyes = group(new Kit().eyes(0, 0, .112, .036)); eyes.position.set(0, .3, .3); head.add(eyes);
    const A = sleeve(new Kit()), arm = new T.Group(); arm.position.set(.44, .72, .06); man.add(arm); arm.add(group(A));
    if (stand) {
      larm = new T.Group(); larm.position.set(-.44, .72, .06); const a2 = group(A); a2.rotation.y = Math.PI; larm.add(a2); man.add(larm);
      feet = [-1, 1].map(q => { const g = new T.Group(), k = new Kit(); g.position.set(q * .22, .06, 0); k.add('matte', RED, limb([[0, .06, 0], [0, -.2, .01], [0, -.44, 0]], [.24, .235, .19], 16, 20)).add('fluff', FUR, new T.TorusGeometry(.17, .068, 12, 26), [0, -.45, 0], [Math.PI / 2, 0, 0]).add('gloss', BOOT, limb([[0, -.44, 0], [0, -.62, 0], [0, -.76, .02]], [.155, .15, .155], 14, 18)).add('gloss', BOOT, shag(26, 18, (x, y, z) => [x * .15, Math.max(-.6, y) * .125, z * .245]), [0, -.755, .09]); g.add(group(k)); man.add(g); return g; });
    }
    return { man, arm, larm, head, eyes, feet };
  }

  function santa(ride) {   // ride: xe để chạy, không có bóng và quà rơi dưới sàn
    const g = new T.Group(), sled = new T.Group(); g.add(sled); if (!ride) g.add(shadow(6.2, 4));
    // thân xe
    const side = new T.Shape(); side.moveTo(-1.45, .42); side.lineTo(.95, .42); side.bezierCurveTo(1.45, .42, 1.7, .75, 1.62, 1.12); side.bezierCurveTo(1.56, 1.36, 1.3, 1.36, 1.28, 1.16); side.bezierCurveTo(1.27, 1.0, 1.1, .92, .8, .92); side.bezierCurveTo(.2, .92, -.35, .98, -.75, 1.2); side.bezierCurveTo(-1.1, 1.4, -1.35, 1.62, -1.75, 1.6); side.bezierCurveTo(-1.62, 1.2, -1.62, .8, -1.45, .42);
    const k = new Kit(), edge = side.getSpacedPoints(90);
    for (const s of [-1, 1]) { k.add('gloss', '#a8121f', extrude(side, .05, .025, 24), [0, 0, s * .66]); k.add('metal', GOLD, tube(edge.map(q => [q.x, q.y, s * .705]), .042, 180, 10, true)); for (const [cx, cy, R0, a0, d] of [[1.44, 1.2, .3, -1.9, 1], [-1.62, 1.5, .24, -1, -1]]) { const p = []; for (let i = 0; i <= 40; i++) { const t = i / 40, q = a0 + d * t * 8.6, R1 = R0 * (1 - t * .82); p.push([cx + Math.cos(q) * R1, cy + Math.sin(q) * R1, s * .74]); } k.add('metal', GOLD, tube(p, .038, 90, 10)).add('metal', '#ffe2a0', sph(.06, 14, 10), [cx, cy, s * .75]); } k.add('metal', GOLD, tube([[-1.75, .1, s * .52], [-1.1, .07, s * .52], [.6, .07, s * .52], [1.5, .1, s * .52], [1.98, .36, s * .52], [2.02, .74, s * .52], [1.78, .86, s * .52], [1.68, .68, s * .52]], .042, 80, 10));
      for (const x of [-1.0, -.1, .8]) k.add('metal', GOLD, new T.CylinderGeometry(.03, .03, .36, 10), [x, .25, s * .56], [s * .12, 0, 0]);
      for (const [x, y, r] of [[-.95, .8, .13], [.35, .67, .1], [-.3, .72, .1]]) for (let i = 0; i < 6; i++) { const a = i * Math.PI / 3; k.add('metal', GOLD, new T.CapsuleGeometry(.012, r * 1.5, 3, 8), [x, y, s * .73], [0, 0, a]); } }
    k.add('satin', '#7c0f1c', new T.BoxGeometry(2.7, .08, 1.3), [-.15, .46, 0]).add('gloss', '#a8121f', box(.1, 1.1, 1.36, .03), [-1.56, 1.02, 0], [0, 0, .13]).add('gloss', '#a8121f', box(.08, .62, 1.36, .03), [1.42, .8, 0], [0, 0, -.18]).add('matte', '#5a2f1c', box(.62, .3, 1.24, .05), [.38, .72, 0]);
    k.add('gloss', '#b8172a', new T.CylinderGeometry(.17, .17, 1.4, 30), [1.36, 1.2, 0], [Math.PI / 2, 0, 0]);   // thành trước cuộn tròn
    sack(k, '#7b5230', -.92, 1.02, 0, 1.18, [[-.34, .42, .28, .44, .3, 0, 1, .3], [.32, .4, .3, .42, -.4, 7, 0, -.3], [0, .5, .34, .4, .9, 5, 2, 0], [-.3, .5, -.26, .46, .1, 3, 0, .25], [.26, .5, -.24, .44, .5, 2, 3, -.2], [0, .78, .04, .5, .2, 7, 0, .1], [-.36, .84, .06, .36, .7, 4, 1, .4], [.3, .82, .1, .36, -.2, 5, 0, -.35], [.02, 1.14, .02, .36, .5, 0, 2, 0]]);
    // quà chất đầy, tràn cả ra ngoài
    const L = [[-.34, .5, -.4, .46, .46, .44, .1, 0, 2], [-.3, .5, .4, .46, .42, .46, .3, 7, 0], [-.22, .92, .42, .34, .32, .34, -.5, 4, 0], [-.3, .94, -.3, .4, .36, .4, .2, 2, 1]];
    for (const [x, y, z, w, h, d, ry, c, st] of L) gift(k, x, y, z, w, h, d, ry, c, st, (ry % .3) * .5, (x + 1) * .12);
    for (const [x, z, a] of [[-1.45, .5, .35], [-.12, -.42, -.3]]) { const pts = []; for (let i = 0; i <= 6; i++) pts.push([x, 1 + i * .13, z]); for (let i = 1; i <= 8; i++) { const q = Math.PI - i / 8 * Math.PI; pts.push([x + (.13 + Math.cos(q) * .13) * Math.cos(a), 1.78 + Math.sin(q) * .14, z + (.13 + Math.cos(q) * .13) * Math.sin(a)]); } const f = tube(pts, .045, 90, 10).toNonIndexed(); let i = -1; k.add('gloss', () => { i++; const q = Math.floor(i / 2); return ((Math.floor(q / 10) / 90 * 8 + (q % 10) / 10) % 1) < .5 ? '#c8202f' : FUR; }, f); }
    // tuyết đọng trên thành xe
    for (const s of [-1, 1]) k.add('fluff', '#eef3ff', tube([[-1.55, 1.58, s * .69], [-1.1, 1.4, s * .69], [-.75, 1.21, s * .69]], .045, 20, 8));
    sled.add(group(k)); for (const [n, x, y, z, ry, q] of [['gauNau', -.2, 1.96, .42, .35, .72], ['banhGung', -1.62, 2.14, .34, -.2, .62], ['nguoiTuyet', -1.25, 2.52, -.32, .1, .6]]) { const t = Mon.make(3, Mon.order.indexOf(n), null); t.position.set(x, y, z); t.rotation.y = ry; t.scale.setScalar(q); sled.add(t); }
    // quà rơi dưới sàn
    const f = new Kit(); for (const [x, z, w, h, ry, c, st, t] of [[-1.7, 1.15, .5, .44, .5, 0, 1, 0], [-.95, 1.5, .42, .4, 1.2, 3, 0, 0], [.35, 1.35, .38, .34, .3, 5, 3, 0], [-2.35, .5, .46, .4, .9, 2, 2, 0], [-2.2, -.6, .5, .5, .2, 7, 0, 0]]) gift(f, x, .06, z, w, h, w, ry, c, st, t); gift(f, -1.35, .3, 1.75, .36, .34, .36, .4, 4, 2, 1.45); if (!ride) g.add(group(f));
    // người
    const who = person(false), { man, arm, head, eyes } = who; man.position.set(.36, .86, 0); man.rotation.y = .5; sled.add(man);
    const lg = new Kit();   // chân duỗi về phía đầu xe
    for (const s of [-1, 1]) lg.add('matte', RED, new T.CapsuleGeometry(.19, .3, 8, 18), [s * .24, .02, .36], [1.35, 0, s * .1]).add('gloss', '#1d1a22', new T.CapsuleGeometry(.155, .16, 8, 16), [s * .27, -.18, .66], [.15, 0, 0]).add('gloss', '#1d1a22', sph(.16), [s * .27, -.3, .74], [0, 0, 0], [.95, .8, 1.35]).add('fluff', FUR, new T.TorusGeometry(.15, .055, 10, 22), [s * .27, -.05, .63], [Math.PI / 2 - .1, 0, 0]);
    const legs = group(lg); legs.position.set(.3, .92, 0); legs.rotation.y = Math.PI / 2; sled.add(legs);
    // một hộp quà cứ đầy quá lại rơi xuống
    const drop = new T.Group(); drop.add(group(gift(new Kit(), 0, -.18, 0, .36, .36, .36, 0, 2, 1))); if (!ride) g.add(drop);
    let hello = 0;
    return { g, sled, man, legs, arm, head, hello() { hello = 1; }, top: () => man.localToWorld(new T.Vector3(0, 2, 0)),
      step(t, dt) {
        const s = calm ? .45 : 1, w = t / 1000; hello = Math.max(0, hello - dt / 2600); const v = 1 + sm(hello * 3) * .9;
        arm.rotation.set(.12, 0, -.6 + Math.sin(w * 5.2 * s + Math.sin(w * .9) * .6) * .4 * Math.min(1.2, v)); head.rotation.set(Math.sin(w * 1.7) * .06 - hello * .12, Math.sin(w * .62) * .3, Math.sin(w * 2.6 * s) * .07); man.position.y = .86 + Math.abs(Math.sin(w * 2.6 * s)) * .035 * v; man.rotation.z = Math.sin(w * 2.6 * s) * .03; const bl = (w % 3.7) / .16; eyes.scale.y = bl < 1 ? Math.max(.12, Math.abs(bl * 2 - 1)) : 1; sled.rotation.set(0, 0, Math.sin(w * 1.3) * .012);
        const q = (w % 7) / 7 * 7;   // 7 giây một vòng: lắc lư trên đỉnh, rơi, nảy, nằm yên rồi hiện lại trên xe
        const top = [-.2, 1.98, .42], end = [-.35, .24, 1.62]; let k = 1;
        if (q < 1.6) { k = sm(q / .35); drop.position.set(...top); drop.rotation.set(Math.sin(q * 11) * .1 * sm(q - .5), .5, Math.sin(q * 9) * .06); }
        else if (q < 2.35) { const e = (q - 1.6) / .75; drop.position.set(mix(top[0], end[0], e), mix(top[1], end[1], e * e) + Math.sin(e * Math.PI) * .28, mix(top[2], end[2], e)); drop.rotation.set(e * 4.7, .5, e * .4); }
        else { const e = q - 2.35; drop.position.set(end[0], end[1] + (e < .55 ? Math.abs(Math.sin(e / .55 * TAU / 2)) * .24 * (1 - e) : 0), end[2] + Math.min(e, .55) * .3); drop.rotation.set(4.712 + (e < .55 ? Math.sin(e / .55 * Math.PI) * .25 : 0), .5, .4 * (1 - sm(e * 3))); if (q > 6.6) k = 1 - sm((q - 6.6) / .4); }
        drop.scale.setScalar(Math.max(.001, k));
      } };
  }

  /* tuần lộc theo mẫu: thân thon, ức và cổ kem, gạc nhiều nhánh, mũi đỏ, vòng cổ đỏ đeo chuông. Quay đầu về +x, chân hai khớp để phi */
  function deer() {
    const g = new T.Group(), body = new T.Group(), k = new Kit(), F = '#8f5a30', L = '#ecd3ad', D = '#a98a63', H = '#2a1a12'; g.add(body);
    k.add('fluff', F, limb([[-.86, 1.3, 0], [-.66, 1.34, 0], [-.3, 1.27, 0], [.1, 1.25, 0], [.42, 1.32, 0], [.62, 1.52, 0], [.76, 1.82, 0], [.86, 2.06, 0]], [.1, .29, .335, .31, .35, .29, .2, .17], 46, 26, .84));
    k.add('fluff', L, limb([[-.5, 1.17, 0], [-.1, 1.1, 0], [.3, 1.12, 0], [.56, 1.26, 0], [.75, 1.54, 0], [.88, 1.86, 0], [.95, 2.0, 0]], [.1, .25, .24, .29, .23, .14, .08], 40, 22, .8));
    // đầu dài, má kem, mắt to
    k.add('fluff', F, limb([[.74, 2.08, 0], [.9, 2.17, 0], [1.08, 2.12, 0], [1.26, 2.02, 0], [1.38, 1.97, 0]], [.12, .205, .185, .125, .075], 26, 22, .92)).add('fluff', L, limb([[.96, 2.0, 0], [1.16, 1.97, 0], [1.36, 1.915, 0]], [.07, .125, .085], 16, 18, .95)).add('glow', '#e8232c', sph(.078, 20, 16), [1.43, 2.0, 0], [0, 0, 0], [1, .95, 1.1]).add('gloss', '#ff6a6a', sph(.03, 10, 8), [1.475, 2.04, .03]).add('fluff', L, limb([[-.86, 1.32, 0], [-1.0, 1.42, 0], [-1.06, 1.54, 0]], [.09, .1, .02], 12, 12, .7)).add('fluff', F, limb([[-.84, 1.36, 0], [-.98, 1.47, 0], [-1.03, 1.58, 0]], [.08, .085, .015], 12, 12, .7));
    for (const s of [1, -1]) {
      k.add('gloss', '#ffffff', sph(.062, 18, 14), [1.055, 2.2, s * .135], [0, 0, 0], [1, 1.25, .6]).add('gloss', '#1b0f0a', sph(.042, 16, 12), [1.08, 2.2, s * .16], [0, 0, 0], [1, 1.25, .6]).add('glow', '#ffffff', sph(.013, 8, 6), [1.1, 2.225, s * .182]).add('matte', H, limb([[.98, 2.3, s * .13], [1.05, 2.335, s * .14], [1.12, 2.305, s * .125]], [.008, .016, .006], 10, 8));
      k.add('fluff', F, limb([[.78, 2.2, s * .13], [.7, 2.27, s * .28], [.62, 2.28, s * .42]], [.05, .085, .01], 16, 14, .5)).add('fluff', '#e6b8a0', limb([[.79, 2.2, s * .16], [.72, 2.255, s * .28], [.65, 2.265, s * .38]], [.02, .05, .006], 12, 12, .5));
      // gạc: một thân cong lớn và năm nhánh
      k.add('matte', D, limb([[.84, 2.3, s * .08], [.72, 2.5, s * .2], [.5, 2.72, s * .36], [.42, 2.98, s * .47], [.52, 3.2, s * .5]], [.042, .04, .036, .028, .01], 34, 10));
      for (const [a, b_, c] of [[[.78, 2.4, s * .13], [.94, 2.5, s * .17], [1.04, 2.66, s * .17]], [[.62, 2.6, s * .28], [.76, 2.74, s * .32], [.82, 2.92, s * .33]], [[.48, 2.76, s * .38], [.34, 2.84, s * .46], [.26, 2.98, s * .5]], [[.42, 2.92, s * .46], [.58, 3.0, s * .5], [.68, 3.14, s * .52]], [[.43, 3.02, s * .48], [.32, 3.12, s * .54], [.3, 3.24, s * .56]]]) k.add('matte', D, limb([a, b_, c], [.03, .026, .007], 14, 8));
    }
    // vòng cổ, đai lưng đỏ viền vàng, chuông
    const ring = (x, y, rx, tilt, w, c) => k.add('satin', c, new T.TorusGeometry(rx, w, 10, 44), [x, y, 0], [0, Math.PI / 2, 0], [.86, 1, 1.7]).b; k.add('satin', RED, new T.TorusGeometry(.275, .05, 12, 44), [.66, 1.6, 0], [Math.PI / 2 + .0, .62, 0], [1.1, .88, 1.5]).add('metal', GOLD, new T.SphereGeometry(.095, 20, 16), [.93, 1.36, 0]).add('metal', '#a87a22', new T.TorusGeometry(.093, .014, 8, 26), [.93, 1.345, 0], [Math.PI / 2, 0, 0]).add('metal', GOLD, new T.TorusGeometry(.035, .012, 8, 18), [.92, 1.47, 0]);
    ring(.08, 1.245, .335, 0, .042, RED); for (const s of [1, -1]) k.add('satin', RED, limb([[.08, 1.42, s * .27], [.36, 1.46, s * .31], [.56, 1.56, s * .27]], [.03, .03, .03], 14, 8)).add('metal', GOLD, sph(.045, 14, 10), [.08, 1.4, s * .29]); body.add(group(k));
    const legs = [[.42, .15, 1], [.42, -.15, 1], [-.58, .16, 0], [-.58, -.16, 0]].map(([x, z, fr]) => { const a = new T.Group(), c = new T.Group(), u = new Kit(), w = new Kit(); a.position.set(x, 1.18, z); u.add('fluff', F, limb([[0, .06, 0], [fr ? .01 : -.03, -.16, 0], [0, -.4, 0]], fr ? [.12, .1, .058] : [.17, .14, .06], 16, 14, .8)); a.add(group(u)); c.position.set(0, -.4, 0); w.add('fluff', F, limb([[0, .02, 0], [0, -.2, 0], [0, -.44, 0]], [.06, .046, .044], 14, 12)).add('gloss', H, limb([[0, -.42, 0], [.02, -.5, 0], [.035, -.56, 0]], [.05, .062, .07], 8, 12)); c.add(group(w)); a.add(c); body.add(a); return { a, c, fr }; }), ph = Math.random() * 6;
    return { g, step(w, k) { const a = w * 11 + ph; legs.forEach((q, i) => { const p = a + (q.fr ? 0 : 2.6) + (i % 2) * .5, up = Math.sin(p); q.a.rotation.z = (up * .95 + (q.fr ? .3 : -.2)) * k; q.c.rotation.z = -(q.fr ? Math.max(0, Math.cos(p)) * 1.5 + .25 : -Math.max(0, -Math.cos(p)) * -1.0) * k; }); body.position.y = Math.max(0, Math.sin(a + 1.2)) * .2 * k + Math.sin(w * 1.8 + ph) * .012; body.rotation.z = Math.sin(a + .4) * .09 * k; } };
  }

  /* ---------- Hoa văn chạm khắc cho rương ---------- */
  const flower = (g, x, y, r, n, c1, c2) => { g.save(); g.translate(x, y); g.lineWidth = Math.max(1.4, r * .07); g.strokeStyle = '#e8bf62'; g.fillStyle = c1; for (let i = 0; i < n; i++) { g.save(); g.rotate(i / n * TAU); g.beginPath(); g.moveTo(0, 0); g.bezierCurveTo(r * .55, -r * .35, r * .4, -r, 0, -r); g.bezierCurveTo(-r * .4, -r, -r * .55, -r * .35, 0, 0); g.fill(); g.stroke(); g.restore(); } g.fillStyle = c2; g.beginPath(); g.arc(0, 0, r * .3, 0, TAU); g.fill(); g.stroke(); g.restore(); };
  const leaf = (g, x, y, a, l, c) => { g.save(); g.translate(x, y); g.rotate(a); g.fillStyle = c; g.beginPath(); g.moveTo(0, 0); g.quadraticCurveTo(l * .5, -l * .42, l, 0); g.quadraticCurveTo(l * .5, l * .42, 0, 0); g.fill(); g.restore(); };
  const curl = (g, x, y, r, a, s) => { g.beginPath(); for (let i = 0; i <= 34; i++) { const t = i / 34, q = r * (1 - t * .86), b = a + s * t * 7.4; g.lineTo(x + Math.cos(b) * q, y + Math.sin(b) * q); } g.stroke(); };
  function lobe(g, w, h, k = .24) { g.beginPath(); g.moveTo(-w, 0); g.bezierCurveTo(-w * .8, -h * .1, -w * .78, -h * .45, -w * .5, -h * .5); g.bezierCurveTo(-w * .42, -h * .82, -w * .16, -h * .72, 0, -h); g.bezierCurveTo(w * .16, -h * .72, w * .42, -h * .82, w * .5, -h * .5); g.bezierCurveTo(w * .78, -h * .45, w * .8, -h * .1, w, 0); g.bezierCurveTo(w * .8, h * .1, w * .78, h * .45, w * .5, h * .5); g.bezierCurveTo(w * .42, h * .82, w * .16, h * .72, 0, h); g.bezierCurveTo(-w * .16, h * .72, -w * .42, h * .82, -w * .5, h * .5); g.bezierCurveTo(-w * .78, h * .45, -w * .8, h * .1, -w, 0); g.closePath(); }
  function carve(g, W, H) {
    const u = Math.min(W, H) / 100; g.fillStyle = '#3b2210'; g.fillRect(0, 0, W, H); const R = rng(31); for (let i = 0; i < 90; i++) { g.strokeStyle = `rgba(${R() < .5 ? '20,9,3' : '120,72,34'},.25)`; g.lineWidth = 1 + R() * 2; const y = R() * H; g.beginPath(); g.moveTo(0, y); g.bezierCurveTo(W * .3, y + R() * 8 - 4, W * .6, y + R() * 8 - 4, W, y); g.stroke(); }
    // viền thắt bím vàng
    const m = 4 * u, bw = 10 * u; g.fillStyle = '#170d07'; g.fillRect(m, m, W - m * 2, H - m * 2); g.strokeStyle = '#d9a945'; g.lineWidth = 1.1 * u; g.strokeRect(m, m, W - m * 2, H - m * 2); g.strokeRect(m + bw, m + bw, W - (m + bw) * 2, H - (m + bw) * 2); g.lineWidth = 1.3 * u;
    const braid = (x0, y0, x1, y1) => { const L = Math.hypot(x1 - x0, y1 - y0), n = Math.round(L / (9 * u)), dx = (x1 - x0) / L, dy = (y1 - y0) / L; for (const s of [1, -1]) { g.strokeStyle = s > 0 ? '#f0c766' : '#b8862c'; g.beginPath(); for (let i = 0; i <= n * 10; i++) { const t = i / (n * 10), o = Math.sin(t * n * Math.PI) * bw * .3 * s; g.lineTo(x0 + dx * L * t - dy * o, y0 + dy * L * t + dx * o); } g.stroke(); } g.fillStyle = '#ffe5a0'; for (let i = 0; i < n; i++) { const t = (i + .5) / n; g.beginPath(); g.arc(x0 + dx * L * t, y0 + dy * L * t, .95 * u, 0, TAU); g.fill(); } };
    const a = m + bw / 2; braid(a, a, W - a, a); braid(a, H - a, W - a, H - a); braid(a, a, a, H - a); braid(W - a, a, W - a, H - a);
    // nền xanh đậm với dây leo vàng, đối xứng bốn phía
    const x0 = m + bw + 1.4 * u, w = W - x0 * 2, h = H - x0 * 2; g.save(); g.beginPath(); g.rect(x0, x0, w, h); g.clip(); g.fillStyle = '#12261f'; g.fillRect(x0, x0, w, h); g.translate(W / 2, H / 2);
    const Q = w / 2, V = h / 2; for (const sx of [1, -1]) for (const sy of [1, -1]) { g.save(); g.scale(sx, sy); g.strokeStyle = '#cf9f3f'; g.lineWidth = 1.05 * u; const S = rng(13); for (let x = 7 * u; x < Q; x += 13.5 * u) for (let y = 7 * u; y < V + 8 * u; y += 13.5 * u) { const r = 5.6 * u, b = S() * TAU, s = S() < .5 ? 1 : -1; curl(g, x, y, r, b, s); leaf(g, x + Math.cos(b) * r, y + Math.sin(b) * r, b + s, 5 * u, S() < .5 ? '#3f8f63' : '#d9ad4d'); if (S() < .42) flower(g, x, y, 3.1 * u, 5, S() < .5 ? '#c8323c' : '#3b63c4', '#ffe3a1'); } g.save(); g.translate(Q, V); lobe(g, 30 * u, 27 * u); g.fillStyle = '#1b5c4b'; g.fill(); g.strokeStyle = '#edc262'; g.lineWidth = 1.8 * u; g.stroke(); flower(g, -9 * u, -8.5 * u, 7 * u, 6, '#c8323c', '#ffe3a1'); g.restore(); g.restore(); }
    // hoa lớn ở giữa
    const mw = Math.min(Q * .82, V * 1.75), mh = V * .93; lobe(g, mw, mh); g.fillStyle = '#1b2f78'; g.fill(); g.strokeStyle = '#f3cd6d'; g.lineWidth = 2.4 * u; g.stroke(); lobe(g, mw * .86, mh * .84); g.strokeStyle = '#c4913a'; g.lineWidth = 1 * u; g.stroke();
    for (const s of [1, -1]) { g.strokeStyle = '#e0b455'; g.lineWidth = 1.1 * u; for (const t of [1, -1]) { curl(g, s * mw * .6, t * mh * .2, 6.5 * u, t > 0 ? 3 : 0, s * t); leaf(g, s * mw * .4, t * mh * .42, s > 0 ? t * .6 : Math.PI - t * .6, 9 * u, '#3f9a6b'); } flower(g, s * mw * .66, 0, 6.4 * u, 6, '#3f9a6b', '#ffe3a1'); }
    lobe(g, mw * .46, mh * .64); g.fillStyle = '#a81f2c'; g.fill(); g.strokeStyle = '#f3cd6d'; g.lineWidth = 1.7 * u; g.stroke(); flower(g, 0, 0, mh * .5, 8, '#d9434c', '#1b2f78'); flower(g, 0, 0, mh * .29, 8, '#f0c766', '#a81f2c'); g.restore(); g.strokeStyle = '#d9a945'; g.lineWidth = 1.1 * u; g.strokeRect(x0, x0, w, h);
  }

  /* ---------- Rương báu ---------- */
  function chest() {
    const g = new T.Group(), lid = new T.Group(), W = 1.6, H = .82, D = 1.04, BR = '#a9874e', M = (map, o = {}) => new T.MeshStandardMaterial({ map, roughness: .5, metalness: .18, envMapIntensity: .9, ...o });
    const tf = canvas(1024, 520, carve), ts = canvas(640, 500, carve), tl = canvas(1024, 1160, carve);
    const front = new T.Mesh(new T.PlaneGeometry(W, H - .08), M(tf)); front.position.set(0, H / 2 + .04, D / 2 + .001); const back = front.clone(); back.rotation.y = Math.PI; back.position.z *= -1; g.add(front, back);
    for (const s of [1, -1]) { const e = new T.Mesh(new T.PlaneGeometry(D, H - .08), M(ts)); e.rotation.y = s * Math.PI / 2; e.position.set(s * (W / 2 + .001), H / 2 + .04, 0); g.add(e); }
    const k = new Kit(), wd = '#4a2a14'; k.add('satin', wd, box(W + .14, .09, D + .14, .02), [0, .045, 0]).add('satin', wd, box(W + .05, .05, D + .05, .015), [0, .105, 0]); for (const s of [1, -1]) k.add('satin', wd, new T.BoxGeometry(.05, H, D), [s * (W / 2 - .026), H / 2, 0]).add('satin', wd, new T.BoxGeometry(W, H, .05), [0, H / 2, s * (D / 2 - .026)]);
    k.add('matte', '#6f1020', new T.BoxGeometry(W - .1, .03, D - .1), [0, .3, 0]); for (const s of [1, -1]) k.add('matte', '#7c1526', new T.BoxGeometry(.012, .54, D - .1), [s * (W / 2 - .056), .55, 0]).add('matte', '#7c1526', new T.BoxGeometry(W - .1, .54, .012), [0, .55, s * (D / 2 - .056)]);
    // đai đồng, góc, tay cầm, ổ khóa
    for (const x of [-.48, .48]) { for (const s of [1, -1]) k.add('metal', BR, box(.13, H, .035, .01), [x, H / 2 + .02, s * (D / 2 + .012)]); for (const y of [.2, .42, .64]) k.add('metal', '#d9b878', sph(.022, 10, 8), [x, y, D / 2 + .034]); }
    for (const sx of [1, -1]) for (const sz of [1, -1]) k.add('metal', GOLD, box(.07, H - .02, .07, .02), [sx * W / 2, H / 2 + .05, sz * D / 2]); for (const s of [1, -1]) k.add('metal', BR, new T.TorusGeometry(.14, .022, 10, 28), [s * (W / 2 + .05), .5, 0], [0, Math.PI / 2 - s * .25, 0]).add('metal', BR, sph(.045, 14, 10), [s * (W / 2 + .02), .64, 0]);
    k.add('gloss', '#eeb23c', extrude(heartShape(.44), .03, .018, 22), [0, .62, D / 2 + .035]).add('metal', '#ffe2a0', tube(heartShape(.47).getSpacedPoints(60).slice(0, 60).map(q => [q.x, q.y + .62, D / 2 + .05]), .011, 120, 8, true)).add('gloss', '#1a0d08', new T.CylinderGeometry(.027, .027, .02, 16), [0, .64, D / 2 + .07], [Math.PI / 2, 0, 0]).add('gloss', '#1a0d08', new T.BoxGeometry(.026, .075, .02), [0, .6, D / 2 + .07]);
    // vàng bên trong
    const R = rng(11); for (let i = 0; i < 90; i++) { const x = (R() - .5) * (W - .3), z = (R() - .5) * (D - .3), y = .56 + .17 * (1 - Math.pow(x / .75, 2)) * (1 - Math.pow(z / .5, 2)) + R() * .03; k.add('metal', i % 4 ? '#f3c04a' : '#ffdf8a', new T.CylinderGeometry(.06, .06, .014, 18), [x, y, z], [(R() - .5) * 1.1, 0, (R() - .5) * 1.1]); } k.add('metal', '#b9842a', new T.BoxGeometry(W - .14, .28, D - .14), [0, .43, 0]); for (let i = 0; i < 9; i++) k.add('gloss', ['#d2263a', '#2f62d0', '#2c9a63'][i % 3], new T.OctahedronGeometry(.05 + R() * .02), [(R() - .5) * 1.1, .74, (R() - .5) * .6], [R(), R(), R()]);
    g.add(group(k));
    // nắp cong
    lid.position.set(0, H + .02, -D / 2); g.add(lid); const RY = .46, N = 26, arc = (o, y0 = 0) => { const a = []; for (let i = 0; i <= N; i++) { const q = i / N * Math.PI; a.push([D / 2 + Math.cos(q) * (D / 2 + o), .07 + Math.sin(q) * (RY + o)]); } a.unshift([D + o, y0]); a.push([-o, y0]); return a; };
    const sheet = (o, w, x) => { const a = arc(o), v = [], uv = [], ix = []; let L = [0]; for (let i = 1; i < a.length; i++) L.push(L[i - 1] + Math.hypot(a[i][0] - a[i - 1][0], a[i][1] - a[i - 1][1])); a.forEach(([z, y], i) => { v.push(x - w / 2, y, z, x + w / 2, y, z); const t = L[i] / L[L.length - 1]; uv.push(0, t, 1, t); if (i) { const b = i * 2; ix.push(b - 2, b - 1, b + 1, b - 2, b + 1, b); } }); const s = new T.BufferGeometry(); s.setAttribute('position', new T.Float32BufferAttribute(v, 3)); s.setAttribute('uv', new T.Float32BufferAttribute(uv, 2)); s.setIndex(ix); s.computeVertexNormals(); return s; };
    lid.add(new T.Mesh(sheet(0, W, 0), M(tl))); lid.add(new T.Mesh(sheet(-.05, W - .06, 0), new T.MeshStandardMaterial({ color: '#7c1526', roughness: .85, side: T.DoubleSide })));
    const end = new T.Shape(); arc(0).forEach(([z, y], i) => end[i ? 'lineTo' : 'moveTo'](z, y)); end.closePath(); const l = new Kit(); for (const s of [1, -1]) l.add('satin', '#5a351b', new T.ExtrudeGeometry(end, { depth: .05, bevelEnabled: false }), [s > 0 ? W / 2 + .005 : -W / 2 + .045, 0, 0], [0, -Math.PI / 2, 0]).add('metal', GOLD, tube(arc(.012).map(([z, y]) => [s * (W / 2 + .006), y, z]), .026, 90, 8)).add('metal', GOLD, extrude(heartShape(.42), .012, .008, 16), [s * (W / 2 + .012), .27, D / 2], [0, Math.PI / 2, 0]);
    for (const x of [-.48, .48]) { const a = sheet(.022, .13, x); lid.add(new T.Mesh(a, new T.MeshStandardMaterial({ color: BR, metalness: 1, roughness: .3, envMapIntensity: 1.4, side: T.DoubleSide }))); arc(.03).filter((_, i) => i % 5 === 3).forEach(([z, y]) => l.add('metal', '#d9b878', sph(.022, 10, 8), [x, y, z])); }
    l.add('metal', BR, box(.2, .2, .03, .015), [0, .02, D + .03]); lid.add(group(l));
    const glow = new T.Sprite(new T.SpriteMaterial({ map: canvas(128, 128, c => { const r = c.createRadialGradient(64, 64, 0, 64, 64, 64); r.addColorStop(0, 'rgba(255,232,160,1)'); r.addColorStop(.3, 'rgba(255,205,110,.5)'); r.addColorStop(1, 'rgba(255,190,90,0)'); c.fillStyle = r; c.fillRect(0, 0, 128, 128); }), blending: T.AdditiveBlending, depthWrite: false, transparent: true, opacity: 0 })); glow.position.set(0, 1.05, 0); glow.scale.set(3, 2.4, 1); g.add(glow);
    return { g, lid, glow, open(k) { lid.rotation.x = -k * 1.75; glow.material.opacity = clamp(k, 0, 1) * .85; } };
  }

  /* ---------- Ổ khóa trái tim ---------- */
  function lock() {
    const g = new T.Group(), hs = heartShape(1.9), pts = hs.getSpacedPoints(120).slice(0, 120), cy = .02, rings = 26, v = [], ix = [], n = pts.length;
    for (const s of [1, -1]) { const b0 = v.length / 3; for (let j = 0; j <= rings; j++) { const t = Math.sin(j / rings * Math.PI / 2), z = Math.pow(Math.max(0, 1 - t * t), .5) * .36; for (const q of pts) v.push(q.x * t, cy + (q.y - cy) * t, s * z); } for (let j = 0; j < rings; j++) for (let i = 0; i < n; i++) { const a = b0 + j * n + i, b = b0 + j * n + (i + 1) % n, c = a + n, d = b + n; s > 0 ? ix.push(a, d, c, a, b, d) : ix.push(a, c, d, a, d, b); } }
    let hg = new T.BufferGeometry(); hg.setAttribute('position', new T.Float32BufferAttribute(v, 3)); hg.setIndex(ix); hg = T.mergeVertices(hg, 1e-4); hg.computeVertexNormals(); const nn = hg.attributes.normal, pp = hg.attributes.position; let flip = 0; for (let i = 0; i < nn.count; i++) flip += nn.getZ(i) * pp.getZ(i); if (flip < 0) { const a = hg.index.array; for (let i = 0; i < a.length; i += 3) { const t = a[i]; a[i] = a[i + 1]; a[i + 1] = t; } hg.computeVertexNormals(); }
    const red = new T.MeshPhysicalMaterial({ color: '#d0071f', roughness: .16, metalness: .25, clearcoat: 1, clearcoatRoughness: .05, envMapIntensity: 1.35, emissive: '#ff1230', emissiveIntensity: .05 }); g.add(new T.Mesh(hg, red));
    const k = new Kit(); k.add('metal', GOLD, tube(pts.map(p => [p.x, p.y, 0]), .058, 240, 12, true)); for (let i = 0; i < 120; i += 6) k.add('metal', '#ffe2a0', sph(.03, 10, 8), [pts[i].x * 1.005, pts[i].y * 1.005, .055]);
    k.add('gloss', '#f0b840', new T.CylinderGeometry(.215, .235, .06, 40), [0, -.02, .335], [Math.PI / 2, 0, 0]).add('metal', '#ffe2a0', new T.TorusGeometry(.2, .018, 10, 44), [0, -.02, .368]).add('gloss', '#140408', new T.CylinderGeometry(.062, .062, .03, 26), [0, .025, .358], [Math.PI / 2, 0, 0]).add('gloss', '#140408', new T.CylinderGeometry(.03, .062, .15, 4, 1), [0, -.075, .358], [0, Math.PI / 4, 0], [1, 1, .22]);
    for (const s of [1, -1]) k.add('metal', GOLD, new T.CylinderGeometry(.13, .15, .14, 26), [s * .4, .68, 0]); g.add(group(k));
    const sh = new T.Group(); sh.position.set(-.4, .66, 0); const a = []; a.push([0, 0, 0], [0, .16, 0], [0, .3, 0]); for (let i = 1; i < 16; i++) { const q = Math.PI - i / 16 * Math.PI; a.push([.4 + Math.cos(q) * .4, .34 + Math.sin(q) * .44, 0]); } a.push([.8, .3, 0], [.8, .16, 0], [.8, 0, 0]); sh.add(group(new Kit().add('metal', GOLD, tube(a, .085, 120, 18)).add('metal', '#ffe2a0', sph(.085, 18, 12), [.8, 0, 0]))); g.add(sh);
    return { g, red, open(k) { sh.position.y = .66 + sm(k * 2) * .2; sh.rotation.y = -sm(k * 2 - 1) * 1.9; } };
  }

  /* ---------- Chìa khóa: hai nửa để có thể gãy ---------- */
  function key() {
    const g = new T.Group(), top = new T.Group(), low = new T.Group(); g.add(top, low); const h = heartShape(.62).getSpacedPoints(80).slice(0, 80), a = new Kit(), b = new Kit();
    a.add('metal', GOLD, tube(h.map(q => [q.x, q.y + .56, 0]), .042, 160, 12, true)); for (const s of [1, -1]) a.add('gloss', '#ff86b0', new T.OctahedronGeometry(.036), [s * .13, .72, .035]).add('metal', '#ffe2a0', sph(.03, 12, 8), [s * .2, .6, 0]);
    a.add('metal', GOLD, sph(.07, 18, 12), [0, .28, 0]).add('metal', '#ffe2a0', new T.TorusGeometry(.062, .022, 10, 26), [0, .21, 0], [Math.PI / 2, 0, 0]).add('metal', GOLD, new T.CylinderGeometry(.052, .044, .1, 20), [0, .16, 0]).add('metal', '#ffe2a0', new T.TorusGeometry(.05, .018, 10, 26), [0, .1, 0], [Math.PI / 2, 0, 0]).add('metal', GOLD, new T.CylinderGeometry(.042, .042, .16, 18), [0, .02, 0]).add('metal', '#b9842a', new T.ConeGeometry(.042, .05, 5), [.006, -.075, 0], [Math.PI, 0, .3]);
    b.add('metal', GOLD, new T.CylinderGeometry(.042, .042, .5, 18), [0, -.31, 0]).add('metal', '#b9842a', new T.ConeGeometry(.036, .05, 5), [0, -.05, 0], [0, 0, .25]).add('metal', '#ffe2a0', new T.TorusGeometry(.045, .015, 8, 22), [0, -.2, 0], [Math.PI / 2, 0, 0]).add('metal', GOLD, sph(.05, 14, 10), [0, -.57, 0]); for (const [y, w, hh] of [[-.35, .16, .055], [-.43, .1, .05], [-.51, .18, .06]]) b.add('metal', GOLD, box(w, hh, .045, .008), [.03 + w / 2, y, 0]); b.add('metal', GOLD, box(.05, .22, .045, .008), [.075, -.43, 0]);
    top.add(group(a)); low.add(group(b)); return { g, top, low };
  }
  const heartGeo = k => extrude(heartShape(k), .1 * k, .07 * k, 14);

  /* ---------- Đặt quanh cây ---------- */
  const LOCK = { a: .35, y: 6.05, r: .8 };   // chỗ treo ổ khóa: mặt trước, giữa cây
  let co = true;   // có rương và ổ khóa hay không: chỉ trang riêng mới có
  let side, noel, box3, hang, aura, small, yaw = null, K = 0; const tmp = new T.Vector3(), P = { noel: new T.Vector3(), chest: new T.Vector3(), lock: new T.Vector3() };
  function build() {
    T3.add(pile()); side = new T.Group(); T3.add(side);
    noel = santa(); side.add(noel.g);
    box3 = chest(); box3.wrap = new T.Group(); box3.wrap.add(shadow(2.5, 1.9), box3.g); side.add(box3.wrap);
    // ổ khóa trái tim treo cố định trên cây, có quầng sáng dịu để khác với các món còn lại
    const r = T3.env(LOCK.y - .6) * .95 + .2; small = lock(); hang = new T.Group(); hang.position.set(Math.sin(LOCK.a) * r, LOCK.y, Math.cos(LOCK.a) * r); hang.rotation.set(-.05, LOCK.a, 0, 'YXZ'); small.wrap = new T.Group(); small.g.position.y = -.74; small.g.scale.setScalar(.56); small.wrap.add(small.g, group(new Kit().add('metal', GOLD, new T.TorusGeometry(.07, .014, 8, 24), [0, .02, 0], [0, Math.PI / 2, 0]))); hang.add(small.wrap);
    aura = new T.Sprite(new T.SpriteMaterial({ map: canvas(128, 128, c => { const q = c.createRadialGradient(64, 64, 0, 64, 64, 64); for (const [t, v] of [[0, .18], [.3, .4], [.46, .8], [.6, .5], [.78, .17], [1, 0]]) q.addColorStop(t, `rgba(255,158,128,${v})`); c.fillStyle = q; c.fillRect(0, 0, 128, 128); }), blending: T.AdditiveBlending, depthWrite: false, transparent: true, opacity: 0 })); aura.position.set(0, -.68, .5); aura.scale.setScalar(2.7); aura.renderOrder = 3; hang.add(aura); T3.add(hang);
    co = !!window.NOI_DUNG?.ruong; box3.wrap.visible = hang.visible = co;
  }
  return {
    parts: () => side, santa, person, deer,
    /* cho ông già Noel cạnh cây tạm đi vắng, và hỏi ông đang đứng ở đâu trên màn hình */
    away(v) { noel.g.visible = !v; }, noelAt() { side.updateMatrixWorld(true); const p = noel.g.getWorldPosition(new T.Vector3()), [x, y] = T3.project(p); return { x, y, k: T3.pxAt(T3.depth(p)) * noel.g.scale.x }; },
    build, chest, lock, key, heartGeo, group, Kit, hover: null,
    /* xếp chỗ theo khung hình: tree là vị trí cây trên màn hình, W H là cỡ màn hình */
    place(W, H, tree, hasLetter) {
      const P = W < H, u = tree.h / 10, L = (tree.x - (P ? 0 : W * .53 * hasLetter)) / u, Rm = (W - tree.x) / u;   // khoảng trống hai bên, tính theo đơn vị cây
      if (P) { noel.g.position.set(-Math.min(3.3, L - 1.7), 0, 4.6); noel.g.scale.setScalar(.66); box3.wrap.position.set(Math.min(3.1, Rm - 1.75), 0, 5); box3.wrap.scale.setScalar(.78); }
      else { const s = clamp((L - 4) / 3.2, .72, 1.02), x = clamp(L - 2.1 * s, 4.9, 6.5); noel.g.position.set(-x, 0, .9); noel.g.scale.setScalar(s); box3.wrap.position.set(clamp(Rm / 1.14 - 1.05, 3.4, 4.7), 0, 3.4); box3.wrap.scale.setScalar(.86); }
      noel.g.rotation.y = -.5; box3.wrap.rotation.y = -.42;
    },
    step(t, dt, camYaw, st) {
      if (yaw === null) yaw = camYaw; yaw += (camYaw - yaw) * (1 - Math.exp(-dt / 170)); side.rotation.y = yaw; noel.step(t, dt); const w = t / 1000, h = this.hover;
      K += ((h === 'chest' ? .16 : 0) - K) * (1 - Math.exp(-dt / 110)); box3.open(K); box3.g.rotation.z = calm ? 0 : Math.max(0, Math.sin(w * 1.1) - .93) * Math.sin(w * 34) * .35;
      small.wrap.rotation.z = Math.sin(w * 1.5) * .045 + (h === 'lock' ? Math.sin(w * 9) * .05 : 0); const beat = .5 + .5 * Math.sin(w * 1.6); small.red.emissiveIntensity = h === 'lock' ? .3 : .09 + beat * .09; aura.material.opacity = h === 'lock' ? .62 : .34 + beat * .16; hang.visible = co && T3.facing(LOCK.a, LOCK.y - .7) > -.42; small.open(st && st.opened ? 1 : 0);
    },
    /* món nào nằm dưới con trỏ */
    hit(x, y, near = true) {
      let b = null, bd = 1; side.updateMatrixWorld(true); hang.updateMatrixWorld(true); P.chest.set(0, .72, 0); box3.g.localToWorld(P.chest); P.lock.set(0, .1, 0); small.g.localToWorld(P.lock); P.noel.set(0, .55, 0); noel.g.localToWorld(P.noel).y += .7;
      for (const [n, r0] of [['chest', 1.02], ['lock', .6], ['noel', 1.25]]) { if (!co && n !== 'noel') continue; if (n === 'lock' ? T3.facing(LOCK.a, LOCK.y - .7) < .05 : !near) continue; const d = T3.depth(P[n]); if (d < .3) continue; const [px, py] = T3.project(P[n]), r = Math.max(r0 * T3.pxAt(d), 24), q = Math.hypot(x - px, y - py) / r; if (q < bd) { bd = q; b = n; } } return b;
    },
    LOCK, lockAt: () => P.lock.clone(),
    /* chỗ này có chạm vào ổ khóa không, để không treo ảnh đè lên */
    onLock: (pos, size) => { if (!co) return false; const r = T3.env(LOCK.y - .6) * .95 + .14; return Math.hypot(pos.x - Math.sin(LOCK.a) * r, pos.y - size * .5 - (LOCK.y - .7), pos.z - Math.cos(LOCK.a) * r) < size * .52 + LOCK.r; },
    at(n) { this.hit(-1e5, -1e5); return T3.project(P[n]); },
    hello() { noel.hello(); }, noelTop() { return T3.project(noel.top()); }
  };
})();
