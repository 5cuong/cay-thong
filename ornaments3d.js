/* 23 món trang trí 3D dựng bằng khối hình học. Móc treo ở gốc tọa độ, thân dài xuống y = -1, mặt trước quay về +z.
   Món có dấu * hiện ảnh của người dùng ngay trên thân. */
(function () {
  const T = THREE, TAU = Math.PI * 2, GOLD = '#e8b04a';
  const P = [ // [chính, tối, phụ]
    ['#c8202f', '#7c0f22', '#ffe3a8'], ['#12897b', '#0a4b52', '#fff1d6'], ['#e39a1c', '#8a4e0c', '#fff7e8'], ['#3559c7', '#1c2a6e', '#ffdf96'],
    ['#d9527f', '#87264f', '#fff0f0'], ['#7746ba', '#3b1f70', '#ffe3a8'], ['#ece7da', '#9a9bb5', '#c8202f'], ['#4f9a35', '#24591f', '#fff7e8']];
  const col = new T.Color();

  class Kit {
    constructor() { this.b = {}; this.photo = []; }
    /* thêm một khối. c có thể là hàm (x,y,z)->màu để tô theo từng mặt */
    add(mat, c, g, p = [0, 0, 0], r = [0, 0, 0], s = 1) {
      g = g.index ? g.toNonIndexed() : g; const n = g.attributes.position.count, a = new Float32Array(n * 3), q = g.attributes.position;
      if (typeof c === 'function') for (let i = 0; i < n; i += 3) { col.set(c((q.getX(i) + q.getX(i + 1) + q.getX(i + 2)) / 3, (q.getY(i) + q.getY(i + 1) + q.getY(i + 2)) / 3, (q.getZ(i) + q.getZ(i + 1) + q.getZ(i + 2)) / 3)); for (let j = 0; j < 3; j++) col.toArray(a, (i + j) * 3); }
      else { col.set(c); for (let i = 0; i < n; i++) col.toArray(a, i * 3); }
      const o = new T.BufferGeometry(); o.setAttribute('position', q.clone()); o.setAttribute('normal', g.attributes.normal.clone()); o.setAttribute('color', new T.BufferAttribute(a, 3));
      this.put(o, p, r, s); (this.b[mat] ||= []).push(o); return this;
    }
    put(o, p, r, s) { o.applyMatrix4(new T.Matrix4().compose(new T.Vector3(...p), new T.Quaternion().setFromEuler(new T.Euler(...r)), Array.isArray(s) ? new T.Vector3(...s) : new T.Vector3(s, s, s))); }
    /* tấm ảnh: tròn hoặc vuông, có cả mặt sau */
    pic(kind, size, y, z, both = true) {
      for (const k of both ? [1, -1] : [1]) {
        const g = (kind === 'o' ? new T.CircleGeometry(size, 48) : new T.PlaneGeometry(size * 2, size * 2)).toNonIndexed(); this.put(g, [0, y, z * k], [0, k < 0 ? Math.PI : 0, 0], 1); this.photo.push(g);
      } return this;
    }
    cap(y = -.1) { return this.add('metal', GOLD, new T.CylinderGeometry(.075, .085, .08, 20), [0, y, 0]).add('metal', GOLD, new T.TorusGeometry(.042, .011, 8, 20), [0, y + .07, 0]); }
    loop(y = -.1) { return this.add('metal', GOLD, new T.TorusGeometry(.05, .008, 8, 24), [0, y / 2, 0], [0, 0, 0], [1, -y / .1, 1]); }
    bow(y, z, s, c, tails = true) {
      for (const k of [-1, 1]) {
        this.add('satin', c, new T.TorusGeometry(.1, .034, 10, 22), [k * .125 * s, y + .02 * s, z], [0, k * .35, k * .35], [1.25 * s, .8 * s, 1.5 * s]);
        if (tails) this.add('satin', c, new T.BoxGeometry(.07, .2, .018), [k * .07 * s, y - .13 * s, z + .01], [0, 0, k * .42], s);
      }
      return this.add('satin', c, new T.SphereGeometry(.05, 14, 10), [0, y, z + .015 * s], [0, 0, 0], s);
    }
    hat(y, s = 1, c = '#c8202f') {
      const pts = []; for (let i = 0; i <= 10; i++) { const t = i / 10; pts.push(new T.Vector3(.13 * t * t, .32 * t - .1 * t * t * t, 0)); }
      const curve = new T.CatmullRomCurve3(pts), g = new T.TubeGeometry(curve, 16, 1, 18), q = g.attributes.position, v = new T.Vector3(), w = new T.Vector3();
      for (let i = 0; i < q.count; i++) { const t = Math.floor(i / 19) / 16; curve.getPointAt(t, w); v.fromBufferAttribute(q, i).sub(w).multiplyScalar(.2 * (1 - t * .86)).add(w); q.setXYZ(i, v.x, v.y, v.z); } g.computeVertexNormals();
      return this.add('matte', c, g, [0, y, 0], [0, 0, 0], s).add('fluff', '#fffaf0', new T.TorusGeometry(.2, .05, 12, 28), [0, y + .01, 0], [Math.PI / 2, 0, 0], s).add('fluff', '#fffaf0', new T.SphereGeometry(.065, 14, 12), [.14 * s, y + .22 * s, 0], [0, 0, 0], s);
    }
    eyes(y, z, dx = .09, r = .03) { for (const k of [-1, 1]) this.add('gloss', '#1b1420', new T.SphereGeometry(r, 14, 12), [k * dx, y, z]).add('glow', '#ffffff', new T.SphereGeometry(r * .3, 8, 6), [k * dx + r * .3, y + r * .4, z + r * .85]); return this; }
    scarf(y, r, c, c2) { return this.add('matte', c, new T.TorusGeometry(r, .045, 12, 30), [0, y, 0], [Math.PI / 2, 0, 0], [1, 1, 1.25]).add('matte', c, new T.BoxGeometry(.1, .24, .035), [.11, y - .13, r + .015], [.1, 0, .16]).add('matte', c2, new T.BoxGeometry(.102, .035, .038), [.125, y - .2, r + .02], [.1, 0, .16]); }
  }
  const sph = (r, w = 24, h = 16) => new T.SphereGeometry(r, w, h);
  const extrude = (shape, d, bev = .03, seg = 20) => { const g = new T.ExtrudeGeometry(shape, { depth: d, bevelEnabled: true, bevelThickness: bev, bevelSize: bev, bevelSegments: 5, curveSegments: seg }); g.translate(0, 0, -d / 2); return THREE.toCreasedNormals(g, .7); };
  const tube = (pts, r, seg = 40, rad = 10, closed = false) => new T.TubeGeometry(new T.CatmullRomCurve3(pts.map(p => new T.Vector3(...p)), closed), seg, r, rad, closed);
  const starShape = (R, r, n = 5) => { const s = new T.Shape(); for (let i = 0; i < n * 2; i++) { const a = Math.PI / 2 + i * Math.PI / n, q = i % 2 ? r : R; s[i ? 'lineTo' : 'moveTo'](Math.cos(a) * q, Math.sin(a) * q); } s.closePath(); return s; };
  const heartShape = k => { const s = new T.Shape(); s.moveTo(0, -.42 * k); s.bezierCurveTo(-.2 * k, -.26 * k, -.46 * k, -.06 * k, -.44 * k, .16 * k); s.bezierCurveTo(-.42 * k, .4 * k, -.1 * k, .44 * k, 0, .2 * k); s.bezierCurveTo(.1 * k, .44 * k, .42 * k, .4 * k, .44 * k, .16 * k); s.bezierCurveTo(.46 * k, -.06 * k, .2 * k, -.26 * k, 0, -.42 * k); return s; };
  const roundRect = (w, h, r) => { const s = new T.Shape(), x = -w / 2, y = -h / 2; s.moveTo(x + r, y); s.lineTo(x + w - r, y); s.quadraticCurveTo(x + w, y, x + w, y + r); s.lineTo(x + w, y + h - r); s.quadraticCurveTo(x + w, y + h, x + w - r, y + h); s.lineTo(x + r, y + h); s.quadraticCurveTo(x, y + h, x, y + h - r); s.lineTo(x, y + r); s.quadraticCurveTo(x, y, x + r, y); return s; };
  const box = (w, h, d, r = .02) => extrude(roundRect(w - r * 2, h - r * 2, r), d - r * 2, r, 6);

  const KINDS = {
    khungAnh: p => { const k = new Kit().loop(-.1);
      k.add('matte', '#fffaf0', box(.8, .92, .05, .015), [0, -.55, 0]).pic('q', .335, -.5, .03).bow(-.1, .05, .9, p[0]);
      return k.add('gloss', p[0], extrude(heartShape(.14), .02, .008), [0, -.925, .035]); },
    tuanLoc: p => { const k = new Kit().loop(-.1);
      k.add('fluff', '#a8693a', sph(.25), [0, -.77, 0], [0, 0, 0], [1, .95, .95]).add('fluff', '#ecd0a6', sph(.17), [0, -.79, .12], [0, 0, 0], [1, 1.05, .85]).add('fluff', '#b1733e', sph(.25), [0, -.41, 0], [0, 0, 0], [1, .98, .95]).add('fluff', '#ecd0a6', sph(.14), [0, -.48, .19], [0, 0, 0], [1.15, .85, .85]).add('gloss', '#d8202c', sph(.06), [0, -.44, .315]).eyes(-.36, .215, .1);
      for (const s of [-1, 1]) k.add('matte', '#6f4322', tube([[s * .08, -.2, 0], [s * .15, -.08, 0], [s * .27, -.03, .02], [s * .3, .09, .03]], .02, 20, 8)).add('matte', '#6f4322', tube([[s * .19, -.06, 0], [s * .19, .04, .02], [s * .16, .1, .03]], .016, 12, 8)).add('fluff', '#a8693a', sph(.08), [s * .27, -.33, -.02], [0, 0, s * .5], [1.4, .62, .5]).add('fluff', '#a8693a', sph(.075), [s * .22, -.72, .1], [0, 0, s * .5], [.8, 1.5, .8]).add('fluff', '#6f4322', sph(.09), [s * .13, -.97, .1], [0, 0, 0], [1, .6, 1.25]);
      return k.scarf(-.61, .185, p[0], p[2]); },
    bongAnh: p => { const k = new Kit().cap();
      k.add('gloss', p[0], sph(.42, 48, 32), [0, -.55, 0], [0, 0, 0], [1, 1, .82]).pic('o', .29, -.55, .368); for (const s of [1, -1]) k.add('metal', GOLD, new T.TorusGeometry(.3, .028, 12, 48), [0, -.55, .345 * s]).add('gloss', p[0], new T.CylinderGeometry(.3, .3, .06, 40), [0, -.55, .335 * s], [Math.PI / 2, 0, 0]);
      for (let i = 0; i < 24; i++) { const a = i / 24 * TAU; k.add('metal', GOLD, sph(.018, 8, 6), [Math.cos(a) * .422, -.55 + Math.sin(a) * .422, 0]); } return k; },
    quaThong: () => { const k = new Kit().loop(-.12); k.add('matte', '#4a2b17', sph(.22), [0, -.56, 0], [0, 0, 0], [1, 1.75, 1]);
      for (let i = 0; i < 96; i++) { const t = i / 96, a = i * 2.39996, y = -.2 - t * .74, r = .31 * Math.pow(Math.sin(Math.PI * (.1 + t * .86)), .75), tilt = .9 - t * .8; const g = new T.SphereGeometry(.085, 10, 7); k.add('matte', (x, yy, z) => z > .035 ? '#e9eefb' : '#8a5a33', g, [Math.sin(a) * r, y, Math.cos(a) * r], [tilt, a, 0], [1, .3, 1.15]); }
      return k.bow(-.13, .06, .9, '#c8202f'); },
    hopQua: p => { const k = new Kit().loop(-.1);
      k.add('satin', p[0], box(.74, .62, .74), [0, -.68, 0]).add('satin', p[0], box(.8, .14, .8), [0, -.33, 0]).add('satin', p[2], new T.BoxGeometry(.812, .15, .15), [0, -.33, 0]).add('satin', p[2], new T.BoxGeometry(.15, .15, .812), [0, -.33, 0]).add('satin', p[2], new T.BoxGeometry(.75, .62, .15), [0, -.68, 0]);
      for (const s of [1, -1]) k.add('matte', '#fffaf0', box(.5, .5, .02, .008), [0, -.69, .378 * s]); k.pic('q', .22, -.69, .392); k.bow(-.21, 0, 1.35, p[2], false); for (const a of [.8, 2.4]) k.add('satin', p[2], new T.TorusGeometry(.1, .034, 10, 22), [Math.sin(a) * .15, -.19, Math.cos(a) * .15], [0, a, .2], [1.6, 1, 1.6]); return k; },
    chimCanhCut: p => { const k = new Kit().loop(-.08);
      k.add('fluff', '#1d2547', sph(.29), [0, -.7, 0], [0, 0, 0], [1, 1.05, .92]).add('fluff', '#fffaf0', sph(.23), [0, -.72, .085], [0, 0, 0], [1, 1.1, .9]).add('fluff', '#1d2547', sph(.235), [0, -.38, 0]).add('fluff', '#fffaf0', sph(.115), [-.08, -.4, .13], [0, 0, 0], [1, 1.1, .92]).add('fluff', '#fffaf0', sph(.115), [.08, -.4, .13], [0, 0, 0], [1, 1.1, .92]).add('fluff', '#fffaf0', sph(.1), [0, -.375, .137], [0, 0, 0], [1, 1, .98]).eyes(-.36, .225, .088, .028).add('gloss', '#f0932b', new T.ConeGeometry(.055, .13, 16), [0, -.43, .28], [Math.PI / 2, 0, 0], [1.2, 1, .7]);
      for (const s of [-1, 1]) k.add('fluff', '#1d2547', sph(.1), [s * .3, -.68, .02], [0, 0, s * .5], [.42, 1.9, .9]).add('gloss', '#f0932b', sph(.095), [s * .12, -.98, .13], [0, 0, 0], [1, .35, 1.4]);
      return k.scarf(-.555, .2, p[0], p[2]).hat(-.22, .95); },
    cauTuyet: p => { const k = new Kit().loop(-.08);
      k.add('glass', '#dfefff', sph(.4, 48, 32), [0, -.48, 0]).pic('o', .285, -.48, .012).add('metal', GOLD, new T.TorusGeometry(.29, .016, 10, 48), [0, -.48, 0]).add('fluff', '#ffffff', sph(.35, 32, 12), [0, -.76, 0], [0, 0, 0], [.86, .28, .86]).add('gloss', p[0], new T.CylinderGeometry(.31, .39, .17, 40), [0, -.9, 0]).add('metal', GOLD, new T.TorusGeometry(.325, .025, 10, 48), [0, -.815, 0], [Math.PI / 2, 0, 0]).add('metal', GOLD, new T.TorusGeometry(.385, .02, 10, 48), [0, -.975, 0], [Math.PI / 2, 0, 0]);
      let s = 7; const R = () => (s = s * 16807 % 2147483647) / 2147483647; for (let i = 0; i < 46; i++) { const a = R() * TAU, y = R() * 2 - 1, r = .3 + R() * .07, q = Math.sqrt(1 - y * y) * r; k.add('fluff', '#ffffff', sph(.008 + R() * .009, 6, 5), [Math.sin(a) * q, -.48 + y * r, Math.cos(a) * q]); } return k; },
    tatNoel: p => { const s = new T.Shape(); s.moveTo(-.19, .33); s.lineTo(.17, .33); s.lineTo(.17, -.02); s.bezierCurveTo(.17, -.12, .3, -.13, .38, -.2); s.bezierCurveTo(.5, -.31, .42, -.43, .28, -.44); s.lineTo(-.04, -.44); s.bezierCurveTo(-.2, -.44, -.24, -.3, -.21, -.16); s.closePath();
      const c = p[0] === '#ece7da' ? '#c8202f' : p[0], k = new Kit().loop(-.1).add('matte', c, extrude(s, .13, .07, 28), [-.05, -.55, 0]).add('matte', p[2] === '#c8202f' ? '#fff1d6' : p[2], sph(.17, 28, 20), [.285, -.86, 0], [0, 0, -.35], [1.12, .95, .85]).add('matte', p[2] === '#c8202f' ? '#fff1d6' : p[2], sph(.13, 28, 20), [-.19, -.9, 0], [0, 0, 0], [1, 1.05, 1.1]);
      for (const z of [.14, -.14]) for (const y of [-.36, -.52]) k.add('fluff', '#fffaf0', tube([-3, -2, -1, 0, 1, 2, 3].map(i => [-.06 + i * .058, y + (i % 2 ? .035 : -.035), z]), .014, 40, 6));
      return k.add('fluff', '#fffaf0', new T.CapsuleGeometry(.105, .3, 8, 20), [-.06, -.2, 0], [0, 0, Math.PI / 2], [1, 1, 1.5]); },
    timAnh: p => { const k = new Kit().loop(-.16); k.add('gloss', p[0], extrude(heartShape(1.02), .1, .06, 32), [0, -.56, 0]).pic('o', .235, -.5, .122); for (const s of [1, -1]) { k.add('metal', GOLD, new T.TorusGeometry(.245, .022, 10, 48), [0, -.5, .115 * s]); const h = heartShape(.98).getSpacedPoints(44); for (const q of h) k.add('metal', GOLD, sph(.013, 8, 6), [q.x, -.56 + q.y, .105 * s]); } return k; },
    banhGung: () => { const s = new T.Shape(); s.absarc(0, .27, .2, -.95, Math.PI + .95, false); s.bezierCurveTo(-.14, .08, -.2, .08, -.3, .09); s.absarc(-.32, 0, .09, Math.PI / 2, Math.PI * 1.5, false); s.bezierCurveTo(-.22, -.09, -.16, -.08, -.165, -.14); s.bezierCurveTo(-.17, -.24, -.24, -.3, -.27, -.36); s.absarc(-.19, -.4, .09, Math.PI * .85, Math.PI * 1.9, false); s.bezierCurveTo(-.07, -.38, -.04, -.27, 0, -.27); s.bezierCurveTo(.04, -.27, .07, -.38, .104, -.428); s.absarc(.19, -.4, .09, Math.PI * 1.1, Math.PI * 2.15, false); s.bezierCurveTo(.24, -.3, .17, -.24, .165, -.14); s.bezierCurveTo(.16, -.08, .22, -.09, .32, -.09); s.absarc(.32, 0, .09, -Math.PI / 2, Math.PI / 2, false); s.bezierCurveTo(.2, .08, .14, .08, .116, .107);
      const k = new Kit().loop(-.1).add('matte', '#ad6630', extrude(s, .08, .035, 24), [0, -.56, 0]);
      for (const z of [.085, -.085]) { const W = (a, b, n = 7) => k.add('fluff', '#fffaf0', tube(Array.from({ length: n }, (_, i) => { const t = i / (n - 1), dx = b[0] - a[0], dy = b[1] - a[1], l = Math.hypot(dx, dy); return [a[0] + dx * t - dy / l * (i % 2 ? .016 : -.016), a[1] + dy * t - .56 + dx / l * (i % 2 ? .016 : -.016), z]; }), .011, 30, 6)); W([-.34, .07], [-.34, -.07]); W([.34, .07], [.34, -.07]); W([-.27, -.36], [-.12, -.42]); W([.12, -.42], [.27, -.36]); k.add('fluff', '#fffaf0', tube([[-.09, -.34, z], [0, -.39, z], [.09, -.34, z]], .012, 16, 6)); for (const q of [-.07, .07]) k.add('gloss', '#2a1408', sph(.026), [q, -.25, z]); for (const [y, c] of [[-.52, '#2f9d6c'], [-.62, '#c8202f'], [-.72, '#e8b04a']]) k.add('gloss', c, sph(.03), [0, y, z]); k.add('satin', '#c8202f', new T.ConeGeometry(.055, .1, 12), [-.05, -.455, z], [0, 0, -Math.PI / 2], [1, 1, .5]).add('satin', '#c8202f', new T.ConeGeometry(.055, .1, 12), [.05, -.455, z], [0, 0, Math.PI / 2], [1, 1, .5]); } return k; },
    denLong: p => { const k = new Kit().add('metal', GOLD, new T.TorusGeometry(.075, .014, 8, 24), [0, -.07, 0]); const c = p[0] === '#ece7da' ? '#2b2740' : p[1];
      k.add('satin', c, new T.ConeGeometry(.5, .24, 4, 1), [0, -.25, 0], [0, Math.PI / 4, 0]).add('metal', GOLD, sph(.045), [0, -.13, 0]).add('satin', c, box(.7, .05, .7), [0, -.385, 0]).add('satin', c, box(.74, .09, .74), [0, -.95, 0]);
      for (const x of [-1, 1]) for (const z of [-1, 1]) k.add('satin', c, new T.BoxGeometry(.055, .54, .055), [x * .3, -.65, z * .3]);
      k.pic('q', .262, -.65, .29).add('glow', '#ffc65c', new T.BoxGeometry(.012, .5, .53), [.285, -.65, 0]).add('glow', '#ffc65c', new T.BoxGeometry(.012, .5, .53), [-.285, -.65, 0]); for (const x of [-1, 1]) k.add('satin', c, new T.BoxGeometry(.02, .5, .03), [x * .3, -.65, 0]).add('satin', c, new T.BoxGeometry(.02, .03, .53), [x * .3, -.65, 0]);
      return k.add('fluff', '#ffffff', new T.ConeGeometry(.36, .15, 4, 1), [0, -.195, 0], [0, Math.PI / 4, 0]); },
    chimDo: () => { const k = new Kit().loop(-.1); k.add('fluff', '#c8202f', sph(.27), [0, -.62, 0], [.35, 0, 0], [.92, 1.12, 1.12]).add('fluff', '#e8887a', sph(.19), [0, -.66, .13], [0, 0, 0], [.9, 1.1, .85]).add('fluff', '#c8202f', sph(.195), [0, -.33, .08]).add('fluff', '#c8202f', new T.ConeGeometry(.12, .26, 16), [0, -.16, 0], [-.55, 0, 0], [.6, 1, 1.1]).add('fluff', '#20131c', sph(.115), [0, -.36, .185], [0, 0, 0], [1.1, .95, .7]).eyes(-.3, .225, .085, .027).add('gloss', '#f0932b', new T.ConeGeometry(.055, .15, 14), [0, -.36, .32], [Math.PI / 2, 0, 0]).add('fluff', '#8f1626', box(.16, .4, .04, .015), [0, -.82, -.3], [-.75, 0, 0]);
      for (const s of [-1, 1]) k.add('fluff', '#9d1a29', sph(.17), [s * .235, -.62, -.02], [.5, 0, s * .12], [.32, 1.25, .95]).add('gloss', '#a8641c', tube([[s * .08, -.88, .05], [s * .08, -.96, .06], [s * .1, -.985, .14]], .014, 10, 6)); return k; },
    saoAnh: p => { const k = new Kit().loop(-.1); k.add('gloss', p[0], extrude(starShape(.5, .27), .09, .05, 4), [0, -.58, 0]).pic('o', .205, -.58, .112); for (const s of [1, -1]) k.add('metal', GOLD, new T.TorusGeometry(.215, .022, 10, 44), [0, -.58, .1 * s]); for (let i = 0; i < 5; i++) { const a = Math.PI / 2 + i * TAU / 5; k.add('metal', GOLD, sph(.045), [Math.cos(a) * .53, -.58 + Math.sin(a) * .53, 0]); } return k; },
    chuong: () => { const pts = [[0, .36], [.07, .352], [.15, .3], [.195, .16], [.222, -.05], [.27, -.2], [.36, -.31], [.39, -.36]].map(q => new T.Vector2(...q)); const k = new Kit().loop(-.12); k.add('metal', GOLD, new T.LatheGeometry(new T.SplineCurve(pts).getPoints(60), 48), [0, -.55, 0]).add('metal', GOLD, new T.TorusGeometry(.388, .02, 10, 48), [0, -.908, 0], [Math.PI / 2, 0, 0]).add('metal', '#c98a24', sph(.085), [0, -.94, 0]).add('metal', GOLD, new T.TorusGeometry(.232, .012, 8, 44), [0, -.6, 0], [Math.PI / 2, 0, 0]);
      k.bow(-.16, .1, 1.35, '#c8202f'); for (const s of [-1, 1]) k.add('satin', '#1f7a4d', sph(.1), [s * .13, -.2, .14], [0, 0, s * -.5], [1.4, .6, .25]); return k; },
    ngoiNha: p => { const k = new Kit().loop(-.08), s = new T.Shape(); s.moveTo(-.33, -.3); s.lineTo(.33, -.3); s.lineTo(.33, .12); s.lineTo(0, .42); s.lineTo(-.33, .12); s.closePath();
      k.add('matte', '#a85a3a', extrude(s, .54, .01, 2), [0, -.65, 0]); for (const q of [-1, 1]) k.add('fluff', '#ffffff', box(.54, .07, .72, .025), [q * .2, -.375, 0], [0, 0, q * -.74]); k.add('matte', '#7a3b2a', new T.BoxGeometry(.11, .24, .11), [.2, -.24, -.1]).add('fluff', '#ffffff', box(.15, .05, .15), [.2, -.12, -.1]);
      for (const z of [1, -1]) k.add('matte', '#fffaf0', box(.44, .44, .02, .006), [0, -.67, .286 * z]); k.pic('q', .195, -.67, .3); for (const q of [-1, 1]) { k.add('glow', '#ffd36b', new T.BoxGeometry(.01, .17, .17), [q * .342, -.66, .11]).add('glow', '#ffd36b', new T.BoxGeometry(.01, .17, .17), [q * .342, -.66, -.13]); }
      return k.add('fluff', '#ffffff', box(.86, .06, .76, .025), [0, -.965, 0]); },
    gauNau: p => { const k = new Kit().loop(-.06), b = '#a66a3c', l = '#efd0a4'; k.add('fluff', b, sph(.27), [0, -.75, 0]).add('fluff', l, sph(.18), [0, -.77, .13], [0, 0, 0], [1, 1.05, .8]).add('fluff', b, sph(.26), [0, -.4, 0], [0, 0, 0], [1.05, .95, .95]).add('fluff', l, sph(.115), [0, -.46, .19], [0, 0, 0], [1.15, .85, .8]).add('gloss', '#2a1408', sph(.036), [0, -.425, .285], [0, 0, 0], [1.3, .85, .8]).eyes(-.37, .225, .1, .03);
      for (const s of [-1, 1]) k.add('fluff', b, sph(.09), [s * .215, -.225, -.01]).add('fluff', l, sph(.052), [s * .218, -.225, .055]).add('fluff', b, sph(.09), [s * .24, -.68, .1], [0, 0, s * .6], [.8, 1.45, .85]).add('fluff', b, sph(.1), [s * .16, -.95, .12], [0, 0, 0], [1, .85, 1.15]).add('fluff', l, sph(.055), [s * .16, -.95, .215], [0, 0, 0], [1, 1, .4]);
      return k.scarf(-.6, .195, p[0] === '#ece7da' ? '#c8202f' : p[0], p[2]).hat(-.2, .85); },
    vongAnh: () => { const k = new Kit().loop(-.12); k.add('matte', '#14573a', new T.TorusGeometry(.35, .085, 12, 48), [0, -.57, 0]); let s = 3; const R = () => (s = s * 16807 % 2147483647) / 2147483647;
      for (let i = 0; i < 230; i++) { const a = R() * TAU, b = R() * TAU, r = .35 + Math.cos(b) * .085; k.add('matte', ['#1f7a4d', '#2f9a62', '#17603d', '#49b27a'][i % 4], new T.ConeGeometry(.016, .13, 4), [Math.cos(a) * r, -.57 + Math.sin(a) * r, Math.sin(b) * .09], [Math.sin(b) * 1.2, 0, a - Math.PI / 2 + Math.cos(b) * -.9 + (R() - .5)]); }
      for (let i = 0; i < 18; i++) { const a = i / 18 * TAU + .1; k.add('gloss', '#d8202c', sph(.034, 12, 10), [Math.cos(a) * (.35 + (i % 3 - 1) * .045), -.57 + Math.sin(a) * (.35 + (i % 3 - 1) * .045), (i % 2 ? 1 : -1) * .105]); }
      for (const z of [1, -1]) k.add('metal', GOLD, new T.TorusGeometry(.262, .016, 10, 48), [0, -.57, .012 * z]); return k.pic('o', .26, -.57, .012).bow(-.9, .12, 1.3, '#c8202f'); },
    keoGay: p => { const c = p[0] === '#ece7da' ? '#c8202f' : p[0], pts = []; for (let i = 0; i <= 12; i++) pts.push([-.16, -.95 + i * .052, 0]); for (let i = 1; i <= 12; i++) { const a = Math.PI - i / 12 * Math.PI * 1.08; pts.push([.02 + Math.cos(a) * .18, -.326 + Math.sin(a) * .19, 0]); } pts.push([.2, -.4, 0]);
      const g = tube(pts, .072, 220, 20), n = g.index.count / 3; const f = g.toNonIndexed(); let i = -1; const colr = () => { i++; const q = Math.floor(i / 2), u = Math.floor(q / 20) / 220, a = (q % 20) / 20; return ((u * 11 + a) % 1) < .5 ? c : '#fffaf0'; };
      const k = new Kit().loop(-.14).add('gloss', colr, f); for (const [x, y, z] of [[-.16, -.95, 0], [.2, -.4, 0]]) k.add('gloss', '#fffaf0', sph(.072, 20, 14), [x, y, z]); return k.bow(-.62, .08, 1.15, '#1f7a4d').add('gloss', '#d8202c', sph(.035), [-.02, -.6, .14]); },
    bongSoc: p => new Kit().cap().add('gloss', p[0], new T.SphereGeometry(.42, 48, 14, 0, TAU, 0, 1.1), [0, -.55, 0]).add('metal', GOLD, new T.SphereGeometry(.424, 48, 3, 0, TAU, 1.1, .16), [0, -.55, 0]).add('gloss', p[2], new T.SphereGeometry(.42, 48, 8, 0, TAU, 1.26, .62), [0, -.55, 0]).add('metal', GOLD, new T.SphereGeometry(.424, 48, 3, 0, TAU, 1.88, .16), [0, -.55, 0]).add('gloss', p[0], new T.SphereGeometry(.42, 48, 14, 0, TAU, 2.04, 1.11), [0, -.55, 0]).add('metal', p[0] === '#ece7da' ? '#c8202f' : GOLD, tube(Array.from({ length: 48 }, (_, i) => { const a = i / 48 * TAU; return [Math.sin(a) * .418, -.55 + (i % 4 < 2 ? 1 : -1) * (i % 2 ? .05 : .03), Math.cos(a) * .418]; }), .012, 240, 6, true)),
    nguoiTuyet: p => { const k = new Kit().loop(-.05); k.add('fluff', '#ffffff', sph(.29), [0, -.73, 0], [0, 0, 0], [1, .95, 1]).add('fluff', '#ffffff', sph(.21), [0, -.38, 0]).eyes(-.34, .185, .07, .024).add('matte', '#ec7a24', new T.ConeGeometry(.032, .2, 14), [0, -.39, .28], [Math.PI / 2, 0, 0]); for (let i = -2; i <= 2; i++) k.add('gloss', '#1b1420', sph(.012, 8, 6), [i * .03, -.455 + Math.abs(i) * .011, .19]); for (const y of [-.64, -.75, -.86]) k.add('gloss', '#1b1420', sph(.025), [0, y, .275 - Math.abs(y + .73) * .12]);
      for (const s of [-1, 1]) k.add('matte', '#5a3820', tube([[s * .25, -.68, 0], [s * .38, -.58, .02], [s * .45, -.5, .03]], .016, 12, 6)).add('matte', '#5a3820', tube([[s * .39, -.57, .02], [s * .46, -.59, .03]], .011, 6, 6));
      return k.scarf(-.545, .165, p[0] === '#ece7da' ? '#c8202f' : p[0], p[2]).add('satin', '#231f36', new T.CylinderGeometry(.15, .15, .19, 30), [0, -.13, 0]).add('satin', '#231f36', new T.CylinderGeometry(.24, .24, .022, 36), [0, -.225, 0]).add('satin', '#c8202f', new T.CylinderGeometry(.154, .154, .05, 30), [0, -.19, 0]); },
    gangTay: p => { const s = new T.Shape(); s.moveTo(-.2, .28); s.lineTo(.18, .28); s.lineTo(.2, .1); s.bezierCurveTo(.28, .2, .42, .2, .42, .08); s.bezierCurveTo(.42, -.04, .28, -.1, .23, -.2); s.bezierCurveTo(.2, -.44, -.22, -.46, -.25, -.2); s.closePath(); const k = new Kit().loop(-.1).add('matte', p[0], extrude(s, .1, .07, 26), [-.05, -.52, 0]);
      for (const z of [.13, -.13]) for (let i = 0; i < 6; i++) { const a = i * Math.PI / 3; k.add('fluff', p[2], new T.CapsuleGeometry(.012, .11, 4, 8), [-.06 + Math.sin(a) * .065, -.62 + Math.cos(a) * .065, z], [0, 0, -a]); for (const q of [-1, 1]) k.add('fluff', p[2], new T.CapsuleGeometry(.009, .035, 4, 8), [-.06 + Math.sin(a + q * .22) * .105, -.62 + Math.cos(a + q * .22) * .105, z], [0, 0, -a - q * .8]); }
      return k.add('fluff', '#fffaf0', new T.CapsuleGeometry(.1, .3, 8, 20), [-.06, -.2, 0], [0, 0, Math.PI / 2], [1, 1, 1.45]); },
    vienKeo: p => { const c = p[0], k = new Kit().loop(-.2); k.add('gloss', (x, y, z) => { const a = Math.atan2(y, x), r = Math.hypot(x, y); return ((a / TAU * 6 + r * 1.6 + 12) % 1) < .5 ? c : p[2]; }, sph(.29, 96, 64), [0, -.55, 0], [0, 0, 0], [1, 1, .8]);
      for (const s of [-1, 1]) { for (let i = 0; i < 9; i++) { const a = (i - 4) * .17; k.add('satin', i % 2 ? c : p[2], new T.ConeGeometry(.05, .24, 4), [s * (.29 + Math.cos(a) * .1), -.55 + Math.sin(a) * .13, 0], [0, 0, s * (Math.PI / 2) + a * s * 1.0], [1, 1, .5]); } k.add('metal', GOLD, new T.TorusGeometry(.05, .016, 8, 20), [s * .285, -.55, 0], [0, Math.PI / 2, 0]); } return k; },
    bongTuyet: () => { const k = new Kit().loop(-.1), c = '#d9ecff'; for (let i = 0; i < 6; i++) { const a = i * Math.PI / 3, at = (r, d = 0) => [Math.sin(a) * r + Math.cos(a) * d, -.56 + Math.cos(a) * r - Math.sin(a) * d, 0]; k.add('gloss', c, new T.CapsuleGeometry(.024, .4, 4, 10), at(.2), [0, 0, -a]).add('metal', '#ffffff', sph(.036, 12, 10), at(.43)); for (const [r, l] of [[.17, .09], [.28, .12], [.37, .07]]) for (const s of [-1, 1]) k.add('gloss', c, new T.CapsuleGeometry(.016, l, 4, 8), at(r + l * .42, s * l * .45), [0, 0, -a - s * .82]); } k.add('gloss', '#ffffff', new T.IcosahedronGeometry(.085, 0), [0, -.56, 0]); return k; }
  };
  const ORDER = ['khungAnh', 'tuanLoc', 'bongAnh', 'quaThong', 'hopQua', 'chimCanhCut', 'cauTuyet', 'tatNoel', 'timAnh', 'banhGung', 'denLong', 'chimDo', 'saoAnh', 'chuong', 'ngoiNha', 'gauNau', 'vongAnh', 'keoGay', 'nguoiTuyet', 'bongSoc', 'gangTay', 'vienKeo', 'bongTuyet'];
  const NAMES = { khungAnh: 'Khung ảnh', tuanLoc: 'Tuần lộc', bongAnh: 'Quả châu có ảnh', quaThong: 'Quả thông', hopQua: 'Hộp quà có ảnh', chimCanhCut: 'Chim cánh cụt', cauTuyet: 'Quả cầu tuyết có ảnh', tatNoel: 'Tất Noel', timAnh: 'Trái tim có ảnh', banhGung: 'Bánh gừng', denLong: 'Đèn lồng có ảnh', chimDo: 'Chim đỏ', saoAnh: 'Ngôi sao có ảnh', chuong: 'Chuông vàng', ngoiNha: 'Ngôi nhà có ảnh', gauNau: 'Gấu nâu', vongAnh: 'Vòng nguyệt quế có ảnh', keoGay: 'Kẹo gậy', nguoiTuyet: 'Người tuyết', bongSoc: 'Quả châu sọc', gangTay: 'Găng tay', vienKeo: 'Viên kẹo', bongTuyet: 'Bông tuyết' };

  let M = null; const cache = {};
  function mats() {
    const S = (o) => new T.MeshStandardMaterial({ vertexColors: true, ...o });
    return M = M || { matte: S({ roughness: .85 }), fluff: S({ roughness: .95, envMapIntensity: .8 }), satin: S({ roughness: .42, metalness: .08 }), gloss: S({ roughness: .14, metalness: .12, envMapIntensity: 1.25 }), metal: S({ roughness: .22, metalness: 1, envMapIntensity: 1.5, side: T.DoubleSide }), glass: new T.MeshPhysicalMaterial({ color: '#eaf5ff', roughness: .03, metalness: 0, transparent: true, opacity: .2, depthWrite: false, envMapIntensity: 2.2, specularIntensity: 1 }), glow: new T.MeshBasicMaterial({ vertexColors: true }) };
  }
  function build(kind, pal) {
    const key = kind + pal; if (cache[key]) return cache[key]; const k = KINDS[kind](P[pal]), out = { geo: {}, photo: null };
    for (const m in k.b) out.geo[m] = T.mergeGeometries(k.b[m]); if (k.photo.length) out.photo = T.mergeGeometries(k.photo); return cache[key] = out;
  }
  window.Mon = {
    order: ORDER, names: NAMES,
    /* no: số thứ tự (quyết định màu), pick: loại người dùng chọn hoặc -1, tex: ảnh đã thành texture */
    make(no, pick, tex) {
      const n = ORDER.length, i = pick >= 0 && pick < n ? pick : no % n, pal = (no + Math.floor(no / n) * 3) % P.length, b = build(ORDER[i], pal), g = new T.Group(), m = mats();
      for (const k in b.geo) { const x = new T.Mesh(b.geo[k], m[k]); if (k === 'glass') x.renderOrder = 3; g.add(x); }
      if (b.photo) { g.userData.photoMat = new T.MeshStandardMaterial({ map: tex || null, color: tex ? '#ffffff' : '#d9b46a', roughness: .5, emissive: '#ffffff', emissiveMap: tex || null, emissiveIntensity: tex ? .3 : 0 }); g.add(new T.Mesh(b.photo, g.userData.photoMat)); }
      g.userData.kind = ORDER[i]; return g;
    },
    hasPhoto: i => !!build(ORDER[i], 0).photo,
    kit: { Kit, sph, extrude, tube, box, roundRect, heartShape, mats, GOLD }   // dùng chung cho quà, xe trượt, rương
  };
})();
