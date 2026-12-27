/* ================= Tonnenhaus =================
   Mülltonnenhäuschen aus dem „Tonnenhaus-Planer“: sechs Bauarten, Tonnen in beliebiger Reihenfolge, Waschplatz.
   Reine Geometrie ohne Lage: x = nach rechts (von vorne gesehen), y = Höhe, z = nach vorne, Ursprung = Mitte der Box am Boden.
   Lage im Beet, Prüfungen und Bedienfeld stehen in garten.js (Abschnitt „Tonnenhaus“). */
window.TonnenHaus = function (THREE) {
'use strict';
// Tonnenmaße typisch nach DIN EN 840 (Hersteller weichen um einige cm ab)
const BINS = {
  p240: { name: 'Papier', vol: 240, w: 0.58, d: 0.74, h: 1.07, body: 0x2b5c9f, lid: 0x224c86 },
  r240: { name: 'Restmüll', vol: 240, w: 0.58, d: 0.74, h: 1.07, body: 0x3a3e42, lid: 0x2a2d30 },
  b120: { name: 'Bio', vol: 120, w: 0.48, d: 0.555, h: 0.935, body: 0x6e4b2c, lid: 0x5a3c22, bio: true },
  y240: { name: 'Gelbe Tonne', vol: 240, w: 0.58, d: 0.74, h: 1.07, body: 0xd9ae1c, lid: 0xc99f12 },
};
const DESIGNS = {
  A: { name: 'Klappdeckel-Box', text: 'Deckel oben zum Einwerfen, Tür vorn zum Rausrollen.' },
  B: { name: 'Kombiklappe', text: 'Deckel und Front sind ein Teil und schwenken zusammen nach oben.' },
  C: { name: 'Offener Unterstand', text: 'Pultdach, Rückwand, Seitenwände. Keine Tür, kein Deckel.' },
  D: { name: 'Drehteller-Haus', text: 'Häuschen mit Schiebetür, die Tonnen stehen auf einer Drehscheibe.' },
  E: { name: 'Kippfront', text: 'Drehtür, die Tonne kippt auf ihren Rädern nach vorn und hängt am Seil.' },
  F: { name: 'Podest-Drehtür', text: 'Die Tonne steht auf einem Podest an der Tür und schwenkt mit heraus.' },
};
const MATS = {
  larch: { name: 'Lärche', slats: true }, grey: { name: 'Lärche vergraut', slats: true },
  wpc: { name: 'WPC anthrazit', slats: true }, corten: { name: 'Cortenstahl', slats: false },
};
const WASH_W = 1.25, TILT = Math.PI / 4;
const lam = (c, o) => new THREE.MeshLambertMaterial(Object.assign({ color: c }, o));
const WALL = { larch: lam(0xc48b55), grey: lam(0xa39e94), wpc: lam(0x4a4d50), corten: lam(0x8d4b26) };
const GHOST = Object.fromEntries(Object.entries(WALL).map(([k, m]) => { const g = m.clone(); g.transparent = true; g.opacity = 0.22; g.depthWrite = false; return [k, g]; }));
const M = { dark: lam(0x26292b), steel: lam(0x9ea4a8), plate: lam(0x8e9397), brass: lam(0xb48a4f), concrete: lam(0x8f8d87), hose: lam(0x3f7d4c), paver: lam(0xb4b0a8),
  green: lam(0x6d8f45), sedum: lam(0x89a24d, { flatShading: true }) };
const BIN_MAT = Object.fromEntries(Object.entries(BINS).map(([k, b]) => [k, [lam(b.body), lam(b.lid)]]));

const handleFront = (S) => S.handle === 'front' || S.design === 'D' || S.design === 'E';
const slide = (S) => S.design === 'F' && S.pullMode === 'slide';
// höchster Punkt der hinteren Tonnenoberkante beim Kippen um die Radachse
const tiltTop = (b) => { const a = Math.min(TILT, Math.atan2(b.d - 0.08, b.h - 0.1)); return 0.1 + (b.h - 0.1) * Math.cos(a) + (b.d - 0.08) * Math.sin(a); };

// Maße der Box aus Bauart, Tonnen und Abständen. W × D = Grundfläche, H = Höhe, reach = wie weit offene Teile vor die Front ragen
function geo(S) {
  const bins = S.order.map(k => BINS[k]), n = bins.length, t = 0.045, tb = 0.03, td = 0.025, D = S.design;
  const cws = bins.map(b => b.w + 2 * S.clear), maxD = Math.max(...bins.map(b => b.d)), maxH = Math.max(...bins.map(b => b.h));
  const innerD = maxD + 0.14, isD = D === 'D';
  let W, Dp, Hw, H, Rt = 0, Wo = 0, reach = 0;
  if (isD) { // Tonnen radial, Griff nach außen; Nachbarn dürfen sich nicht berühren
    const half = Math.min(Math.PI / n, 1.4);
    for (const b of bins) Rt = Math.max(Rt, 0.04 + b.d + (b.w / 2 + S.clear / 2) / Math.tan(half));
    const Rc = Math.max(...bins.map(b => Math.hypot(b.w / 2 + 0.02, Rt + 0.03)));
    W = Dp = 2 * (Rc + 0.06) + 2 * t; Hw = 1.95; H = 2.1; Wo = Math.max(...bins.map(b => b.w)) + 0.32; reach = 0.05;
  } else {
    Dp = D === 'C' ? innerD + tb + 0.06 : innerD + tb + td;
    // Podest-Drehtür: die hintere Tonnenecke überstreicht beim Schwenken einen Kreis, das Fach muss so breit sein
    if (D === 'F' && !slide(S)) bins.forEach((b, i) => { cws[i] = Math.max(cws[i], Math.hypot(S.clear + b.w + 0.02, 0.07 + b.d) + 0.04); });
    W = cws.reduce((a, c) => a + c, 0) + (n + 1) * t;
    Hw = D === 'C' ? 1.9 : D === 'E' ? Math.max(...bins.map(tiltTop)) + 0.04 : D === 'F' ? maxH + 0.16 : maxH + 0.09;
    H = D === 'C' ? 2.05 : Hw + 0.03;
    reach = D === 'C' ? 0.32 : D === 'B' ? Math.hypot(Hw, Dp + 0.02) - Dp : slide(S) ? maxD + 0.2 : Math.max(...cws);
  }
  const big = bins.reduce((a, b) => b.h > a.h ? b : a);
  const throwH = D === 'C' || isD ? maxH : D === 'E' ? 0.1 + (big.h - 0.1) * Math.cos(TILT) + (big.d / 2 - 0.08) * Math.sin(TILT) : D === 'F' ? maxH + 0.07 : H;
  return { W, D: Dp, H, Hw, n, t, tb, td, cws, bins, innerD, maxH, isD, Rt, Wo, reach, throwH, ws: S.wash === 'right' ? 1 : S.wash === 'left' ? -1 : 0 };
}
// Waschplatz als Rechteck [x0, x1, z0, z1] oder null; mit gekippter Tonne ragt sie weiter nach vorn
function washRect(S, G) {
  if (!G.ws) return null;
  const x0 = G.ws > 0 ? G.W / 2 + 0.02 : -G.W / 2 - 0.02 - WASH_W;
  return [x0, x0 + WASH_W, -G.D / 2, G.D / 2 + 0.6];
}

function box(w, h, d, mat, x, y, z, parent) { const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat); m.position.set(x, y, z); m.castShadow = !mat.transparent; m.receiveShadow = true; parent.add(m); return m; }
function cyl(r, len, mat, axis, x, y, z, parent, seg = 14) {
  const g = new THREE.CylinderGeometry(r, r, len, seg); if (axis === 'x') g.rotateZ(Math.PI / 2); if (axis === 'z') g.rotateX(Math.PI / 2);
  const m = new THREE.Mesh(g, mat); m.position.set(x, y, z); m.castShadow = true; m.receiveShadow = true; parent.add(m); return m;
}
// Front/Tür: Leisten mit Luftspalt (Holz, WPC) oder Blech mit Lüftungsschlitzen (Corten)
function front(parent, cx, y0, z, w, h, mat, slats) {
  if (slats) {
    for (const s of [-1, 1]) box(0.045, h - 0.02, 0.02, mat, cx + s * (w / 2 - 0.07), y0 + h / 2, z - 0.021, parent);
    const n = Math.max(3, Math.round(h / 0.088)), st = h / n, im = new THREE.InstancedMesh(new THREE.BoxGeometry(w, st - 0.016, 0.02), mat, n), X = new THREE.Matrix4();
    for (let i = 0; i < n; i++) im.setMatrixAt(i, X.makeTranslation(cx, y0 + st * (i + 0.5), z));
    im.castShadow = im.receiveShadow = true; im.frustumCulled = false; parent.add(im);
  } else {
    box(w, h, 0.012, mat, cx, y0 + h / 2, z, parent);
    for (let i = 0; i < 4; i++) for (const y of [y0 + h - 0.12 - i * 0.035, y0 + 0.1 + i * 0.035]) box(w * 0.6, 0.012, 0.004, M.dark, cx, y, z + 0.007, parent);
  }
}
function makeBin(type) {
  const b = BINS[type], g = new THREE.Group(), [mB, mL] = BIN_MAT[type];
  const tilt = new THREE.Group(); tilt.position.set(0, 0.1, b.d / 2 - 0.08); g.add(tilt);
  const body = new THREE.Group(); body.position.set(0, -0.1, -(b.d / 2 - 0.08)); tilt.add(body);
  const bh = b.h - 0.09, gg = new THREE.CylinderGeometry(Math.SQRT1_2, Math.SQRT1_2 * 0.84, 1, 4, 1).toNonIndexed(); gg.rotateY(Math.PI / 4); gg.scale(b.w * 0.95, bh, b.d * 0.88); gg.computeVertexNormals();
  const m = new THREE.Mesh(gg, mB); m.position.set(0, 0.03 + bh / 2, -0.025); m.castShadow = m.receiveShadow = true; body.add(m);
  box(b.w, 0.05, b.d * 0.93, mB, 0, b.h - 0.07, -0.015, body);
  box(b.w * 0.86, 0.004, b.d * 0.8, M.dark, 0, b.h - 0.043, -0.02, body);
  cyl(0.017, b.w * 0.8, M.dark, 'x', 0, b.h - 0.075, b.d / 2 - 0.01, body, 8);
  for (const s of [-1, 1]) cyl(0.1, 0.05, M.dark, 'x', s * (b.w / 2 - 0.05), 0.1, b.d / 2 - 0.08, body, 16);
  const lid = new THREE.Group(); lid.position.set(0, b.h - 0.04, b.d / 2 - 0.02); body.add(lid);
  box(b.w + 0.02, 0.035, b.d, mL, 0, 0.0175, -b.d / 2 + 0.01, lid);
  const hm = new THREE.Object3D(); hm.position.set(0, b.h - 0.075, b.d / 2 + 0.01); body.add(hm);
  g.userData = { tilt, lid, b, hm }; return g;
}

