/* Làng bánh gừng quanh cây thông: nhà kẹo sáng đèn và những người bánh quy đi lại, đi chợ, nướng kẹo bên lửa trại, trượt băng, ném tuyết...
   Số nhà không đổi, số người chỉnh ở phần lang trong noi-dung.js. Nhà nằm giữa ống kính và cây thì tự lún xuống tuyết để không che cây. */
window.Village = (() => {
  const T = THREE, TAU = Math.PI * 2, { Kit, heartShape, roundRect, GOLD } = Mon.kit, Q = Object.assign({ bat: true, nguoi: 30 }, window.NOI_DUNG?.lang || {});
  /* khối dựng nhẹ hơn đồ treo trên cây, vì cả làng có tới mấy trăm món nhỏ */
  const lo = matchMedia('(pointer:coarse)').matches ? .72 : 1, sg = (n, m = 4) => Math.max(m, Math.round(n * lo));
  const sph = (r, w = 12, h = 8) => new T.SphereGeometry(r, sg(w * .8, 6), sg(h * .8, 4)), cap = (r, l, c = 3, n = 8) => new T.CapsuleGeometry(r, l, lo < 1 ? 1 : 2, sg(n * .85, 5));
  const tube = (P, r, seg = 24, rad = 6, closed = false) => new T.TubeGeometry(new T.CatmullRomCurve3(P.map(q => new T.Vector3(...q)), closed), sg(seg * .8, 6), r, sg(rad * .8, 4), closed);
  const extrude = (shape, d, bev = .03, seg = 6) => { const g = new T.ExtrudeGeometry(shape, { depth: d, bevelEnabled: true, bevelThickness: bev, bevelSize: bev, bevelSegments: 1, curveSegments: sg(seg, 3) }); g.translate(0, 0, -d / 2); return T.toCreasedNormals(g, .7); };
  const box = (w, h, d, r = .02) => { const g = new T.ExtrudeGeometry(roundRect(w - r * 2, h - r * 2, r), { depth: d - r * 2, bevelEnabled: true, bevelThickness: r, bevelSize: r, bevelSegments: r > .06 ? 2 : 1, curveSegments: r > .06 ? 2 : 1 }); g.translate(0, 0, -(d - r * 2) / 2); return T.toCreasedNormals(g, 1.1); };
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v)), mix = (a, b, t) => a + (b - a) * t, sm = t => { t = clamp(t, 0, 1); return t * t * (3 - 2 * t); }, wrap = a => ((a + Math.PI) % TAU + TAU) % TAU - Math.PI;
  const calm = matchMedia('(prefers-reduced-motion:reduce)').matches; let seed = 77; const R = () => (seed = seed * 16807 % 2147483647) / 2147483647, pick = a => a[R() * a.length | 0];
  const BIS = '#b5662b', BIS2 = '#99501f', DARK = '#6b3415', ICE = '#fff8f0', RED = '#d4202c', GREEN = '#1f8a4c', CANDY = ['#e0242f', '#2f9e4f', '#f2b01e', '#2b7fd0', '#ee6fa2', '#8b52c7'];
  const FRONT = .35, BACK = FRONT + Math.PI, STREET = 9.55, HOUSE_R = 13;   // FRONT: hướng nhìn lúc mới mở trang
  let root, M, houses = [], people = [], walkers = [], fixed = [], smokeP, smokes = [], bodies = [], arms, legs, shadows, items = {}, ball, puffs = [], sets = [], heart, fire, fireGlow, H = null;
  const pol = (a, r) => [Math.sin(a) * r, Math.cos(a) * r];

  /* ---------- Bánh kẹo dùng chung ---------- */
  const stripe = (c = RED, f = 4.4) => (x, y) => (((y + x * .7) * f % 1) + 1) % 1 < .5 ? c : ICE;
  function cane(k, x, y, z, h, r, c, side = 1, ry = 0) {   // cây kẹo gậy
    const w = h * .2, p = [[0, 0, 0], [0, h * .35, 0], [0, h * .72, 0]]; for (let i = 0; i <= 8; i++) { const a = Math.PI - i / 8 * Math.PI; p.push([side * (w + Math.cos(a) * w), h * .8 + Math.sin(a) * w, 0]); } p.push([side * w * 2, h * .7, 0]);
    k.add('g', stripe(c, 3.2 / h * 1.6), tube(p, r, 46, 8), [x, y, z], [0, ry, 0]); k.add('g', ICE, sph(r, 9, 7), [x + side * w * 2 * Math.cos(ry), y + h * .7, z - side * w * 2 * Math.sin(ry)]); return k;
  }
  const drop = (k, c, x, y, z, s = .1) => k.add('g', c, new T.SphereGeometry(s, sg(9, 6), 4, 0, TAU, 0, Math.PI / 2).scale(1, 1.25, 1), [x, y, z]);
  const lolly = (k, x, z, h, r, c, ry = 0) => k.add('g', ICE, new T.CylinderGeometry(.035, .035, h, 8), [x, h / 2, z]).add('g', (a, b) => ((Math.atan2(b, a) / TAU + Math.hypot(a, b) / r * 1.25 + 4) % 1) < .5 ? c : ICE, new T.SphereGeometry(r, sg(44, 30), sg(26, 18)).rotateX(Math.PI / 2), [x, h + r * .8, z], [0, ry, 0], [1, 1, .34]);
  const line = (k, pts, r = .032, c = ICE, seg = 24) => k.add('b', c, tube(pts, r, seg, 6));
  const curl = (x, y, z, s, d = 1) => Array.from({ length: 14 }, (_, i) => { const a = i / 13 * TAU * 1.25, q = s * (1 - i / 17); return [x + d * Math.cos(a) * q, y + Math.sin(a) * q, z]; });
  /* tuyết kem chảy ở mép mái: từ điểm a tới điểm b */
  function drips(k, a, b, n, r, big = .3) { for (let i = 0; i <= n; i++) { const t = i / n, l = big * (.25 + .75 * Math.abs(Math.sin(i * 2.4 + a[0]))), p = [0, 1, 2].map(j => mix(a[j], b[j], t)); k.add('b', ICE, cap(r * (.8 + (i % 3) * .14), l, 3, 8), [p[0], p[1] - l * .42, p[2]]); } }
  function windowAt(k, x, y, z, w, h, arch = true, ry = 0) {   // cửa sổ sáng đèn viền kem
    const K = new Kit(), s = new T.Shape(); s.moveTo(-w / 2, 0); s.lineTo(w / 2, 0); s.lineTo(w / 2, h - (arch ? w / 2 : 0)); arch ? s.absarc(0, h - w / 2, w / 2, 0, Math.PI, false) : s.lineTo(-w / 2, h); s.closePath();
    K.add('w', (a, b) => new T.Color('#f08a1e').lerp(new T.Color('#ffc85a'), clamp(1 - Math.hypot(a, b - h * .45) / h * 1.3, 0, 1)), new T.ShapeGeometry(s, 10), [0, 0, .015]); const P = s.getSpacedPoints(26).map(q => [q.x, q.y, .03]); K.add('b', ICE, tube(P, .05, 60, 7, true)); K.add('b', ICE, new T.BoxGeometry(.04, h, .035), [0, h / 2, .03]).add('b', ICE, new T.BoxGeometry(w, .04, .035), [0, h * .48, .03]).add('b', ICE, cap(.065, w + .06, 4, 8), [0, -.05, .06], [0, 0, Math.PI / 2]);
    const m = new T.Matrix4().compose(new T.Vector3(x, y, z), new T.Quaternion().setFromEuler(new T.Euler(0, ry, 0)), new T.Vector3(1, 1, 1)); for (const n in K.b) for (const g of K.b[n]) { g.applyMatrix4(m); (k.b[n] ||= []).push(g); }
  }
  function door(k, x, z, w = .72, h = 1.25) {
    const s = new T.Shape(); s.moveTo(-w / 2, 0); s.lineTo(w / 2, 0); s.lineTo(w / 2, h - w / 2); s.absarc(0, h - w / 2, w / 2, 0, Math.PI, false); s.closePath(); k.add('b', DARK, extrude(s, .06, .015, 10), [x, .12, z]);
    for (const q of [-.17, 0, .17]) k.add('b', '#4f240d', new T.BoxGeometry(.018, h * .72, .02), [x + q * w / .72, .12 + h * .4, z + .05]); const P = [[-w / 2 - .05, 0], [-w / 2 - .05, h - w / 2]]; for (let i = 0; i <= 10; i++) { const a = Math.PI - i / 10 * Math.PI; P.push([Math.cos(a) * (w / 2 + .05), h - w / 2 + Math.sin(a) * (w / 2 + .05)]); } P.push([w / 2 + .05, 0]);
    line(k, P.map(q => [x + q[0], .12 + q[1], z + .05]), .062, ICE, 44); k.add('g', GOLD, sph(.04, 10, 8), [x + w * .3, .12 + h * .42, z + .09]); k.add('w', '#ffb545', new T.CircleGeometry(.12, 16), [x, .12 + h * .72, z + .062]).add('b', ICE, new T.TorusGeometry(.12, .022, 6, 20), [x, .12 + h * .72, z + .06]);
    for (let i = 0; i < 2; i++) k.add('b', '#efe3da', box(w + .5 - i * .22, .1, .3, .03), [x, .05 + i * .09, z + .34 - i * .2]);
  }
  const wreath = (k, x, y, z, r) => { for (let i = 0; i < 14; i++) { const a = i / 14 * TAU; k.add('b', i % 2 ? '#1d6b40' : '#2c8a55', sph(r * .3, 8, 6), [x + Math.cos(a) * r, y + Math.sin(a) * r, z]); if (i % 3 === 0) k.add('g', RED, sph(r * .16, 8, 6), [x + Math.cos(a) * r, y + Math.sin(a) * r, z + r * .28]); } return k.bow(y - r, z + r * .3, r * 1.6, RED, true); };
  function chimney(k, x, y, z) { k.add('b', '#a8412f', box(.46, 1.1, .46, .03), [x, y, z]); for (let i = 0; i < 4; i++) k.add('b', '#7f2c20', new T.BoxGeometry(.48, .022, .48), [x, y - .36 + i * .24, z]); k.add('b', ICE, box(.62, .18, .62, .08), [x, y + .6, z]); for (const s of [-1, 1]) k.add('b', ICE, cap(.07, .16, 3, 8), [x + s * .2, y + .46, z + .27]); return [x, y + .8, z]; }
  const spread = k => { k.bow = Kit.prototype.bow; return k; };
  const remap = k => { for (const [a, b] of [['satin', 'g'], ['gloss', 'g'], ['metal', 'g'], ['matte', 'b'], ['fluff', 'b'], ['glow', 'w']]) if (k.b[a]) { (k.b[b] ||= []).push(...k.b[a]); delete k.b[a]; } return k; };

  /* ---------- Ba kiểu nhà ---------- */
  function gable(k, w, h, d, up, over = .28) {   // tường hồi quay ra trước, mái dốc hai bên phủ kem
    const s = new T.Shape(); s.moveTo(-w / 2, 0); s.lineTo(w / 2, 0); s.lineTo(w / 2, h); s.lineTo(0, h + up); s.lineTo(-w / 2, h); s.closePath(); k.add('b', BIS, extrude(s, d, .03, 4));
    const L = Math.hypot(w / 2, up), an = Math.atan2(up, w / 2), len = L + over; for (const q of [-1, 1]) {
      const cx = q * Math.cos(an) * len / 2, cy = h + up - Math.sin(an) * len / 2, nx = q * Math.sin(an), ny = Math.cos(an);
      k.add('b', BIS2, box(len, .12, d + .5, .04), [cx + nx * .06, cy + ny * .06, 0], [0, 0, -q * an]).add('b', ICE, box(len + .06, .2, d + .62, .09), [cx + nx * .2, cy + ny * .2, 0], [0, 0, -q * an]);
      const ex = q * Math.cos(an) * len, ey = h + up - Math.sin(an) * len + .12; drips(k, [ex, ey, -d / 2 - .25], [ex, ey, d / 2 + .25], 9, .09, .34);
      const F = d / 2 + .3; drips(k, [q * .1, h + up + .08, F], [ex, ey + .02, F], 8, .085, .26); for (let i = 1; i < 7; i++) { const t = i / 7; drop(k, CANDY[(i + (q > 0 ? 3 : 0)) % 6], mix(0, ex, t) + nx * .3, mix(h + up, ey - .12, t) + ny * .3, F - .1, .1); }
    }
    k.add('b', ICE, cap(.14, d + .4, 4, 10), [0, h + up + .24, 0], [Math.PI / 2, 0, 0]); drop(k, RED, 0, h + up + .34, d / 2 + .16, .14);
    for (const x of [-1, 1]) for (const z of [-1, 1]) k.add('g', stripe(RED, 3), new T.CylinderGeometry(.085, .085, h, 10, 18), [x * w / 2, h / 2, z * d / 2]); k.add('b', ICE, box(w + .5, .12, d + .5, .05), [0, .04, 0]);
  }
  const KINDS = [
    k => {   // nhà lớn mái nhọn, hoa văn kem, cửa sổ tròn
      const w = 3.5, h = 1.9, d = 2.9, z = d / 2 + .05; gable(k, w, h, d, 2.1); door(k, 0, z); windowAt(k, -1.12, .62, z, .62, .92); windowAt(k, 1.12, .62, z, .62, .92); windowAt(k, w / 2 + .05, .7, 0, .8, .85, true, Math.PI / 2); windowAt(k, -w / 2 - .05, .7, 0, .8, .85, true, -Math.PI / 2);
      k.add('w', '#ffb03c', new T.CircleGeometry(.4, 24), [0, 2.62, z + .01]).add('b', ICE, new T.TorusGeometry(.41, .06, 8, 32), [0, 2.62, z + .03]); for (let i = 0; i < 4; i++) k.add('b', ICE, cap(.024, .72, 3, 6), [0, 2.62, z + .03], [0, 0, i * Math.PI / 4]);
      for (const s of [-1, 1]) { line(k, curl(s * .78, 2.1, z + .02, .2, s)); line(k, curl(s * .5, 1.86, z + .02, .13, -s)); line(k, [[s * .95, 1.86, z + .02], [s * 1.15, 1.98, z + .02], [s * 1.42, 1.84, z + .02]]); line(k, curl(s * .36, 3.2, z + .02, .12, s), .026); }
      for (let i = 0; i < 9; i++) drop(k, CANDY[i % 6], -1.4 + i * .35, 1.62, z - .02, .075); remap(wreath(spread(k), 0, 1.66, z + .1, .2)); const c = chimney(k, 1.05, 3.55, -.7); cane(k, -.75, .05, z + .42, 1.25, .06, RED, -1); cane(k, .75, .05, z + .42, 1.25, .06, RED, 1); lolly(k, 2.15, .8, .9, .36, '#e0242f', -.3); for (const [x, q, c2] of [[-2.05, .7, 1], [-1.75, 1.35, 3], [2.05, 1.5, 4]]) drop(k, CANDY[c2], x, 0, q + .3, .24); return { w, d, smoke: c };
    },
    k => {   // nhà mái ngang lợp kem lượn sóng
      const w = 3.7, h = 1.7, d = 2.5, up = 1.75, z = d / 2 + .05, s = new T.Shape(); s.moveTo(-d / 2, 0); s.lineTo(d / 2, 0); s.lineTo(d / 2, h); s.lineTo(0, h + up); s.lineTo(-d / 2, h); s.closePath(); k.add('b', '#c07634', extrude(s, w, .03, 4), [0, 0, 0], [0, Math.PI / 2, 0]);
      const L = Math.hypot(d / 2, up), an = Math.atan2(up, d / 2), len = L + .34; for (const q of [-1, 1]) { const cz = q * Math.cos(an) * len / 2, cy = h + up - Math.sin(an) * len / 2, nz = q * Math.sin(an), ny = Math.cos(an); k.add('b', BIS2, box(w + .5, .14, len, .04), [0, cy + ny * .07, cz + nz * .07], [q * an, 0, 0]); const ez = q * Math.cos(an) * len, ey = h + up - Math.sin(an) * len + .1; drips(k, [-w / 2 - .22, ey, ez], [w / 2 + .22, ey, ez], 13, .095, .3);
        k.add('b', ICE, cap(.12, w + .4, 4, 8), [0, ey + .06, ez], [0, 0, Math.PI / 2]); for (let r = 0; r < 4; r++) { const t = .14 + r * .23, P = []; for (let i = 0; i <= 30; i++) { const x = -w / 2 + i / 30 * w, b = t * len + Math.abs(Math.sin((i / 30 * 5 + (r % 2) * .5) * Math.PI)) * .2; P.push([x, h + up - Math.sin(an) * b + ny * .17, q * Math.cos(an) * b + nz * .17]); } line(k, P, .042, ICE, 90); }
        for (const x of [-1, 1]) { k.add('b', ICE, cap(.13, len, 4, 8), [x * (w / 2 + .22), cy + ny * .14, cz + nz * .14], [q * an + Math.PI / 2, 0, 0]); } }
      k.add('b', ICE, cap(.17, w + .4, 4, 10), [0, h + up + .16, 0], [0, 0, Math.PI / 2]); for (let i = 0; i < 9; i++) drop(k, CANDY[i % 6], -w / 2 + i * w / 8, h + up + .28, 0, .11); k.add('b', ICE, box(w + .4, .12, d + .5, .05), [0, .04, 0]);
      for (const x of [-1, 1]) for (const q of [-1, 1]) k.add('g', stripe('#1f8a4c', 3), new T.CylinderGeometry(.085, .085, h, 10, 18), [x * w / 2, h / 2, q * d / 2]); door(k, -.85, z); windowAt(k, .75, .55, z, 1.05, .82, false); for (const x of [-1, 1]) windowAt(k, x * (w / 2 + .05), .6, 0, .7, .85, true, x * Math.PI / 2);
      for (let i = 0; i < 4; i++) drop(k, CANDY[i + 1], .3 + i * .3, 1.45, z - .02, .08); cane(k, -1.62, .05, z + .3, 1.3, .06, RED, 1); cane(k, 1.62, .05, z + .35, 1.0, .055, GREEN, -1); lolly(k, 2.2, 1.35, 1.1, .4, '#ee6fa2', .3); for (const [x, q, c] of [[.45, 1.75, 0], [1.05, 1.8, 3], [-2.2, 1.1, 2]]) drop(k, CANDY[c], x, 0, q, .22); return { w, d, smoke: chimney(k, -1.1, 3.35, -.5) };
    },
    k => {   // nhà cao hai tầng, chóp kem ốc quế
      const w = 2.5, h = 3.0, d = 2.3, z = d / 2 + .05; gable(k, w, h, d, 1.75, .3); door(k, 0, z, .66, 1.15); windowAt(k, -.72, 1.75, z, .5, .8); windowAt(k, .72, 1.75, z, .5, .8); windowAt(k, 0, 3.05, z, .5, .7); for (const s of [-1, 1]) { windowAt(k, s * (w / 2 + .05), 1.75, .1, .7, .8, true, s * Math.PI / 2); line(k, curl(s * .8, 3.0, z + .02, .15, s)); line(k, curl(s * .82, .75, z + .02, .17, -s)); }
      line(k, Array.from({ length: 25 }, (_, i) => [-w / 2 + i / 24 * w, 1.55 + (i % 2) * .09, z + .02]), .034); for (let i = 0; i < 7; i++) drop(k, CANDY[(i * 2) % 6], -1.05 + i * .35, 1.4, z - .02, .07); remap(wreath(spread(k), 0, 2.2, z + .06, .19)); lolly(k, -1.75, 1.2, .95, .34, '#8b52c7', .2); cane(k, .62, .05, z + .4, 1.15, .055, RED, 1); for (const [x, q, c] of [[1.6, 1.3, 0], [1.75, .8, 2], [-1.65, 1.7, 1]]) drop(k, CANDY[c], x, 0, q, .22); return { w, d, smoke: chimney(k, -.72, 4.2, -.55) };
    },
    k => {   // tháp đồng hồ giữa làng
      gable(k, 2.2, 4.6, 2.2, 2.3, .3); const z = 1.15; door(k, 0, z, .8, 1.35); windowAt(k, 0, 1.95, z, .6, .95); for (const s of [-1, 1]) windowAt(k, s * 1.15, 2, 0, .6, .95, true, s * Math.PI / 2); k.add('w', '#fff0c0', new T.CircleGeometry(.58, 32), [0, 4.05, z + .02]).add('g', RED, new T.TorusGeometry(.6, .085, 8, 40), [0, 4.05, z + .04]); for (let i = 0; i < 12; i++) k.add('b', DARK, sph(i % 3 ? .03 : .05, 8, 6), [Math.sin(i / 12 * TAU) * .46, 4.05 + Math.cos(i / 12 * TAU) * .46, z + .05]); k.add('b', DARK, cap(.026, .3, 3, 6), [.09, 4.16, z + .06], [0, 0, -.7]).add('b', DARK, cap(.02, .4, 3, 6), [0, 4.25, z + .06]);
      for (let i = 0; i < 6; i++) drop(k, CANDY[i], -.9 + i * .36, 3.1, z - .03, .08); return { w: 2.2, d: 2.2 };
    }
  ];
  function lamp(k, x, z) { cane(k, x, 0, z, 2.1, .065, RED, -1); k.add('b', DARK, new T.CylinderGeometry(.12, .16, .05, 8), [x - .84, 1.44, z]).add('w', '#ffc35c', sph(.13, 12, 10), [x - .84, 1.3, z]).add('b', DARK, new T.CylinderGeometry(.1, .06, .05, 8), [x - .84, 1.15, z]).add('b', ICE, new T.SphereGeometry(.17, 12, 6, 0, TAU, 0, 1.5), [x - .84, 1.45, z]).add('b', ICE, sph(.2, 12, 8), [x, 0, z], [0, 0, 0], [1, .5, 1]); }
  const meshes = (k, g = new T.Group()) => { remap(k); for (const n in k.b) g.add(new T.Mesh(T.mergeGeometries(k.b[n]), M[n])); return g; };
  const glow = (c, s, o) => { const q = new T.Sprite(new T.SpriteMaterial({ map: H, color: c, blending: T.AdditiveBlending, depthWrite: false, opacity: o })); q.scale.setScalar(s); q.renderOrder = 3; return q; };

  /* ---------- Người bánh quy ---------- */
  const LOOK = ['#c8202f', '#ee6fa2', '#ffffff', '#1f8a4c', '#2b6fc4', '#f2b01e'];
  function bodyGeo(v) {
    const k = new Kit(), S = '#b8692c', c = LOOK[v]; k.add('b', S, new T.SphereGeometry(.27, sg(18), sg(12)), [0, 1.0, 0], [0, 0, 0], [1, .95, .55]).add('b', S, new T.CapsuleGeometry(.19, .2, 3, sg(14)), [0, .58, 0], [0, 0, 0], [1.02, 1, .68]);
    for (const s of [-1, 1]) k.add('b', '#1d100a', sph(.034, 10, 8), [s * .095, 1.04, .137]).add('b', ICE, sph(.012, 6, 5), [s * .095 + .012, 1.055, .166]).add('b', '#e98374', sph(.04, 10, 8), [s * .155, .95, .118], [0, 0, 0], [1, .8, .4]);
    k.add('b', ICE, tube([[-.085, .945, .14], [-.045, .912, .15], [0, .9, .153], [.045, .912, .15], [.085, .945, .14]], .014, 12, 6)); line(k, Array.from({ length: 13 }, (_, i) => { const a = -.95 + i / 12 * 1.9 + Math.PI / 2; return [Math.cos(a) * .235, 1.0 + Math.sin(a) * .222, .055 + (i % 2) * .025]; }), .016, ICE, 40);
    for (let i = 0; i < 3; i++) k.add('b', CANDY[(v + i * 2) % 6], sph(.036, 10, 8), [0, .7 - i * .115, .137 - Math.abs(i - 1) * .006]);
    line(k, Array.from({ length: 11 }, (_, i) => [-.13 + i * .026, .62 + (i % 2) * .05, -.118 - .012 * Math.cos((i - 5) / 5 * 1.5)]), .015, ICE, 20); k.add('b', ICE, new T.TorusGeometry(.1, .015, 4, 16), [0, 1.02, -.135]);   // hoa văn kem sau lưng
    const hat = (y, s, col) => { const g = new T.ConeGeometry(.2 * s, .4 * s, sg(12), 5).translate(0, .2 * s, 0), P = g.attributes.position; for (let i = 0; i < P.count; i++) { const q = P.getY(i) / (.4 * s); P.setX(i, P.getX(i) + q * q * .14 * s); P.setY(i, P.getY(i) - q * q * q * .08 * s); } g.computeVertexNormals(); k.add('b', col, g, [0, y, 0], [0, 0, 0], [1, 1, .85]).add('b', ICE, new T.TorusGeometry(.19 * s, .048, 5, sg(14)), [0, y + .01, 0], [Math.PI / 2, 0, 0], [1, .85, 1]).add('b', ICE, sph(.065, 9, 7), [.15 * s, y + .32 * s, 0]); }, scarf = (a, b) => k.add('b', a, new T.TorusGeometry(.17, .055, 8, 20), [0, .79, 0], [Math.PI / 2, 0, 0], [1, .75, 1]).add('b', a, new T.BoxGeometry(.1, .26, .04), [.1, .66, .14], [.05, 0, .12]).add('b', b, new T.BoxGeometry(.104, .04, .044), [.117, .57, .145], [.05, 0, .12]);
    if (v === 0) { hat(1.18, 1.05, RED); scarf(GREEN, ICE); }
    if (v === 1) { k.add('b', ICE, new T.CylinderGeometry(.17, .33, .24, 20, 1), [0, .46, 0], [0, 0, 0], [1, 1, .75]); for (let i = 0; i < 12; i++) { const a = i / 12 * TAU; k.add('b', c, sph(.045, 8, 6), [Math.cos(a) * .32, .35, Math.sin(a) * .24]); } for (const s of [-1, 1]) k.add('b', c, sph(.09, 10, 8), [s * .1, 1.27, .04], [0, 0, s * .4], [1.15, .75, .6]); k.add('b', ICE, sph(.04, 8, 6), [0, 1.265, .07]); }
    if (v === 2) { k.add('b', '#ffffff', new T.CylinderGeometry(.17, .15, .16, 18), [0, 1.3, 0]); for (let i = 0; i < 6; i++) k.add('b', '#ffffff', sph(.1, 10, 8), [Math.cos(i / 6 * TAU) * .11, 1.43, Math.sin(i / 6 * TAU) * .11]); k.add('b', '#ffffff', sph(.12, 10, 8), [0, 1.47, 0]).add('b', '#ffffff', box(.3, .34, .03, .04), [0, .52, .135]).add('b', RED, new T.TorusGeometry(.15, .03, 6, 18), [0, .79, 0], [Math.PI / 2, 0, 0], [1, .8, 1]); }
    if (v === 3) { k.add('b', c, new T.SphereGeometry(.255, 18, 9, 0, TAU, 0, 1.35), [0, 1.08, 0], [-.08, 0, 0], [1.03, .98, .72]).add('b', ICE, new T.TorusGeometry(.235, .042, 7, 22), [0, 1.13, 0], [Math.PI / 2 - .08, 0, 0], [1.04, .72, 1]).add('b', ICE, sph(.07, 10, 8), [0, 1.36, 0]); scarf(RED, '#ffd34d'); }
    if (v === 4) { k.add('b', c, new T.CylinderGeometry(.18, .2, .13, 18), [0, 1.24, 0], [0, 0, 0], [1, 1, .8]).add('b', c, new T.CylinderGeometry(.21, .21, .025, 18), [0, 1.18, .07], [0, 0, 0], [1, 1, .95]); for (const [x, y, s] of [[-.11, .88, .06], [-.06, .83, .07], [0, .81, .075], [.06, .83, .07], [.11, .88, .06]]) k.add('b', ICE, sph(s, 10, 8), [x, y, .115], [0, 0, 0], [1, 1, .6]); }
    if (v === 5) { for (const s of [-1, 1]) k.add('b', c, sph(.075, 10, 8), [s * .27, 1.02, 0]); k.add('b', c, new T.TorusGeometry(.275, .024, 6, 20, Math.PI), [0, 1.0, 0]); scarf(c, RED); }
    return T.mergeGeometries(k.b.b);
  }
  const limb = (len, r, cuff) => { const k = new Kit(); k.add('b', '#b8692c', cap(r, len, 5, 12), [0, -len / 2 - r * .2, 0], [0, 0, 0], [1, 1, .85]); const y = -len - r * .15; k.add('b', ICE, tube(Array.from({ length: 13 }, (_, i) => { const a = i / 12 * TAU; return [Math.cos(a) * r * 1.02, y + (i % 2 ? .02 : -.02), Math.sin(a) * r * .88]; }), .014, 30, 5)); return T.mergeGeometries(k.b.b); };
  const _m = new T.Matrix4(), _p = new T.Matrix4(), _r = new T.Matrix4(), _q = new T.Quaternion(), _e = new T.Euler(), _v = new T.Vector3(), _s = new T.Vector3();
  const mat = (out, x, y, z, rx, ry, rz, s, ord = 'YXZ') => out.compose(_v.set(x, y, z), _q.setFromEuler(_e.set(rx, ry, rz, ord)), _s.set(s, s, s));
  /* tư thế: amp độ vung khi đi, l r góc nâng tay [trước, ngang], up nhảy, bend cúi, roll nghiêng, show 0..1 */
  function person(v, s, o = {}) { const p = Object.assign({ v, s, x: 0, z: 0, ry: 0, ph: R() * 6, amp: 0, l: [0, .32], r: [0, .32], tl: [0, .32], tr: [0, .32], up: 0, bend: 0, roll: 0, show: 1, sp: .8 + R() * .35, item: '', off: R() * 9 }, o); people.push(p); return p; }
  function putPerson(p, i) {
    const b = bodies[p.v], k = p.show > .02 ? p.s * p.show : 0, c = Math.sin(p.ph), y = p.up + Math.abs(Math.cos(p.ph)) * .055 * p.amp * p.s; mat(_p, p.x, y, p.z, p.bend, p.ry, p.roll + c * .07 * p.amp, k); b.setMatrixAt(p.bi, _p);
    for (const [n, d, a] of [[0, -1, p.l], [1, 1, p.r]]) { mat(_m, d * .19, .73, 0, -a[0] + d * c * .75 * p.amp, 0, d * a[1], 1, 'ZXY'); arms.setMatrixAt(i * 2 + n, _r.multiplyMatrices(_p, _m)); mat(_m, d * .105, .42, 0, -d * c * .7 * p.amp - p.bend * .9, 0, d * .05, 1); legs.setMatrixAt(i * 2 + n, _r.multiplyMatrices(_p, _m)); }
    mat(_m, p.x, .03, p.z, -Math.PI / 2, 0, 0, k * (1 - clamp(p.up, 0, .6))); shadows.setMatrixAt(i, _m);
    if (p.wi !== undefined) for (const n in items) { const h = p.item === n ? 1 : 0; mat(_m, 0, n === 'gift' ? .66 : .72, n === 'gift' ? .34 : .3, 0, 0, n === 'gift' ? 0 : .25, h); items[n].setMatrixAt(p.wi, _r.multiplyMatrices(_p, _m)); }
  }
  const ease = (p, dt) => { const e = 1 - Math.exp(-dt / 130); for (const [a, b] of [[p.l, p.tl], [p.r, p.tr]]) for (const i of [0, 1]) a[i] += (b[i] - a[i]) * e; };
  const arm = (p, l, r) => { p.tl = l; p.tr = r || l; }, REST = [0, .32], UP = [.25, 2.5], HOLD = [1.25, -.12];
  const face = (p, x, z, dt) => { p.ry += wrap(Math.atan2(x - p.x, z - p.z) - p.ry) * (1 - Math.exp(-dt / 150)); };
  function step(p, x, z, dt, v = 1) {   // bước tới một điểm, trả về true khi đã tới
    const dx = x - p.x, dz = z - p.z, d = Math.hypot(dx, dz), m = p.sp * v * dt / 1000; if (d < Math.max(.05, m)) { p.amp *= .8; return true; } p.x += dx / d * m; p.z += dz / d * m; p.ry += wrap(Math.atan2(dx, dz) - p.ry) * (1 - Math.exp(-dt / 120)); p.ph += m * 6.4 / p.s; p.amp += (1 - p.amp) * (1 - Math.exp(-dt / 120)); return false;
  }

  /* người dân: đi theo con phố vòng, ghé nhà, ghé chợ, đứng ngắm cây rồi lại đi tiếp */
  function plan(p) {
    const live = houses.filter(h => h.up > .9 && !h.far), k = R(); p.st = 'ring'; p.dir = 0;
    if (p.item && live.length || k < .5 && live.length) { const h = pick(live); p.goal = 'home'; p.h = h; p.ta = h.a; p.tr2 = h.door; }
    else if (k < .74 && stall?.up > .9) { p.goal = 'shop'; p.ta = stall.a + (R() - .5) * .12; p.tr2 = stall.r - 1.45 - R() * .7; }
    else { p.goal = 'tree'; p.ta = FRONT + Math.atan2(p.x, p.z) - FRONT + (R() - .5) * 3.4; p.tr2 = STREET - 1.05 - R() * .3; }
  }
  let stall = null;
  function walker(p, dt, t) {
    const a = Math.atan2(p.x, p.z), r = Math.hypot(p.x, p.z);
    if (p.st === 'in') { p.show += (0 - p.show) * (1 - Math.exp(-dt / 160)); if ((p.w -= dt) < 0) { p.item = p.goal === 'home' && R() < .4 ? pick(['gift', 'cane', 'lolly']) : ''; p.st = 'out'; } return; }
    if (p.st === 'out') { p.show = Math.min(1, p.show + dt / 350); arm(p, p.item ? HOLD : REST); if (step(p, ...pol(p.ta, STREET), dt)) plan(p); return; }
    if (p.st === 'act') {
      p.amp *= .86; if ((p.w -= dt) < 0) { arm(p, REST); p.up = 0; if (p.goal === 'shop') p.item = pick(['gift', 'cane', 'lolly']); plan(p); return; }
      if (p.goal === 'tree') { face(p, 0, 0, dt); const j = Math.max(0, Math.sin((t + p.off) * 7)); p.up = p.fun ? j * .16 : 0; arm(p, p.fun ? UP : [.2 + Math.sin(t * 3 + p.off) * .1, .4], [.25, 2.3 + Math.sin(t * 8 + p.off) * .35]); } else { face(p, ...pol(stall.a, stall.r), dt); arm(p, REST, [1.3 + Math.sin(t * 5 + p.off) * .25, .1]); } return;
    }
    if (p.st === 'ring') {   // nhập phố, đi dọc phố tới đúng hướng nhà cần ghé
      const da = wrap(p.ta - a); if (!p.dir) p.dir = Math.sign(da) || 1; const lane = STREET + p.dir * .36 + Math.sin(p.off) * .16; if (Math.abs(da) < .06) { p.st = 'to'; return; } step(p, ...pol(a + p.dir * Math.min(.22, Math.abs(da)), lane + (r - lane) * .5), dt);
      p.wave = Math.max(0, (p.wave || 0) - dt); if (!p.wave) for (const o of walkers) if (o !== p && o.dir === -p.dir && Math.abs(o.x - p.x) + Math.abs(o.z - p.z) < 1.9) { p.wave = 5200; break; }   // gặp nhau thì vẫy tay chào
      arm(p, p.item ? HOLD : REST, p.wave > 3900 ? [.3, 2.35 + Math.sin(t * 13) * .35] : p.item ? HOLD : REST); return;
    }
    if (step(p, ...pol(p.ta, p.tr2), dt)) { if (p.goal === 'home') { p.st = 'in'; p.w = 2600 + R() * 6000; } else { p.st = 'act'; p.w = 2600 + R() * 3600; p.fun = R() < .55; } } else if (p.goal === 'home' && Math.hypot(p.x, p.z) > p.tr2 - .25) p.show = Math.max(.3, p.show - dt / 500);
  }

  /* ---------- Dựng cả làng ---------- */
  function build() {
    if (!Q.bat) return; root = new T.Group(); T3.add(root); const few = T3.phone, N = clamp(Q.nguoi | 0, 0, 60);
    M = { b: new T.MeshStandardMaterial({ vertexColors: true, roughness: .74, envMapIntensity: .75 }), g: new T.MeshStandardMaterial({ vertexColors: true, roughness: .24, envMapIntensity: 1.25 }), w: new T.MeshBasicMaterial({ vertexColors: true }) };
    const cv = document.createElement('canvas'); cv.width = cv.height = 128; const c = cv.getContext('2d'), gr = c.createRadialGradient(64, 64, 0, 64, 64, 64); for (let i = 0; i <= 10; i++) gr.addColorStop(i / 10, `rgba(255,255,255,${Math.pow(1 - i / 10, 2.3).toFixed(3)})`); c.fillStyle = gr; c.fillRect(0, 0, 128, 128); H = new T.CanvasTexture(cv);
    const base = KINDS.map((f, i) => { const k = new Kit(), o = f(k); if (i < 3) lamp(k, o.w / 2 + 1.35, o.d / 2 + 1.05); remap(k); o.g = {}; for (const n in k.b) o.g[n] = T.mergeGeometries(k.b[n]); return o; });
    const spots = [[.41, 0], [-.41, 1], [1.0, 2], [-1.0, 0], [1.62, 1], [-1.62, 2], [2.24, 0], [-2.24, 1], [2.84, 2], [-2.84, 0]].map(([a, k]) => [a, k, HOUSE_R]).concat([[.72, 3, 19.5], [-2.55, 3, 19.5]]);
    const shT = document.createElement('canvas'); shT.width = shT.height = 64; const q = shT.getContext('2d'), g2 = q.createRadialGradient(32, 32, 2, 32, 32, 32); g2.addColorStop(0, 'rgba(14,20,60,.62)'); g2.addColorStop(.6, 'rgba(16,24,70,.34)'); g2.addColorStop(1, 'rgba(16,24,70,0)'); q.fillStyle = g2; q.fillRect(0, 0, 64, 64); const shM = new T.MeshBasicMaterial({ map: new T.CanvasTexture(shT), transparent: true, depthWrite: false });
    for (const [a0, kind, r] of spots) {
      const o = base[kind], g = new T.Group(), a = BACK + a0, [x, z] = pol(a, r); for (const n in o.g) g.add(new T.Mesh(o.g[n], M[n])); g.position.set(x, 0, z); g.rotation.y = a + Math.PI + (R() - .5) * .22; const far = r > 15; if (far) g.scale.setScalar(1.12);
      const l1 = glow('#ff8f35', 5.2, .2); l1.position.set(0, 1.1, o.d / 2 + .9); g.add(l1); if (kind < 3) { const l2 = glow('#ffa844', 2.1, .3); l2.position.set(o.w / 2 + .5, 1.3, o.d / 2 + 1.1); g.add(l2); }
      const s = new T.Mesh(new T.PlaneGeometry(o.w + 2.2, o.d + 2.4), shM); s.rotation.x = -Math.PI / 2; s.position.y = .02; s.renderOrder = 1; g.add(s); root.add(g); const h = { g, a, r, up: 1, far, door: r - o.d / 2 - .35, x, z, tall: far ? 8.5 : kind === 2 ? 5.4 : 4.9 }; houses.push(h); if (o.smoke && !calm) for (let i = 0; i < 5; i++) smokes.push({ h, p: o.smoke, t: i / 5 });
    }
    // đường bánh quy: phố vòng và lối vào từng nhà
    const ck = new Kit().add('b', '#a9642f', new T.CylinderGeometry(.33, .36, .07, 10, 1, true).toNonIndexed(), [0, 0, 0]).add('b', '#a9642f', new T.CircleGeometry(.33, 10).rotateX(-Math.PI / 2), [0, .035, 0]); ck.add('b', ICE, new T.TorusGeometry(.25, .025, 3, 10), [0, .035, 0], [Math.PI / 2, 0, 0]); for (let i = 0; i < 4; i++) ck.add('b', i % 2 ? DARK : '#7d3f1a', new T.OctahedronGeometry(.04), [Math.cos(i * 1.7) * .13, .035, Math.sin(i * 1.7) * .13]); const st = []; for (let i = 0; i < 116; i++) { const a = i / 116 * TAU; for (const k of i % 2 ? [-.42, .5] : [.04]) st.push([a + (R() - .5) * .012, STREET + k + (R() - .5) * .1, .8 + R() * .25]); } for (const h of houses) if (!h.far) for (let i = 0; i < 2; i++) st.push([h.a, STREET + 1.05 + i * .62, .85]);
    const cm = new T.InstancedMesh(T.mergeGeometries(ck.b.b), M.b, st.length); st.forEach(([a, r, s], i) => { const [x, z] = pol(a, r); mat(_m, x, -.01, z, 0, R() * 6, 0, s); cm.setMatrixAt(i, _m); }); cm.frustumCulled = false; root.add(cm);

    scenes(few);
    const nw = Math.max(0, N - people.length); for (let i = 0; i < (few ? Math.min(nw, 9) : nw); i++) { const a = i / Math.max(1, nw) * TAU + R() * .5, p = person([0, 1, 3, 4, 5, 0, 3, 1][i % 8], i % 5 === 3 ? .8 : 1.12 + R() * .14); [p.x, p.z] = pol(a, STREET); p.ry = a; walkers.push(p); if (i % 3 === 1) p.item = pick(['gift', 'cane', 'lolly']); plan(p); }
    // tất cả người dùng chung vài khối nên rất nhẹ
    const cnt = LOOK.map(() => 0); people.forEach(p => p.bi = cnt[p.v]++); bodies = LOOK.map((_, v) => new T.InstancedMesh(bodyGeo(v), M.b, Math.max(1, cnt[v]))); arms = new T.InstancedMesh(limb(.21, .078), M.b, people.length * 2 || 1); legs = new T.InstancedMesh(limb(.24, .095), M.b, people.length * 2 || 1);
    shadows = new T.InstancedMesh(new T.PlaneGeometry(.95, .7), shM, people.length || 1); shadows.renderOrder = 2; walkers.forEach((p, i) => p.wi = i); const kg = new Kit().add('b', RED, box(.36, .3, .3, .02)).add('b', '#ffe08a', box(.375, .315, .07, .01)).add('b', '#ffe08a', box(.07, .315, .315, .01)); for (const s of [-1, 1]) kg.add('b', '#ffe08a', sph(.06, 8, 6), [s * .06, .18, 0], [0, 0, s * .5], [1.3, .7, .8]);
    const kc = new Kit(); cane(kc, -.05, -.3, 0, .85, .045, RED, 1); const kl = new Kit(); lolly(kl, 0, 0, .5, .17, '#2b9ad0'); const one = k => { remap(k); return T.mergeGeometries(Object.values(k.b).flat()); }; for (const [n, g] of [['gift', one(kg)], ['cane', one(kc)], ['lolly', one(kl).translate(0, -.3, 0)]]) items[n] = new T.InstancedMesh(g, M.b, walkers.length || 1);
    for (const m of [...bodies, arms, legs, shadows, ...Object.values(items)]) { m.frustumCulled = false; m.instanceMatrix.setUsage(T.DynamicDrawUsage); root.add(m); }
    if (smokes.length) { const g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(new Float32Array(smokes.length * 3), 3)); g.setAttribute('s', new T.BufferAttribute(new Float32Array(smokes.length * 2), 2)); smokeP = new T.Points(g, new T.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { uM: { value: H }, uP: { value: 900 } }, vertexShader: 'attribute vec2 s;uniform float uP;varying float a;void main(){a=s.y;vec4 m=modelViewMatrix*vec4(position,1.);gl_Position=projectionMatrix*m;gl_PointSize=uP*s.x/-m.z;}', fragmentShader: 'uniform sampler2D uM;varying float a;void main(){gl_FragColor=vec4(.80,.82,.95,texture2D(uM,gl_PointCoord).a*a);}' })); smokeP.frustumCulled = false; smokeP.renderOrder = 4; root.add(smokeP); }
    tick(0, 16, FRONT); for (let i = 0; i < 700; i++) for (const p of walkers) walker(p, 40, i * .04);   // cho làng chạy sẵn một lúc để mở ra đã đông vui
  }

  /* ---------- Các góc sinh hoạt cố định giữa những ngôi nhà ---------- */
  function scenes(few) {
    const at = (a, r, f) => { const g = new T.Group(), [x, z] = pol(BACK + a, r); g.position.set(x, 0, z); g.rotation.y = BACK + a + Math.PI; root.add(g); const c = Math.cos(g.rotation.y), s = Math.sin(g.rotation.y); const S = { g, x, z, up: 1, ex: [] }, n = people.length; f(g, (lx, lz) => [x + lx * c + lz * s, z - lx * s + lz * c], g.rotation.y, BACK + a, S); S.p = people.slice(n); sets.push(S); return g; };
    const set = (p, xz, ry) => { [p.x, p.z] = xz; p.ry = ry; return p; };
    // chợ bánh
    at(.71, 12.1, (g, L, ry, a, S) => {
      const k = new Kit(); k.add('b', BIS, box(2.5, .85, .7, .04), [0, .45, 0]).add('b', ICE, box(2.7, .12, .9, .05), [0, .92, 0]); drips(k, [-1.3, .9, .44], [1.3, .9, .44], 9, .06, .16); for (const x of [-1.2, 1.2]) for (const z of [.3, -.75]) k.add('g', stripe(RED, 3), new T.CylinderGeometry(.055, .055, 2.35, 9, 22), [x, 1.18, z]); for (let i = 0; i < 9; i++) { const x = -1.32 + i * .33; k.add('b', i % 2 ? ICE : RED, box(.33, .07, 1.5, .02), [x, 2.44, -.12], [.3, 0, 0]).add('b', i % 2 ? ICE : RED, sph(.165, 12, 8), [x, 2.2, .61], [0, 0, 0], [1, .8, .35]); }
      for (let i = 0; i < 5; i++) { const x = -1 + i * .5; if (i % 2) k.add('b', '#8a4a20', new T.CylinderGeometry(.13, .1, .15, 12), [x, 1.05, .1]).add('g', CANDY[(i + 3) % 6], sph(.14, 12, 9), [x, 1.17, .1], [0, 0, 0], [1, .8, 1]).add('g', RED, sph(.045, 8, 6), [x, 1.3, .1]); else k.add('b', '#c98142', new T.CylinderGeometry(.19, .19, .05, 14), [x, 1.0, .12]).add('b', '#c98142', new T.CylinderGeometry(.17, .17, .05, 14), [x, 1.05, .1]).add('b', ICE, new T.CylinderGeometry(.12, .12, .02, 12), [x, 1.085, .1]); }
      k.add('g', RED, extrude(heartShape(.55), .08, .03, 12), [0, 2.88, .2]); lamp(k, 2.15, .5); meshes(k, g); const l = glow('#ffa040', 3.2, .24); l.position.set(0, 1.5, .5); g.add(l); stall = Object.assign(S, { a, r: 12.1 });
      const v = set(person(2, 1.15), L(0, -.42), ry); fixed.push((dt, t) => { v.ry = ry + Math.sin(t * .7) * .4; v.roll = Math.sin(t * 2.2) * .04; arm(v, [1.35, .1 + Math.sin(t * 2.1) * .2], Math.sin(t * .5) > .2 ? [.3, 2.3 + Math.sin(t * 9) * .3] : [1.2, .1]); });
    });
    // lửa trại nướng kẹo dẻo
    at(few ? Math.PI + .02 : -.71, few ? 12.6 : 11.7, (g, L, ry, a, S) => { S.low = 1;
      const k = new Kit(); for (let i = 0; i < 5; i++) k.add('b', '#6b3a1c', cap(.075, .6, 4, 8), [Math.cos(i * 1.26) * .16, .13, Math.sin(i * 1.26) * .16], [1.15 * Math.sin(i * 1.26), 0, 1.15 * -Math.cos(i * 1.26)]); for (let i = 0; i < 9; i++) k.add('g', CANDY[i % 6], sph(.13, 10, 8), [Math.cos(i / 9 * TAU) * .56, .05, Math.sin(i / 9 * TAU) * .56], [0, 0, 0], [1, .75, 1]); for (const [x, z, r] of few ? [] : [[-1.55, -.5, .5], [1.55, -.5, -.5], [0, -1.6, 0]]) k.add('b', '#7d4522', cap(.17, .8, 5, 10), [x, .16, z], [0, 0, Math.PI / 2]).add('b', ICE, cap(.13, .7, 4, 8), [x, .25, z], [0, 0, Math.PI / 2], [.7, 1, 1]);
      for (const [x, z] of [[-.62, .1], [.62, .1], [0, few ? .72 : -.72]]) k.add('b', '#8a5a34', new T.CylinderGeometry(.014, .014, .62, 6), [x * .82, .72, z * .82], [z ? -Math.sign(z) * .9 * (Math.abs(z) > .5 ? 1 : 0) : 0, 0, x ? Math.sign(x) * -.9 : 0]).add('b', ICE, cap(.05, .05, 4, 8), [x * .5, .58, z * .5]); meshes(k, g);
      fire = new T.Group(); for (const [s, c, y] of [[1, '#ff7a1c', .42], [.7, '#ffb52e', .36], [.42, '#fff0a8', .3]]) { const m = new T.Mesh(new T.SphereGeometry(.3, 12, 10).scale(1, 1.7, 1), new T.MeshBasicMaterial({ color: c })); const P = m.geometry.attributes.position; for (let i = 0; i < P.count; i++) { const y0 = P.getY(i), f = y0 > 0 ? 1 - y0 / .52 : 1; P.setX(i, P.getX(i) * f); P.setZ(i, P.getZ(i) * f); } m.scale.setScalar(s); m.position.y = y; m.renderOrder = s < 1 ? 1 : 0; if (s < 1) { m.material.depthTest = true; m.position.z = (1 - s) * .32; } fire.add(m); } g.add(fire); fireGlow = glow('#ff8a2c', 5.2, .5); fireGlow.position.set(0, .7, .4); g.add(fireGlow);
      const A = [[-1.12, .12, 5, .85], [1.12, .12, 3, 1.1], [0, few ? 1.15 : -1.12, 0, 1.12]].map(([x, z, v, s]) => { const p = set(person(v, s), L(x, z), 0), c = L(0, 0); p.ry = Math.atan2(c[0] - p.x, c[1] - p.z); return p; }); fixed.push((dt, t) => A.forEach((p, i) => { p.roll = Math.sin(t * 1.4 + i * 2) * .05; p.up = Math.max(0, Math.sin(t * 2.8 + i * 2.1)) * .03; arm(p, i === 1 && Math.sin(t * .6) > .3 ? [.3, 2.2 + Math.sin(t * 8) * .3] : [1.15, .12], [1.3 + Math.sin(t * 2 + i) * .12, 0]); }));
    });
    // nhảy vòng quanh cây kẹo nhỏ
    at(1.31, 12.0, (g, L) => {
      const k = new Kit(); for (let i = 0; i < 4; i++) k.add('b', i % 2 ? '#2a9a5a' : '#1f8049', new T.ConeGeometry(.62 - i * .13, .62, 16), [0, .5 + i * .36, 0]).add('b', ICE, new T.TorusGeometry(.56 - i * .125, .05, 6, 24), [0, .24 + i * .36, 0], [Math.PI / 2, 0, 0]); for (let i = 0; i < 16; i++) { const y = .35 + i * .082, r = .56 - i * .03; k.add(i % 2 ? 'g' : 'w', i % 2 ? CANDY[i % 6] : '#ffdf8a', sph(.055, 8, 6), [Math.cos(i * 2.4) * r, y, Math.sin(i * 2.4) * r]); } k.add('w', '#ffdf70', sph(.12, 10, 8), [0, 1.98, 0]); meshes(k, g); const l = glow('#ffb04c', 2.8, .26); l.position.y = 1.1; g.add(l);
      const n = few ? 4 : 6, A = Array.from({ length: n }, (_, i) => person([1, 5, 0, 3, 1, 5][i], .78)), c = L(0, 0); fixed.push((dt, t) => A.forEach((p, i) => { const a = i / n * TAU + t * .55, r = 1.42; p.x = c[0] + Math.sin(a) * r; p.z = c[1] + Math.cos(a) * r; p.ry = a + Math.PI; p.ph = t * 7 + i; p.amp = .55; p.up = Math.abs(Math.sin(t * 3.5 + i * Math.PI)) * .1; arm(p, [0, 1.45 + Math.sin(t * 3.5) * .25]); }));
    });
    // ném tuyết
    at(-1.31, 11.3, (g, L, ry, a, S) => { S.low = 1;
      const k = new Kit(); for (const x of [-2.1, 2.1]) for (let i = 0; i < 5; i++) k.add('b', '#eef3ff', sph(.26, 10, 8), [x + (i % 2 ? .1 : -.1), .12 + (i > 2 ? .26 : 0), -.5 + (i % 3) * .4], [0, 0, 0], [1, .8, 1]); meshes(k, g); const A = set(person(3, .92), L(-1.65, 0), 0), B = set(person(1, .88), L(1.65, 0), 0); A.ry = Math.atan2(B.x - A.x, B.z - A.z); B.ry = A.ry + Math.PI; ball = new T.Mesh(sph(.11, 10, 8), new T.MeshStandardMaterial({ color: '#f4f7ff', roughness: 1 })); root.add(ball); S.ex.push(ball); for (let i = 0; i < 7; i++) { const m = new T.Mesh(sph(.06, 6, 5), ball.material); root.add(m); S.ex.push(m); puffs.push({ m, a: i * .9, s: .5 + R() }); }
      fixed.push((dt, t) => { const T1 = 2.3, n = Math.floor(t / T1), u = (t % T1) / T1, X = n % 2 ? B : A, Y = n % 2 ? A : B, thr = u < .3; arm(X, [.3, .5], thr ? [-1.2 + u * 2, 2.6] : u < .42 ? [1.6, .2] : [.2, .5]); const e = clamp((u - .32) / .34, 0, 1), hit = u > .66; X.up = u > .72 ? Math.abs(Math.sin((u - .72) * 34)) * .16 : 0; arm(Y, hit && u < .85 ? [1.4, .5] : [.2, .6]); Y.roll = hit ? Math.sin((u - .66) * 20) * .22 * (1 - u) * 3 : 0; Y.bend = hit && u < .8 ? -.22 : 0; ball.visible = u > .1 && !hit; ball.position.set(mix(X.x, Y.x, e), mix(1.2, .75, e) + Math.sin(e * Math.PI) * .7, mix(X.z, Y.z, e)); const q = (u - .66) / .2; for (const o of puffs) { o.m.visible = q > 0 && q < 1; o.m.position.set(Y.x + Math.cos(o.a * 7) * q * .5 * o.s, .8 + Math.sin(o.a) * q * .5 * o.s - q * q * .5, Y.z + Math.sin(o.a * 7) * q * .5 * o.s); o.m.scale.setScalar(Math.max(.01, 1 - q)); } });
    });
    // hồ băng
    at(1.93, 12.0, (g, L, ry, a, S) => { S.low = 1;
      const ice = new T.Mesh(new T.CircleGeometry(1.95, 48).rotateX(-Math.PI / 2), new T.MeshStandardMaterial({ color: '#a9d4f5', roughness: .12, metalness: .15, envMapIntensity: 1.6 })); ice.position.y = .03; g.add(ice); const k = new Kit(); for (let i = 0; i < 26; i++) { const a = i / 26 * TAU; k.add(i % 3 ? 'b' : 'g', i % 3 ? '#eef3ff' : CANDY[i % 6], sph(.17 + (i % 4) * .02, 10, 8), [Math.cos(a) * 2, .05, Math.sin(a) * 2], [0, 0, 0], [1, .7, 1]); } meshes(k, g); const A = person(4, 1.12), B = person(1, 1.08), c = L(0, 0);
      fixed.push((dt, t) => { [A, B].forEach((p, i) => { const a = t * .8 + i * 2.6, r = 1.25 + Math.sin(t * .7 + i) * .15; p.x = c[0] + Math.sin(a) * r; p.z = c[1] + Math.cos(a) * r; p.ry = a + Math.PI / 2 + (i && Math.sin(t * .45) > .55 ? t * 7 : 0); p.roll = -.16; p.ph = Math.sin(t * 2.2 + i) * .8; p.amp = .8; arm(p, [0, 1.15 + Math.sin(t * 1.5 + i) * .2]); }); });
    });
    if (few) return couple();
    // đắp người tuyết
    at(-1.93, 11.6, (g, L) => {
      const k = new Kit(); k.add('b', '#f6f8ff', sph(.55, 20, 14), [0, .45, 0], [0, 0, 0], [1, .92, 1]).add('b', '#f6f8ff', sph(.39, 18, 12), [0, 1.16, 0]).add('b', '#f6f8ff', sph(.28, 18, 12), [0, 1.7, 0]).add('b', '#ec7a24', new T.ConeGeometry(.045, .3, 10), [0, 1.7, .38], [Math.PI / 2, 0, 0]).add('g', RED, new T.TorusGeometry(.26, .065, 8, 22), [0, 1.45, 0], [Math.PI / 2, 0, 0]); for (const s of [-1, 1]) k.add('b', '#1b1420', sph(.035, 8, 6), [s * .1, 1.78, .25]).add('b', '#5a3820', cap(.025, .55, 3, 6), [s * .55, 1.3, 0], [0, 0, s * -1.05]); for (const y of [1.28, 1.1, .6]) k.add('g', CANDY[y * 7 | 0], sph(.05, 8, 6), [0, y, y > .9 ? .38 : .53]); k.add('b', DARK, new T.CylinderGeometry(.2, .2, .26, 16), [0, 2.04, 0]).add('b', DARK, new T.CylinderGeometry(.32, .32, .035, 18), [0, 1.93, 0]).add('g', RED, new T.CylinderGeometry(.205, .205, .06, 16), [0, 1.98, 0]); meshes(k, g);
      const A = set(person(0, 1.1), L(-.95, .35), 0), B = set(person(5, .82), L(.95, .45), 0), c = L(0, 0); for (const p of [A, B]) p.ry = Math.atan2(c[0] - p.x, c[1] - p.z); fixed.push((dt, t) => { arm(A, [1.45 + Math.sin(t * 6) * .3, 0], [1.45 - Math.sin(t * 6) * .3, 0]); A.bend = .1 + Math.sin(t * 6) * .04; const j = Math.sin(t * .8) > 0; B.up = j ? Math.abs(Math.sin(t * 6)) * .2 : 0; arm(B, j ? UP : [1.2 + Math.sin(t * 5) * .3, 0]); });
    });
    // xúc tuyết trước nhà
    at(-2.54, 11.2, (g, L, ry, a, S) => {
      const p = set(person(4, 1.18), L(0, 0), ry + 1.2), k = new Kit().add('b', '#8a5a34', new T.CylinderGeometry(.025, .025, 1.05, 7), [0, 0, 0]).add('b', '#c23a3a', box(.34, .3, .04, .02), [0, -.62, 0]); const s = meshes(k); root.add(s); const heap = new T.Mesh(sph(.6, 14, 10), new T.MeshStandardMaterial({ color: '#eef2ff', roughness: 1 })); heap.scale.set(1, .55, .8); [heap.position.x, heap.position.z] = L(1.5, .6); root.add(heap); S.ex.push(heap, s); fixed.push((dt, t) => { const u = (t * .55) % 1, d = u < .5 ? Math.sin(u * TAU) : 0; p.bend = .12 + d * .35; p.ry = ry + 1.2 + (u > .5 ? Math.sin((u - .5) * TAU) * .8 : 0); arm(p, [1.1 - d * .35, -.05]); const f = [Math.sin(p.ry), Math.cos(p.ry)]; s.position.set(p.x + f[0] * .55, .62 - d * .18 + (u > .5 ? Math.sin((u - .5) * TAU) * .25 : 0), p.z + f[1] * .55); s.rotation.set(-.75 + d * .2, p.ry, 0, 'YXZ'); });
    });
    // hai người khiêng cây kẹo khổng lồ đi quanh làng
    { const A = person(3, 1.14), B = person(0, 1.14), k = new Kit(); k.add('g', stripe(RED, 2.2), tube([[-1.3, 0, 0], [0, .02, 0], [1.05, 0, 0], [1.38, .1, 0], [1.5, .36, 0], [1.35, .6, 0], [1.1, .62, 0]].map(q => [q[0], q[1], q[2]]), .115, 80, 10), [0, 0, 0]); const g = meshes(k); root.add(g); let a = 2.2; fixed.push((dt, t) => { a -= dt * .00007; const r = STREET + .55; [A, B].forEach((p, i) => { const b = a + (i ? .105 : -.105); [p.x, p.z] = pol(b, r); p.ry = b - Math.PI / 2; p.ph = t * 5.6 + i * .5; p.amp = .8; arm(p, [.2, 2.75]); }); const [x, z] = pol(a, r); g.position.set(x, 1.72 + Math.abs(Math.cos(t * 5.6)) * .05, z); g.rotation.y = a + Math.PI; }); sets.push({ g, move: 1, up: 1, ex: [], p: [A, B] }); }
    couple();
  }
  /* một đôi nắm tay dạo phố, thỉnh thoảng dừng lại ngắm cây */
  function couple() {
    const A = person(4, 1.2), B = person(1, 1.12); let a = FRONT - .5, w = 0, go = 9000; heart = new T.Mesh(new T.ExtrudeGeometry(heartShape(.42), { depth: .08, bevelEnabled: true, bevelSize: .03, bevelThickness: .03, bevelSegments: 3 }), new T.MeshStandardMaterial({ color: '#ff3d63', roughness: .3, emissive: '#c4123a', emissiveIntensity: .7 })); root.add(heart); let h = 1;
    fixed.push((dt, t) => { go -= dt; if (go < 0) { w = w ? 0 : 1; go = w ? 5200 : 9000 + R() * 5000; if (w) h = 0; } const r = STREET - .62; if (!w) a += dt * .00006; for (const [p, d] of [[A, -.3], [B, .3]]) { const k = w ? d * 1.15 : 0, [x, z] = pol(a + k / r, w ? r : r + d); p.x += (x - p.x) * (dt > 900 ? 1 : 1 - Math.exp(-dt / 260)); p.z += (z - p.z) * (dt > 900 ? 1 : 1 - Math.exp(-dt / 260)); p.ry += wrap((w ? a + Math.PI : a + Math.PI / 2) - p.ry) * (1 - Math.exp(-dt / 260)); p.ph = t * 4.4; p.amp += ((w ? 0 : .75) - p.amp) * .1; p.roll = w ? -d * .22 : 0; }
      arm(A, w ? [.1, .55] : [0, .3], [.15, .62]); arm(B, [.15, .62], w ? [.1, .5] : [0, .3]); h = Math.min(1, h + dt / 3200); heart.visible = h < 1; const [x, z] = pol(a, r), s = Math.sin(Math.min(1, h * 1.02) * Math.PI); heart.position.set(x, 1.75 + h * .9, z); heart.scale.setScalar(Math.max(.01, s)); heart.rotation.y = YAW + Math.sin(t * 2) * .35; }); A.x = B.x = Math.sin(a) * STREET; A.z = B.z = Math.cos(a) * STREET;
  }

  /* ---------- Mỗi khung hình ---------- */
  let T0 = 0, last = 0, YAW = FRONT; const rise = (o, d, lim, dt) => { o.on = d < lim ? 1 : d > lim + .8 ? 0 : o.on ?? 1; o.k = clamp((o.k ?? o.on) + (o.on ? dt : -dt) / 620, 0, 1); o.up = sm(o.k); };
  function tick(now, dt, yaw) {
    if (!root) return; YAW = yaw; const top = T3.view.p > .4, now0 = !last, W = innerWidth, Hh = innerHeight, k = W < Hh ? .86 : 1; root.scale.setScalar(k); const cx = Math.sin(yaw), cz = Math.cos(yaw), t = (T0 += calm ? 0 : dt) / 1000;
    for (const h of houses) { const d = (h.x * cx + h.z * cz) * k; rise(h, d, top ? 99 : 4.7, dt); if (now0) h.k = d < 5 ? 1 : 0, h.up = h.k; h.g.visible = h.up > .01; h.g.position.y = -(1 - h.up) * h.tall; }   // nhà ở phía ống kính thì lún xuống
    for (const s of sets) { if (s.move) { s.x = s.p[0].x; s.z = s.p[0].z; } const d = (s.x * cx + s.z * cz) * k; const lim = top || s.low && k < 1 ? 99 : 6; rise(s, d, lim, dt); if (now0) s.k = d < lim ? 1 : 0, s.up = s.k; }   // góc sinh hoạt ở ngay trước cây cũng ẩn đi
    if (calm && last) return; last = 1; for (const f of fixed) f(dt, t + 1);
    for (const s of sets) { s.g.visible = s.up > .02; if (s.move) s.g.scale.setScalar(Math.max(.01, s.up)); else s.g.position.y = -(1 - s.up) * 2.9; for (const p of s.p) p.show = s.up; for (const o of s.ex) { if (o === ball || puffs.some(q => q.m === o)) o.visible = o.visible && s.up > .6; else o.visible = s.up > .6; } } for (const p of walkers) walker(p, dt, t); people.forEach((p, i) => { ease(p, dt); putPerson(p, i); }); for (const m of [...bodies, arms, legs, shadows, ...Object.values(items)]) m.instanceMatrix.needsUpdate = true;
    if (fire) { fire.children.forEach((m, i) => { const s = [1, .7, .42][i]; m.scale.set(s * (1 + Math.sin(t * 11 + i * 2) * .08), s * (1 + Math.sin(t * 9 + i) * .16 + Math.sin(t * 17) * .06), s); m.position.x = Math.sin(t * 7 + i) * .03; }); fire.rotation.y = yaw - fire.parent.rotation.y; fireGlow.material.opacity = .44 + Math.sin(t * 9) * .07 + Math.sin(t * 23) * .04; }
    if (smokeP) { const P = smokeP.geometry.attributes.position, S = smokeP.geometry.attributes.s; smokes.forEach((o, i) => { o.t = (o.t + dt / 5200) % 1; const q = o.t; _v.set(o.p[0] + Math.sin(q * 5 + i) * .16 + q * .5, o.p[1] + q * 2.4, o.p[2]).applyMatrix4(_m.compose(o.h.g.position, o.h.g.quaternion, o.h.g.scale)); P.setXYZ(i, _v.x, _v.y, _v.z); S.setXY(i, .55 + q * 1.5, Math.sin(Math.min(1, q * 1.05) * Math.PI) * .42 * o.h.up); }); P.needsUpdate = S.needsUpdate = true; smokeP.material.uniforms.uP.value = T3.pxAt(1) * Math.min(devicePixelRatio || 1, 2) * k; }
  }
  return { build, step: tick, test: { houses, people, walkers, root: () => root } };
})();
