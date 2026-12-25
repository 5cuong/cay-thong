/* Cảnh 3D: cây thông có lá kim thật, rừng, nhà, trăng, tuyết và máy quay xoay/phóng.
   app.js chỉ cần biết: cây nằm ở đâu trên màn hình (tree.x, tree.y, tree.h) và nhờ T3 lo phần còn lại. */
window.T3 = (() => {
  const T = THREE, TAU = Math.PI * 2, HT = 10, FOV = 30, TAN = Math.tan(FOV / 2 * Math.PI / 180);
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v)), mix = (a, b, t) => a + (b - a) * t, sm = t => { t = clamp(t, 0, 1); return t * t * (3 - 2 * t); };
  const rng = s => () => { s = s + 0x6D2B79F5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
  const C = h => new T.Color(h), V = (x, y, z) => new T.Vector3(x, y, z);
  const phone = matchMedia('(pointer:coarse)').matches && Math.min(screen.width, screen.height) < 820;
  const calm = matchMedia('(prefers-reduced-motion:reduce)').matches;

  /* hình dáng tán cây: bán kính theo độ cao */
  const TOP = 9.72, BOT = 1.05, TIERS = 8;
  const env = y => .1 + 3.62 * Math.pow(clamp((TOP - y) / (TOP - BOT), 0, 1), .92);

  /* mặt tán thật, có bậc theo từng tầng */
  const tierY = i => TOP - (TOP - BOT) * Math.pow(i / TIERS, .94);
  const surf = y => { let i = 0; while (i < TIERS - 1 && tierY(i + 1) > y) i++; const yt = tierY(i), yb = tierY(i + 1); return mix(i ? env(yt) * .5 : .02, env(yb), Math.pow(clamp((yt - y) / (yt - yb), 0, 1), .82)); };

  let R3, scene, cam, W = 1, H = 1, ratio = 1, chunks = [], bulbs, bulbGlow, starG, starGlow, starLight, moon, snow, halo, treeRoot, time = { value: 0 }, lightOn = { value: 0 }, eye = { value: null }, homesG = [], px = { value: 1 };
  /* máy quay: yaw quanh cây, pitch lên xuống, z: 0 = thấy cả cây, 1 = sát lá, âm = lùi ra xa */
  const view = { yaw: .35, pitch: -.1, z: 0, ty: HT / 2, D: 25, sx: 0, sy: 0 };

  /* ---------- Lá kim và cành ---------- */
  const DARK = C('#06281d'), MID = C('#0f5238'), TIP = C('#2f8a5a'), TIP2 = C('#5aa86a'), WOOD = C('#5b3a22');
  function sprayGeo(hi) {
    const R = rng(hi ? 5 : 6), pos = [], nor = [], colr = [], idx = [], c = new T.Color();
    const tan = V(), side = V(), up = V(), d = V(), n = V(), a = V(), b = V();
    const stem = (p0, p1, r0, r1) => {   // cành gỗ
      const k = hi ? 6 : 3, s0 = pos.length / 3; tan.subVectors(p1, p0).normalize(); side.set(tan.z, 0, -tan.x).normalize(); up.crossVectors(tan, side);
      for (const [p, r] of [[p0, r0], [p1, r1]]) for (let i = 0; i < k; i++) { const q = i / k * TAU; n.copy(side).multiplyScalar(Math.cos(q)).addScaledVector(up, Math.sin(q)); pos.push(p.x + n.x * r, p.y + n.y * r, p.z + n.z * r); nor.push(n.x, n.y, n.z); colr.push(WOOD.r, WOOD.g, WOOD.b); }
      for (let i = 0; i < k; i++) { const j = (i + 1) % k; idx.push(s0 + i, s0 + j, s0 + k + i, s0 + j, s0 + k + j, s0 + k + i); }
    };
    const needle = (p, dir, up0, len, w, base, tip) => {
      side.crossVectors(dir, up0).normalize(); n.crossVectors(side, dir).normalize(); const s0 = pos.length / 3;
      const put = (t, s, h, col, tilt) => { a.copy(p).addScaledVector(dir, len * t).addScaledVector(side, w * s).addScaledVector(n, h * w); a.y -= t * t * len * .12; pos.push(a.x, a.y, a.z); b.copy(n).addScaledVector(side, tilt).normalize(); nor.push(b.x, b.y, b.z); colr.push(col.r, col.g, col.b); };
      const m = c.clone().lerpColors(base, tip, .55).clone();
      if (hi) { put(0, -.7, 0, base, -.8); put(0, 0, .5, base, 0); put(0, .7, 0, base, .8); put(.6, -.85, 0, m, -.8); put(.6, 0, .6, m, 0); put(.6, .85, 0, m, .8); put(1, 0, .1, tip, 0); idx.push(s0, s0 + 1, s0 + 4, s0, s0 + 4, s0 + 3, s0 + 1, s0 + 2, s0 + 5, s0 + 1, s0 + 5, s0 + 4, s0 + 3, s0 + 4, s0 + 6, s0 + 4, s0 + 5, s0 + 6); }
      else { put(0, -1.25, 0, base, -.5); put(0, 1.25, 0, base, .5); put(1.08, 0, 0, tip, 0); idx.push(s0, s0 + 1, s0 + 2); }
    };
    const curve = t => V(0, .05 * Math.sin(t * 3) - .16 * t * t, t);
    const twig = (P, len, step, last) => {
      const n0 = Math.max(4, Math.round(len / step));
      for (let i = 0; i < n0; i++) {
        const t = (i + .5) / n0, p = P(t), q = P(Math.min(1, t + .04)), tg = q.clone().sub(p).normalize(); if (t > .97) tg.copy(P(1)).sub(P(.95)).normalize();
        const sd = V(tg.z, 0, -tg.x).normalize(), upv = V().crossVectors(tg, sd); if (upv.y < 0) upv.negate();
        const rows = hi ? [-1, 1, -.35, .35] : [-1, 1];
        for (const r of rows) {
          const an = r * (1.12 + R() * .3), fwd = mix(.78, 1.5, t) + R() * .25; d.copy(sd).multiplyScalar(Math.sin(an)).addScaledVector(upv, Math.cos(an) * (Math.abs(r) < 1 ? .75 : .35) + (R() - .5) * .3).addScaledVector(tg, fwd).normalize();
          const L = (hi ? .15 : .19) * (.8 + R() * .4) * (1 - t * .25), nw = last * t;
          needle(p, d.clone(), upv, L, hi ? .0072 : .016, c.clone().lerpColors(DARK, MID, .25 + nw * .5).clone(), new T.Color().lerpColors(MID, R() < .3 ? TIP2 : TIP, .32 + nw * .55 + R() * .2));
        }
      }
      if (hi) { const e = P(1), tg = e.clone().sub(P(.94)).normalize(); for (let i = 0; i < 7; i++) { d.copy(tg).add(V((R() - .5) * .9, (R() - .3) * .7, (R() - .5) * .5)).normalize(); needle(e, d.clone(), V(0, 1, 0), .1, .0066, MID, TIP2); } }
    };
    const st = hi ? .025 : .045; const N = hi ? 8 : 3; for (let i = 0; i < N; i++) stem(curve(i / N), curve((i + 1) / N), .017 * (1 - i / N * .7), .017 * (1 - (i + 1) / N * .7));
    twig(curve, 1, st, 1);
    const K = 5; for (let i = 0; i < K; i++) for (const s of [-1, 1]) {
      const t0 = .1 + (i + (s > 0 ? .5 : 0)) / K * .74, o = curve(t0), len = .5 * (1 - t0 * .62), an = s * (.86 - t0 * .2);
      const P = t => V(o.x + Math.sin(an) * len * t, o.y + .03 * Math.sin(t * 3) - .1 * len * t * t, o.z + Math.cos(an) * len * t + .06 * t * t * len);
      const M = hi ? 3 : 1; for (let j = 0; j < M; j++) stem(P(j / M), P((j + 1) / M), .009 * (1 - j / M * .66), .009 * (1 - (j + 1) / M * .66)); twig(P, len, st * 1.05, .9);
    }
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new T.Float32BufferAttribute(nor, 3)); g.setAttribute('color', new T.Float32BufferAttribute(colr, 3)); g.setIndex(idx); return g;
  }
  function buildTree() {
    treeRoot = new T.Group(); scene.add(treeRoot); const R = rng(11);
    // thân
    const pts = []; for (let i = 0; i <= 14; i++) { const y = i / 14 * 9.4; pts.push(new T.Vector2(.40 * (1 - y / 10.2) + (i === 0 ? .2 : i === 1 ? .04 : 0), y)); }
    const bark = new T.LatheGeometry(pts, 40), q = bark.attributes.position, bc = []; for (let i = 0; i < q.count; i++) { const a = Math.atan2(q.getZ(i), q.getX(i)), y = q.getY(i), k = 1 + .07 * Math.sin(a * 11 + Math.sin(y * 3) * 2) + .04 * Math.sin(a * 23 + y * 5); q.setX(i, q.getX(i) * k); q.setZ(i, q.getZ(i) * k); const c = C('#6b4226').multiplyScalar(.55 + .45 * (k - .9) * 5); bc.push(c.r, c.g, c.b); } bark.setAttribute('color', new T.Float32BufferAttribute(bc, 3)); bark.computeVertexNormals();
    treeRoot.add(new T.Mesh(bark, new T.MeshStandardMaterial({ vertexColors: true, roughness: .95 })));
    // lõi tối để không nhìn xuyên qua cây
    const coreM = new T.MeshStandardMaterial({ color: '#06231c', roughness: 1, side: T.DoubleSide, envMapIntensity: .1 });
    const leaf = new T.MeshStandardMaterial({ vertexColors: true, roughness: .62, side: T.DoubleSide, envMapIntensity: .55 });
    leaf.onBeforeCompile = s => { s.uniforms.uT = time; s.uniforms.uOn = lightOn;   // gió nhẹ và ánh đèn vàng hắt vào lá
      s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nuniform float uT;varying vec3 vW;').replace('#include <begin_vertex>', `#include <begin_vertex>\n#ifdef USE_INSTANCING\nvec3 ip=instanceMatrix[3].xyz;transformed.y+=sin(uT*1.1+ip.x*1.7+ip.y*.9+position.z*2.)*.012*position.z*position.z;transformed.x+=sin(uT*.8+ip.z*1.3+ip.y)*.010*position.z*position.z;vW=(instanceMatrix*vec4(transformed,1.)).xyz;\n#else\nvW=transformed;\n#endif`);
      s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nuniform float uOn;varying vec3 vW;float h3(vec3 p){return fract(sin(dot(p,vec3(12.9,78.2,37.7)))*43758.5);}float ns(vec3 p){vec3 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(mix(h3(i),h3(i+vec3(1,0,0)),f.x),mix(h3(i+vec3(0,1,0)),h3(i+vec3(1,1,0)),f.x),f.y),mix(mix(h3(i+vec3(0,0,1)),h3(i+vec3(1,0,1)),f.x),mix(h3(i+vec3(0,1,1)),h3(i+vec3(1,1,1)),f.x),f.y),f.z);}').replace('#include <color_fragment>', `#include <color_fragment>\nfloat fr=smoothstep(.56,.80,ns(vW*vec3(2.1,3.4,2.1)))*smoothstep(.45,.62,ns(vW*26.))*(.55+.45*smoothstep(.4,.6,ns(vW*90.)));diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.66,.76,.92),fr*.72*smoothstep(.10,.55,vColor.g*4.));`).replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>\nfloat on=clamp((uOn*1.15-(10.-vW.y)/10.)*6.,0.,1.);totalEmissiveRadiance+=diffuseColor.rgb*vec3(1.,.62,.24)*on*(.55+1.6*smoothstep(8.,9.9,vW.y));`); };
    const hi = sprayGeo(true), lo = sprayGeo(false), sectors = 12, bins = {}, m = new T.Matrix4(), e = new T.Euler(), quat = new T.Quaternion(), col = new T.Color();
    for (let i = 0; i < TIERS; i++) {
      const yb = TOP - (TOP - BOT) * Math.pow((i + 1) / TIERS, .94), yt = TOP - (TOP - BOT) * Math.pow(i / TIERS, .94), rb = env(yb), rt = i ? env(yt) * .5 : .02, rows = phone ? 5 : 6, L0 = i ? .62 + i * .05 : .5;
      const cone = new T.Mesh(new T.CylinderGeometry(Math.max(rt * .5, .02), rb * .6, yt - yb + .2, 28, 1, true), coreM); cone.position.y = (yb + yt) / 2 + .18; treeRoot.add(cone);
      for (let j = 0; j < rows; j++) {
        const t = 1 - j / rows, rr = mix(rt, rb, Math.pow(t, .82)), y = mix(yt + .02, yb, t) + .1, L = L0 * (.9 + .25 * t), n = Math.max(i ? 7 : 5, Math.round(TAU * rr / (phone ? .43 : .36)));
        for (let k = 0; k < n; k++) {
          const a = (k + (j % 2) * .5 + (R() - .5) * .5) / n * TAU, down = mix(1.02, .36, t) + (R() - .5) * .2, len = L * (.85 + R() * .35), tipR = rr + (R() - .5) * .14, r0 = Math.max(.02, tipR - Math.cos(down) * len);
          e.set(down, a, (R() - .5) * .5, 'YXZ'); quat.setFromEuler(e); const p = V(Math.sin(a) * r0, y + Math.sin(down) * len * .72 + (R() - .5) * .08, Math.cos(a) * r0);
          m.compose(p, quat, V(len * (.95 + R() * .2), len, len)); const key = Math.floor(i / 2) * 2 + (i % 2) + '_' + Math.floor(((a / TAU) % 1 + 1) % 1 * sectors) % sectors, sh = (.34 + .66 * t) * (.78 + R() * .44); // tầng trên che tối gốc tầng dưới
          col.setRGB(sh * (.92 + R() * .16), sh, sh * (.9 + R() * .2)); (bins[key] ||= []).push([m.clone(), col.clone(), V(Math.sin(a) * tipR, y, Math.cos(a) * tipR)]);
        }
      }
    }
    // chồi ngọn
    for (let k = 0; k < 7; k++) { e.set(-1.25 + (k % 2) * .35, k / 7 * TAU, 0, 'YXZ'); m.compose(V(0, 9.32, 0), quat.setFromEuler(e), V(.42, .42, .42)); (bins['0_' + k % sectors] ||= []).push([m.clone(), C('#ffffff'), V(0, 9.5, 0)]); }
    for (const k in bins) {
      const list = bins[k], c = V(); list.forEach(b => c.add(b[2])); c.divideScalar(list.length); const r = Math.max(...list.map(b => b[2].distanceTo(c))) + 1;
      const mkI = g => { const im = new T.InstancedMesh(g, leaf, list.length); list.forEach((b, i) => { im.setMatrixAt(i, b[0]); im.setColorAt(i, b[1]); }); im.boundingSphere = new T.Sphere(c.clone(), r); treeRoot.add(im); return im; };
      chunks.push({ c, r, a: Math.atan2(c.x, c.z), i: parseInt(k), hi: mkI(hi), lo: mkI(lo) });
    }
    // dây đèn quấn xoắn quanh cây
    const wire = [], lamp = [], turns = 9.5, NB = phone ? 170 : 240; const at = t => { const y = mix(9.0, 1.35, Math.pow(t, .72)), a = t * turns * TAU * (1 - t * .12), r = env(y) * .9 + .03; return V(Math.sin(a) * r, y + .06 * Math.sin(a * 5), Math.cos(a) * r); };
    for (let i = 0; i <= 900; i++) wire.push(at(i / 900)); const wg = new T.TubeGeometry(new T.CatmullRomCurve3(wire), 1500, .009, 5); treeRoot.add(new T.Mesh(wg, new T.MeshStandardMaterial({ color: '#0d3b28', roughness: .6 })));
    let acc = 0, li = 0; const tot = wire.reduce((s, p, i) => i ? s + p.distanceTo(wire[i - 1]) : 0, 0); for (let i = 1; i < wire.length; i++) { acc += wire[i].distanceTo(wire[i - 1]); while (acc > li * tot / NB) { lamp.push(wire[i].clone()); li++; } }
    const ph = new Float32Array(lamp.length).map(() => R() * TAU), bg = new T.SphereGeometry(.034, 12, 10); bg.scale(1, 1.5, 1); const bi = new T.InstancedBufferGeometry(); bi.index = bg.index; bi.attributes.position = bg.attributes.position; bi.attributes.normal = bg.attributes.normal; bi.setAttribute('off', new T.InstancedBufferAttribute(new Float32Array(lamp.flatMap(p => [p.x, p.y - .05, p.z])), 3)); bi.setAttribute('ph', new T.InstancedBufferAttribute(ph, 1)); bi.instanceCount = lamp.length;
    const tw = 'uniform float uT,uOn;float lit(float p,float y){float on=clamp((uOn*1.15-(10.-y)/10.)*8.,0.,1.);return on*(.8+.2*sin(uT*1.6+p));}';
    bulbs = new T.Mesh(bi, new T.ShaderMaterial({ uniforms: { uT: time, uOn: lightOn }, vertexShader: `attribute vec3 off;attribute float ph;varying float l;varying vec3 n;${tw}void main(){l=lit(ph,off.y);n=normalMatrix*normal;gl_Position=projectionMatrix*modelViewMatrix*vec4(position+off,1.);}`, fragmentShader: `varying float l;varying vec3 n;void main(){float f=max(0.,normalize(n).z);vec3 off=mix(vec3(.30,.24,.16),vec3(.75,.66,.5),pow(f,3.));vec3 on=mix(vec3(1.,.62,.2),vec3(1.,.96,.8),f);gl_FragColor=vec4(mix(off,on,l),1.);\n#include <colorspace_fragment>\n}` })); bulbs.frustumCulled = false; treeRoot.add(bulbs);
    const gg = new T.BufferGeometry(); gg.setAttribute('position', new T.Float32BufferAttribute(lamp.flatMap(p => { const r = Math.hypot(p.x, p.z), k = (r + .06) / r; return [p.x * k, p.y - .05, p.z * k]; }), 3)); gg.setAttribute('ph', new T.BufferAttribute(ph, 1));
    bulbGlow = new T.Points(gg, new T.ShaderMaterial({ transparent: true, depthWrite: false, blending: T.AdditiveBlending, uniforms: { uT: time, uOn: lightOn, uP: px }, vertexShader: `attribute float ph;varying float l;uniform float uP;${tw}void main(){l=lit(ph,position.y);vec4 m=modelViewMatrix*vec4(position,1.);gl_Position=projectionMatrix*m;gl_PointSize=min(uP*.62/-m.z,260.);}`, fragmentShader: `varying float l;void main(){float d=length(gl_PointCoord-.5)*2.;float a=pow(max(0.,1.-d),2.4)*l*.8;gl_FragColor=vec4(vec3(1.,.70,.32)*a,a);}` })); bulbGlow.frustumCulled = false; bulbGlow.renderOrder = 4; treeRoot.add(bulbGlow);
    // ngôi sao
    const sp = [], N = 5, Ro = .52, Ri = .235, zc = .17; for (let i = 0; i < N * 2; i++) { const a = Math.PI / 2 + i * Math.PI / N, b = a + Math.PI / N, r1 = i % 2 ? Ri : Ro, r2 = i % 2 ? Ro : Ri, A = [Math.cos(a) * r1, Math.sin(a) * r1, 0], B = [Math.cos(b) * r2, Math.sin(b) * r2, 0]; sp.push(...[0, 0, zc], ...A, ...B, ...[0, 0, -zc], ...B, ...A); }
    const sg = new T.BufferGeometry(); sg.setAttribute('position', new T.Float32BufferAttribute(sp, 3)); sg.computeVertexNormals(); starG = new T.Group(); starG.add(new T.Mesh(sg, new T.MeshStandardMaterial({ color: '#f5b638', metalness: .85, roughness: .24, emissive: '#c77a10', emissiveIntensity: .55, envMapIntensity: 1.8 })));
    starGlow = new T.Sprite(new T.SpriteMaterial({ map: glowTex('255,214,130'), blending: T.AdditiveBlending, depthWrite: false, transparent: true, opacity: .5 })); starGlow.scale.setScalar(3.2); starGlow.renderOrder = 5; starG.add(starGlow); scene.add(starG);
    starLight = new T.PointLight('#ffc868', 0, 6, 1.6); starLight.position.set(0, 10.3, 0); scene.add(starLight);
  }
  function glowTex(rgb) { const c = document.createElement('canvas'); c.width = c.height = 128; const g = c.getContext('2d'), r = g.createRadialGradient(64, 64, 0, 64, 64, 64); r.addColorStop(0, `rgba(${rgb},1)`); r.addColorStop(.16, `rgba(${rgb},.55)`); r.addColorStop(.45, `rgba(${rgb},.13)`); r.addColorStop(1, `rgba(${rgb},0)`); g.fillStyle = r; g.fillRect(0, 0, 128, 128); const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; return t; }

  /* ---------- Khung cảnh ---------- */
  const ground = (x, z) => { const r = Math.hypot(x, z), k = sm((r - 26) / 44); return k * (1.1 * Math.sin(x * .09 + 1) * Math.cos(z * .08) + 1.0 + .5 * Math.sin(x * .21 + z * .17)) + sm((r - 62) / 60) * (6.5 + 2.6 * Math.sin(Math.atan2(x, z) * 5 + .6) + 1.5 * Math.sin(Math.atan2(x, z) * 11)) + .05 * Math.sin(x * 1.3) * Math.sin(z * 1.1) - .05 + .16 * Math.exp(-r * r / 1.6); };
  function buildWorld() {
    const R = rng(21);
    scene.fog = new T.Fog('#4d5899', 34, 175);
    const sky = new T.Mesh(new T.SphereGeometry(400, 32, 24), new T.ShaderMaterial({ side: T.BackSide, depthWrite: false, fog: false, vertexShader: 'varying vec3 p;void main(){p=normalize(position);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader: `varying vec3 p;void main(){float h=p.y;vec3 a=vec3(.016,.026,.085),b=vec3(.032,.058,.20),c=vec3(.115,.130,.36),d=vec3(.25,.22,.44);vec3 k=mix(d,c,smoothstep(-.02,.10,h));k=mix(k,b,smoothstep(.08,.36,h));k=mix(k,a,smoothstep(.34,.85,h));gl_FragColor=vec4(k,1.);\n#include <colorspace_fragment>\n}` })); sky.renderOrder = -10; scene.add(sky);
    const sp = [], ss = []; for (let i = 0; i < 1500; i++) { const u = R(), a = R() * TAU, y = .06 + u * .94, r = Math.sqrt(1 - y * y); sp.push(Math.sin(a) * r * 380, y * 380, Math.cos(a) * r * 380); ss.push(.6 + Math.pow(R(), 5) * 2.8, R() * TAU); }
    const sg = new T.BufferGeometry(); sg.setAttribute('position', new T.Float32BufferAttribute(sp, 3)); sg.setAttribute('s', new T.Float32BufferAttribute(ss, 2)); const stars = new T.Points(sg, new T.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { uT: time, uR: { get value() { return ratio; } } }, vertexShader: 'attribute vec2 s;uniform float uT,uR;varying float a;void main(){a=.55+.4*sin(uT*.9+s.y);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);gl_PointSize=(s.x+1.2)*uR;}', fragmentShader: 'varying float a;void main(){float d=length(gl_PointCoord-.5)*2.;gl_FragColor=vec4(1.,.96,.86,a*smoothstep(1.,.2,d));}' })); stars.renderOrder = -9; scene.add(stars);
    // trăng luôn ở sau cây
    const c = document.createElement('canvas'); c.width = c.height = 512; const g = c.getContext('2d'); let gr = g.createRadialGradient(190, 170, 20, 256, 256, 256); gr.addColorStop(0, '#fff3cd'); gr.addColorStop(.7, '#f6dda2'); gr.addColorStop(1, '#e3bc79'); g.fillStyle = gr; g.beginPath(); g.arc(256, 256, 254, 0, TAU); g.fill(); g.save(); g.clip(); for (let i = 0; i < 26; i++) { const a = R() * TAU, d = Math.sqrt(R()) * 250, r = 10 + R() * 46; g.fillStyle = `rgba(190,143,78,${.06 + R() * .1})`; g.beginPath(); g.ellipse(256 + Math.cos(a) * d, 256 + Math.sin(a) * d, r, r * .8, R() * 3, 0, TAU); g.fill(); g.fillStyle = 'rgba(255,248,220,.07)'; g.beginPath(); g.ellipse(253 + Math.cos(a) * d, 253 + Math.sin(a) * d, r * .8, r * .62, 0, 0, TAU); g.fill(); } g.restore();
    const mt = new T.CanvasTexture(c); mt.colorSpace = T.SRGBColorSpace; mt.anisotropy = 4; moon = new T.Sprite(new T.SpriteMaterial({ map: mt, fog: false, depthWrite: false, toneMapped: false })); moon.renderOrder = -7; halo = new T.Sprite(new T.SpriteMaterial({ map: glowTex('255,222,158'), fog: false, depthWrite: false, blending: T.AdditiveBlending, opacity: .75, toneMapped: false })); halo.renderOrder = -8; scene.add(halo, moon);
    // mặt tuyết
    const gg = new T.PlaneGeometry(1, 1, 1, 1), rings = 90, seg = 128, vp = [], vi = []; for (let i = 0; i <= rings; i++) { const r = i ? .25 * Math.pow(700, i / rings) : 0; for (let j = 0; j <= seg; j++) { const a = j / seg * TAU, x = Math.sin(a) * r, z = Math.cos(a) * r; vp.push(x, ground(x, z), z); } } for (let i = 0; i < rings; i++) for (let j = 0; j < seg; j++) { const a = i * (seg + 1) + j, b = a + seg + 1; vi.push(a, b, a + 1, b, b + 1, a + 1); }
    gg.dispose(); const G = new T.BufferGeometry(); G.setAttribute('position', new T.Float32BufferAttribute(vp, 3)); G.setIndex(vi); G.computeVertexNormals(); scene.add(new T.Mesh(G, new T.MeshStandardMaterial({ color: '#93a4dc', roughness: .95, envMapIntensity: .25 })));
    const sh = document.createElement('canvas'); sh.width = sh.height = 128; const q = sh.getContext('2d'); gr = q.createRadialGradient(64, 64, 4, 64, 64, 64); gr.addColorStop(0, 'rgba(14,24,66,.78)'); gr.addColorStop(.55, 'rgba(20,32,84,.5)'); gr.addColorStop(1, 'rgba(20,32,84,0)'); q.fillStyle = gr; q.fillRect(0, 0, 128, 128); const sd = new T.Mesh(new T.PlaneGeometry(10.5, 10.5), new T.MeshBasicMaterial({ map: new T.CanvasTexture(sh), transparent: true, depthWrite: false })); sd.rotation.x = -Math.PI / 2; sd.position.y = .1; sd.renderOrder = 1; scene.add(sd);
    // rừng thông
    const tri = [], tc = []; const cone = (y, r, h, c0) => { const g = new T.ConeGeometry(r, h, 9, 1).toNonIndexed(); g.translate(0, y, 0); const p = g.attributes.position; for (let i = 0; i < p.count; i++) { const c = C(c0).lerp(C('#a9bce8'), p.getY(i) > y ? .5 : 0); tc.push(c.r, c.g, c.b); } g.deleteAttribute('uv'); tri.push(g); }; cone(.95, .62, 1.1, '#1d4a52'); cone(1.55, .5, .95, '#22555a'); cone(2.1, .36, .85, '#276062');
    const pg = T.mergeGeometries(tri); pg.setAttribute('color', new T.Float32BufferAttribute(tc, 3)); const NT = phone ? 420 : 760, wood = new T.InstancedMesh(pg, new T.MeshStandardMaterial({ vertexColors: true, roughness: .95, flatShading: true, color: '#8f9cc8', envMapIntensity: .4, onBeforeCompile: s => { s.uniforms.uC = eye; s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nuniform vec3 uC;').replace('#include <begin_vertex>', '#include <begin_vertex>\nif(dot(instanceMatrix[3].xz,uC.xy)>uC.z)transformed*=0.;'); } }), NT), m = new T.Matrix4(); let i = 0;
    const homes = [[-.62, 33], [-.42, 38], [.66, 35], [2.3, 30], [2.62, 37], [3.6, 34], [4.3, 40]]; while (i < NT) { const a = R() * TAU, r = 24 + Math.pow(R(), .8) * 92, x = Math.sin(a) * r, z = Math.cos(a) * r; if (homes.some(h => Math.hypot(Math.sin(h[0] + Math.PI) * h[1] - x, Math.cos(h[0] + Math.PI) * h[1] - z) < 5)) continue; const s = .9 + R() * 1.6 + (r > 60 ? 1.2 : 0); m.compose(V(x, ground(x, z) - .1, z), new T.Quaternion().setFromAxisAngle(V(0, 1, 0), R() * 6), V(s, s * (.9 + R() * .5), s)); wood.setMatrixAt(i++, m); } wood.frustumCulled = false; scene.add(wood);
    // nhà nhỏ sáng đèn
    const hb = []; const hc = []; const part = (g, c, k = 1) => { g = g.index ? g.toNonIndexed() : g; g.deleteAttribute('uv'); const cc = C(c).multiplyScalar(k); for (let i = 0; i < g.attributes.position.count; i++) hc.push(cc.r, cc.g, cc.b); hb.push(g); }; const bx = (w, h, d, x, y, z, rz = 0) => new T.BoxGeometry(w, h, d).rotateZ(rz).translate(x, y, z);
    part(bx(3, 1.7, 2.4, 0, .85, 0), '#7a4433'); const tr = new T.Shape(); tr.moveTo(-1.5, 0); tr.lineTo(1.5, 0); tr.lineTo(0, 1.35); part(new T.ExtrudeGeometry(tr, { depth: 2.4, bevelEnabled: false }).translate(0, 1.7, -1.2), '#7a4433'); part(bx(2.35, .2, 2.9, -.88, 2.42, 0, .735), '#b9c6ee'); part(bx(2.35, .2, 2.9, .88, 2.42, 0, -.735), '#b9c6ee'); part(bx(.42, 1.1, .42, .8, 2.9, -.5), '#50302a'); part(bx(.52, .14, .52, .8, 3.5, -.5), '#b9c6ee'); part(bx(.6, 1.05, .06, 0, .53, 1.21), '#b3323a');
    const hg = T.mergeGeometries(hb); hg.setAttribute('color', new T.Float32BufferAttribute(hc, 3)); const hm = new T.MeshStandardMaterial({ vertexColors: true, roughness: .9 }), wm = new T.MeshBasicMaterial({ color: '#ffd277' }), wins = T.mergeGeometries([bx(.55, .55, .06, -.92, 1, 1.21), bx(.55, .55, .06, .92, 1, 1.21), bx(.4, .4, .06, 0, 2.2, 1.21), bx(.06, .55, .55, -1.51, 1, 0), bx(.06, .55, .55, 1.51, 1, 0)].map(g => g.toNonIndexed())), ht = glowTex('255,190,96');
    for (const [a, r] of homes) { const h = new T.Group(), x = Math.sin(a + Math.PI) * r, z = Math.cos(a + Math.PI) * r; h.add(new T.Mesh(hg, hm), new T.Mesh(wins, wm)); const s = new T.Sprite(new T.SpriteMaterial({ map: ht, blending: T.AdditiveBlending, depthWrite: false, opacity: .42 })); s.position.set(0, 1.1, 1.6); s.scale.setScalar(8); h.add(s); h.position.set(x, ground(x, z) - .15, z); h.rotation.y = a + (R() - .5) * .7; scene.add(h); homesG.push(h); }
    // tuyết rơi
    const n = calm ? 0 : phone ? 900 : 1900, fp = [], fs = []; for (let i = 0; i < n; i++) { fp.push((R() - .5) * 36, R() * 20, (R() - .5) * 36); fs.push(.5 + R() * R() * 1.6, R() * TAU); } const fg = new T.BufferGeometry(); fg.setAttribute('position', new T.Float32BufferAttribute(fp, 3)); fg.setAttribute('s', new T.Float32BufferAttribute(fs, 2));
    snow = new T.Points(fg, new T.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { uT: time, uP: px }, vertexShader: 'attribute vec2 s;uniform float uT,uP;varying float a;void main(){vec3 p=position;p.y=mod(p.y-uT*(.42+s.x*.35),20.);p.x+=sin(uT*.5+s.y)*.5;p.z+=cos(uT*.4+s.y*2.)*.5;vec4 m=modelViewMatrix*vec4(p,1.);gl_Position=projectionMatrix*m;float d=-m.z;gl_PointSize=clamp(uP*.055*s.x/d,1.,26.);a=smoothstep(.6,2.5,d)*.85;}', fragmentShader: 'varying float a;void main(){float d=length(gl_PointCoord-.5)*2.;gl_FragColor=vec4(1.,1.,1.,a*smoothstep(1.,.25,d));}' })); snow.frustumCulled = false; snow.renderOrder = 6; scene.add(snow);
  }
  let key, rim;
  function lights() {
    scene.add(new T.HemisphereLight('#7d92f0', '#8d92c8', .62)); key = new T.DirectionalLight('#ffeedd', 1.75); rim = new T.DirectionalLight('#ffd99a', 1.5); scene.add(key, key.target, rim, rim.target);
    const es = new T.Scene(), b = (c, i, p, s) => { const m = new T.Mesh(new T.BoxGeometry(...s), new T.MeshBasicMaterial({ color: C(c).multiplyScalar(i) })); m.position.set(...p); es.add(m); };
    es.add(new T.Mesh(new T.SphereGeometry(20), new T.MeshBasicMaterial({ color: '#2a3768', side: T.BackSide }))); for (let i = 0; i < 4; i++) { const a = i * TAU / 4 + .6; b('#fff0d2', 7, [Math.sin(a) * 11, 5, Math.cos(a) * 11], [3, 4, 3]); b('#ffcf86', 4, [Math.sin(a + .8) * 11, 0, Math.cos(a + .8) * 11], [1, 7, 1]); } b('#9db8ff', 2.4, [0, 12, 0], [14, .2, 14]); b('#dfe8ff', .8, [0, -9, 0], [24, .2, 24]);
    const pm = new T.PMREMGenerator(R3); scene.environment = pm.fromScene(es, .03).texture; scene.environmentIntensity = .38; pm.dispose();
  }

  /* ---------- Máy quay ---------- */
  const dir = V(), tgt = V(), tmp = V(), tmp2 = V();
  function place(tree) {
    const z = view.z, zz = sm(z / .3), D0 = HT * H / (2 * TAN * Math.max(60, tree.h)), smin = Math.min(.95, D0), s = Math.max(D0 * Math.pow(smin / D0, z), view.push || 0), ty = clamp(view.ty, 1, 9.9);
    const y = mix(HT / 2, ty, zz), rad = env(y) * zz; view.D = rad + s; view.s = s; view.zz = zz; view.wpp = 2 * TAN * s / H;
    let p = view.pitch; const cr = view.D * .99, minP = Math.asin(clamp((Math.max(ground(Math.sin(view.yaw) * cr, Math.cos(view.yaw) * cr), 0) * (1 - zz) + mix(1.3, .5, zz) - y) / view.D, -1, 1)); p = Math.max(p, minP); view.p = p;
    dir.set(Math.sin(view.yaw) * Math.cos(p), Math.sin(p), Math.cos(view.yaw) * Math.cos(p)); tgt.set(0, y, 0); cam.position.copy(tgt).addScaledVector(dir, view.D); cam.up.set(0, 1, 0); cam.lookAt(tgt);
    // ngẩng hoặc cúi quanh mặt cây chứ không quanh thân
    view.sx = mix(tree.x, W / 2, zz); view.sy = mix(tree.y - tree.h / 2, H / 2, zz); cam.near = Math.max(.04, s * .08); cam.far = 900; cam.setViewOffset(W, H, W / 2 - view.sx, H / 2 - view.sy, W, H); cam.updateMatrixWorld();
    eye.value.set(Math.sin(view.yaw), Math.cos(view.yaw), 8); for (const h of homesG) h.visible = h.position.x * eye.value.x + h.position.z * eye.value.y < eye.value.z;
    // trăng: đứng yên giữa màn hình khi xoay, chìm xuống khi nhìn từ trên cao
    const f = H / 2 / TAN, az = view.yaw + Math.PI + Math.atan((W / 2 - view.sx) / f) * -1, el = -.1 + Math.atan((view.y0 ?? H * .04) / f) + .16, mr = Math.min(H * .36, W * .46) / f * 300; tmp.set(Math.sin(az) * Math.cos(el), Math.sin(el), Math.cos(az) * Math.cos(el)); moon.position.copy(cam.position).addScaledVector(tmp, 300); moon.scale.setScalar(mr * 2); halo.position.copy(cam.position).addScaledVector(tmp, 305); halo.scale.setScalar(mr * 5.4);
    const cy = Math.cos(view.yaw), sy = Math.sin(view.yaw), rel = (v, x, y, z) => v.set(x * cy + z * sy, y, -x * sy + z * cy); rel(key.position, -6, 9, 9).add(tmp2.set(0, 5, 0)); key.target.position.set(0, 5, 0); rel(rim.position, 5, 7, -9).add(tmp2); rim.target.position.set(0, 5, 0);
  }
  const project = p => { tmp.copy(p).project(cam); return [(tmp.x + 1) / 2 * W, (1 - tmp.y) / 2 * H, tmp.z]; };
  const ray = (x, y) => tmp.set(x / W * 2 - 1, 1 - y / H * 2, .5).unproject(cam).sub(cam.position).normalize().clone();
  /* điểm trên mặt cây nằm dưới con trỏ */
  function hitTree(x, y) { const d = ray(x, y), p = cam.position.clone(); let t = Math.max(0, view.D - 4.6); p.addScaledVector(d, t); const st = Math.max(.02, view.s * .02); for (let i = 0; i < 420; i++) { if (p.y > .8 && p.y < 10 && Math.hypot(p.x, p.z) < env(p.y)) return p; p.addScaledVector(d, st); } return null; }

  let cost = 0, frames = 0, warm = 0;
  const api = {
    view, env, HT, cam: () => cam, phone,
    init(canvas) {
      eye.value = V(0, 1, 99); try { R3 = new T.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' }); } catch (e) { return false; }
      R3.toneMapping = T.ACESFilmicToneMapping; R3.toneMappingExposure = 1.08; scene = new T.Scene(); cam = new T.PerspectiveCamera(FOV, 1, .1, 900); lights(); buildWorld(); buildTree(); return true;
    },
    resize(w, h) { W = w; H = h; ratio = Math.min(devicePixelRatio || 1, phone ? 1.75 : 2) * (api.q || 1); R3.setPixelRatio(ratio); R3.setSize(W, H, false); cam.aspect = W / H; cam.updateProjectionMatrix(); px.value = H * ratio / 2 / TAN; },
    place, project, ray, hitTree,
    /* điểm 3D ứng với một điểm màn hình, cách máy quay d */
    at(x, y, d) { const r = ray(x, y); cam.getWorldDirection(tmp2); return cam.position.clone().addScaledVector(r, d / r.dot(tmp2)); },
    pxAt: d => H / 2 / TAN / d,           // số điểm ảnh cho 1 đơn vị ở khoảng cách d
    depth: p => { cam.getWorldDirection(tmp2); return tmp.copy(p).sub(cam.position).dot(tmp2); },
    facing(a, y) { const r = env(y), nx = Math.sin(a) * .95, nz = Math.cos(a) * .95; tmp.set(cam.position.x - nx * r, cam.position.y - y, cam.position.z - nz * r).normalize(); return tmp.x * nx + tmp.y * .3 + tmp.z * nz; },
    info: () => R3.info, add: o => scene.add(o), remove: o => scene.remove(o),
    star(p, scale, rotY, tilt, glow) { starG.position.copy(p); starG.scale.setScalar(scale); starG.rotation.set(0, rotY, tilt, 'YXZ'); starGlow.material.opacity = .42 + glow * .5; starGlow.scale.setScalar(3 + glow * 2.4); starLight.intensity = glow * 26; },
    light(v) { lightOn.value = v; },
    texture(canvas) { const t = new T.CanvasTexture(canvas); t.colorSpace = T.SRGBColorSpace; t.anisotropy = 8; return t; },
    draw(t, dt) {
      time.value = calm ? 1.2 : t / 1000; const near = view.z > .12; for (const c of chunks) {   // mặt khuất phía sau thì khỏi vẽ, mặt sát ống kính thì vẽ đủ từng lá
        const back = c.i > 1 && api.facing(c.a, c.c.y) < -.4, h = near && c.c.distanceTo(cam.position) - c.r < view.s * .55 + (phone ? .1 : .4); c.hi.visible = h && !back; c.lo.visible = !h && !back; }
      R3.render(scene, cam);
      // máy yếu thì tự giảm độ phân giải để vẫn mượt
      if (dt > 0 && dt < 400 && !document.hidden) { cost += dt; frames++; if (cost > 2200) { const ms = cost / frames; if (++warm > 1 && ms > 34 && (api.q || 1) > .5) { api.q = Math.max(.5, (api.q || 1) * .8); api.resize(W, H); } cost = frames = 0; } }
    },
    /* ảnh nhỏ của từng món để chọn trong bảng */
    thumbs(size = 112) {
      const rt = new T.WebGLRenderTarget(size, size, { samples: 4, type: T.HalfFloatType }), out = [], s = new T.Scene(), c = new T.OrthographicCamera(-.64, .64, .64, -.64, .1, 9); c.position.set(0, -.5, 4); s.environment = scene.environment; s.environmentIntensity = .6; s.add(new T.HemisphereLight('#c4cfff', '#e8dcc8', 1.5)); const d = new T.DirectionalLight('#fff0d8', 2.6); d.position.set(-2, 4, 5); s.add(d);
      const dm = document.createElement('canvas'); dm.width = dm.height = 64; const g = dm.getContext('2d'), gr = g.createLinearGradient(0, 0, 0, 64); gr.addColorStop(0, '#8fc4e8'); gr.addColorStop(1, '#f4dcc0'); g.fillStyle = gr; g.fillRect(0, 0, 64, 64); g.fillStyle = '#5f8f74'; g.beginPath(); g.moveTo(0, 64); g.lineTo(20, 28); g.lineTo(36, 48); g.lineTo(46, 36); g.lineTo(64, 64); g.fill(); g.fillStyle = '#fff6d8'; g.beginPath(); g.arc(46, 18, 7, 0, 7); g.fill(); const tx = api.texture(dm), buf = new Uint16Array(size * size * 4), tone = v => { v = Math.max(0, v); v = v * 1.02 / (1 + v * .18); return 255 * (v <= .0031308 ? v * 12.92 : 1.055 * Math.pow(Math.min(1, v), 1 / 2.4) - .055); };
      const ca = R3.getClearAlpha(); R3.setClearAlpha(0);
      Mon.order.forEach((k, i) => { const o = Mon.make(i, i, tx); o.rotation.set(.1, -.42, 0); s.add(o); R3.setRenderTarget(rt); R3.clear(); R3.render(s, c); R3.readRenderTargetPixels(rt, 0, 0, size, size, buf); s.remove(o); const e = document.createElement('canvas'); e.width = e.height = size; const id = new ImageData(size, size); for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) { const a = (y * size + x) * 4, b = ((size - 1 - y) * size + x) * 4, al = T.DataUtils.fromHalfFloat(buf[a + 3]); for (let j = 0; j < 3; j++) id.data[b + j] = al > .01 ? tone(T.DataUtils.fromHalfFloat(buf[a + j]) / Math.min(1, al)) : 0; id.data[b + 3] = Math.min(1, al) * 255; } e.getContext('2d').putImageData(id, 0, 0); out.push(e); });
      R3.setRenderTarget(null); R3.setClearAlpha(ca); rt.dispose(); return out;
    }
  };
  return api;
})();