// Baut die Box. prev = vorheriges Ergebnis (übernimmt, was offen steht)
function build(S, prev) {
  const root = new THREE.Group(), G = geo(S), comps = [], old = prev && prev.S.design === S.design ? prev.comps : [];
  const { W, D: Dp, H, Hw, n, t, tb, td, cws, bins, isD, Rt, Wo } = G, D = S.design, mat = WALL[S.mat], slats = MATS[S.mat].slats;
  const backZ = -Dp / 2, frontZ = Dp / 2, inB = backZ + tb, inF = D === 'C' ? frontZ : frontZ - td;
  const T = { S, G, root, comps, tt: { a: 0, ta: 0, door: 0, tDoor: 0 } };
  if (isD && prev && prev.G.isD && prev.G.n === n) Object.assign(T.tt, prev.tt);
  const keep = (i, type) => { const o = old[i]; return o && o.type === type ? { open: o.open, out: o.out, tOpen: o.tOpen, tOut: o.tOut } : { open: 0, out: 0, tOpen: 0, tOut: 0 }; };
  // Pflaster unter der Box
  box(W + 0.1, 0.03, Dp + 0.1, M.paver, 0, 0.005, 0, root);
  if (isD) {
    const wm = S.xray ? GHOST[S.mat] : mat, sx = W / 2, side = (W - Wo) / 2;
    for (const s of [-1, 1]) { box(t, Hw, W, wm, s * (sx - t / 2), Hw / 2, 0, root); box(side, H, t, wm, s * (sx - side / 2), H / 2, sx - t / 2, root); }
    box(W - 2 * t, Hw, t, wm, 0, Hw / 2, -sx + t / 2, root); box(Wo, H - 1.9, t, wm, 0, 1.9 + (H - 1.9) / 2, sx - t / 2, root);
    box(2 * Wo + 0.3, 0.04, 0.03, M.steel, (-Wo - 0.05) / 2, 1.97, sx + 0.03, root);
    const door = new THREE.Group(); door.position.set(0, 0, sx + 0.035); root.add(door); front(door, 0, 0.03, 0, Wo + 0.1, 1.88, mat, slats); box(0.03, 0.5, 0.03, M.dark, Wo / 2 - 0.04, 1.05, 0.03, door);
    T.door = door; T.doorX = -(Wo + 0.05);
    const table = new THREE.Group(); table.position.y = 0.025; root.add(table); T.table = table; cyl(Rt, 0.014, M.plate, 'y', 0, 0.004, 0, table, 48);
    bins.forEach((b, i) => {
      const th = i * 2 * Math.PI / n, r = Rt - 0.04 - b.d / 2, bin = makeBin(S.order[i]); bin.rotation.y = th; table.add(bin);
      const c = Object.assign({ i, type: S.order[i], th, r, bin, pull: W / 2 + 0.3 - (r - b.d / 2) }, keep(i, S.order[i])); bin.traverse(o => { o.userData.ci = i; }); comps.push(c);
    });
  } else {
    let x = -W / 2;
    for (let j = 0; j <= n; j++) {
      const outer = j === 0 || j === n, cx = x + t / 2;
      if (D === 'C' && !outer) box(t, 1.25, G.innerD * 0.8, mat, cx, 0.625, inB + G.innerD * 0.4, root);
      else { box(t, Hw, Dp, mat, cx, Hw / 2, 0, root); if (D === 'C') box(0.09, H, 0.09, mat, cx, H / 2, frontZ - 0.045, root); }
      if (j < n) x += t + cws[j];
    }
    box(W, Hw, tb, mat, 0, Hw / 2, backZ + tb / 2, root);
    if (D === 'E' || D === 'F') box(W + 0.02, 0.03, Dp + 0.03, mat, 0, Hw + 0.015, 0.015, root);
  }
  if (D === 'C' || (isD && !S.xray)) { // Pultdach
    const len = Dp + 0.4, rise = H - Hw, L = Math.hypot(len, rise), rf = new THREE.Group();
    rf.position.set(0, (H + Hw) / 2 + 0.03, 0.12); rf.rotation.x = -Math.atan2(rise, len); root.add(rf);
    box(W + 0.3, 0.05, L, mat, 0, 0, 0, rf); box(W + 0.3, 0.1, 0.03, mat, 0, -0.02, L / 2, rf);
    if (S.green) {
      box(W + 0.2, 0.07, L - 0.1, M.green, 0, 0.06, 0, rf);
      const k = Math.round(W * L * 55), im = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(0.045, 0), M.sedum, k), X = new THREE.Matrix4(); let s = 11; const R = () => (s = (s * 16807) % 2147483647) / 2147483647;
      for (let i = 0; i < k; i++) im.setMatrixAt(i, X.makeTranslation((R() - 0.5) * (W + 0.1), 0.1 + R() * 0.02, (R() - 0.5) * (L - 0.2)));
      im.frustumCulled = false; rf.add(im);
    }
    if (D === 'C') box(W, 0.12, 0.09, mat, 0, H - 0.06, frontZ - 0.045, root);
  }
  // Fächer
  let x = -W / 2 + t;
  for (let i = 0; i < (isD ? 0 : n); i++) {
    const b = bins[i], cw = cws[i], cx = x + cw / 2, type = S.order[i], c = Object.assign({ i, type }, keep(i, type)), parts = [], bin = makeBin(type);
    const door = () => { const g = new THREE.Group(); g.position.set(x + 0.003, 0, frontZ - td / 2); root.add(g); front(g, (cw - 0.006) / 2, 0.03, 0, cw - 0.006, Hw - 0.035, mat, slats); box(0.025, 0.16, 0.03, M.dark, cw - 0.07, 0.85, 0.03, g); parts.push(g); return g; };
    if (D === 'A') {
      c.lid = new THREE.Group(); c.lid.position.set(cx, Hw, backZ); root.add(c.lid); parts.push(c.lid);
      box(cw + t - 0.008, 0.03, Dp + 0.02, mat, 0, 0.015, (Dp + 0.02) / 2, c.lid); box(0.3, 0.02, 0.025, M.dark, 0, -0.005, Dp + 0.02, c.lid); c.door = door();
    } else if (D === 'B') {
      c.flap = new THREE.Group(); c.flap.position.set(cx, Hw, backZ); root.add(c.flap); parts.push(c.flap);
      const fw = cw + t - 0.008, zf = Dp + 0.016; box(fw, 0.03, Dp + 0.02, mat, 0, 0.015, (Dp + 0.02) / 2, c.flap); front(c.flap, 0, 0.03 - Hw, zf, fw, Hw, mat, slats); box(0.32, 0.025, 0.03, M.dark, 0, -0.1, zf + 0.03, c.flap);
    } else if (D === 'E') {
      c.door = door(); c.anchor = new THREE.Vector3(cx, Hw - 0.04, frontZ - td - 0.04);
      c.cable = new THREE.Mesh(new THREE.CylinderGeometry(0.008, 0.008, 1, 6), M.dark); c.cable.visible = false; root.add(c.cable);
    }
    if (handleFront(S)) c.baseZ = inF - (D === 'E' ? 0.07 : 0.09) - b.d / 2; else { bin.rotation.y = Math.PI; c.baseZ = inB + 0.03 + b.d / 2; }
    if (D === 'F') {
      const pd = b.d + 0.08; c.baseZ = inF - 0.05 - b.d / 2;
      if (!slide(S)) {
        const g = c.carrier = door(), bx = S.clear + b.w / 2, bz = c.baseZ - (frontZ - td / 2);
        box(b.w + 0.06, 0.05, pd, M.plate, bx, 0.045, bz, g); cyl(0.03, 0.03, M.dark, 'x', bx + b.w / 2, 0.03, bz - pd / 2 + 0.06, g, 12); bin.position.set(bx, 0.07, bz); g.add(bin);
      } else {
        const g = c.carrier = new THREE.Group(); root.add(g); parts.push(g); front(g, cx, 0.03, frontZ - td / 2, cw - 0.006, Hw - 0.035, mat, slats);
        box(0.32, 0.025, 0.03, M.dark, cx, Hw - 0.15, frontZ + 0.02, g); box(cw - 0.03, 0.05, pd, M.plate, cx, 0.045, c.baseZ, g); bin.position.set(cx, 0.07, c.baseZ); g.add(bin);
      }
      c.pull = frontZ - (c.baseZ - b.d / 2) + 0.08;
    } else { bin.position.set(cx, 0.02, c.baseZ); root.add(bin); c.pull = frontZ - (c.baseZ - b.d / 2) + 0.25; }
    c.bin = bin; parts.push(bin); parts.forEach(p => p.traverse(o => { o.userData.ci = i; })); comps.push(c); x += cw + t;
  }
  buildWash(S, G, T);
  step(T, 0); return T;
}
function buildWash(S, G, T) { // Waschplatz mit Wasserhahn, Schlauch, Ablauf und Kippbock
  const R = washRect(S, G); if (!R) return;
  const root = T.root, ws = G.ws, [x0, x1, z0, z1] = R, cx = (x0 + x1) / 2, fz = G.D / 2, wx = ws * (G.W / 2 + 0.005);
  box(x1 - x0, 0.03, z1 - z0, M.concrete, cx, 0.016, (z0 + z1) / 2, root);
  box(0.03, 0.14, 0.09, M.brass, wx + ws * 0.015, 0.9, fz - 0.25, root); cyl(0.016, 0.12, M.brass, 'x', wx + ws * 0.08, 0.9, fz - 0.25, root, 8); cyl(0.014, 0.06, M.brass, 'y', wx + ws * 0.13, 0.87, fz - 0.25, root, 8);
  cyl(0.17, 0.1, M.hose, 'x', wx + ws * 0.08, 0.48, -fz + 0.32, root, 20);
  const wt = S.order.includes('r240') ? 'r240' : S.order.find(k => BINS[k].vol === 240) || S.order[0], wb = BINS[wt];
  const th = (90 - 8) * Math.PI / 180, hp = (1 - wb.h * Math.cos(th)) / (1 - Math.cos(th)), kz = z1 - 0.4, kx = cx + ws * 0.08, gz = S.kipp ? kz + (wb.h - hp) * Math.sin(th) + 0.05 : z1 - 0.35;
  box(0.32, 0.006, 0.32, M.dark, kx, 0.034, gz, root); T.washZ = S.kipp ? gz + 0.16 : z1;
  if (!S.kipp) return;
  const px = wb.w / 2 + 0.075;
  for (const s of [-1, 1]) { box(0.05, hp + 0.05, 0.05, M.steel, kx + s * px, (hp + 0.05) / 2, kz, root); box(0.16, 0.01, 0.3, M.steel, kx + s * px, 0.035, kz, root); }
  const cr = new THREE.Group(); cr.position.set(kx, hp, kz); cr.rotation.x = th; root.add(cr);
  for (const s of [-1, 1]) { box(0.012, wb.h * 0.9, 0.5, M.steel, s * (wb.w / 2 + 0.035), wb.h * 0.45 - hp + 0.02, 0, cr); cyl(0.022, 0.06, M.steel, 'x', s * (wb.w / 2 + 0.06), 0, 0, cr, 10); }
  box(wb.w + 0.08, 0.02, wb.d + 0.02, M.steel, 0, -hp + 0.01, 0, cr); cyl(0.016, 0.5, M.dark, 'z', wb.w / 2 + 0.05, wb.h - hp, 0.25, cr, 8);
  const bn = makeBin(wt); bn.rotation.y = Math.PI; bn.position.set(0, -hp + 0.02, 0); bn.userData.lid.rotation.x = 4.6; cr.add(bn);
}

// ---------- Bewegung ----------
const ease = (x) => x < 0.5 ? 2 * x * x : 1 - Math.pow(-2 * x + 2, 2) / 2;
const near = (v, t, s) => v < t ? Math.min(t, v + s) : Math.max(t, v - s);
const wrapA = (a) => Math.atan2(Math.sin(a), Math.cos(a));
const clamp01 = (v) => Math.max(0, Math.min(1, v)), UP = new THREE.Vector3(0, 1, 0);
const atDoor = (T, c) => Math.abs(wrapA(T.tt.ta + c.th)) < 0.01;
// Ein Schritt um dt Sekunden; Rückgabe true, solange sich noch etwas bewegt
function step(T, dt) {
  const S = T.S; let busy = false;
  const go = (o, k, target, s) => { const v = near(o[k], target, s); if (Math.abs(v - target) > 1e-6 || v !== o[k]) busy = true; o[k] = v; return v; };
  if (T.G.isD) {
    const A = T.tt, anyOut = T.comps.some(c => c.out > 0.01 || c.tOut);
    go(A, 'door', A.tDoor || anyOut ? 1 : 0, dt * 1.5);
    if (!T.comps.some(c => c.out > 0.01)) go(A, 'a', A.ta, dt * 1.3); else if (Math.abs(A.a - A.ta) > 1e-6) busy = true;
    T.table.rotation.y = A.a; T.door.position.x = T.doorX * ease(A.door);
    for (const c of T.comps) {
      const set = Math.abs(wrapA(A.a + c.th)) < 0.01, want = c.tOut ? 1 : 0; go(c, 'out', want && set && A.door > 0.97 ? 1 : 0, dt); if (want && c.out < 1) busy = true;
      const u = ease(c.out), ud = c.bin.userData, r = c.r + u * c.pull; c.bin.position.set(Math.sin(c.th) * r, 0, Math.cos(c.th) * r);
      ud.tilt.rotation.x = Math.sin(Math.PI * u) * 0.3; ud.lid.rotation.x = 4.6 * (S.lidOpen && !ud.b.bio ? 1 : (set ? ease(A.door) : 0)) * (1 - Math.min(1, u * 3));
    }
    return busy;
  }
  const hf = handleFront(S), D = S.design;
  for (const c of T.comps) {
    go(c, 'open', c.tOpen || c.out > 0.01 ? 1 : 0, dt * 1.6); go(c, 'out', c.tOut && c.open > 0.97 ? 1 : 0, dt); if (c.tOut && c.out < 1) busy = true;
    const o = ease(c.open), u = ease(c.out), ud = c.bin.userData, keep = S.lidOpen && !ud.b.bio;
    if (D === 'F') {
      if (slide(S)) c.carrier.position.z = c.pull * o; else c.carrier.rotation.y = -1.6 * o;
      const l = clamp01((c.open - 0.75) / 0.25); ud.lid.rotation.x = hf ? 4.6 * (keep ? 1 : l) : 1.62 * l; continue;
    }
    c.bin.position.z = c.baseZ + u * c.pull;
    if (D === 'E') {
      const dp = ease(clamp01(c.open * 2)), tp = ease(clamp01(c.open * 2 - 1)); c.door.rotation.y = -1.85 * dp;
      ud.tilt.rotation.x = TILT * tp * (u < 0.8 ? 1 : 1 - (u - 0.8) / 0.2); ud.lid.rotation.x = 4.6 * (keep ? 1 : tp) * (1 - Math.min(1, u * 3));
      if ((c.cable.visible = tp > 0.02 && c.out < 0.01)) { // Seil in Box-Koordinaten (die Box ist im Garten gedreht)
        T.root.updateMatrixWorld(true); const p = T.root.worldToLocal(ud.hm.getWorldPosition(new THREE.Vector3())), d = p.clone().sub(c.anchor);
        c.cable.position.copy(p).add(c.anchor).multiplyScalar(0.5); c.cable.scale.set(1, d.length(), 1); c.cable.quaternion.setFromUnitVectors(UP, d.normalize());
      }
      continue;
    }
    if (D === 'A') { c.lid.rotation.x = -1.66 * o; c.door.rotation.y = -1.85 * o; }
    if (D === 'B') c.flap.rotation.x = -1.42 * o;
    ud.tilt.rotation.x = Math.sin(Math.PI * u) * 0.3 * (hf ? 1 : -1);
    const shut = 1 - Math.min(1, u * 3); ud.lid.rotation.x = hf ? 4.6 * (keep ? 1 : o) * shut : 1.62 * o * shut;
  }
  return busy;
}
// Antippen: öffnen → Tonne raus → zu
function cycle(T, i) {
  const c = T.comps[i]; if (!c) return;
  if (T.G.isD) {
    const A = T.tt;
    if (!atDoor(T, c)) { T.comps.forEach(k => { k.tOut = 0; }); A.ta = A.a + wrapA(-c.th - A.a); A.tDoor = 1; } else if (!A.tDoor) A.tDoor = 1; else if (!c.tOut) c.tOut = 1; else { c.tOut = 0; A.tDoor = 0; }
    return;
  }
  if (T.S.design === 'F') { c.tOpen = c.tOpen ? 0 : 1; c.tOut = 0; return; }
  if (!c.tOpen) c.tOpen = 1; else if (!c.tOut) c.tOut = 1; else c.tOpen = c.tOut = 0;
}
function setAll(T, mode) { // 'open' | 'out' | 'shut'
  if (T.G.isD) { T.tt.tDoor = mode === 'shut' ? 0 : 1; T.comps.forEach(c => { c.tOut = mode === 'out' && atDoor(T, c) ? 1 : 0; }); return; }
  T.comps.forEach(c => { c.tOpen = mode === 'shut' ? 0 : 1; c.tOut = mode === 'out' && T.S.design !== 'F' ? 1 : 0; });
}
return { BINS, DESIGNS, MATS, WASH_W, geo, washRect, handleFront, build, step, cycle, setAll };
};
