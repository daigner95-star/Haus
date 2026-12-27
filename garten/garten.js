/* ================= Garten =================
   Gelände nach Aufmaß, Terrasse, Hang zum Bach, Nachbargrundstück, Sichtschutz-Pflanzen und Treppe zum Bach.
   Läuft als Modul in index.html: GartenModul(api) baut alles in api.root. Diese Gruppe liegt in Gartenkoordinaten
   (u, h, v → x, y, z = u, h, −v) und ist so verschoben, dass sie zum Hausmodell passt:
   u = x − 13,54 (Hauskoordinate x), v = y, h = z + FFB EG über Gelände. */
window.GartenModul = function (api) {
'use strict';
const THREE = window.THREE;
const TH = window.TonnenHaus(THREE); // Mülltonnenhäuschen (garten/tonnenhaus.js)
// ===== CORE (Geometrie, Pflanzen, Sichtachsen) — auch in Node testbar =====
// Lokales Koordinatensystem (Meter):
//   u = entlang der Hauslängsachse Richtung Nachbar (Südost), 0 = Außenkante Südost-Giebel
//   v = entlang des Giebels Richtung Straße (Nordost), 0 = Außenkante Gartenfassade (Südwest)
//   h = Höhe über Gelände
const CFG = {
  bearingV: 32, // Kompassrichtung der +v-Achse (Giebelrichtung aus dem Aufmaß: 32,05°)
  // Grenzen aus dem Aufmaß des Vermessers (16.01.2024), umgerechnet auf die Südecke des Neubaus
  boundary: [[0.71, 30.17], [1.59, 7.99], [5.33, 7.63], [5.34, -1.78], [5.40, -11.29]], // Grenze zum Nachbarn
  parcel: [[-16.35, 32.53], [-11.71, 31.92], [-12.43, 30.64], [0.71, 30.17], [1.59, 7.99], [5.33, 7.63], [5.34, -1.78], [5.40, -11.29], [4.95, -11.20], [-16.83, -7.46], [-16.66, 6.24], [-16.42, 25.16]],
  haus: { u0: -13.54, u1: 0, v0: 0, v1: 9.60, floor0: 0.18, og: 2.78, dg: 5.54, eave: 6.70, ridge: 9.04, ohEave: 1.4, ohGable: 0.9 },  // floor0 = FFB EG über dem Boden am Südost-Giebel = Alu-Leiste der Schiebetür (barrierefrei): 12 + 6 cm (Meterstab)
  winOG: [
    { id: 'OG1', name: 'OG-Fenster 1', room: 'Wohnen, gartenseitig', v0: 1.778, v1: 2.793 },
    { id: 'OG2', name: 'OG-Fenster 2', room: 'Wohnen, Mitte', v0: 4.293, v1: 5.308 },
    { id: 'OG3', name: 'OG-Fenster 3', room: 'Bad (lt. Plan)', v0: 6.808, v1: 7.823 },
  ],
  winDG: [
    { id: 'DG1', name: 'DG-Fenster 1', room: 'Giebel', v0: 2.853, v1: 4.705 },
    { id: 'DG2', name: 'DG-Fenster 2', room: 'Giebel', v0: 4.895, v1: 6.748 },
  ],
  winEG: [
    { id: 'EG1', name: 'EG-Fenster 1', room: 'Küche lt. Plan, bachseitig', v0: 1.577, v1: 2.643 },
    { id: 'EG2', name: 'EG-Fenster 2', room: 'Kinderzimmer lt. Plan', v0: 5.056, v1: 6.071 },
    { id: 'EG3', name: 'EG-Fenster 3', room: 'Büro lt. Plan', v0: 7.908, v1: 8.923 },
  ],
  brh: 0.87, winH: 1.265,
  eyeStand: 1.65, eyeSit: 1.20,
  // Balkon des Nachbarn (Annahme aus Fotos — in "Annahmen" anpassbar)
  balcony: { u0: 4.8, u1: 11.0, depth: 1.5, wallV: 9.70, floor: 2.75 },
  // Terrasse des Nachbarn (Annahme: vor dem Erdgeschoss unter und vor dem Balkon)
  terrace: { u0: 5.4, u1: 11.0, v0: 6.2, v1: 9.7 },
  lattice: true, // vorhandenes Rankgitter am Nordwest-Ende des Balkons (Foto), ca. 50 % blickdicht
  // ---- Bachseite: Lage und Höhen aus dem Aufmaß (16.01.2024), Bauteile aus den Fotos vom 11.11. ----
  // h = 0 ist das Gelände am Südost-Giebel. Absolut: h0 = survey.beam - terrasse.top (m ü. NHN).
  terrasse: {
    uA: -16.6,      // Nordwest-Ende der Mauer (Aufmaß)
    over: 0.58,     // Außenkante Betonbalken über der Giebelflucht (Aufmaß: Mauerrücksprung, Neubau 0,70 m nordwestlich der Altbau-Ecke)
    depth: 2.93,    // Hauswand → Außenkante Betonbalken (Meterstab; passt zum Aufmaß)
    curb: 0.28, curbH: 0.27, // Betonbalken Breite / Höhe (Meterstab)
    top: 0.12,      // OK Betonbalken über Gelände am Südost-Giebel (Meterstab; der Boden dort wird gepflastert, Höhe flexibel)
    fill: 0.08,     // Kies liegt so weit unter OK Balken
    rail: 0.88,     // OK Handlauf über OK Balken (Meterstab)
    sideRail: 2.1,  // Länge des seitlichen Geländers ab Ecke Süd (Meterstab)
    board: 1.15,    // Hausecke → Ende Betonbalken (Foto; im Aufmaß endet der Mauerrücksprung an derselben Stelle)
    fall: 0.02,     // Gefälle des Terrassenbelags von der Hauswand zum Hang
  },
  survey: { beam: 746.30 }, // OK Betonbalken in m ü. NHN: Mauerfuß an der Ecke Süd 744,64 (Aufmaß) + 1,65 m (Meterstab)
  kalk: { gap: 0.9, v: -1.95, h: 1.1, d: 0.45 },   // Mauer 1 (Jurakalk, nach dem Aufmaß gebaut): Lücke zur Terrassenmauer (Meterstab), Vorderkante, Höhe, Tiefe
  // Mauern 2–4 aus Jurakalk (nach dem Aufmaß gebaut, Lage und Höhen aus den Fotos geschätzt). v = Vorderkante (bachseitig)
  // in m ab Gartenfassade, a = Ende an der Treppe, b = Ende am Zaun bzw. am Steinhaufen; t = OK Mauer in m ü. NHN; n = Lagen.
  // Mauer 2 und 3 stehen südöstlich der Treppe, Mauer 3 setzt die alte Betonmauer fort. Mauer 4 steht nordwestlich an der
  // Bergseite des alten Wegs. Den Mauerfuß von Mauer 3 und 4 liefert das Aufmaß (Ebene am Bach, Weg, Grillplatz).
  jura: { v2a: -4.45, v2b: -4.45, t2: 745.00, h2: 1.15, n2: 4, v3a: -7.20, v3b: -7.60, t3: 743.00, n3: 5, u4a: -2.0, v4a: -6.15, t4a: 743.30, u4b: -10.0, v4b: -5.95, t4b: 743.10, n4: 4, d: 0.5 },
  bach: { H: 740.5, width: 4.5, slope: 0.75, far: -1.5, minV: -4.0 }, // Wasserkante 740,44–740,57 m ü. NHN (Aufmaß); Breite und Gegenufer angenommen
  zaunNb: { newV0: -2.6, newV1: 1.0 },            // die zwei neuen Sichtschutzelemente des Nachbarn (aus Fotos)
  // Geplante Treppe: Leisten- oder Kantensteine als Stirn, Terrassenplatten als Auftritt, auf dem bestehenden Weg. Oben ein
  // Podest (eine Stufe zur Terrasse erlaubt), dann in der Lücke zwischen Terrassenmauer und Mauer 1 hinunter, im Bogen nach
  // Westen, am Fuß von Mauer 4 entlang und hinunter auf die Ebene am Bach. Planung 18 / 27 / 30 (Bleistift am Betonbalken).
  // ---- Straßenseite (Hof) und Grenze zum Nachbarn Nordwest: Lage aus Kataster, Bauteile grob nach Fotos vom 23.11. ----
  vp: {
    garage: { gap: 0.5, v0: 14.8, L: 8.33, W: 6.00, oh: 0.5, eave: 2.853, ridge: 4.316, src: 'aufmass' }, // Plan Garage: außen 6,00 × 8,33 m, 0,5 m Abstand und Dachüberstand, DN 26°, Wandhöhe 3,00 m (Traufe = Unterkante Schalung an der Außenwand), First +4,48 über Boden; Lage: 5,2 m ab Hausfront, 7,5 m bis Straße (Plan)
    pav: { u: -15.3, v: 18.7, r: 0.95 },                                         // achteckiger Pavillon an der Grenze (Foto)
    // Nachbarhaus NW: Ostecke (u, v), Richtung der Fassade zur Südecke (Grad), Länge, Tiefe, Höhen (Lageplan + Fotos)
    nb: { u: -19.3, v: 18.7, ang: 255.4, len: 10.3, dep: 10.0, floor: 0.3, og: 3.0, eave: 5.8, ridge: 8.6 },
    zaun: { typ: 'stak', h: 1.2, v0: -2.6, v1: 28.85, off: 0.1 },                 // Zaun an der Grenze NW (Planung: Staketenzaun Lärche)
    car: true,
    cars: true,  // Autos auf den Stellplätzen 1–3 (optional)
    cp: { typ: '', pultH: 2.75, pultDeg: 5, sattelTr: 2.3 }, // Carport über den Stellplätzen: '' | pult | sattel
    spN: 3, // Anzahl Stellplätze: 3 (Aufteilungsplan) oder 2 (Variante)
    carType: 'kombi', spW: 2.3, doors: 'fahrer', // Autotyp, Stellplatzbreite (2,3 = Aufteilungsplan, 2,5 / 2,7 / 2,9 = Vergleich), offene Türen: '' | fahrer | beifahrer | alle
    b1: { zaun: true, h: 0.9, mulch: true, tree: 'fireglow' },
    // Beet 3: Wiese mit rechteckigem Trampolin, teilweise versenkt. L × B = Sprungtuch-Außenmaß, matH = Höhe des Rahmens unversenkt
    b3: { on: true, size: '244', sink: 0.4, matH: 0.75, net: 1.8, du: 0.4 },                                     // Beet 1: Staketenzaun (Kastanie) und Rindenmulch
    // Tonnenhaus im Beet B4 an der Straße. Lage: hof = nächster Punkt der Box bis Pflasterkante, str = bis Asphalt, rot = Drehung
    // (0 = Öffnung zum Hof, 90 = zur Straße, −90 = zum Haus). Übrige Werte wie im Tonnenhaus-Planer.
    tonne: { on: true, design: 'B', order: ['p240', 'p240', 'r240', 'b120'], mat: 'larch', handle: 'front', pullMode: 'swing', lidOpen: true, clear: 0.06,
      wash: 'none', kipp: true, green: false, xray: true, masse: true, hof: 0.3, str: 0.4, rot: 0 },
    // Bestand: Zaun der Schwiegereltern zur Straße. Er endet auf unserem Grund und bleibt, wie er ist (Lage gemessen, Höhe nach Fotos geschätzt).
    // hof = Zaunpfosten und Laterne bis Pflasterkante, str = Zaunpfosten bis Asphalt, stein = alter Grenzstein in der Flucht des Zauns bis Pflasterkante.
    // Gemessen wird jeweils bis zur nächsten Kante. Der Stein passt nicht zum Kataster; bis zur Klärung bleibt der Streifen hinter ihm frei.
    altzaun: { hof: 2.0, str: 0.8, stein: 1.5, h: 1.1 },
    // Hofzaun mit elektrischem Tor zur Straße. v = gezeigte Variante, vars = Lage je Variante (A blau, B rot, C grün nach Skizze vom 27.12., D eigener Vorschlag)
    // d = Torlinie bis Asphalt, x = linker Torpfosten ab Pflasterkante Beet, w = lichte Torweite, s = Zaun ab Linie von Stellplatz 1, anb = Anschluss an die Garage ab Straßenecke
    hz: { on: true, v: 'D', h: 1.2, ped: true, linien: true, vars: {
      A: { typ: 'dreh', dir: 'in', d: 0.15, x: 0, w: 3.5, s: 0.6, anb: 0.75 },
      B: { typ: 'dreh', dir: 'in', d: 5.4, x: 0.15, w: 3.6, s: 1.3, anb: 0.15 },
      C: { typ: 'dreh', dir: 'out', d: 8.6, x: 0.15, w: 3.6, s: 0, anb: 0.7 },
      D: { typ: 'schieb', dir: 'in', d: 5.0, x: 0.15, w: 3.7, s: 0.6, anb: 0.15 } } },
  },
  stair: {
    on: true,
    w: 0.80,       // Laufbreite
    side: 0.05,    // Abstand zur Terrassenmauer
    s: 0.16,       // Ziel-Steigung: wählt die Zahl der Stufen; tatsächlich Gesamthöhe / Zahl. Der Auftritt folgt aus dem Verlauf
                   // (geplant waren 18 / 27; auf dem alten Verlauf ergäbe das 33 cm Auftritt und 69 cm Schrittmaß)
    r: 1.2,        // Bogenradius der Lauflinie
    pod: 1.15,     // Tiefe des oberen Podests ab Hauswand (= Breite des Zugangs von der Terrasse)
    pz: -0.11,     // Podest an der Treppenkante über OK Betonbalken (−0,11: 26 × 18 cm bis zur Ebene am Bach, bündig mit dem Giebelboden)
    showOld: true, // bestehenden Weg (alte Treppe laut Aufmaß) mit Höhen einblenden
  },
  // Sauna auf der Ebene am Bach, zwischen Mauer 3 und Bach. Bauweise und Maße aus dem Modell „Sauna – 3D-Planung“
  // (Blockbohlen 70 mm, Eckvorstand 12 cm, Vorraum, Satteldach). Längsachse parallel zum Bach, Tür nach Nordwest
  // (dorthin kommt die Treppe), Bänke an der Mauerseite, Fenster zum Bach. zaun / gap = Abstand der Außenkante mit
  // Eckvorstand zur Grenze bzw. zum Mauerfuß (Vorderkante − 20 cm Anzug), rot = Drehung gegen die Gartenfassade in Grad.
  sauna: { on: true, B: 2.2, T: 3.4, dach: 'sattel', vr: true, win: 'rechts', ofen: 'tuer', roof: true, open: true,
    zaun: 0.6, gap: 0.15, rot: -4, fbAuto: false, fb: 741.30, rev: 2 }, // fb = OK Fußboden m ü. NHN (Gelände wird abgegraben)
};
// Feste Werte aus dem Sauna-Modell (dort per Regler, hier nur Lage und Hauptmaße)
const SAUNA_P = { Ht: 2.4, dn: 30, Hl: 2.6, Hr: 2.45, Hc: 2.1, w: 0.07, hb: 0.145, dv: 1.1, fw: 0.6, fh: 0.6, wy: 0.75, vw: 0.5, vrwin: true, e: 0.12, anzug: 0.20, dry: 0.30 };
// Böschungskante zum Bach (Aufmaß 2024, Geländekante vor der Ebene am Bach)
const BANK = [[-3.41, -9.25], [1.33, -10.24], [5.05, -10.48]];
function fixedCrowns() {
  const b = CFG.balcony, out = [], opaque = (min, max) => out.push({ cr: { shape: 'box', min, max }, k: 80 });
  if (CFG.lattice) out.push({ cr: { shape: 'box', min: [b.u0, b.wallV - b.depth + 0.1, b.floor + 1.0], max: [b.u0 + 0.05, b.wallV - 0.05, b.floor + 2.25] }, k: 14 });
  // Zaun an der Grenze (Sichtschutz 1,8 m, weiter zum Bach nur Staketenzaun 1,0 m, halb durchsichtig), Schuppen, Balkonplatte
  for (let v = CFG.boundary[2][1]; v > -9.4; v -= 1) {
    const vm = v - 0.5, bu = boundaryUAt(vm), tall = vm > CFG.zaunNb.newV0, h = tall ? 1.8 : 1.0, z = groundH(bu + 0.15, vm);
    out.push({ cr: { shape: 'box', min: [bu + 0.12, v - 1, z], max: [bu + 0.18, v, z + h] }, k: tall ? 80 : 6 });
  }
  opaque([1.85, 8.05, 0], [4.95, b.wallV, 2.35]);
  opaque([b.u0, b.wallV - b.depth, b.floor - 0.18], [b.u1, b.wallV, b.floor]);
  return out;
}

const SPECIES = {
  spalier: {
    name: 'Spalier-Hainbuche', latin: 'Carpinus betulus, Spalierform', shape: 'box',
    stem: 2.2, top: 5.0, w: 1.8, d: 0.6, densS: 2.8, densW: 1.4, ever: false, marc: true,
    color: 0x4f7d34, growth: [[0.65, 0.83], [1, 1], [1, 1]],
    cut: true, maxNote: 'Schnittform. Ohne Schnitt wird daraus ein Baum mit 15–20 m.',
    info: 'Stamm 2,2 m, flache Kastenkrone. Unten frei, oben dicht. Als fertiges Spalier kaufbar (z. B. Stamm 220 cm, Gerüst 180 cm); volle Höhe nach 1–2 Jahren. Hält im Winter oft braunes Laub.',
  },
  saeule: {
    name: 'Säulen-Hainbuche', latin: "Carpinus betulus 'Frans Fontaine'", shape: 'cyl',
    stem: 0.4, top: 6.5, w: 1.6, densS: 2.2, densW: 1.0, ever: false, marc: true,
    color: 0x557f38, growth: [[0.5, 0.55], [0.75, 0.8], [1, 1]], max: [10, 2.5],
    info: 'Schmale Säule, verträgt Schnitt. Kein Spaliergerüst nötig. Hält im Winter teils braunes Laub.',
  },
  eibe: {
    name: 'Säulen-Eibe', latin: "Taxus baccata 'Fastigiata'", shape: 'cyl',
    stem: 0.0, top: 3.5, w: 1.1, densS: 3.2, densW: 3.2, ever: true,
    color: 0x2f5a35, growth: [[0.5, 0.55], [0.72, 0.75], [1, 1]], max: [5, 2.0],
    info: 'Immergrün, schattenverträglich, wächst langsam. Giftig (Kinder, Haustiere).',
  },
  bambus: {
    name: 'Schirmbambus', latin: 'Fargesia murielae / robusta (horstig)', shape: 'cyl',
    stem: 0.0, top: 3.5, w: 1.4, densS: 2.0, densW: 1.8, ever: true,
    color: 0x6f9a3f, growth: [[0.55, 0.5], [0.9, 0.85], [1, 1]], max: [4.5, 2.0],
    info: 'Immergrün, horstig (keine Rhizomsperre nötig). Braucht Wasser. Passt in schmale Streifen.',
  },
  felsenbirne: {
    name: 'Felsenbirne mehrstämmig', latin: 'Amelanchier lamarckii', shape: 'ell',
    stem: 0.8, top: 5.0, w: 3.5, densS: 1.1, densW: 0.15, ever: false,
    color: 0x5f8a3c, growth: [[0.5, 0.35], [0.8, 0.7], [1, 1]], max: [7, 5], multi: true,
    info: 'Lockerer Kleinbaum mit Blüte im April und roter Herbstfarbe. Schützt im Sommer, im Winter kaum.',
  },
  hecke: {
    name: 'Hainbuchenhecke', latin: 'Carpinus betulus, Schnitthecke', shape: 'box',
    stem: 0.0, top: 1.8, w: 4.0, d: 0.6, densS: 2.8, densW: 1.4, ever: false, marc: true, hedge: true,
    color: 0x4a7a33, growth: [[0.8, 1], [1, 1], [1, 1]], cut: true, maxNote: 'Schnittform. Ohne Schnitt wächst Hainbuche zum Baum.',
    info: 'Bis 2 m Höhe reichen 0,5 m Grenzabstand. Schützt nur bodennah.',
  },
  eibenhecke: {
    name: 'Eibenhecke', latin: 'Taxus baccata, Schnitthecke', shape: 'box',
    stem: 0.0, top: 1.8, w: 4.0, d: 0.6, densS: 3.5, densW: 3.5, ever: true, hedge: true,
    color: 0x2c5532, growth: [[0.55, 1], [0.8, 1], [1, 1]], cut: true, maxNote: 'Schnittform. Ohne Schnitt sehr langsam bis ca. 10 m.',
    info: 'Immergrün, sehr dicht. Bis 2 m Höhe reichen 0,5 m Grenzabstand. Giftig.',
  },
  liguster: {
    name: 'Liguster-Hecke', latin: "Ligustrum vulgare 'Atrovirens', Schnitthecke", shape: 'box',
    stem: 0.0, top: 3.0, w: 4.0, d: 0.8, densS: 3.0, densW: 2.0, ever: false, semi: true, hedge: true,
    color: 0x3b5c33, winterColor: 0x4f5638, growth: [[0.45, 1], [0.9, 1], [1, 1]], cut: true, max: [5, 3],
    maxNote: 'Ohne Schnitt 3–5 m hoch und 2–3 m breit.',
    info: 'Heimisch, sehr schnittverträglich, wächst 30–50 cm im Jahr. Wintergrün: behält das Laub meist bis ins Frühjahr, bei strengem Frost teilweise Laubfall. Beeren giftig.',
  },
  ligusterfrei: {
    name: 'Liguster freiwachsend', latin: "Ligustrum vulgare 'Atrovirens'", shape: 'ell',
    stem: 0.2, top: 3.5, w: 2.5, densS: 2.4, densW: 1.5, ever: false, semi: true,
    color: 0x41613a, winterColor: 0x535a3c, growth: [[0.4, 0.4], [0.8, 0.8], [1, 1]], max: [5, 3.5], multi: true,
    info: 'Lockerer, dichter Strauch, ohne Schnitt 3–5 m hoch und 2,5–3,5 m breit. Wintergrün, Blüte im Juni, schwarze Beeren (giftig).',
  },
  oelweide: {
    name: 'Schmalblättrige Ölweide', latin: 'Elaeagnus angustifolia', shape: 'ell',
    stem: 1.4, top: 5.5, w: 4.5, densS: 1.1, densW: 0.15, ever: false,
    color: 0x788a68, growth: [[0.5, 0.35], [0.8, 0.7], [1, 1]], max: [8, 6],
    info: 'Kleiner Baum mit silbrigem Laub und duftender Blüte im Juni. Sehr frosthart, will Sonne und eher trockenen Boden. Dornig, bildet teils Wurzelausläufer. Typisch 5–7 m hoch und 4–6 m breit, alt bis 10 m. Lockere Krone.',
  },
  faecherahorn: {
    name: 'Japanischer Fächerahorn, rotlaubig', latin: "Acer palmatum 'Bloodgood' / 'Atropurpureum'", shape: 'ell',
    stem: 0.5, top: 3.5, w: 3.0, densS: 2.2, densW: 0.25, ever: false,
    color: 0x7b2a2c, growth: [[0.5, 0.45], [0.75, 0.7], [1, 1]], max: [5, 4.5], multi: true,
    info: 'Kleiner Baum mit dunkelrotem, fein geschlitztem Laub, im Herbst leuchtend rot. Wächst langsam (20–30 cm im Jahr), alt 4–5 m hoch und fast so breit; lässt sich gut auslichten. Mag Halbschatten und humosen, feuchten, nicht verdichteten Boden; Morgensonne ist ideal, pralle Mittagssonne verbrennt das Laub. Frosthart bis etwa −20 °C, Austrieb spätfrostgefährdet. Nicht giftig.',
  },
  faecherahornK: {
    name: 'Fächerahorn, kleinbleibend, rot', latin: "Acer palmatum 'Fireglow' (oder 'Shaina', noch kleiner)", shape: 'ell',
    stem: 0.3, top: 2.4, w: 1.8, densS: 2.4, densW: 0.25, ever: false,
    color: 0x86292c, growth: [[0.55, 0.5], [0.8, 0.75], [1, 1]], max: [3, 2.5], multi: true,
    info: "Rotlaubig wie 'Bloodgood', aber deutlich kleiner: 'Fireglow' etwa 2–3 m hoch und 2 m breit, 'Shaina' etwa 1,5–2 m. Wächst sehr langsam. Gleiche Standortansprüche: Halbschatten, Morgensonne, humoser Boden. Nicht giftig.",
  },
  chinaschilf: {
    name: 'Chinaschilf (Horst)', latin: "Miscanthus sinensis 'Gracillimus' / 'Kleine Silberspinne'", shape: 'cyl',
    stem: 0.0, top: 1.9, w: 0.9, densS: 3.0, densW: 1.6, ever: false,
    color: 0x7c9a52, winterColor: 0xb59a64, growth: [[0.85, 0.6], [1, 1], [1, 1]], max: [2.0, 1.2],
    info: 'Großes Ziergras, 1,5–2 m. Steht im Winter als strohfarbener Horst bis zum Rückschnitt im März und schützt so auch im Winter. Mag eher Sonne; im Halbschatten wird es lockerer. Nicht giftig, aber scharfkantige Blätter.',
  },
  hortensie: {
    name: "Schneeball-Hortensie 'Annabelle'", latin: "Hydrangea arborescens 'Annabelle' (oder 'Strong Annabelle')", shape: 'ell',
    stem: 0.0, top: 1.3, w: 1.3, densS: 2.6, densW: 0.5, ever: false,
    color: 0x6f9a55, growth: [[0.6, 0.6], [1, 1], [1, 1]], max: [1.5, 1.8],
    info: 'Große weiße Ballblüten Juni bis September, getrocknet bis in den Winter. Blüht am neuen Holz: Rückschnitt im März, Spätfrost schadet nicht. Sicherer als Bauernhortensien auf ca. 750 m. Halbschatten, braucht Wasser. Leicht giftig.',
  },
  anemone: {
    name: 'Herbstanemonen (Gruppe)', latin: "Anemone hupehensis / × hybrida, z. B. 'Honorine Jobert', 'Pamina'", shape: 'ell',
    stem: 0.0, top: 1.1, w: 1.0, densS: 1.2, densW: 0.05, ever: false,
    color: 0x86a862, growth: [[0.6, 0.6], [1, 1], [1, 1]], max: [1.3, 1.5],
    info: 'Weiß oder rosa, August bis Oktober, 80–120 cm. Halbschatten, breitet sich langsam aus. Im Modell als Gruppe aus 3 Pflanzen. Leicht giftig.',
  },
  phlox: {
    name: 'Hohe Stauden (Phlox, Silberkerze)', latin: 'Phlox paniculata, Actaea simplex', shape: 'ell',
    stem: 0.0, top: 1.2, w: 0.9, densS: 1.4, densW: 0.05, ever: false,
    color: 0x7fa45c, growth: [[0.6, 0.6], [1, 1], [1, 1]], max: [1.5, 1.2],
    info: 'Staudenphlox duftet im Juli/August (vorne, wo mehr Licht ist); Silberkerze blüht im September und mag es schattiger (näher am Haus). Im Modell als Gruppe aus 3 Pflanzen.',
  },
  oelweideW: {
    name: 'Wintergrüne Ölweide', latin: 'Elaeagnus × ebbingei', shape: 'ell',
    stem: 0.2, top: 3.0, w: 2.5, densS: 2.4, densW: 2.2, ever: true,
    color: 0x6b7c57, growth: [[0.35, 0.4], [0.75, 0.75], [1, 1]], max: [4, 3.5], multi: true,
    info: 'Immergrüner Strauch, Laub unten silbrig, Duftblüte im Herbst. 2–4 m hoch, 2–3,5 m breit. Nur bis ca. −15 °C frosthart: auf ca. 750 m geschützt pflanzen, Frostschäden in strengen Wintern möglich.',
  },
};

const STAGES = ['Pflanzung', 'nach ca. 5 Jahren', 'Zielbild (ca. 8–10 J.)', 'Endgröße ohne Schnitt (15–20 J.)'];

// ---- Geometrie-Helfer ----
function distPointSeg(pu, pv, a, b) {
  const du = b[0] - a[0], dv = b[1] - a[1];
  const L2 = du * du + dv * dv;
  let t = L2 ? ((pu - a[0]) * du + (pv - a[1]) * dv) / L2 : 0;
  t = Math.max(0, Math.min(1, t));
  const qu = a[0] + t * du - pu, qv = a[1] + t * dv - pv;
  return Math.hypot(qu, qv);
}
// Grenze zum Nachbarn Nordwest = Parzellenkante aus dem Kataster, von der Bachseite zur Straße
const NWB = [9, 10, 11, 0].map(i => CFG.parcel[i]);
function nwU(v) { // u der Grenze NW auf Höhe v
  let i = 1; while (i < NWB.length - 1 && v > NWB[i][1]) i++;
  const a = NWB[i - 1], b = NWB[i]; return a[0] + (b[0] - a[0]) * (v - a[1]) / (b[1] - a[1]);
}
function distToBoundary(u, v) { // Abstand zur nächsten Grenze mit einem Nachbarn (Südost oder Nordwest)
  let m = Infinity;
  for (const B of [CFG.boundary, NWB]) for (let i = 0; i < B.length - 1; i++) m = Math.min(m, distPointSeg(u, v, B[i], B[i + 1]));
  return m;
}
function inPoly(u, v, P) {
  let c = false;
  for (let i = 0, j = P.length - 1; i < P.length; j = i++) {
    const [ui, vi] = P[i], [uj, vj] = P[j];
    if ((vi > v) !== (vj > v) && u < (uj - ui) * (v - vi) / (vj - vi) + ui) c = !c;
  }
  return c;
}
function boundaryUAt(v) { // u der Grenze zum Nachbarn auf Höhe v (oberhalb des Versatzes, im Versatz, unterhalb)
  const B = CFG.boundary, seg = (a, b) => a[0] + (b[0] - a[0]) * (v - a[1]) / ((b[1] - a[1]) || 1e-9);
  if (v >= B[1][1]) return seg(B[0], B[1]);
  if (v >= B[2][1]) return B[2][0];
  for (let i = 3; i < B.length - 1; i++) if (v >= B[i][1]) return seg(B[i - 1], B[i]);
  return seg(B[B.length - 2], B[B.length - 1]);
}

// u der Kalksteinmauer-Stirn: Außenfläche der Terrassenmauer (5 cm vor dem Betonbalken) plus Lücke
function kalkU0() { return CFG.terrasse.over + 0.05 + CFG.kalk.gap; }
function kalkV() { return Math.max(CFG.kalk.v, -CFG.terrasse.depth + 0.3); } // Vorderkante Mauer 1
// Geplanter Terrassenbelag (Modellhöhe): an der Hauswand auf Höhe der Alu-Leiste, mit Gefälle zum Hang
function terrLevel(v) { return CFG.haus.floor0 - CFG.terrasse.fall * Math.max(0, -v); } // FFB EG = Alu-Leiste (Schiebetür barrierefrei)
function podDepth() { return Math.max(0.8, Math.min(CFG.stair.pod, CFG.terrasse.depth - 0.5)); }
// Oberes Podest: Höhe an der Treppenkante, bezogen auf OK Betonbalken; es fällt wie der Belag mit 2 % zur Treppe
function podTop() { return CFG.terrasse.top + CFG.stair.pz; }
// ---- Aufmaß des Vermessers (16.01.2024, Höhen DHHN2016) in Modellkoordinaten ----
// P: Geländepunkte [u, v, Höhe m ü. NHN], T: Dreiecksnetz des Vermessers, bach: Wasserkante,
// zaun: aufgenommener Zaun an der Grenze zum Nachbarn, treppe/kanten/mauer: Bestandslinien 2024.
// Lage: Neubau-Ecke Süd liegt 0,70 m nordwestlich und 0,53 m bachseitig der Altbau-Ecke Südost. Hergeleitet aus
// Giebelabstand 1,55 m zur Grenze (Lageplan), Hauswand → Mauer 2,98 m (Meterstab) und der unveränderten Nordfassade.
const SURVEY = {
  P: [[-10.86,40.82,746.32],[2.11,38.68,746.23],[-18.67,35.8,746.48],[-17.7,34.66,746.5],[-17.55,33.4,746.54],[-16.85,32.63,746.55],[-10.19,30.96,746.49],[-6.22,30.17,746.53],[1.98,28.79,746.45],[0.1,31.25,746.3],[-6.09,32.17,746.41],[-10.81,33.54,746.47],[-6.13,32.03,746.51],[-0.02,31.12,746.45],[-4.88,31.87,746.42],[-4.92,31.76,746.52],[-10.69,31.84,746.52],[-12.39,31.99,746.53],[-12.82,31.26,746.6],[-8.1,26.0,746.26],[-11.39,26.16,746.28],[-12.3,23.54,746.21],[-12.88,21.7,746.15],[-14.58,18.39,746.33],[-15.5,18.32,746.27],[-16.24,10.02,746.47],[-12.79,11.46,746.35],[-1.72,12.54,746.42],[-0.11,11.13,746.59],[-0.39,17.3,746.37],[-0.99,21.4,746.44],[-0.66,21.1,746.39],[-0.24,27.27,746.53],[-4.11,26.78,746.35],[-5.29,19.53,746.3],[-9.83,18.19,746.25],[-12.7,10.02,746.42],[-10.38,9.61,746.43],[-0.03,9.85,746.46],[-19.35,17.64,746.53],[-16.95,7.09,746.32],[-17.19,2.57,745.99],[-21.68,3.12,746.25],[-21.25,7.31,746.55],[-16.72,-0.71,745.66],[-21.72,-0.23,744.01],[-21.75,-2.63,742.7],[-22.63,-4.65,741.78],[-22.72,-5.69,740.44],[-18.79,-4.17,742.83],[-16.86,-3.06,743.58],[-16.83,-6.28,742.08],[-12.72,-6.91,742.16],[-10.24,-7.37,742.21],[-10.25,-5.68,742.74],[-9.86,-3.42,744.08],[-6.3,-3.06,743.82],[-9.95,-7.81,741.59],[-9.56,-6.19,741.98],[-8.07,-6.4,741.66],[-5.66,-7.1,741.65],[-8.0,-9.09,740.48],[-3.41,-9.25,741.49],[1.33,-10.24,741.49],[1.42,-10.88,740.51],[5.05,-10.48,741.87],[4.89,-11.77,740.57],[5.12,-8.54,742.38],[1.96,-7.22,741.51],[-1.1,-7.17,741.54],[-4.31,-7.41,741.52],[-4.96,-6.54,741.82],[-6.53,-6.55,741.72],[-4.32,-7.12,741.96],[-4.37,-6.25,742.14],[-4.29,-3.03,743.98],[-2.0,-6.18,742.46],[0.03,-6.94,742.8],[0.65,-4.4,744.34],[1.72,-4.68,744.29],[0.58,-3.09,744.64],[1.95,0.2,745.76],[1.89,1.07,746.07],[5.0,-4.11,744.95],[1.74,-3.07,744.86],[1.75,-1.63,745.54],[5.06,-1.81,745.66],[5.04,1.35,745.88],[5.18,7.4,746.15],[1.54,7.57,746.48],[2.01,6.85,746.33],[1.98,3.41,746.1],[0.82,28.39,746.48],[2.03,-6.87,742.9],[1.33,11.17,746.5]],
  T: [[0,1,10],[0,2,11],[0,10,11],[1,9,14],[1,10,14],[2,3,11],[3,4,5],[3,5,17],[3,11,17],[5,18,20],[5,20,21],[5,21,39],[6,7,19],[6,7,12],[6,12,16],[6,18,20],[6,19,20],[7,8,13],[7,8,92],[7,12,15],[7,13,15],[7,19,33],[7,32,33],[7,32,92],[9,13,14],[10,11,12],[10,12,15],[10,14,15],[11,12,16],[11,16,17],[13,14,15],[19,20,21],[19,21,35],[19,33,34],[19,34,35],[21,22,39],[21,22,35],[22,23,35],[22,23,24],[22,24,39],[23,24,26],[23,26,35],[24,25,39],[24,25,26],[25,26,36],[25,39,43],[25,40,43],[26,36,37],[27,28,94],[27,28,38],[27,29,34],[27,29,94],[28,38,94],[29,31,34],[29,31,92],[29,92,94],[30,31,32],[30,31,34],[30,32,33],[30,33,34],[31,32,92],[40,41,42],[40,42,43],[41,42,45],[41,44,45],[42,45,46],[44,45,46],[44,46,49],[44,49,50],[46,47,49],[47,48,51],[47,49,51],[48,51,61],[49,50,51],[50,51,52],[50,52,55],[51,52,61],[52,53,54],[52,53,57],[52,54,55],[52,57,61],[53,54,58],[53,57,58],[54,55,56],[54,56,74],[54,58,59],[54,59,74],[56,74,75],[57,58,59],[59,72,74],[60,70,73],[60,71,72],[60,71,73],[61,62,64],[62,63,69],[62,63,64],[62,69,70],[63,64,65],[63,65,67],[63,67,68],[63,68,69],[64,65,66],[67,68,93],[67,83,93],[68,69,77],[68,77,93],[71,72,74],[71,73,74],[74,75,76],[75,76,80],[76,78,80],[77,79,93],[79,83,93],[79,83,84],[81,82,87],[81,85,86],[81,86,87],[82,87,91],[83,84,86],[84,85,86],[87,88,91],[88,89,90],[88,90,91]],
  bach: [[-22.72,-5.69],[-8.0,-9.09],[1.42,-10.88],[4.89,-11.77]],
  zaun: [[[5.18,7.4],[5.04,1.35]],[[5.04,1.35],[5.06,-1.81]],[[5.0,-4.11],[5.06,-1.81]],[[5.0,-4.11],[5.12,-8.54]],[[5.12,-8.54],[5.05,-10.48]]],
  treppe: [[[2.01,6.85],[0.7,6.85]],[[1.54,7.57],[0.7,7.57]],[[0.7,7.57],[0.7,6.94]],[[2.01,6.85],[1.54,7.57]],[[2.01,6.85],[1.98,3.41]],[[1.89,1.07],[1.95,0.2]],[[0.77,0.21],[1.95,0.2]],[[1.89,1.07],[0.7,1.07]],[[0.7,0.53],[0.77,0.21]],[[1.89,1.07],[1.98,3.41]],[[0.77,0.21],[0.67,-1.17]],[[1.95,0.2],[1.75,-1.63]],[[1.75,-1.63],[1.74,-3.07]],[[1.74,-3.07],[1.72,-4.68]],[[-1.81,-7.0],[1.72,-4.68]],[[-2.0,-6.18],[0.65,-4.4]],[[0.65,-4.4],[0.58,-3.09]],[[-1.81,-7.0],[-4.32,-7.12]],[[-4.32,-7.12],[-4.37,-6.25]],[[-4.37,-6.25],[-2.0,-6.18]]],
  kanten: [[[-22.63,-4.65],[-16.83,-6.28]],[[-12.72,-6.91],[-16.83,-6.28]],[[-12.72,-6.91],[-10.24,-7.37]],[[-10.24,-7.37],[-10.25,-5.68]],[[-10.24,-7.37],[-9.95,-7.81],[-6.54,-8.36],[-3.41,-9.25],[1.33,-10.24]],[[1.33,-10.24],[5.05,-10.48]],[[-1.81,-7.0],[0.03,-6.94]],[[-4.37,-6.25],[-10.25,-5.68]],[[-16.86,-3.06],[-16.62,-2.47]],[[2.03,-6.87],[0.03,-6.94]],[[1.96,-7.22],[2.03,-6.87]],[[1.75,-1.63],[5.06,-1.81]],[[-9.95,-7.81],[-9.56,-6.19]],[[-9.56,-6.19],[-8.07,-6.4],[-6.53,-6.55],[-5.66,-7.1],[-4.31,-7.41],[-1.1,-7.17],[1.96,-7.22],[1.33,-10.24]],[[-4.31,-7.41],[-4.32,-7.12]]],
  mauer: [[[-16.62,-2.47],[-7.35,-2.69],[-4.86,-2.59],[0.24,-2.55],[0.24,-1.15],[0.67,-1.17],[0.58,-3.09],[-4.29,-3.03],[-6.3,-3.06],[-9.86,-3.42],[-16.86,-3.06]]],
};
const TIN = (() => {
  const P = SURVEY.P, cnt = new Map();
  const tris = SURVEY.T.map(([a, b, c]) => {
    for (const [i, j] of [[a, b], [b, c], [a, c]]) { const k = Math.min(i, j) + '_' + Math.max(i, j); cnt.set(k, (cnt.get(k) || 0) + 1); }
    const A = P[a], B = P[b], C = P[c];
    return { A, B, C, det: (B[1] - C[1]) * (A[0] - C[0]) + (C[0] - B[0]) * (A[1] - C[1]), u0: Math.min(A[0], B[0], C[0]), u1: Math.max(A[0], B[0], C[0]), v0: Math.min(A[1], B[1], C[1]), v1: Math.max(A[1], B[1], C[1]) };
  });
  return { tris, hull: [...cnt].filter(([, n]) => n === 1).map(([k]) => k.split('_').map(i => P[+i])) };
})();
// Höhe in m ü. NHN aus dem Aufmaß. Außerhalb des Netzes (Nachbargrund, frühere Gebäudeflächen): Höhe am nächsten Netzrand.
function surveyH(u, v) {
  for (const t of TIN.tris) {
    if (u < t.u0 || u > t.u1 || v < t.v0 || v > t.v1) continue;
    const l1 = ((t.B[1] - t.C[1]) * (u - t.C[0]) + (t.C[0] - t.B[0]) * (v - t.C[1])) / t.det, l2 = ((t.C[1] - t.A[1]) * (u - t.C[0]) + (t.A[0] - t.C[0]) * (v - t.C[1])) / t.det, l3 = 1 - l1 - l2;
    if (l1 >= -1e-9 && l2 >= -1e-9 && l3 >= -1e-9) return l1 * t.A[2] + l2 * t.B[2] + l3 * t.C[2];
  }
  let best = Infinity, h = 0;
  for (const [a, b] of TIN.hull) {
    const du = b[0] - a[0], dv = b[1] - a[1], L2 = du * du + dv * dv, t = L2 ? Math.max(0, Math.min(1, ((u - a[0]) * du + (v - a[1]) * dv) / L2)) : 0;
    const d = (u - a[0] - t * du) ** 2 + (v - a[1] - t * dv) ** 2;
    if (d < best) { best = d; h = a[2] + t * (b[2] - a[2]); }
  }
  return h;
}
function h0() { return CFG.survey.beam - CFG.terrasse.top; }   // m ü. NHN auf Modellhöhe 0
function bachLevel() { return CFG.bach.H - h0(); }           // Wasserspiegel in Modellhöhe

// ---- Gelände (Hang zum Bach) ----
function lerpPts(x, pts) { // stückweise linear; pts = [[x, y], ...] aufsteigend in x
  if (x <= pts[0][0]) return pts[0][1];
  for (let i = 1; i < pts.length; i++) if (x <= pts[i][0]) { const a = pts[i - 1], b = pts[i]; return b[0] - a[0] < 1e-9 ? b[1] : a[1] + (b[1] - a[1]) * (x - a[0]) / (b[0] - a[0]); }
  return pts[pts.length - 1][1];
}
const clamp01 = (x) => Math.max(0, Math.min(1, x));
// v der hausseitigen Wasserkante (Aufmaß), über die aufgenommenen Enden hinaus gerade verlängert
function waterV(u) {
  const Wl = SURVEY.bach, n = Wl.length; let a = Wl[n - 2], b = Wl[n - 1];
  for (let i = 1; i < n; i++) if (u <= Wl[i][0]) { a = Wl[i - 1]; b = Wl[i]; break; }
  return Math.min(CFG.bach.minV, a[1] + (b[1] - a[1]) * (u - a[0]) / (b[0] - a[0]));
}
// ---- Jurakalk-Mauern im Hang ----
// Alte Betonmauer unter dem schrägen Treppenlauf (Bestand, Aufmaß): Vorderkante am Fuß, OK an der Bergseite
const BETON = { pts: [[-1.81, -7.05, 742.46], [0.03, -7.19, 742.80], [2.03, -7.22, 742.90]], d: 0.30 };
let _jwKey = '', _jw = null;
// Alle Mauern: pts = Vorderkante [u, v, OK Mauer in Modellhöhe], aufsteigend in u; d = Tiefe; foot = Mauerfuß (null: aus dem Gelände davor)
function juraWalls() {
  const J = CFG.jura, K = CFG.kalk, T = CFG.terrasse, key = [Object.values(J), Object.values(K), T.over, T.depth, T.top, CFG.survey.beam].join();
  if (key === _jwKey) return _jw;
  const H0 = h0(), uK = kalkU0(), kv = kalkV(), uF = (v) => boundaryUAt(v) - 0.35, srt = (a) => a.sort((p, q) => p[0] - q[0]);
  const uB = BETON.pts[BETON.pts.length - 1][0] + 0.02;
  _jw = {
    m1: { id: 1, name: 'Mauer 1', pts: [[uK, kv, 0.06], [uF(kv), kv, 0.06]], d: K.d, foot: -K.h, n: 3, src: 'm' },
    m2: { id: 2, name: 'Mauer 2', pts: srt([[uK, J.v2a, J.t2 - H0], [uF(J.v2b), J.v2b, J.t2 - H0]]), d: J.d, foot: J.t2 - J.h2 - H0, n: J.n2, src: 'g' },
    m3: { id: 3, name: 'Mauer 3', pts: srt([[uB, J.v3a, J.t3 - H0], [uF(J.v3b), J.v3b, J.t3 - H0]]), d: J.d, foot: null, n: J.n3, src: 'g' },
    m4: { id: 4, name: 'Mauer 4', pts: srt([[J.u4a, J.v4a, J.t4a - H0], [J.u4b, J.v4b, J.t4b - H0]]), d: J.d, foot: null, n: J.n4, src: 'g' },
    beton: { id: 0, name: 'Betonmauer (Bestand)', pts: BETON.pts.map(([u, v, t]) => [u, v, t - H0]), d: BETON.d, foot: null, n: 1, beton: true },
  };
  _jwKey = key; return _jw;
}
const wallV = (w, u) => lerpPts(u, w.pts.map(p => [p[0], p[1]]));   // Vorderkante bei u
const wallT = (w, u) => lerpPts(u, w.pts.map(p => [p[0], p[2]]));   // OK Mauer bei u
// Südost (Treppe bis Zaun): Mauer 1 → Beet → Mauer 2 → Beet → Mauer 3 bzw. alte Betonmauer → Ebene am Bach.
// Hinter jeder Mauer liegt der Boden 6 cm unter der Mauerkrone, davor auf dem Mauerfuß; dazwischen gleichmäßig geneigt.
function terrSE(u, v, hs, W) {
  const H0 = h0(), kv = W.m1.pts[0][1], v2 = wallV(W.m2, u), d2 = W.m2.d, lw = u < W.m3.pts[0][0] ? W.beton : W.m3, vL = wallV(lw, u), dL = lw.d;
  const ramp = (va, ha, vb, hb) => ha + (hb - ha) * clamp01((v - va) / ((vb - va) || 1e-9));
  if (v >= v2 + 0.05) return ramp(v2 + d2, wallT(W.m2, u) - 0.06, kv, W.m1.foot);          // Beet zwischen Mauer 1 und 2
  if (v >= vL + 0.05) return ramp(vL + dL, wallT(lw, u) - 0.06, v2, W.m2.foot);            // Beet zwischen Mauer 2 und Mauer 3
  if (v >= vL - 0.9) return Math.min(hs, surveyH(u, vL - 0.9) - H0);                       // Mauerfuß auf der Ebene am Bach
  return hs;
}
// Nordwest (Mauer 4 an der Bergseite des alten Wegs): dahinter bis 6 cm unter die Krone aufgefüllt, davor Weg bzw. Grillplatz
function terrNW(u, v, hs, w) {
  const ua = w.pts[0][0], ub = w.pts[w.pts.length - 1][0], out = Math.max(ua - u, u - ub, 0);
  if (out >= 0.6) return hs;
  const uc = Math.max(ua, Math.min(ub, u)), vf = wallV(w, uc);
  if (v < vf - 0.3 || v > vf + 3) return hs;
  const h = v >= vf + 0.05 ? Math.max(hs, wallT(w, uc) - 0.06) : Math.min(hs, surveyH(uc, vf - 0.3) - h0());
  return hs + (h - hs) * (1 - out / 0.6);
}
// Geländehöhe ohne die geplante Treppe (0 = Gelände am Südost-Giebel): Hang, Ufer und Fläche unter der Terrasse nach dem
// Aufmaß 2024. Seither gebaut und hier ergänzt: die vier Jurakalk-Mauern mit den Beeten dahinter. Straßenseite und
// Giebelgarten bleiben wie im Sichtschutz-Modell eben auf 0.
// ---- Sauna auf der Ebene am Bach ----
// Lokale Achsen der Sauna: z = Länge ab Türwand (Richtung Südost), x = Breite ab der Bachseite (Richtung Mauer).
// Außenkante Wand ohne Eckvorstand: x 0..B, z 0..T. Lage: so weit Richtung Südost, bis der Abstand zur Grenze stimmt,
// und so nah an die Mauer, bis der Abstand zum Mauerfuß stimmt.
function saunaWallFront(u) { // v des Mauerfußes hinter der Sauna: Mauer 3 (mit Anzug), nordwestlich davon die alte Betonmauer
  const Wj = juraWalls();
  return u >= Wj.m3.pts[0][0] ? wallV(Wj.m3, u) - SAUNA_P.anzug : wallV(Wj.beton, u);
}
let _sfKey = '', _sf = null;
function saunaFrame() {
  const S = CFG.sauna, key = [Object.values(S), Object.values(CFG.jura), Object.values(CFG.kalk), CFG.terrasse.top, CFG.terrasse.over, CFG.terrasse.depth, CFG.survey.beam, CFG.bach.H].join();
  if (key === _sfKey) return _sf;
  const SP = SAUNA_P, e = SP.e, H0 = h0(), a = S.rot * Math.PI / 180, d = [Math.cos(a), Math.sin(a)], n = [-Math.sin(a), Math.cos(a)], O = [2, -9];
  const P = (x, z) => [O[0] + d[0] * z + n[0] * x, O[1] + d[1] * z + n[1] * x];
  const line = (x, k = 14) => { const r = []; for (let i = 0; i <= k; i++) r.push(P(x, -e + (S.T + 2 * e) * i / k)); return r; };
  const corners = () => [P(-e, -e), P(-e, S.T + e), P(S.B + e, S.T + e), P(S.B + e, -e)];
  for (let it = 0; it < 5; it++) {
    O[0] += -S.zaun - Math.max(...corners().map(([u, v]) => u - boundaryUAt(v)));
    O[1] += Math.min(...line(S.B + e).map(([u, v]) => saunaWallFront(u) - v)) - S.gap;
  }
  const poly = corners(), us = poly.map(q => q[0]), vs = poly.map(q => q[1]);
  const clear = {
    wall: Math.min(...line(S.B + e).map(([u, v]) => saunaWallFront(u) - v)),
    zaun: -Math.max(...poly.map(([u, v]) => u - boundaryUAt(v))),
    bank: Math.min(...line(-e).map(([u, v]) => v - lerpPts(u, BANK))),
    water: Math.min(...line(-e).map(([u, v]) => v - waterV(u))),
  };
  let gMin = Infinity, gMax = -Infinity;
  for (let i = 0; i <= 8; i++) for (let k = 0; k <= 8; k++) { const [u, v] = P(-e + (S.B + 2 * e) * i / 8, -e + (S.T + 2 * e) * k / 8), g = groundNat(u, v, true); gMin = Math.min(gMin, g); gMax = Math.max(gMax, g); }
  const w = SP.w, doorX = S.vr ? S.B / 2 : w + 0.45, dp = P(doorX, -0.7), gDoor = groundNat(dp[0], dp[1], true);
  const fbNoCut = Math.ceil((gMax + SP.dry + H0) * 20 - 1e-6) / 20, fb = S.fbAuto ? fbNoCut : S.fb, zF = fb - H0;
  let cutWall = 0; for (const [u, v] of line(S.B + e + S.gap)) cutWall = Math.max(cutWall, groundNat(u, v, true) - (zF - SP.dry + S.gap));
  const local = (u, v) => { const r0 = u - O[0], r1 = v - O[1]; return { x: r0 * n[0] + r1 * n[1], z: r0 * d[0] + r1 * d[1] }; };
  _sf = { O, d, n, P, local, poly, bb: [Math.min(...us), Math.min(...vs), Math.max(...us), Math.max(...vs)], clear, gMin, gMax, gDoor, fb, zF,
    cut: Math.max(0, gMax - (zF - SP.dry)), cutWall: Math.max(0, cutWall), doorX, rise: zF - gDoor, fbNoCut, nS: Math.abs(zF - gDoor) > 0.1 ? Math.max(1, Math.round(Math.abs(zF - gDoor) / 0.17)) : 0 };
  _sfKey = key; return _sf;
}
// Gelände unter und um die Sauna: wo es höher liegt als 30 cm unter dem Fußboden, wird es abgegraben (Böschung 1:1)
function saunaPad(u, v, h) {
  if (u < -4 || u > 8 || v > -5.5 || v < -13) return h;
  const F = saunaFrame(), S = CFG.sauna, e = SAUNA_P.e, q = F.local(u, v);
  const dd = Math.hypot(Math.max(-e - q.x, q.x - (S.B + e), 0), Math.max(-e - q.z, q.z - (S.T + e), 0));
  return dd > 2.5 ? h : Math.min(h, F.zF - SAUNA_P.dry + dd);
}
function groundNat(u, v, noPad) { const h = groundNat0(u, v); return noPad || !CFG.sauna.on ? h : saunaPad(u, v, h); }
function groundNat0(u, v) {
  if (v >= 0.8) return 0;
  const K = CFG.kalk, B = CFG.bach, lvl = bachLevel(), s = v - waterV(u);
  if (s <= 0) { // Bachbett: beide Ufer fallen unter den Wasserspiegel, dahinter das Gegenufer (angenommen)
    if (s > -B.width) return lvl - Math.min(0.42, B.slope * Math.min(-s, B.width + s));
    return lvl + (B.far - lvl) * clamp01((-s - B.width) / 4);
  }
  let h = Math.max(surveyH(u, v) - h0(), lvl);
  const uK = kalkU0(), kv = kalkV(), Wj = juraWalls();
  if (v <= kv + 0.05 && v > -9.5) {
    if (u > uK) { const w = clamp01((u - uK) / 0.3) * (1 - clamp01((u - boundaryUAt(v)) / 1.5)); if (w > 0) h += (Math.max(terrSE(u, v, h, Wj), lvl) - h) * w; }
    else if (u < 0) h = terrNW(u, v, h, Wj.m4);
  }
  if (v > kv + 0.05 && u > uK) {
    const uG = !CFG.stair.on && v > kv + K.d + 0.15 ? uK + 0.45 : uK;          // hinter dem Mauerkopf weitet sich die Lücke (heute: Paletten)
    const fNb = clamp01((u - boundaryUAt(v)) / 1.5);                           // auf dem Grund des Nachbarn läuft die Auffüllung aus (Annahme)
    h += (0 - h) * clamp01((u - uG) / 0.35) * (1 - fNb);
  }
  if (v > 0.2) h *= 1 - (v - 0.2) / 0.6;                                       // Übergang zur ebenen Fläche am Giebel
  return h;
}

// ---- Geplante Treppe: folgt dem bestehenden Weg mit seinem Bogen ----
// Achse: Podestkante → Knick des alten Wegs (v = -4,55) → schräg nach Westen → Wegende am Grillplatz → Ebene am Bach.
// Die Knicke sind mit dem Bogenradius ausgerundet. Alle Stufen sind gleich hoch; im ersten Bogen Wendelstufen wie bei der
// alten Treppe, am Fuß von Mauer 4 bleibt der Weg auf seiner Höhe laut Aufmaß.
const STAIR_KINK_V = -4.55, STAIR_ROUTE = [[-1.9, -6.6], [-4.35, -6.7], [-4.35, -7.95]];
let _spKey = '', _sp = null;
function stairPlan(nFix) { // nFix: Zahl der Steigungen vorgeben (Vergleich), sonst aus der Stufenhöhe
  const S = CFG.stair, T = CFG.terrasse, key = JSON.stringify([S, T, CFG.survey, CFG.haus.floor0]);
  if (!nFix && key === _spKey) return _sp;
  const u0 = T.over + 0.05 + S.side, u1 = u0 + S.w, uc = (u0 + u1) / 2, top = podTop(), vTop = -podDepth(), H0 = h0();
  const nodes = [[uc, vTop], [uc, STAIR_KINK_V], ...STAIR_ROUTE], path = [], arcs = [];
  const add = (u, v) => { const q = path[path.length - 1], d = q ? Math.hypot(u - q.u, v - q.v) : 0; if (!q || d > 1e-6) path.push({ u, v, s: q ? q.s + d : 0 }); };
  const line = (a, b) => { const L = Math.hypot(b[0] - a[0], b[1] - a[1]), n = Math.max(1, Math.ceil(L / 0.05)); for (let i = 0; i <= n; i++) add(a[0] + (b[0] - a[0]) * i / n, a[1] + (b[1] - a[1]) * i / n); };
  let cur = nodes[0];
  for (let i = 1; i < nodes.length - 1; i++) { // Knick i ausrunden
    const A = nodes[i - 1], N = nodes[i], B = nodes[i + 1], l0 = Math.hypot(N[0] - A[0], N[1] - A[1]), l1 = Math.hypot(B[0] - N[0], B[1] - N[1]);
    const d0 = [(N[0] - A[0]) / l0, (N[1] - A[1]) / l0], d1 = [(B[0] - N[0]) / l1, (B[1] - N[1]) / l1];
    const th = Math.acos(Math.max(-1, Math.min(1, d0[0] * d1[0] + d0[1] * d1[1]))), sg = Math.sign(d0[0] * d1[1] - d0[1] * d1[0]) || 1;
    const t = Math.min(S.r * Math.tan(th / 2), 0.45 * l0, 0.45 * l1), R = t / Math.tan(th / 2);
    const P0 = [N[0] - d0[0] * t, N[1] - d0[1] * t], C = [P0[0] - sg * d0[1] * R, P0[1] + sg * d0[0] * R];
    line(cur, P0); const sA = path[path.length - 1].s, a0 = Math.atan2(P0[1] - C[1], P0[0] - C[0]), n = Math.max(2, Math.ceil(R * th / 0.05));
    for (let k = 1; k <= n; k++) add(C[0] + R * Math.cos(a0 + sg * th * k / n), C[1] + R * Math.sin(a0 + sg * th * k / n));
    arcs.push({ s0: sA, s1: path[path.length - 1].s, R, th }); cur = [path[path.length - 1].u, path[path.length - 1].v];
  }
  line(cur, nodes[nodes.length - 1]);
  const L = path[path.length - 1].s, end = nodes[nodes.length - 1];
  const bot = surveyH(end[0], end[1]) - H0, H = Math.max(0.3, top - bot), n = nFix || Math.max(2, Math.round(H / S.s)), s = H / n;
  // Verlauf der bestehenden Treppe: Lauf A vom Podest bis zum Weg am Fuß von Mauer 4, im ersten Bogen mit Wendelstufen
  // (keilförmig); Weg B an Mauer 4 entlang mit wenigen Stufen auf der Höhe des heutigen Wegs; Lauf C mit Fächerstufen am
  // Wegende hinunter auf die Ebene am Bach. Alle Steigungen gleich hoch. Der Auftritt in der Lauflinie ergibt sich aus der
  // Länge von Lauf A, Lauf C hat denselben Auftritt.
  const hp = nodes.slice(1, -1).map(q => surveyH(q[0], q[1]) - H0);       // Höhe heute: [Bogen 1, Wegbeginn, Wegende]
  const kA = Math.max(3, Math.min(n - 3, Math.round((top - hp[1]) / s)));
  const kB = Math.max(0, Math.min(n - kA - 2, Math.round((hp[1] - hp[2]) / s))), kC = n - kA - kB;
  const sL = arcs[1].s0, a = sL / (kA - 1);                                 // Lauf A endet, wo der Weg beginnt
  let sC0 = L - (kC - 1) * a, aC = a;                                        // erste Fächerstufe; die letzte Steigung sitzt am Achsende
  if (sC0 < sL + 0.4 * (kB + 1)) { sC0 = sL + 0.4 * (kB + 1); aC = (L - sC0) / Math.max(1, kC - 1); }
  const steps = [], pB = (sC0 - sL) / (kB + 1);
  for (let i = 1; i < n; i++) {
    let s0, s1, land = false;
    if (i < kA) { s0 = (i - 1) * a; s1 = i * a; }
    else if (i <= kA + kB) { s0 = sL + (i - kA) * pB; s1 = s0 + pB; land = true; }
    else { s0 = sC0 + (i - kA - kB - 1) * aC; s1 = s0 + aC; }
    steps.push({ i, z: top - i * s, s0, s1, land });
  }
  const ks = [kA, kA + kB], sp = steps.length ? steps[steps.length - 1].s1 : 0;
  const slack = L - sp;
  const us = path.map(q => q.u), vs = path.map(q => q.v);
  const plan = { u0, u1, uc, top, vTop, bot, H, n, s, a, aC, kA, kB, kC, sL, sC0, hp, ks, steps, path, arcs, nodes, L, slack, sEnd: sp,
    bb: [Math.min(...us) - 1.2, Math.max(...us) + 1.2, Math.min(...vs) - 1.2, Math.max(...vs) + 1.2] };
  if (!nFix) { _spKey = key; _sp = plan; }
  return plan;
}
function stairAt(P, s) { // Punkt und Richtung der Laufachse bei der Bogenlänge s (über die Enden hinaus gerade verlängert)
  const p = P.path; let i = 1;
  if (s > 0) { let lo = 1, hi = p.length - 1; while (lo < hi) { const m = (lo + hi) >> 1; if (p[m].s < s) lo = m + 1; else hi = m; } i = lo; }
  const a = p[i - 1], b = p[i], d = b.s - a.s, tu = (b.u - a.u) / d, tv = (b.v - a.v) / d;
  return { u: a.u + tu * (s - a.s), v: a.v + tv * (s - a.s), tu, tv };
}
function stairProj(P, u, v) { // nächster Punkt der Laufachse: Bogenlänge s und Abstand d
  const p = P.path; let best = Infinity, sb = 0;
  for (let i = 1; i < p.length; i++) {
    const a = p[i - 1], b = p[i], du = b.u - a.u, dv = b.v - a.v, L2 = du * du + dv * dv, t = Math.max(0, Math.min(1, ((u - a.u) * du + (v - a.v) * dv) / L2));
    const d = (u - a.u - t * du) ** 2 + (v - a.v - t * dv) ** 2;
    if (d < best) { best = d; sb = a.s + t * (b.s - a.s); }
  }
  return { s: sb, d: Math.sqrt(best) };
}
function stairZ(P, s) { // Höhe der Treppenoberfläche bei der Bogenlänge s
  if (s <= 0) return P.top;
  for (const st of P.steps) if (s < st.s1) return st.z;
  return P.bot;
}
// Gelände mit Treppe: nördlich der Podestkante aufgefüllt auf Giebelgarten-Niveau; entlang des Laufs abgetragen, wo der Boden höher liegt
function groundH(u, v) {
  const g = groundNat(u, v), S = CFG.stair;
  if (!S.on || v >= 0.8) return g;
  const P = stairPlan();
  if (v >= P.vTop + 0.02) return (u > CFG.terrasse.over - 0.03 && u <= kalkU0() + 0.4) ? 0 : g;
  if (u < P.bb[0] || u > P.bb[1] || v < P.bb[2] || v > P.bb[3]) return g;
  const q = stairProj(P, u, v);
  return q.d > S.w / 2 + 0.3 ? g : Math.min(g, stairZ(P, q.s + 0.27) - 0.06);
}
function stairChecks() {
  const S = CFG.stair, K = CFG.kalk, P = stairPlan(), sm = 2 * P.s + P.a, H0 = h0(), hw = S.w / 2;
  const lv = (ok, warn) => ok ? 'ok' : (warn ? 'warn' : 'bad');
  let maxFill = 0, iFill = 0, maxCut = 0, iCut = 0, inner = Infinity, outer = 0;
  for (const st of P.steps) {
    const m = stairAt(P, (st.s0 + st.s1) / 2), d = st.z - groundNat(m.u, m.v); // + = Trittfläche über dem Gelände laut Aufmaß
    if (d > maxFill) { maxFill = d; iFill = st.i; }
    if (-d > maxCut) { maxCut = -d; iCut = st.i; }
    if (!st.land) { const a = stairAt(P, st.s0), b = stairAt(P, st.s1); for (const sg of [-1, 1]) { const e = Math.hypot(b.u - sg * b.tv * hw - (a.u - sg * a.tv * hw), b.v + sg * b.tu * hw - (a.v + sg * a.tu * hw)); inner = Math.min(inner, e); outer = Math.max(outer, e); } }
  }
  const cuts = [0, ...P.ks, P.n], flight = Math.max(...cuts.slice(1).map((k, i) => k - cuts[i])), clear = K.gap - S.side - S.w;
  const inArc = (t, A) => A && t.s1 > A.s0 + 0.02 && t.s0 < A.s1 - 0.02, tr = P.steps.filter(t => !t.land);
  const way = [{ name: 'Weg an Mauer 4, Anfang', i: P.kA, plan: P.top - P.kA * P.s + H0, ist: P.hp[1] + H0 }, { name: 'Weg an Mauer 4, Ende', i: P.kA + P.kB, plan: P.top - (P.kA + P.kB) * P.s + H0, ist: P.hp[2] + H0 }];
  return {
    sm, smL: lv(sm >= 0.61 && sm <= 0.65, sm >= 0.59 && sm <= 0.67),
    sL: lv(P.s >= 0.14 && P.s <= 0.185, P.s >= 0.12 && P.s <= 0.195),
    aL: lv(P.a >= 0.26 && P.a <= 0.36, P.a >= 0.23 && P.a <= 0.40), aC: P.aC,
    inner, outer, innerL: lv(inner >= 0.18, inner >= 0.10),
    slack: P.slack, fitL: lv(P.slack >= -0.05, P.slack >= -0.4),
    flight, flightL: lv(flight <= 18, flight <= 25),
    clear, wL: lv(clear >= 0.02 && S.w >= 0.8, clear >= 0 && S.w >= 0.6),
    maxFill, iFill, maxCut, iCut, podFill: P.top - groundNat(P.uc, P.vTop + 0.3),
    way, wayDev: Math.max(...way.map(w => Math.abs(w.plan - w.ist))), treads: tr.length, wind1: tr.filter(t => inArc(t, P.arcs[0])).length, wind3: tr.filter(t => inArc(t, P.arcs[2])).length,
    pathLen: P.sC0 - P.sL,
    ...podChecks(P),
  };
}
// Anschlüsse oben: Terrasse (Alu-Leiste, Gefälle) und Giebelgarten; unten: Platz vor der letzten Stufe bis zur Uferkante
function stepL(d) { const x = Math.abs(d); return x <= 0.015 || (x >= 0.10 && x <= 0.19) ? 'ok' : (x <= 0.04 || x <= 0.36 ? 'warn' : 'bad'); } // bündig oder eine Stufe
function podChecks(P, top = P.top) {
  const T = CFG.terrasse, lv = (ok, warn) => ok ? 'ok' : (warn ? 'warn' : 'bad'), pd = podDepth();
  const door = CFG.haus.floor0, podIn = top + T.fall * pd;                   // Podest an der Hauswand (gleiche Neigung wie der Belag)
  const dTer = terrLevel(-pd) - top;                                        // + = Stufe von der Terrasse hinunter aufs Podest
  const gNow = groundNat((T.over + kalkU0()) / 2, 0.9), gStep = podIn - gNow; // + = Podest über dem heutigen Giebelboden
  const end = P.nodes[P.nodes.length - 1], prev = P.nodes[P.nodes.length - 2], L = Math.hypot(end[0] - prev[0], end[1] - prev[1]);
  const du = (end[0] - prev[0]) / L, dv = (end[1] - prev[1]) / L; let free = 0;
  while (free < 6 && waterV(end[0] + du * free) < end[1] + dv * free - 0.3) free += 0.05; // bis 0,3 m vor die Wasserkante
  const pass = Math.min(pd, T.depth - Math.min(T.sideRail, T.depth - 0.2));  // Durchgang Terrasse → Podest: Geländerende bis Hauswand
  return {
    door, podIn, dTer, dTerL: stepL(dTer), gNow, gStep, gL: lv(Math.abs(gStep) <= 0.05, Math.abs(gStep) <= 0.19),
    podD: pd, podL: lv(pd >= 1.0, pd >= 0.9), free, freeL: lv(free >= 1.0, free >= 0.6), pass, passL: lv(pass >= 0.9, pass >= 0.7),
  };
}
// Vergleich: Zahl der Steigungen bei gleicher Podesthöhe; Auftritt aus der Länge des Verlaufs
function stairOptions() {
  const P0 = stairPlan(), out = [];
  for (let n = P0.n - 3; n <= P0.n + 3; n++) {
    if (n < 8) continue;
    const P = stairPlan(n), sm = 2 * P.s + P.a, dev = Math.max(Math.abs(P.top - P.kA * P.s - P.hp[1]), Math.abs(P.top - (P.kA + P.kB) * P.s - P.hp[2]));
    out.push({ n, s: P.s, a: P.a, sm, kA: P.kA, dev, cur: n === P0.n,
      smL: sm >= 0.61 && sm <= 0.65 ? 'ok' : (sm >= 0.59 && sm <= 0.67 ? 'warn' : 'bad'), devL: dev <= 0.05 ? 'ok' : (dev <= 0.12 ? 'warn' : 'bad'),
      flightL: P.kA <= 18 ? 'ok' : (P.kA <= 25 ? 'warn' : 'bad') });
  }
  return out;
}

// Wirksame Maße einer Pflanze im gewählten Zeitpunkt
function dims(p, stage) {
  const S = SPECIES[p.sp];
  if (stage === 3 && S.max && !S.cut) {
    return { stem: p.stem, top: Math.max(p.top, S.max[0]), w: Math.max(p.w, S.max[1]), d: Math.max(p.d || p.w, S.max[1]) };
  }
  const g = S.growth[stage] || [1, 1];
  const top = p.stem > 0.05 ? p.stem + (p.top - p.stem) * g[0] : p.top * g[0];
  return { stem: p.stem, top: Math.max(top, p.stem + 0.3), w: p.w * g[1], d: (p.d || S.d || p.w) * (S.shape === 'box' ? Math.max(0.7, g[1]) : g[1]) };
}
function crown(p, stage) { // Krone in Modellkoordinaten: steht auf dem Gelände am Standort
  const c = crown0(p, stage), z = groundH(p.u, p.v);
  if (!z) return c;
  if (c.shape === 'box') { c.min[2] += z; c.max[2] += z; } else if (c.shape === 'cyl') { c.h0 += z; c.h1 += z; } else c.c[2] += z;
  return c;
}
function crown0(p, stage) { // Krone relativ zum Fußpunkt der Pflanze
  const S = SPECIES[p.sp], D = dims(p, stage);
  if (S.shape === 'box') {
    const along = D.w / 2, across = D.d / 2;
    const rot = p.rot === 90;
    return { shape: 'box', min: [p.u - (rot ? along : across), p.v - (rot ? across : along), D.stem], max: [p.u + (rot ? along : across), p.v + (rot ? across : along), D.top] };
  }
  if (S.shape === 'cyl') return { shape: 'cyl', c: [p.u, p.v], r: D.w / 2, h0: Math.max(D.stem, 0), h1: D.top - D.w * 0.18 };
  return { shape: 'ell', c: [p.u, p.v, (D.stem + D.top) / 2], r: D.w / 2, rh: (D.top - D.stem) / 2 };
}

// Länge des Strahls o + t*d (t in [0,1]) innerhalb einer Krone
function segLen(o, d, cr) {
  let t0 = 0, t1 = 1;
  if (cr.shape === 'box') {
    for (let i = 0; i < 3; i++) {
      if (Math.abs(d[i]) < 1e-9) { if (o[i] < cr.min[i] || o[i] > cr.max[i]) return 0; continue; }
      let a = (cr.min[i] - o[i]) / d[i], b = (cr.max[i] - o[i]) / d[i];
      if (a > b) [a, b] = [b, a];
      t0 = Math.max(t0, a); t1 = Math.min(t1, b);
      if (t0 >= t1) return 0;
    }
  } else if (cr.shape === 'cyl') {
    const ou = o[0] - cr.c[0], ov = o[1] - cr.c[1];
    const A = d[0] * d[0] + d[1] * d[1], Bq = 2 * (ou * d[0] + ov * d[1]), C = ou * ou + ov * ov - cr.r * cr.r;
    if (A < 1e-12) { if (C > 0) return 0; } else {
      const disc = Bq * Bq - 4 * A * C; if (disc <= 0) return 0;
      const s = Math.sqrt(disc); t0 = Math.max(t0, (-Bq - s) / (2 * A)); t1 = Math.min(t1, (-Bq + s) / (2 * A));
      if (t0 >= t1) return 0;
    }
    if (Math.abs(d[2]) < 1e-9) { if (o[2] < cr.h0 || o[2] > cr.h1) return 0; } else {
      let a = (cr.h0 - o[2]) / d[2], b = (cr.h1 - o[2]) / d[2]; if (a > b) [a, b] = [b, a];
      t0 = Math.max(t0, a); t1 = Math.min(t1, b); if (t0 >= t1) return 0;
    }
  } else {
    const q = [(o[0] - cr.c[0]) / cr.r, (o[1] - cr.c[1]) / cr.r, (o[2] - cr.c[2]) / cr.rh];
    const e = [d[0] / cr.r, d[1] / cr.r, d[2] / cr.rh];
    const A = e[0] * e[0] + e[1] * e[1] + e[2] * e[2], Bq = 2 * (q[0] * e[0] + q[1] * e[1] + q[2] * e[2]), C = q[0] * q[0] + q[1] * q[1] + q[2] * q[2] - 1;
    const disc = Bq * Bq - 4 * A * C; if (disc <= 0) return 0;
    const s = Math.sqrt(disc); t0 = Math.max(t0, (-Bq - s) / (2 * A)); t1 = Math.min(t1, (-Bq + s) / (2 * A));
    if (t0 >= t1) return 0;
  }
  return (t1 - t0) * Math.hypot(d[0], d[1], d[2]);
}

function windowSources(win, level) {
  const H = CFG.haus, f = H.floor0 + (level === 'DG' ? H.dg : (level === 'EG' ? 0 : H.og));
  const out = [];
  for (const sv of [win.v0 + 0.2, (win.v0 + win.v1) / 2, win.v1 - 0.2])
    for (const eh of [CFG.eyeSit, CFG.eyeStand]) out.push([0.05, sv, f + eh]);
  return out;
}
function balconyTargets() {
  const b = CFG.balcony, out = [], n = 7;
  for (let i = 0; i < n; i++) {
    const u = b.u0 + 0.4 + (b.u1 - b.u0 - 0.8) * i / (n - 1);
    for (const v of [b.wallV - b.depth + 0.35, b.wallV - 0.45])
      for (const dh of [0.9, 1.25, 1.65]) out.push([u, v, b.floor + dh]);
  }
  return out;
}
function terraceTargets() {
  const t = CFG.terrace, out = [], nu = 6, nv = 3;
  for (let i = 0; i < nu; i++) for (let j = 0; j < nv; j++) {
    const u = t.u0 + 0.4 + (t.u1 - t.u0 - 0.8) * i / (nu - 1), v = t.v0 + 0.4 + (t.v1 - t.v0 - 0.8) * j / (nv - 1);
    for (const h of [0.75, 1.2, 1.65]) out.push([u, v, h]);
  }
  return out;
}
function rayT(o, t, crowns) {
  const d = [t[0] - o[0], t[1] - o[1], t[2] - o[2]];
  let tau = 0;
  for (const c of crowns) { const L = segLen(o, d, c.cr); if (L > 0) tau += L * c.k; }
  return Math.exp(-tau);
}
function prepCrowns(plants, season, stage, extra) {
  return plants.map(p => { const S = SPECIES[p.sp]; return { cr: crown(p, stage), k: season === 'W' ? S.densW : S.densS }; }).concat(fixedCrowns(), extra || []);
}
function coverage(plants, season, stage, wins, level, targets) {
  const crowns = prepCrowns(plants, season, stage), T = targets === 'terrace' ? terraceTargets() : balconyTargets();
  return wins.map(w => {
    let s = 0, n = 0;
    for (const o of windowSources(w, level)) for (const t of T) { s += 1 - rayT(o, t, crowns); n++; }
    return { id: w.id, cov: s / n };
  });
}
function plantChecks(p) {
  const S = SPECIES[p.sp], msgs = [];
  let dB;
  if (S.hedge) { // Hecke: Mittellinie
    const half = p.w / 2; const ends = p.rot === 90 ? [[p.u - half, p.v], [p.u + half, p.v]] : [[p.u, p.v - half], [p.u, p.v + half]];
    dB = Infinity; for (let i = 0; i <= 10; i++) { const uu = ends[0][0] + (ends[1][0] - ends[0][0]) * i / 10, vv = ends[0][1] + (ends[1][1] - ends[0][1]) * i / 10; dB = Math.min(dB, distToBoundary(uu, vv)); }
  } else dB = distToBoundary(p.u, p.v);
  const hLegal = S.cut || !S.max ? p.top : Math.max(p.top, S.max[0]);
  const need = hLegal > 2.0 ? 2.0 : 0.5;
  const own = inPoly(p.u, p.v, CFG.parcel);
  const H = CFG.haus;
  const dHouse = Math.hypot(Math.max(0, H.u0 - p.u, p.u - H.u1), Math.max(0, H.v0 - p.v, p.v - H.v1));
  // Kronen-Grundriss bei Endgröße (Schnittformen: Zielgröße): Überhang zum Nachbarn und an die Hauswand
  const D = dims(p, 3), cr = crown(p, 3), pts = [];
  if (cr.shape === 'box') { for (let i = 0; i <= 4; i++) for (let j = 0; j <= 4; j++) pts.push([cr.min[0] + (cr.max[0] - cr.min[0]) * i / 4, cr.min[1] + (cr.max[1] - cr.min[1]) * j / 4]); }
  else for (let i = 0; i < 24; i++) { const a = i / 24 * 2 * Math.PI; pts.push([p.u + Math.cos(a) * cr.r, p.v + Math.sin(a) * cr.r]); }
  let overhang = 0, facade = 0;
  for (const [u, v] of pts) {
    if (!inPoly(u, v, CFG.parcel)) overhang = Math.max(overhang, distToBoundary(u, v));
    if (u > H.u0 && u < H.u1 && v > H.v0 && v < H.v1) facade = Math.max(facade, Math.min(u - H.u0, H.u1 - u, v - H.v0, H.v1 - v));
  }
  return { dB, need, hLegal, ok: own && dB >= need - 1e-6, own, dHouse, overhang, facade, maxTop: D.top, maxW: D.w };
}
// ---- Straßenseite: Beete, Kies, Wege (grob nach Fotos vom 23.11.; werden durch Maße ersetzt) ----
// Lage im Gartensystem: Hausfront Straßenseite v = 9,60, Nordecke des Hauses u = −13,54 (NW-Giebel).
const VP = {
  // Betonpodest am Fuß der Außentreppe: jenseits der NW-Hauskante, die Stahltreppe endet bündig mit der Hauskante (Angabe).
  // Breite so, dass zwischen Podest und Beet B2 ca. 1,2 m zum Vorbeigehen bleiben; Stufen Richtung Hof.
  // Blickdichter Sichtschutz aus Lärche über Eck: NW-Seite (Podest und Stufen) und Rückseite, screenH ab Oberkante Podest.
  podest: { u0: -14.84, u1: -13.54, v0: 9.95, v1: 11.15, steps: 2, stepD: 0.3, screenH: 2.5 },
  beete: [ // nur 90°- und 45°-Kanten (Angabe)
    { id: 'B1', name: 'Beet vor der Hausfront', pts: [[-11.7, 10.8], [-6.9, 10.8], [-6.9, 12.4], [-8.2, 13.7], [-11.7, 13.7]] },
    // B2: 45°-Kante von der Grenze (2,0 m vor der Hausfront) bis zur inneren Kante; vor dem Podest bleibt das Pflaster frei (Angabe 23.11.)
    { id: 'B2', name: 'Beet an der Grenze NW', pts: [[nwU(11.6), 11.6], [nwU(11.15) + 2.75, 11.6 + nwU(11.15) + 2.75 - nwU(11.6)], [nwU(11.15) + 2.75, 16.5], [nwU(16.5), 16.5]] },
    { id: 'B3', name: 'Wiese mit Trampolin (zwischen Haus und Nebengebäude)', pts: [[-3.6, 11.05], [0.5, 11.05], [0.5, 13.75], [-3.6, 13.75]] },
    { id: 'B4', name: 'Streifen an der Grenze NW zur Straße', pts: [[nwU(17.75), 17.75], [-14.6, 17.75], [-13.7, 18.65], [-10.8, 30.6], [nwU(30.6), 30.6]] }, // ab dem Weg vor dem Pavillon, 45°-Ecke am Pavillon, schräge Kante bis zum Asphalt (Skizze 23.11.)
  ],
  wegNb: { v0: 16.5, v1: 17.75 },                                               // Pflaster vor dem Pavillon: Weg zum Nachbarn NW, Tor im Zaun
  schacht: [-6.7, 13.7],                                                        // Schachtdeckel
  wegNW: [[-15.15, 0], [-13.54, 0], [-13.54, 11.15], [-16.2, 11.15], [-16.2, 9.4], [-15.15, 9.4]], // Kiesweg am NW-Giebel, am Podest vorbei
  stufe: { u0: -6.1, u1: -4.2, v0: 9.6, v1: 10.75, h: 0.14 },                   // Granit-Podest vor der Haustür (Foto)
  verteiler: [1.25, 29.2],                                                      // Verteilerkasten an der Straßenecke (Foto)
  car: { u: -8.6, v: 18.8, L: 4.75, B: 1.92 },
};
// Garage innen: Tor-Variante, Auto, Werkbank, Lagerboden. Lage von Wasseranschluss und Wallbox ab Innenkante Hofwand (geschätzt, Maß folgt)
CFG.ga = { rev: 3, tor: 'sek', torH: 2.37, lift: 'aus', liftSel: '2', liftDown: 0, liftUp: 2.25, wbX: 2.80, wbB: 1.95, wbRot: '0', loft: true, loftZ: 2.20, wb: 'kammer', wbEnd: 'hinten', wbSlide: true,
  car: true, carRev: true, carGap: 0.35, carOff: -0.25, heck: true, doors: true, sinkX: 0.93, wbxX: 1.93, wbWing: false, wbSplit: false, wbRail: true, wbOut: true, wbSled: 0 };
let GA_BENCH = null;
// Nebengebäude parallel zur Grenze SO. Lokal: a = quer ab SO-Wand Richtung Hof, b = längs ab Giebel zum Haus
function garFrame() {
  const G = CFG.vp.garage, B0 = CFG.boundary[1], B1 = CFG.boundary[0], dl = Math.hypot(B1[0] - B0[0], B1[1] - B0[1]);
  const e = [(B1[0] - B0[0]) / dl, (B1[1] - B0[1]) / dl], c = [-e[1], e[0]], bu = boundaryUAt(G.v0);
  const O = [bu + c[0] * G.gap, G.v0 + c[1] * G.gap], P = (a, b) => [O[0] + a * c[0] + b * e[0], O[1] + a * c[1] + b * e[1]];
  return { G, O, e, c, P, phi: Math.atan2(-e[0], e[1]), S: P(0, 0), Wc: P(G.W, 0), N: P(G.W, G.L), E: P(0, G.L) };
}
// Kiesbett und Wärmepumpe an der Ecke Hofseite/Giebel zum Haus (lokal a, b)
function kiesWP() { const F = garFrame(), W = F.G.W; return [[W, 2.1], [W + 1.35, 2.1], [W + 1.35, 0.4], [W - 0.3, -1.05], [W - 1.45, 0], [W, 0]].map(([a, b]) => F.P(a, b)); }
const WP_LOC = { a0: 0.12, a1: 0.72, b0: 0.35, b1: 1.6, h0: 0.15, h1: 1.55 };     // a ab Hofseite der Garage nach außen
// Stellplätze 1–3 vor dem Giebel zur Straße (Aufteilungsplan: je 2,3 × 5,0 m, 0,7 m vor dem Giebel, 0,6 m von der Grenze)
function stellplaetze() { const F = garFrame(), b0 = F.G.L + 0.7, w = CFG.vp.spW; return (CFG.vp.spN === 2 ? [2, 1] : [3, 2, 1]).map((nr, k) => { const a = 0.1 + k * w; return { nr, a, pts: [F.P(a, b0), F.P(a + w, b0), F.P(a + w, b0 + 5.0), F.P(a, b0 + 5.0)] }; }); }
// Autotypen: Breite ohne / mit Spiegeln (mir = Spiegel je Seite), Länge, Höhe, Türlängen vorn / hinten (typische Werte)
const CAR_TYPES = {
  klein: { name: 'Kleinwagen (1,70 m)', B: 1.70, mir: 0.10, L: 4.05, H: 1.48, df: 1.00, dr: 0.80 },
  kombi: { name: 'Kombi (1,85 m)', B: 1.85, mir: 0.11, L: 4.75, H: 1.50, df: 1.08, dr: 0.88 },
  suv: { name: 'SUV (1,95 m)', B: 1.95, mir: 0.11, L: 4.70, H: 1.72, df: 1.10, dr: 0.92 },
};
const DOOR_MAX = 65; // größter Öffnungswinkel einer Autotür (Grad)
// Freiraum neben jedem Auto (Karosserie bis Hindernis) und daraus der Öffnungswinkel der Türen.
// Fahrerseite (links) zeigt zur Grenze SO, weil die Autos vorwärts Richtung Nebengebäude stehen.
function parkCalc() {
  const T = CAR_TYPES[CFG.vp.carType] || CAR_TYPES.kombi, w = CFG.vp.spW, G = CFG.vp.garage, S = stellplaetze(), n = S.length;
  const rate = g => g >= 0.80 ? ['bequem', 'ok'] : g >= 0.60 ? ['eng', 'warn'] : g >= 0.45 ? ['sehr eng', 'warn'] : ['kaum aussteigen', 'bad'];
  const ang = (g, Ld) => Math.min(DOOR_MAX, Math.asin(Math.max(0, Math.min(1, (g - 0.03) / Ld))) * 180 / Math.PI);
  const side = (g0, what) => { const g = isFinite(g0) ? Math.round(g0 * 100) / 100 : g0; return { g, what, free: !isFinite(g), front: isFinite(g) ? ang(g, T.df) : DOOR_MAX, rear: isFinite(g) ? ang(g, T.dr) : DOOR_MAX, rate: isFinite(g) ? rate(g) : ['frei', 'ok'] }; };
  return S.map((sp, k) => {
    const left = k === 0 ? side(G.gap + 0.1 + (w - T.B) / 2, 'Grenze') : side(w - T.B, 'Auto auf ' + S[k - 1].nr),
      right = k === n - 1 ? side(Infinity, 'Hof') : side(w - T.B, 'Auto auf ' + S[k + 1].nr);
    return { nr: sp.nr, left, right };
  });
}

// Pflaster im Hof: bis 0,55 m vor den SO-Giebel, vom Nebengebäude bis zur Straße an der Grenze SO
function hofPoly() {
  const H = CFG.haus, F = garFrame();
  return [[H.u0, H.v1], [0.55, H.v1], [0.55, F.S[1]], F.S, F.E, [boundaryUAt(F.E[1]), F.E[1]], [0.71, 30.17], [-12.43, 30.64], [nwU(30.6), 30.6], [nwU(11.15), 11.15], [H.u0, 11.15]];
}
// ---- Tonnenhaus im Beet B4: Lage und Bestand am Straßenende ----
const ASPHALT_V = 30.6; // Asphaltkante an der Straße
function kerbB4() { // Pflasterkante des Beets B4: K = Punkt, e = Richtung Straße, b = ins Beet (Richtung Schwiegereltern)
  const P = VP.beete.find(b => b.id === 'B4').pts, K = P[2], Q = P[3], L = Math.hypot(Q[0] - K[0], Q[1] - K[1]), e = [(Q[0] - K[0]) / L, (Q[1] - K[1]) / L];
  const b = [-e[1], e[0]]; return { K, e, b, dist: (u, v) => (u - K[0]) * b[0] + (v - K[1]) * b[1] };
}
function altzaunGeo() { // Zaunende, Mast, Stein und die heutige Zaunlinie (Bauzaun) vom Zaunende bis hinter den Pavillon
  const Z = CFG.vp.altzaun, F = kerbB4(), Pv = CFG.vp.pav, v = ASPHALT_V - Z.str - 0.06 - 0.06 * F.b[1], s = (v - F.K[1] - Z.hof * F.b[1]) / F.e[1];
  const at = (a, c) => [F.K[0] + (s + a) * F.e[0] + (Z.hof + c) * F.b[0], F.K[1] + (s + a) * F.e[1] + (Z.hof + c) * F.b[1]];
  const end = at(0, 0), post = [end[0] + 0.06 * F.b[0], end[1] + 0.06 * F.b[1]], wall = [-18.8, 28.2]; // Pfosten 12 × 12 cm, Laterne Ø 14 cm, Stein 20 × 20 cm: Maße bis zur Vorderkante
  const dP = F.dist(...post), dW = F.dist(...wall), t = (dW - Z.stein - 0.1) / (dW - dP), stein = [wall[0] + (post[0] - wall[0]) * t, wall[1] + (post[1] - wall[1]) * t]; // Stein in der Flucht des Zauns
  const lim = (c, v) => { const q = (v - F.K[1] - c * F.b[1]) / F.e[1]; return [F.K[0] + q * F.e[0] + c * F.b[0], v]; }, vS = stein[1] - 0.1 * (F.e[1] - F.b[1]); // vS = hausseitige Kante des Steins
  const eck = [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([a, b]) => [stein[0] + 0.1 * (a * F.e[0] + b * F.b[0]), stein[1] + 0.1 * (a * F.e[1] + b * F.b[1])]); // Umriss des Steins, parallel zur Pflasterkante
  return { end, post, eck, mast: at(0.5, 0.07), stein, vS, wall, line: [[Pv.u + F.b[0] * Pv.r * 0.8, Pv.v + 0.8], end], grenz: [lim(Z.stein, ASPHALT_V), lim(Z.stein, vS), lim(Z.hof, vS)] };
}
function clipV(P, v0) { // Teil eines Umrisses näher an der Straße als v0
  const o = []; P.forEach((a, i) => { const b = P[(i + 1) % P.length]; if (a[1] >= v0) o.push(a); if ((a[1] >= v0) !== (b[1] >= v0)) { const t = (v0 - a[1]) / (b[1] - a[1]); o.push([a[0] + (b[0] - a[0]) * t, v0]); } }); return o;
}
function tonneGeo() { // Box in Gartenkoordinaten. P(x, z) = Punkt der Box (x nach rechts, z nach vorne), c = Mitte
  const S = CFG.vp.tonne, G = TH.geo(S), F = kerbB4(), th = Math.atan2(F.e[1], F.e[0]) + S.rot * Math.PI / 180, X = [Math.cos(th), Math.sin(th)], Z = [X[1], -X[0]];
  const off = [[-1, 1], [1, 1], [1, -1], [-1, -1]].map(([a, b]) => [X[0] * a * G.W / 2 + Z[0] * b * G.D / 2, X[1] * a * G.W / 2 + Z[1] * b * G.D / 2]);
  const tc = S.hof - Math.min(...off.map(o => o[0] * F.b[0] + o[1] * F.b[1])), vc = ASPHALT_V - S.str - Math.max(...off.map(o => o[1]));
  const s = (vc - F.K[1] - tc * F.b[1]) / F.e[1], c = [F.K[0] + s * F.e[0] + tc * F.b[0], vc], P = (x, z) => [c[0] + X[0] * x + Z[0] * z, c[1] + X[1] * x + Z[1] * z];
  const R = TH.washRect(S, G), rect = ([x0, x1, z0, z1]) => [P(x0, z1), P(x1, z1), P(x1, z0), P(x0, z0)];
  return { S, G, F, th, c, P, X, Z, off, rect, pts: rect([-G.W / 2, G.W / 2, -G.D / 2, G.D / 2]), wash: R && rect(R), washR: R };
}
function tonneMove(u, v) { // Mitte der Box setzen (Ziehen im Modell) und in Abstände umrechnen
  const T = tonneGeo(), S = CFG.vp.tonne, r = (x) => Math.round(x * 20) / 20;
  S.hof = Math.max(-3, Math.min(5, r(T.F.dist(u, v) + Math.min(...T.off.map(o => o[0] * T.F.b[0] + o[1] * T.F.b[1])))));
  S.str = Math.max(-1, Math.min(12, r(ASPHALT_V - v - Math.max(...T.off.map(o => o[1])))));
}
// ---- Hofzaun mit Tor: Verlauf je Variante ----
const HZ_V = {
  A: { name: 'Blau: Tor direkt an der Straße', col: 0x2456e0, css: '#2456e0' },
  B: { name: 'Rot: Tor zurückgesetzt, Zaun mit Versatz', col: 0xd8231b, css: '#d8231b' },
  C: { name: 'Grün: gerade zur Garage', col: 0x1fae2f, css: '#1fae2f' },
  D: { name: 'Neu: Schiebetor hinter dem Beet', col: 0xe08a00, css: '#e08a00' },
};
const HZ_TYP = { dreh: 'Drehtor, 2 Flügel', schieb: 'Schiebetor auf Schiene' };
const HZ_P = 0.12, HZ_LAP = 0.35, HZ_PED = 1.0; // Torpfosten, Überstand des Schiebetors, lichte Weite der Gehtür
function hzGeo(id = CFG.vp.hz.v) {
  const V = CFG.vp.hz.vars[id], F = garFrame(), K = kerbB4(), aS = 0.1 + CFG.vp.spN * CFG.vp.spW + V.s, b0 = F.G.L - V.anb, segs = [];
  const kerb = (v) => { const q = (v - K.K[1]) / K.e[1]; return [K.K[0] + q * K.e[0], v]; }, edge = (u) => 30.64 + (u + 12.43) * (30.17 - 30.64) / 13.14; // Asphaltkante vor dem Hof
  const side = (v) => F.P(aS, (v - F.O[1] - aS * F.c[1]) / F.e[1]), wall = F.P(F.G.W, b0), lerp = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t], len = (a, b) => Math.hypot(b[0] - a[0], b[1] - a[1]);
  const add = (a, b, kind) => { if (len(a, b) > 0.05) segs.push({ a, b, kind: kind || 'zaun' }); };
  const near = (p, P) => { let m = Infinity, q = null; for (let i = 0; i < P.length; i++) { const a = P[i], b = P[(i + 1) % P.length], L2 = (b[0] - a[0]) ** 2 + (b[1] - a[1]) ** 2, t = Math.max(0, Math.min(1, ((p[0] - a[0]) * (b[0] - a[0]) + (p[1] - a[1]) * (b[1] - a[1])) / L2)), c = lerp(a, b, t), d = len(p, c); if (d < m) { m = d; q = c; } } return { q, d: m }; };
  let L, R, end, west, room, box = false; // L / R = lichte Kanten des Tors, west = Anfang des Zauns, room = Platz links vom Tor
  if (id === 'A') {
    let g = side(30); for (let i = 0; i < 4; i++) g = side(edge(g[0]) - V.d);
    const du = len([0, 0], [1, 0.0358]), t = [-1 / du, 0.0358 / du]; end = g; R = [g[0] + t[0] * (HZ_P / 2 + V.x), g[1] + t[1] * (HZ_P / 2 + V.x)]; L = [R[0] + t[0] * V.w, R[1] + t[1] * V.w];
    const A = altzaunGeo(), pL = [L[0] + t[0] * HZ_P / 2, L[1] + t[1] * HZ_P / 2]; west = A.post;
    const T = CFG.vp.tonne.on ? tonneGeo() : null, n1 = T && near(pL, T.pts), n2 = T && near(A.post, T.pts);
    if (T && n1.d < 3 && n2.d < 3) { box = true; add(A.post, n2.q); add(n1.q, pL); room = n1.d; } else { add(A.post, pL); room = len(A.post, pL); } // das Tonnenhaus schließt die Lücke
  } else {
    const v = ASPHALT_V - V.d; west = [nwU(v) + CFG.vp.zaun.off, v]; end = id === 'C' ? wall : side(v);
    const D = len(west, end), t = [(end[0] - west[0]) / D, (end[1] - west[1]) / D]; let k = kerb(v); for (let i = 0; i < 4; i++) k = kerb(west[1] + t[1] * (k[0] - west[0]) / t[0]); // Pflasterkante auf der Linie
    const s0 = len(west, k) + V.x, at = (q) => [west[0] + t[0] * q, west[1] + t[1] * q]; L = at(s0); R = at(s0 + V.w); add(west, at(s0 - HZ_P / 2)); room = s0 - HZ_P;
  }
  const g = len(L, R), t = [(R[0] - L[0]) / g, (R[1] - L[1]) / g], inn = [t[1], -t[0]], pR = [R[0] + t[0] * HZ_P / 2, R[1] + t[1] * HZ_P / 2], pL = [L[0] - t[0] * HZ_P / 2, L[1] - t[1] * HZ_P / 2]; // inn = zum Haus
  const over = id === 'A' ? 0 : -((end[0] - pR[0]) * t[0] + (end[1] - pR[1]) * t[1]); // > 0: Tor ragt über den Verlauf hinaus
  if (over < 0.02 && id !== 'A') add(pR, end); if (id === 'A') add(pR, end);
  let ped = null; const last = id === 'C' ? segs.pop() || { a: pR, b: wall } : null, a = id === 'C' ? last.a : F.P(aS, b0); if (id !== 'C') add(end, a);
  { const D = len(a, wall), need = HZ_PED + 0.2; // letztes Stück bis zur Garage, dort die Gehtür
    if (CFG.vp.hz.ped && D >= need) { const p1 = lerp(wall, a, 0.1 / D), p0 = lerp(wall, a, (0.1 + HZ_PED) / D); add(a, p0); ped = { a: p0, b: p1 }; add(p1, wall); } else add(a, wall); }
  const poly = [west, ...segs.flatMap(q => [q.a, q.b])], hof = [west, L, R, ...(id === 'C' ? [] : [end, a]), wall, F.Wc, F.S, [boundaryUAt(F.S[1]), F.S[1]], [boundaryUAt(9.6), 9.6], [nwU(9.6), 9.6]];
  const leaf = V.w / 2 - 0.02, din = V.dir === 'in' ? 1 : -1, hinge = [[L, t], [R, [-t[0], -t[1]]]].map(([p, d], i) => ({ p, d, o: [inn[0] * din, inn[1] * din], sgn: (i ? 1 : -1) * din }));
  const park = Math.min(...[L, R].map(p => edge(p[0]) - p[1])) - (V.typ === 'dreh' && V.dir === 'out' ? leaf : 0); // Platz vor dem Tor bis zum Asphalt
  return { id, V, segs, ped, L, R, pL, pR, t, inn, end, west, wall, room, box, over, leaf, hinge, park, edge, poly, area: polyArea(hof), fence: segs.reduce((q, x) => q + len(x.a, x.b), 0), corner: F.P(aS, b0) };
}
function hzSweep(H) { // Punkte, die die Torflügel beim Öffnen überstreichen
  if (H.V.typ !== 'dreh') return []; const o = []; for (const h of H.hinge) for (let a = 0; a <= 90; a += 7.5) for (let r = 0.3; r <= H.leaf + 1e-6; r += (H.leaf - 0.3) / 8) { const c = Math.cos(a * Math.PI / 180) * r, q = Math.sin(a * Math.PI / 180) * r; o.push([h.p[0] + h.d[0] * c + h.o[0] * q, h.p[1] + h.d[1] * c + h.o[1] * q]); } return o;
}
function polyArea(P) { let a = 0; for (let i = 0, j = P.length - 1; i < P.length; j = i++) a += (P[j][0] + P[i][0]) * (P[j][1] - P[i][1]); return Math.abs(a) / 2; }
const ZAUN = {
  bau: { name: 'Bauzaun (heute)', k: 6, h: 2.0, note: 'Gitter, teils mit kaputten Schilfmatten. Im Modell rund 30 % blickdicht.' },
  kein: { name: 'Kein Zaun', k: 0 },
  stak: { name: 'Staketenzaun (Lärche, 2,5 × 4 cm, 9 cm Lücke)', k: 6.2, bw: 0.04, bd: 0.025, sp: 0.13, note: 'Eckige Staketen aus Lärche, 4 cm breit, 2,5 cm tief, 9 cm Lücke (Achsmaß 13 cm). Von vorne etwa zu 30 % blickdicht, schräg mehr. Grenzt ab, schützt kaum vor Blicken.' },
  latt: { name: 'Lattenzaun (Lärche, 3 cm Fuge)', k: 23, bw: 0.09, sp: 0.12, note: 'Senkrechte Latten mit Fuge. Von vorne zu etwa drei Vierteln dicht, schräg fast ganz.' },
  dicht: { name: 'Sichtschutzzaun (Lärche, blickdicht)', k: 80, bw: 0.12, sp: 0.12, note: 'Geschlossene Fläche. Wirkt an der Grenze hart; mit Pflanzen davor weicher.' },
};
// Nachbarhaus NW: Rahmen an der Fassade zum Hof. s = entlang der Fassade ab Ostecke, o = nach außen (negativ = im Haus)
function nbFrame() {
  const N = CFG.vp.nb, a = N.ang * Math.PI / 180, dA = [Math.cos(a), Math.sin(a)], nO = [-dA[1], dA[0]];
  return { dA, nO, P: (s, o) => [N.u + dA[0] * s + nO[0] * o, N.v + dA[1] * s + nO[1] * o], phi: Math.atan2(dA[1], dA[0]) };
}
// Fenster am NW-Giebel und an der Straßenseite (Hauskoordinate x → u = x − 13,54), Höhen ab FFB EG
const VP_WIN = {
  EG: [[1.778, 2.793, 'Schlafzimmer'], [4.293, 5.308, 'Kinderzimmer 1'], [6.808, 7.823, 'Kinderzimmer 1']],
  OG: [[1.778, 2.793, 'Wohnen'], [4.293, 5.308, 'Wohnen'], [6.808, 7.823, 'Bad']],
  DG: [[2.853, 4.705, 'Schlafzimmer'], [4.895, 6.748, 'Kind / Büro']],
  sEG: [[4.192, 5.207, 'Bad'], [11.214, 12.229, 'Büro']],
  sOG: [[2.547, 3.177, 'Bad W2', 1.25], [5.515, 6.145, 'Flur W2', 0.87], [7.395, 8.025, 'Flur W3', 0.87], [10.363, 10.993, 'Bad W3', 1.25]],
};
const TRAMP = { '244': { L: 2.44, B: 1.52, name: '244 × 152 cm (8 × 5 ft)' }, '305': { L: 3.05, B: 1.83, name: '305 × 183 cm (10 × 6 ft)' } };
// Trampolin in Beet 3: Längsseite parallel zur Hausfront, du = Abstand zur SO-Kante des Beets, quer mittig
function trampRect() {
  const T = CFG.vp.b3, S = TRAMP[T.size] || TRAMP['244'], P = VP.beete.find(b => b.id === 'B3').pts, u1 = P[1][0] - T.du, vm = (P[0][1] + P[2][1]) / 2;
  return { u0: u1 - S.L, u1, v0: vm - S.B / 2, v1: vm + S.B / 2, top: Math.max(0.05, T.matH - T.sink), S };
}
const LVL_F = { EG: 0, OG: 2.78, DG: 5.54 };
function vpGroups() {
  const H = CFG.haus, f = (l) => H.floor0 + LVL_F[l], uN = H.u0 - 0.05, vS = H.v1 + 0.05, X = (x) => x + H.u0;
  const eyes = [CFG.eyeSit, CFG.eyeStand];
  const gable = (l) => VP_WIN[l].map(([a, b, room]) => ({ room, pts: [a + 0.2, (a + b) / 2, b - 0.2].flatMap(v => eyes.map(e => [uN, v, f(l) + e])) }));
  const street = (list, l) => list.map(([a, b, room]) => ({ room, pts: [X(a) + 0.15, X((a + b) / 2), X(b) - 0.15].flatMap(u => eyes.map(e => [u, vS, f(l) + e])) }));
  const lb = []; for (let x = 4.5; x <= 12.3; x += 1.3) lb.push([X(x), H.v1 + 0.75, f('OG') - 0.04 + CFG.eyeStand]);
  return [
    { id: 'gEG', name: 'NW-Giebel EG', room: 'Wohnung 1: Schlafzimmer, Kinderzimmer 1', wins: gable('EG') },
    { id: 'gOG', name: 'NW-Giebel OG', room: 'Wohnung 2: Wohnen, Bad', wins: gable('OG') },
    { id: 'gDG', name: 'NW-Giebel DG', room: 'Wohnung 2: Schlafzimmer, Kind / Büro', wins: gable('DG') },
    { id: 'sBad', name: 'Badfenster EG', room: 'Wohnung 1, Doppelflügel rechts der Haustür', wins: street(VP_WIN.sEG.slice(0, 1), 'EG') },
    { id: 'sBuero', name: 'Bürofenster EG', room: 'Wohnung 1, links der Haustür', wins: street(VP_WIN.sEG.slice(1), 'EG') },
    { id: 'sOG', name: 'Laubengang OG', room: 'Wohnungstüren, Flur- und Badfenster', wins: [{ room: 'Laubengang', pts: lb, line: lb }].concat(street(VP_WIN.sOG, 'OG')) },
  ];
}
const VP_TGT = {
  haus: { name: 'Haus NW', long: 'Nachbarhaus NW', expl: 'zu den Fenstern im Erdgeschoss und zum Balkon des Nachbarhauses NW (Augenhöhe sitzend und stehend)' },
  garten: { name: 'Garten NW', long: 'Sitzplatz des Nachbarn NW', expl: 'zum Sitzplatz des Nachbarn NW vor seinem Haus (Tisch-, Sitz- und Stehhöhe)' },
  strasse: { name: 'Straße', long: 'Straße', expl: 'zur Straße (Fußgänger 1,65 m, Autofahrer 1,2 m)' },
  hof: { name: 'Hof', long: 'Wege im Hof', expl: 'zu den Wegen im Hof: von der Straße zur Haustür und zur Außentreppe (Augenhöhe 1,65 m)' },
};
function vpTargets(id) {
  const N = CFG.vp.nb, F = nbFrame(), out = [];
  if (id === 'haus') {
    for (const s of [1.6, 3.4, 5.2, 7.0, 8.8]) for (const h of [1.2, 1.65]) out.push([...F.P(s, 0.15), N.floor + h]);
    for (const s of [5.6, 7.3, 9.0]) for (const h of [1.2, 1.65]) out.push([...F.P(s, 0.7), N.og + h]);
  } else if (id === 'garten') {
    for (const s of [2.0, 4.0, 6.0, 8.0]) for (const o of [1.2, 2.3]) for (const h of [0.75, 1.2, 1.65]) out.push([...F.P(s, o), h]);
  } else if (id === 'strasse') {
    for (let u = -16; u <= 0.01; u += 2) { out.push([u, 31.6, 1.65]); out.push([u, 33.5, 1.2]); }
  } else {
    const walk = (a, b, h = 1.65) => { const L = Math.hypot(b[0] - a[0], b[1] - a[1]), n = Math.max(1, Math.round(L / 1.5)); for (let i = 0; i <= n; i++) out.push([a[0] + (b[0] - a[0]) * i / n, a[1] + (b[1] - a[1]) * i / n, h]); };
    walk([-4.0, 29.5], [-5.1, 10.4]);        // Straße → Haustür
    walk([-6.2, 10.25], [-13.3, 10.25]);     // an der Hausfront entlang zur Treppe
    walk([-9.6, 19.0], [-14.2, 12.0]);       // aus dem Hof zwischen den Beeten zur Treppe
  }
  return out;
}
// Feste Hindernisse auf der Straßenseite: Zaun NW (Planung), Nebengebäude, Pavillon, Schuppen NW, Holzstapel, Auto
function vpCrowns() {
  const out = [], Z = CFG.vp.zaun, T = ZAUN[Z.typ] || ZAUN.kein, G = CFG.vp.garage, P = CFG.vp.pav;
  if (T.k) for (let v = Z.v0; v < Z.v1 - 1e-6; v += 0.5) {
    const v1 = Math.min(Z.v1, v + 0.5), vm = (v + v1) / 2, fu = nwU(vm) + Z.off, z = groundH(fu, vm);
    out.push({ cr: { shape: 'box', min: [fu - 0.03, v, z], max: [fu + 0.03, v1, z + (T.h || Z.h)] }, k: T.k });
  }
  const opaque = (min, max, k = 80) => out.push({ cr: { shape: 'box', min, max }, k });
  { const F = garFrame(), cs = [F.S, F.Wc, F.N, F.E], us = cs.map(p => p[0]), vs = cs.map(p => p[1]);
    opaque([Math.min(...us), Math.min(...vs), 0], [Math.max(...us), Math.max(...vs), (G.eave + G.ridge) / 2]); }
  out.push({ cr: { shape: 'cyl', c: [P.u, P.v], r: P.r, h0: 0, h1: 2.9 }, k: 80 });
  { const Q = VP.podest, h = podestTop() + Q.screenH; opaque([Q.u0 - 0.1, Q.v0 - 0.1, 0], [Q.u0 - 0.02, Q.v1 + Q.steps * Q.stepD, h]); opaque([Q.u0 - 0.1, Q.v0 - 0.1, 0], [Q.u1, Q.v0 - 0.02, h]); }
  opaque([-26.5, 23.0, 0], [-18.8, 28.2, 4.0]);
  if (CFG.vp.tonne.on) { const T = tonneGeo(), G = T.G, r = Math.min(G.W, G.D) / 2, a = G.W / 2 - r, n = Math.max(1, Math.ceil(2 * a / r)); // Box als Reihe von Säulen (beliebige Drehung)
    if (G.isD || CFG.vp.tonne.design !== 'C') for (let i = 0; i <= n; i++) out.push({ cr: { shape: 'cyl', c: T.P(-a + 2 * a * i / n, 0), r, h0: 0, h1: G.H }, k: 80 }); }
  if (CFG.vp.car) { const C = VP.car; opaque([C.u - C.B / 2, C.v - C.L / 2, 0.2], [C.u + C.B / 2, C.v + C.L / 2, 1.0]); opaque([C.u - C.B / 2 + 0.1, C.v - 1.2, 1.0], [C.u + C.B / 2 - 0.1, C.v + 1.4, 1.55], 4); }
  if (CFG.vp.cars) for (const c of spCars()) { // gedrehtes Auto als umschließender Kasten (Drehung nur ca. 2°)
    const ext = (l, b) => [Math.abs(c.e[0]) * l + Math.abs(c.e[1]) * b, Math.abs(c.e[1]) * l + Math.abs(c.e[0]) * b];
    const T = CAR_TYPES[CFG.vp.carType] || CAR_TYPES.kombi, hb = T.H * 0.57;
    const [du, dv] = ext(T.L / 2, T.B / 2), [cu, cv] = ext(T.L * 0.23, T.B / 2 - 0.08), cm = [c.u - c.e[0] * 0.05, c.v - c.e[1] * 0.05];
    opaque([c.u - du, c.v - dv, 0.3], [c.u + du, c.v + dv, hb]); opaque([cm[0] - cu, cm[1] - cv, hb], [cm[0] + cu, cm[1] + cv, T.H], 4);
  }
  return out;
}
function vpCoverage(plants, season, stage, grp, tgt) {
  const crowns = prepCrowns(plants, season, stage, vpCrowns()), T = vpTargets(tgt);
  let s = 0, n = 0;
  for (const w of grp.wins) for (const o of w.pts) for (const t of T) { s += 1 - rayT(o, t, crowns); n++; }
  return n ? s / n : 0;
}
if (typeof module !== 'undefined') module.exports = { CFG, NWB, nwU, VP, ZAUN, vpGroups, vpTargets, vpCrowns, vpCoverage, nbFrame, polyArea, SPECIES, STAGES, coverage, terraceTargets, plantChecks, distToBoundary, boundaryUAt, crown, crown0, dims, inPoly, groundH, groundNat, surveyH, waterV, h0, bachLevel, stairPlan, stairAt, stairZ, stairChecks, stairOptions, podChecks, podTop, terrLevel, juraWalls, wallV, wallT, kalkU0, kalkV, saunaFrame, saunaPad, SAUNA_P, BANK, TIN, SURVEY };
// ===== CORE ENDE =====

// ===== APP =====
// ---------- Bedienfeld (rechte Leiste) und Einblendungen über der Szene ----------
const PANEL_HTML = `<h2 class="gtitle">Garten · Sichtschutz und Bachseite</h2>
    <div class="gctl">
      <div class="ctl"><label for="variant">Variante</label><select id="variant"></select></div>
      <div class="ctl"><span class="glbl" id="seasonLbl">Jahreszeit</span>
        <div class="seg" role="group" aria-labelledby="seasonLbl"><button id="sS" aria-pressed="true">Sommer</button><button id="sW" aria-pressed="false">Winter</button></div></div>
      <div class="ctl"><label for="stage">Wuchs</label><select id="stage"></select></div>
    </div>
    <div class="tabs" role="tablist" aria-label="Planung">
      <button role="tab" id="t-cov" aria-selected="true" aria-controls="p-cov">Sichtschutz</button>
      <button role="tab" id="t-pl" aria-selected="false" aria-controls="p-pl">Pflanzen</button>
      <button role="tab" id="t-vp" aria-selected="false" aria-controls="p-vp">Straßenseite</button>
      <button role="tab" id="t-to" aria-selected="false" aria-controls="p-to">Tonnenhaus</button>
      <button role="tab" id="t-hz" aria-selected="false" aria-controls="p-hz">Hofzaun</button>
      <button role="tab" id="t-ga" aria-selected="false" aria-controls="p-ga">Garage</button>
      <button role="tab" id="t-st" aria-selected="false" aria-controls="p-st">Treppe</button>
      <button role="tab" id="t-sa" aria-selected="false" aria-controls="p-sa">Sauna</button>
      <button role="tab" id="t-as" aria-selected="false" aria-controls="p-as">Annahmen</button>
      <button role="tab" id="t-hi" aria-selected="false" aria-controls="p-hi">Hinweise</button>
    </div>

    <section class="tabpane" id="p-cov" role="tabpanel" aria-labelledby="t-cov">
      <div class="vdesc" id="vdesc"></div>
      <div class="vdesc">
        <h2 id="covTitle">Verdeckte Blickachsen</h2>
        <div class="row"><span class="glbl" id="tgtLbl">Ziel beim Nachbarn</span>
          <div class="seg" role="group" aria-labelledby="tgtLbl"><button id="tgB" aria-pressed="true">Balkon</button><button id="tgT" aria-pressed="false">Terrasse</button></div></div>
        <p class="small muted" id="covExplain"></p>
      </div>
      <div class="wins" id="wins"></div>
      <div>
        <h3>Dachgeschoss (zur Info)</h3>
        <div id="dgrows"></div>
      </div>
      <p class="small muted" id="covNote"></p>
    </section>

    <section class="tabpane" id="p-pl" role="tabpanel" aria-labelledby="t-pl" hidden>
      <div class="row">
        <select id="addSp" aria-label="Pflanzenart zum Hinzufügen"></select>
        <button class="btn primary" id="addBtn">Pflanze hinzufügen</button>
      </div>
      <p class="small muted">Lage: <b>vor Giebel</b> = Abstand von der Südost-Hauswand Richtung Nachbar. <b>ab Gartenecke</b> = Abstand von der Hausecke Süd (Gartenseite) Richtung Straße. Im Modell sind beide als 1-m-Raster auf dem Boden.</p>
      <div class="plist" id="plist"></div>
      <div id="editorWrap"></div>
      <div>
        <h3>Einkaufsliste dieser Variante</h3>
        <div class="tablewrap"><table id="shop"></table></div>
      </div>
      <div class="row">
        <button class="btn" id="copyBtn">Plan als Text kopieren</button>
        <button class="btn" id="resetBtn">Variante zurücksetzen</button>
      </div>
      <textarea id="copyFallback" hidden rows="5" style="width:100%;font-family:var(--font-mono);font-size:12px" aria-label="Plan als Text"></textarea>
    </section>

    <section class="tabpane" id="p-vp" role="tabpanel" aria-labelledby="t-vp" hidden>
      <div class="vdesc">
        <h2>Straßenseite und Grenze Nordwest</h2>
        <p class="small muted">Hof, Beete, Nebengebäude, Wärmepumpe, Podest an der Außentreppe, Pavillon grob nach den Fotos vom 23.11. Zaun NW als Planung (Staketenzaun), der Bauzaun ist unter „Zaun“ wählbar. Die Lage der Grenze stammt aus dem Kataster. Genaue Maße folgen; geschätzte Werte stehen im Tab „Annahmen“.</p>
        <div class="row"><button class="btn" id="vpPlan">Draufsicht Straßenseite</button><button class="btn" id="vpOver">Übersicht</button><label class="small"><input type="checkbox" id="vp-car" style="accent-color:var(--accent)"> Auto zeigen</label></div>
      </div>
      <div class="vdesc">
        <h2>Stellplätze: reicht der Platz?</h2>
        <div class="row"><button class="btn" id="pkView">Im Modell zeigen</button><label class="small"><input type="checkbox" id="vp-cars" style="accent-color:var(--accent)"> Autos zeigen</label></div>
        <div class="row">
          <div class="ctl"><label for="pkW" class="glbl">Stellplatzbreite</label><select id="pkW"><option value="2.3">2,30 m (Aufteilungsplan)</option><option value="2.5">2,50 m (Vergleich)</option><option value="2.7">2,70 m (Vergleich)</option><option value="2.9">2,90 m (Vergleich)</option></select></div>
          <div class="ctl"><label for="pkN" class="glbl">Anzahl</label><select id="pkN"><option value="3">3 Stellplätze (Aufteilungsplan)</option><option value="2">2 Stellplätze (Variante)</option></select></div>
          <div class="ctl"><label for="pkT" class="glbl">Autos</label><select id="pkT"></select></div>
          <div class="ctl"><label for="vp-doors" class="glbl">Türen offen</label><select id="vp-doors"><option value="fahrer">Fahrerseite</option><option value="beifahrer">Beifahrerseite</option><option value="alle">alle (überschneiden sich)</option><option value="">keine</option></select></div>
        </div>
        <div class="row"><div class="ctl"><label for="cpT" class="glbl">Carport</label><select id="cpT"><option value="">kein Carport</option><option value="pult">Pultdach</option><option value="sattel">Satteldach</option></select></div><button class="btn" id="cpView">Carport zeigen</button></div>
        <p class="small" id="cpInfo"></p>
        <div class="tablewrap"><table id="pkTab"></table></div>
        <p class="small muted" id="pkNote"></p>
      </div>
      <div class="vdesc">
        <h2>Fahrweg in die Garage: Tesla Model Y</h2>
        <div class="row"><button class="btn" id="drV" aria-pressed="false">Vorwärts hinein</button><button class="btn" id="drR" aria-pressed="false">Rückwärts hinein</button></div>
        <div class="row"><button class="btn" id="drAV" aria-pressed="false">Ausparken: rückwärts hinaus</button><button class="btn" id="drAR" aria-pressed="false">Ausparken: vorwärts hinaus</button><button class="btn" id="drOff">Aus</button><button class="btn" id="drView">Im Modell zeigen</button></div>
        <div class="row"><button class="btn" id="drPlay">▶ Abspielen</button><input type="range" id="drT" min="0" max="1000" value="0" style="flex:1;accent-color:var(--accent)" aria-label="Stelle auf dem Fahrweg"></div>
        <div class="small" id="drInfo"></div>
        <p class="small muted" id="drNote">Grün = vorwärts, orange = rückwärts; die Rahmen zeigen den Umriss alle 0,5 m. Gesucht wird der kürzeste Weg mit möglichst wenig Richtungswechseln, von der Straße (schon zur Einfahrt ausgerichtet) bis mittig ins Tor, 40 cm vor der Rückwand. Ausparken: aus derselben Stellung in der Garage (rückwärts hinaus = stand mit der Front zur Rückwand, vorwärts hinaus = stand mit der Front zum Tor) bis auf die Straße, vorwärts aus dem Hof hinaus. Auto: Tesla Model Y Standard, 4,79 × 1,98 m (2,13 m mit Spiegeln), Radstand 2,89 m, Wendekreis 12,1 m, also kleinster Radius der Hinterachse ca. 4,5 m. Diese Maße sind aus dem Gedächtnis, bitte prüfen. Mindestabstand 50 cm zu den Autos auf den Stellplätzen, 10 cm zu Wänden, Zaun, Pfosten und Wärmepumpe (jeweils mit Spiegeln), 5 cm zu Beeten und Kanten. Garagentor 3,0 m breit (Lage geschätzt), Garage innen leer, Wand 12 cm.</p>
      </div>
      <div class="vdesc">
        <h2>Zaun zum Nachbarn Nordwest</h2>
        <div class="ctl"><label for="vz-typ" class="glbl">Zaun</label><select id="vz-typ"></select></div>
        <div class="editor" id="vzFields"></div>
        <p class="small" id="vzInfo"></p>
      </div>
      <div class="vdesc">
        <h2 id="vpCovTitle">Verdeckte Blickachsen</h2>
        <div class="row"><span class="glbl" id="vpTgtLbl">Ziel</span>
          <div class="seg" role="group" aria-labelledby="vpTgtLbl" id="vpTgt"></div></div>
        <p class="small muted" id="vpExplain"></p>
      </div>
      <div class="wins" id="vpWins"></div>
      <p class="small muted" id="vpNote"></p>
      <div>
        <h3>Pflanzen auf der Straßenseite</h3>
        <p class="small muted">Neue Pflanzen kommen ins Beet an der Grenze NW. Verschieben in der Draufsicht, Maße im Tab „Pflanzen“. Lage: <b>ab Nordecke</b> = entlang der Hausfront ab der Hausecke Nord (negativ = über den NW-Giebel hinaus Richtung Nachbar), <b>vor Hausfront</b> = Abstand von der Hausfront Richtung Straße.</p>
      </div>
      <div class="row">
        <select id="vpSp" aria-label="Pflanzenart für die Straßenseite"></select>
        <button class="btn primary" id="vpAdd">Pflanze hinzufügen</button>
      </div>
      <div class="plist" id="vpList"></div>
      <div class="vdesc">
        <h2>Beet 1 vor dem Bad</h2>
        <div class="row"><label class="small"><input type="checkbox" id="b1-zaun" style="accent-color:var(--accent)"> Staketenzaun 0,9 m</label><label class="small"><input type="checkbox" id="b1-mulch" style="accent-color:var(--accent)"> Rindenmulch</label><button class="btn" id="b1-reset">Vorschlag Beet 1 neu einsetzen</button></div>
        <div class="ctl"><label for="b1-tree" class="glbl">Vor dem Badfenster</label><select id="b1-tree"></select></div>
        <div class="tablewrap"><table id="b1Cmp"></table></div>
        <div class="tablewrap"><table id="b1Tab"></table></div>
        <ul class="tight small" id="b1Notes"></ul>
      </div>
      <div class="vdesc">
        <h2>Beet 3: Wiese mit Trampolin</h2>
        <div class="row"><label class="small"><input type="checkbox" id="b3-on" style="accent-color:var(--accent)"> Trampolin zeigen</label><button class="btn" id="b3-view">Im Modell zeigen</button></div>
        <div class="ctl"><label for="b3-size" class="glbl">Größe (rechteckig)</label><select id="b3-size"></select></div>
        <div class="editor" id="b3Fields"></div>
        <ul class="tight small" id="b3Notes"></ul>
      </div>
      <div><h3>Bestand und Flächen</h3></div>
      <div class="tablewrap"><table id="vpAreas"></table></div>
      <ul class="tight small" id="vpNotes"></ul>
    </section>

    <section class="tabpane" id="p-to" role="tabpanel" aria-labelledby="t-to" hidden>
      <div class="vdesc">
        <h2>Tonnenhaus im Beet an der Straße</h2>
        <p class="small muted">Häuschen aus dem Tonnenhaus-Planer, dort wo heute Paletten und Holz liegen. Im Modell ziehen verschiebt es, ein Fach antippen öffnet es (öffnen → Tonne raus → zu).</p>
        <div class="row"><button class="btn" id="toV1">Vom Hof</button><button class="btn" id="toV2">Von der Straße</button><button class="btn" id="toV3">Von oben</button><label class="small"><input type="checkbox" id="to-on" style="accent-color:var(--accent)"> Zeigen</label></div>
        <div class="row"><button class="btn" id="toOpen">Alle öffnen</button><button class="btn" id="toOut">Tonnen raus</button><button class="btn" id="toShut">Alles zu</button></div>
      </div>
      <div class="vdesc">
        <h3>Lage</h3>
        <div class="row"><span class="glbl" id="toDirLbl">Öffnung</span><div class="seg" role="group" aria-labelledby="toDirLbl" id="toDir"></div></div>
        <div class="editor" id="toPos"></div>
        <div class="row"><button class="btn" id="toFit">Neben den Stein</button><button class="btn" id="toBack">Hinter den Stein</button><button class="btn" id="toReset">Lage zurücksetzen</button></div>
        <ul class="tight small checks" id="toChecks" style="list-style:none;padding:0"></ul>
      </div>
      <div class="vdesc">
        <h3>Bauart</h3>
        <div class="ctl"><select id="to-design" aria-label="Bauart"></select></div>
        <p class="small muted" id="toDesc"></p>
        <div class="row">
          <div class="ctl"><label for="to-mat" class="glbl">Material</label><select id="to-mat"></select></div>
          <div class="ctl"><label for="to-handle" class="glbl">Tonnengriff</label><select id="to-handle"><option value="front">vorne</option><option value="back">hinten</option></select></div>
          <div class="ctl" id="toPullW"><label for="to-pullMode" class="glbl">Podest</label><select id="to-pullMode"><option value="swing">Drehtür</option><option value="slide">Schublade</option></select></div>
          <div class="ctl"><label for="to-wash" class="glbl">Waschplatz</label><select id="to-wash"><option value="none">ohne</option><option value="left">links</option><option value="right">rechts</option></select></div>
        </div>
        <div class="editor"><div class="field full"><label for="to-clear" class="glbl">Luft je Seite neben der Tonne</label><input type="range" id="to-clear" min="0.03" max="0.12" step="0.01"><span class="val" id="to-clear-v"></span></div></div>
        <div class="row" id="toChk"></div>
      </div>
      <div class="vdesc">
        <h3 id="toBinsH">Tonnen von links nach rechts</h3>
        <div class="plist" id="toBins"></div>
        <div class="row" id="toAdds"></div>
      </div>
      <div class="vdesc"><h3>Maße</h3><div class="tablewrap"><table id="toTab"></table></div></div>
      <div class="vdesc">
        <h3>Zaun der Schwiegereltern (Bestand)</h3>
        <p class="small muted">Er endet auf unserem Grund und bleibt, wie er ist. Die Grenze aus dem Kataster liegt weiter drüben (rot gestrichelt). Zaunpfosten, Laterne und Stein sind gemessen, die Höhe ist geschätzt. Der alte Grenzstein passt nicht zum Kataster. Bis das geklärt ist, gilt: neben dem Stein höchstens so tief wie der Stein vom Pflaster entfernt ist, oder ganz dahinter (rote Linie am Stein).</p>
        <div class="editor" id="toZaun"></div>
      </div>
    </section>

    <section class="tabpane" id="p-hz" role="tabpanel" aria-labelledby="t-hz" hidden>
      <div class="vdesc">
        <h2>Hofzaun mit elektrischem Tor</h2>
        <p class="small muted">Blau, Rot und Grün sind deine Linien aus der Skizze, auf etwa 20 cm genau übertragen. Orange ist ein vierter Vorschlag. Der Zaun NW hinter dem Pavillon läuft jetzt bis an den Zaun der Schwiegereltern.</p>
        <div class="row"><button class="btn" id="hzV1">Schräg von oben</button><button class="btn" id="hzV2">Von der Straße</button><button class="btn" id="hzV3">Von oben</button></div>
        <div class="row"><label class="small"><input type="checkbox" id="hz-on" style="accent-color:var(--accent)"> Zeigen</label><label class="small"><input type="checkbox" id="hz-linien" style="accent-color:var(--accent)"> Alle Verläufe als Linien</label></div>
      </div>
      <div class="vdesc">
        <h3>Variante</h3>
        <div class="plist" id="hzVar"></div>
        <p class="small" id="hzTxt"></p>
        <div class="row"><button class="btn primary" id="hzAuf"></button></div>
        <ul class="tight small checks" id="hzChecks" style="list-style:none;padding:0"></ul>
      </div>
      <div class="vdesc">
        <h3>Anpassen</h3>
        <div class="row">
          <div class="ctl"><label for="hz-typ" class="glbl">Tor</label><select id="hz-typ"></select></div>
          <div class="ctl" id="hzDirW"><label for="hz-dir" class="glbl">Öffnet</label><select id="hz-dir"><option value="in">in den Hof</option><option value="out">zur Straße</option></select></div>
        </div>
        <label class="small"><input type="checkbox" id="hz-ped" style="accent-color:var(--accent)"> Gehtür neben der Garage (1,00 m)</label>
        <div class="editor" id="hzPos"></div>
        <div class="row"><button class="btn" id="hzReset">Variante zurücksetzen</button></div>
      </div>
      <div class="vdesc">
        <h3>Fahrweg in die Garage</h3>
        <div class="row"><button class="btn" data-hzdr="rueck">Rückwärts hinein</button><button class="btn" data-hzdr="ausR">Vorwärts hinaus</button><button class="btn" data-hzdr="vor">Vorwärts hinein</button><button class="btn" data-hzdr="ausV">Rückwärts hinaus</button><button class="btn" data-hzdr="">Aus</button></div>
        <div class="small" id="hzDr"></div>
      </div>
      <div class="vdesc">
        <h3>Vergleich</h3>
        <div class="tablewrap"><table id="hzTab"></table></div>
        <div class="row"><button class="btn" id="hzAll">Fahrwege aller Varianten rechnen</button></div>
        <p class="small muted">Hoffläche: Pflaster und Beete zwischen Hausfront und Zaun, zum Vergleich der Varianten.</p>
      </div>
      <div class="vdesc">
        <h3>Vor dem Bestellen klären</h3>
        <ul class="tight small" id="hzTodo"></ul>
      </div>
    </section>

    <section class="tabpane" id="p-ga" role="tabpanel" aria-labelledby="t-ga" hidden>
      <div class="vdesc">
        <h2>Garage innen</h2>
        <p class="small muted">Nach Aufmaß: innen 5,63 m breit, Toröffnung 3,59 × 2,37 m mit 16 cm Pfosten bis Technik- und Kammerlwand, Unterkante Sparren an der Hofwand 2,74 m, Firstbalken 3,76 m, Technikraum innen 1,78 × 3,34 m. Länge 8,33 m und Dach 26° nach Plan. Kammerl nach dem Kammerl-Planer (2 × 2,75 × 2,00 m), Werkbank Entwurf 6. Werte mit <span class="src g">geschätzt</span> folgen aus dem Aufmaß.</p>
        <div class="row"><button class="btn" id="gaV1">Innen</button><button class="btn" id="gaV2">Draufsicht ohne Dach</button><button class="btn" id="gaV3">Schnitt durch die Torachse</button></div>
      </div>
      <div class="vdesc">
        <h2>Garagentor</h2>
        <div class="seg" role="group" aria-label="Tor-Variante" id="gaTor"></div>
        <div class="editor" id="gaTorF"></div>
        <p class="small muted">Rot durchscheinend: Raum, den das offene Tor unter der Decke braucht. Grau: Tor geschlossen.</p>
        <div class="tablewrap"><table id="gaTorTab"></table></div>
        <p class="small" id="gaTorNote"></p>
      </div>
      <div class="vdesc">
        <h2>Stauraum über dem Auto: Hubboden</h2>
        <p class="small muted">Plattformen an Seilen, mit Kurbel herunterlassen und beladen, dann wieder hochkurbeln. Geht nur mit Rolltor, weil sonst Torblatt und Schienen unter der Decke liegen. Unten nur, wenn das Auto draußen ist.</p>
        <div class="editor" id="gaLiftF"></div>
        <div class="tablewrap"><table id="gaLiftTab"></table></div>
        <p class="small" id="gaLiftNote"></p>
      </div>
      <div class="vdesc">
        <h2>Tesla Model Y</h2>
        <div class="editor" id="gaCarF"></div>
        <div class="tablewrap"><table id="gaCarTab"></table></div>
      </div>
      <div class="vdesc">
        <h2>Werkbank (Entwurf 6), Ausguss, Wallbox</h2>
        <p class="small muted">Fünf Module auf Hebelrollen: Tischkreissäge mit Schiebeschlitten, Werktisch mit Tauchsägen-Station, Kappsägen-Wendetisch, Sauger, Frästisch mit Klappflügel. Gekoppelt 3,81 m, mit Schlitten 4,22 m.</p>
        <div class="row"><button class="btn" id="gaWbMid">In die Mitte (Auto draußen)</button><button class="btn" id="gaWbBack">Zurück an die Kammerlwand</button></div>
        <div class="editor" id="gaWbF"></div>
        <p class="small" id="gaWbInfo"></p>
      </div>
      <div class="vdesc">
        <h2>Offene Maße</h2>
        <ol class="small" id="gaOpen"></ol>
      </div>
    </section>
    <section class="tabpane" id="p-st" role="tabpanel" aria-labelledby="t-st" hidden>
      <div class="vdesc">
        <h2>Treppe zum Bach</h2>
        <p class="small muted">Stufen aus Leisten- oder Kantensteinen mit Terrassenplatten, auf dem bestehenden Weg. Oben ein Podest mit 2 % Gefälle wie die Terrasse (Alu-Leiste an der Schiebetür), von dem man auf die Terrasse und in den Giebelgarten kommt. Zur Terrasse darf eine Stufe führen. Dann in der Lücke zwischen Terrassenmauer und Mauer 1 hinunter, an Mauer 2 vorbei mit Wendelstufen im Bogen nach Westen wie die alte Treppe, schräg hinunter, am Fuß von Mauer 4 entlang und auf die Ebene am Bach, 1 m über dem Wasser.</p>
        <div class="row"><button class="btn" id="stView">Im Modell zeigen</button><label class="small"><input type="checkbox" id="st-on" style="accent-color:var(--accent)"> Treppe einblenden</label><label class="small"><input type="checkbox" id="st-old" style="accent-color:var(--accent)"> Bestehenden Weg mit Höhen zeigen</label></div>
      </div>
      <div><div class="tablewrap"><table id="stRes"></table></div></div>
      <div>
        <h3>Wie viele Stufen?</h3>
        <div class="tablewrap"><table id="stOpt"></table></div>
        <p class="small muted" id="stOptNote"></p>
      </div>
      <div>
        <h3>Längsschnitt</h3>
        <div id="stSec"></div>
        <p class="small muted" id="stSecNote"></p>
      </div>
      <div><h3>Maße der Treppe</h3></div>
      <div class="assume" id="stFields"></div>
      <ul class="tight small" id="stNotes"></ul>
      <div><h3>Noch offen</h3><ol class="small" id="stOpen"></ol></div>
    </section>

    <section class="tabpane" id="p-sa" role="tabpanel" aria-labelledby="t-sa" hidden>
      <div class="vdesc">
        <h2>Sauna zwischen Mauer 3 und Bach</h2>
        <p class="small muted">Blockbohlen-Sauna aus dem Modell „Sauna – 3D-Planung“ auf der Ebene am Bach. Längsachse parallel zum Bach, Tür nach Nordwest (dort kommt die Treppe an), Vorraum vorn, Bänke an der Mauerseite, Fenster zum Bach. Die Sauna rückt so weit an Mauer 3 und Grenze, wie unten eingestellt. Mit offenen Türen kann man im Rundgang hineingehen: „Rundgang ab Saunatür“ startet vor der Tür (W A S D oder auf den Boden tippen).</p>
        <div class="row"><button class="btn" id="saView">Im Modell zeigen</button><label class="small"><input type="checkbox" id="sa-on" style="accent-color:var(--accent)"> Sauna einblenden</label><label class="small"><input type="checkbox" id="sa-roof" style="accent-color:var(--accent)"> Dach zeigen</label><label class="small"><input type="checkbox" id="sa-open" style="accent-color:var(--accent)"> Türen offen</label></div>
        <div class="row"><button class="btn" data-sav="saTuer">Vor der Tür</button><button class="btn" data-sav="saVr">Vorraum</button><button class="btn" data-sav="saIn">Saunaraum</button><button class="btn" data-sav="saBank">Von der Oberbank</button><button class="btn" id="saWalk">Rundgang ab Saunatür</button></div>
      </div>
      <div><div class="tablewrap"><table id="saRes"></table></div></div>
      <div><h3>Lage und Maße</h3></div>
      <div class="assume" id="saFields"></div>
      <ul class="tight small" id="saNotes"></ul>
      <div><h3>Noch offen</h3><ol class="small" id="saOpen"></ol></div>
    </section>

    <section class="tabpane" id="p-as" role="tabpanel" aria-labelledby="t-as" hidden>
      <div>
        <h2>Annahmen prüfen</h2>
        <p class="small muted">Balkon und Terrasse des Nachbarn sind aus Fotos geschätzt. Als „EG 1“ rechne ich das Giebelfenster, das am nächsten zum Bach liegt (Küche laut Plan). Wenn du Balkon oder Terrasse nachmisst, hier eintragen: Modell und Prozentwerte rechnen sofort neu.</p>
      </div>
      <div class="assume" id="assume"></div>
      <div>
        <h2>Terrasse, Hang und Bach</h2>
        <p class="small muted">Lage und Höhen von Mauer, Hang, Bach und Grenzen stammen aus dem Aufmaß des Vermessers vom 16.01.2024 und sind fest hinterlegt. Änderbar ist, was seither gebaut wurde oder nur geschätzt ist. <span class="src v">Aufmaß</span> = vom Vermesser. <span class="src m">Meterstab</span> = im Foto abgelesen (± 5 cm). <span class="src g">geschätzt</span> = bitte nachmessen. <span class="src p">Plan</span> = aus dem Werkplan abgeleitet.</p>
      </div>
      <div class="assume" id="assume2"></div>
      <div>
        <h2>Straßenseite</h2>
        <p class="small muted">Aus Lageplan und Fotos geschätzt, bis die Maße da sind. Beete, Kiesbett und Podest sind fest hinterlegt und werden mit den Maßen ersetzt.</p>
      </div>
      <div class="assume" id="assume3"></div>
      <button class="btn" id="asReset">Annahmen zurücksetzen</button>
      <div>
        <h3>Aus Plänen und Karte übernommen</h3>
        <div class="tablewrap"><table>
          <tr><th>Wert</th><th>Maß</th><th>Quelle</th></tr>
          <tr><td>Haus Außenmaß</td><td class="n">13,54 × 9,60 m</td><td>Werkplan</td></tr>
          <tr><td>OG-Fußboden / Traufe / First</td><td class="n">+2,78 / +6,70 / +9,04 m</td><td>Schnitt</td></tr>
          <tr><td>OG-Fenster Südost-Giebel</td><td class="n">1,78–2,79 · 4,29–5,31 · 6,81–7,82 m</td><td>Fensterplan OG</td></tr>
          <tr><td>Brüstung / Fensterhöhe</td><td class="n">0,87 / 1,265 m</td><td>Fensterplan</td></tr>
          <tr><td>Giebel → Grenze (straßenseitig)</td><td class="n">1,55 m am Haus, 0,7 m an der Straße</td><td>Lageplan, Aufmaß</td></tr>
          <tr><td>Grenzversatz Richtung Nachbar</td><td class="n">3,74 m</td><td>Aufmaß</td></tr>
          <tr><td>Giebel → Grenze (gartenseitig)</td><td class="n">5,33 m</td><td>Aufmaß</td></tr>
          <tr><td>Versatz ab Gartenfassade</td><td class="n">7,6–8,0 m</td><td>Aufmaß</td></tr>
          <tr><td>Achse Giebel → Straße</td><td class="n">32° (NO)</td><td>Aufmaß</td></tr>
        </table></div>
      </div>
      <div>
        <h3>Aus dem Aufmaß (16.01.2024, Höhen in m ü. NHN)</h3>
        <div class="tablewrap"><table>
          <tr><th>Wert</th><th>Maß</th></tr>
          <tr><td>Gelände am Giebel, von der Straße zur Hausecke Süd</td><td class="n">746,48 → 746,07</td></tr>
          <tr><td>Terrasse alt, hinter der Mauer</td><td class="n">745,51–745,79</td></tr>
          <tr><td>Mauerfuß an der Bachseite</td><td class="n">743,58–744,08</td></tr>
          <tr><td>Mauerfuß an der Ecke Süd</td><td class="n">744,64</td></tr>
          <tr><td>Grillplatz</td><td class="n">741,6–742,0</td></tr>
          <tr><td>Ebene am Bach (im Plan „Schuppen“)</td><td class="n">741,5</td></tr>
          <tr><td>Wasserkante</td><td class="n">740,44–740,57</td></tr>
          <tr><td>Mauer bis Wasserkante, Ecke Süd / Nordwest-Ende</td><td class="n">7,9 m / 4,2 m</td></tr>
        </table></div>
        <p class="small muted">Lage des Neubaus im Aufmaß: Ecke Süd 0,70 m nordwestlich und 0,53 m bachseitig der alten Hausecke. Hergeleitet aus 1,55 m Giebelabstand zur Grenze (Lageplan) und 2,98 m von der Hauswand zur Mauer (Meterstab). Die Nordfassade liegt damit auf der alten Flucht. Höhe des Betonbalkens: Mauerfuß an der Ecke Süd (744,64) plus 1,65 m vom Meterstab.</p>
      </div>
      <div>
        <h3>In den Fotos am Meterstab abgelesen</h3>
        <div class="tablewrap"><table>
          <tr><th>Wert</th><th>Maß</th></tr>
          <tr><td>Terrassenmauer an der Ecke Süd, Boden bis OK Betonbalken</td><td class="n">1,65 m</td></tr>
          <tr><td>Betonbalken Höhe / Breite</td><td class="n">0,27 / 0,28 m</td></tr>
          <tr><td>OK Handlauf über OK Betonbalken</td><td class="n">0,88 m</td></tr>
          <tr><td>Terrasse: Hauswand bis Innenkante Balken</td><td class="n">2,65 m</td></tr>
          <tr><td>Seitliches Geländer (Südost), Länge</td><td class="n">2,1 m</td></tr>
          <tr><td>Lücke Terrassenmauer ↔ Kalksteinmauer</td><td class="n">0,9 m</td></tr>
          <tr><td>Kiesstreifen am Giebel bis zum Beet</td><td class="n">1,6 m</td></tr>
        </table></div>
      </div>
      <p class="small muted">Nicht modelliert: Gerüst, Möbel und Baumaterial auf der Terrasse, Balkongeländer des Nachbarn als Sichtschutz, Fenster und Türen des Nachbarn hinter dem Balkon. Der Hang folgt dem Aufmaß vom Januar 2024. Ergänzt sind die vier Jurakalk-Mauern, die seither gebaut wurden, mit den Beeten dahinter: Lage, Höhe und Zahl der Lagen von Mauer 2–4 sind aus den Fotos geschätzt, die Beete dazwischen gleichmäßig geneigt angenommen. Der Mauerfuß von Mauer 3 und 4 kommt aus dem Aufmaß. Die Höhen des bestehenden Wegs und der alten Treppe gelten nach deiner Angabe unverändert. Bachbreite und Gegenufer sind angenommen. Straßenseite und Giebelgarten sind als ebene Fläche gerechnet.</p>
    </section>

    <section class="tabpane" id="p-hi" role="tabpanel" aria-labelledby="t-hi" hidden>
      <div>
        <h2>Was das Modell zeigt</h2>
      </div>
      <ul class="tight small" id="insights"></ul>
      <div>
        <h3>Grenzabstand in Bayern (Art. 47 AGBGB)</h3>
      </div>
      <ul class="tight small">
        <li>Pflanzen bis 2 m Höhe: mindestens 0,5 m von der Grenze.</li>
        <li>Pflanzen über 2 m Höhe: mindestens 2 m von der Grenze, gemessen ab Stammmitte am Boden.</li>
        <li>Mit schriftlicher Zustimmung des Nachbarn geht auch weniger. Das Modell markiert solche Pflanzen gelb.</li>
        <li>Die Grenze verspringt auf Höhe des Schuppens um 3,5 m. Auch dieser Versatz zählt als Grenze.</li>
      </ul>
      <p class="note">Kurzfassung, keine Rechtsberatung. Vor dem Pflanzen bei der Gemeinde nachfragen, ob ein Bebauungsplan oder eine Satzung etwas anderes regelt.</p>
      <div><h3>Arten im Modell</h3></div>
      <div class="tablewrap"><table id="species"></table></div>
    </section>
  `;
const OVERLAY_HTML = `
    <nav class="views" id="views" aria-label="Ansichten im Garten"></nav>
    <div class="toast" id="toast" role="status"></div>
    <div class="hud">
      <div class="card-float sun">
        <span class="glbl">Datum</span>
        <input type="range" id="sunD" min="1" max="365" step="1" value="172" aria-label="Datum für den Sonnenstand">
        <span class="mono" id="sunDLbl">21. Jun</span>
        <span class="glbl">Uhrzeit</span>
        <input type="range" id="sunT" min="4.5" max="21.5" step="0.25" value="11" aria-label="Uhrzeit Sonnenstand">
        <span class="mono" id="sunLbl">11:00</span>
      </div>
      <div class="card-float legend" id="legend">
        <span><i style="background:#d8432f"></i>Sicht frei</span>
        <span><i style="background:#e3a21a"></i>teilweise</span>
        <span><i style="background:#2e9a52"></i>verdeckt</span>
        <span><i style="background:#e8b84a;height:8px;opacity:.7"></i>&lt; 2 m zur Grenze</span>
      </div>
    </div>
    <div class="ghint">Ziehen dreht die Ansicht. Pflanze antippen und ziehen verschiebt sie.</div>
`;
// Elemente liegen in der rechten Leiste (auch wenn sie gerade nicht eingehängt ist) oder über der Szene
const panelEl = document.createElement('div'); panelEl.className = 'garden'; panelEl.innerHTML = PANEL_HTML;
const ovEl = document.createElement('div'); ovEl.className = 'gv'; ovEl.innerHTML = OVERLAY_HTML; api.overlayHost.appendChild(ovEl);
const $ = (id) => panelEl.querySelector('#' + id) || ovEl.querySelector('#' + id);
const fmt = (x, d = 1) => x.toFixed(d).replace('.', ',');
const clone = (o) => JSON.parse(JSON.stringify(o));
const CFG0 = clone(CFG);

// ---------- Varianten ----------
let pid = 1;
function mk(sp, u, v, o = {}) {
  const S = SPECIES[sp];
  return Object.assign({ id: 'p' + (pid++), sp, u, v, rot: 0, stem: S.stem, top: S.top, w: S.w, d: S.d || S.w }, o);
}
const VARIANTS = [
  { id: 'ist', name: 'Ist-Zustand (nur Zaun)', desc: 'Nur der vorhandene Zaun mit 1,8 m. So offen ist die Sicht zwischen OG und Balkon heute.', plants: () => [] },
  { id: 'A', name: 'A · Spalier-Hainbuchen', rec: true, desc: 'Drei Spalier-Hainbuchen 2,4 m vor dem Giebel, mind. 2 m von der Grenze. Die Krone sitzt genau im Sichtband zwischen 2,2 und 5,0 m. Darunter bleiben Garten und Erdgeschoss offen und hell.',
    plants: () => [mk('spalier', 2.4, 2.2), mk('spalier', 2.4, 4.0), mk('spalier', 2.4, 5.8)] },
  { id: 'B', name: 'B · Säulen-Hainbuchen', desc: 'Drei schmale Säulen 2,8 m vor dem Giebel. Deckt am meisten ab, auch für das Dachgeschoss. Dafür mehr Schatten auf Erdgeschoss und Vormittagssonne.',
    plants: () => [mk('saeule', 2.8, 1.9), mk('saeule', 2.8, 3.9), mk('saeule', 2.85, 5.85)] },
  { id: 'C', name: 'C · A + Bad-Ecke + Hecke', desc: 'Variante A plus ein quer gestelltes Spalier vor dem Badfenster (OG 3) und eine 1,8-m-Hainbuchenhecke entlang der Grenze. Das Eck-Spalier steht weniger als 2 m vom Grenzversatz: nur mit schriftlicher Zustimmung des Nachbarn.',
    plants: () => [mk('spalier', 2.4, 2.2), mk('spalier', 2.4, 4.0), mk('spalier', 2.4, 5.8), mk('spalier', 1.6, 7.45, { rot: 90, w: 1.6 }), mk('hecke', 4.3, 3.6, { w: 6.6 })] },
  { id: 'D', name: 'D · Locker und natürlich', desc: 'Mehrstämmige Felsenbirne, zwei Säulen-Hainbuchen und eine Eibenhecke mit 1,8 m. Wirkt weniger streng und schützt im Sommer gut, im Winter deutlich weniger.',
    plants: () => [mk('felsenbirne', 2.7, 5.4, { w: 3.0 }), mk('saeule', 2.85, 3.0), mk('saeule', 2.8, 1.0), mk('eibenhecke', 4.3, 3.6, { w: 6.6 })] },
  { id: 'E', name: 'E · Spalierwand an der Grenze', near: true, desc: 'Sechs Spalier-Hainbuchen 0,5–0,7 m vor der Grenze, als L entlang des Versatzes bis vor das Badfenster. Der Streifen am Haus bleibt ganz frei, und OG 3 ist mit abgedeckt. Alle sechs stehen unter 2 m zur Grenze: nur mit schriftlicher Zustimmung des Nachbarn.',
    plants: () => [mk('spalier', 4.4, 0.9), mk('spalier', 4.4, 2.7), mk('spalier', 4.4, 4.5), mk('spalier', 4.4, 6.3), mk('spalier', 3.4, 7.35, { rot: 90 }), mk('spalier', 1.6, 7.45, { rot: 90, w: 1.6 })] },
  { id: 'F', name: 'F · Liguster-Hochhecke 4,5 m', near: true, desc: 'Wintergrüne Liguster-Schnitthecke an der Grenze und entlang des Versatzes, auf 4,5 m gehalten. Bester Schutz im Winter. Liguster wird ohne Schnitt nur 3–5 m hoch: 4,5 m liegt nahe an seiner Endhöhe, braucht etwa 8 Jahre und zwei Schnitte im Jahr mit Gerüst. Beschattet den Streifen stark. Nur mit Zustimmung des Nachbarn.',
    plants: () => [mk('liguster', 4.5, 3.7, { w: 7.4, top: 4.5 }), mk('liguster', 2.85, 7.35, { rot: 90, w: 3.3, top: 4.5 })] },
  { id: 'G', name: 'G · Ölweiden und Liguster', near: true, desc: 'Zwei Schmalblättrige Ölweiden als kleine Bäume, ein freiwachsender Liguster vor dem Badfenster und eine 2-m-Ligusterhecke an der Grenze. Im Sommer der dichteste Schutz, im Winter bleibt vor allem der Liguster. Achtung Endgröße: Ölweiden werden 5–7 m hoch und 4–6 m breit. Im 4,9 m breiten Streifen ragen sie bis zu 2 m zum Nachbarn hinüber. Geht nur mit Zustimmung und jährlichem Rückschnitt.',
    plants: () => [mk('oelweide', 3.9, 1.8), mk('oelweide', 3.7, 5.8), mk('ligusterfrei', 2.0, 7.3, { top: 4.5 }), mk('liguster', 4.35, 3.7, { w: 7.0, top: 2.0, d: 0.7 })] },
  { id: 'H', name: 'H · Eine Ölweide am Versatz', near: true, desc: 'Dein Entwurf: eine Schmalblättrige Ölweide 3,7 m vor dem Giebel und 5,8 m ab der Gartenecke, durch Schnitt auf 5,0 m Höhe und 3,5 m Kronenbreite gehalten, Stamm 1,4 m. Deckt im Sommer OG 1 und OG 2 gut ab, im Winter nur etwa ein Drittel. OG 3 bleibt frei. Sie steht 1,3 m von der Grenze: nur mit Zustimmung des Nachbarn. Schon in Zielgröße ragt die Krone ca. 0,4 m hinüber; ohne Schnitt würde sie 8 m hoch und 6 m breit.',
    plants: () => [mk('oelweide', 3.7, 5.8, { top: 5.0, w: 3.5, d: 3.5, stem: 1.4 })] },
];

// Vorschlag Beet 1: Fächerahorn vor dem Badfenster, darum lockere Bauerngarten-Stauden 1–1,5 m
// Pflanze vor dem Badfenster (Fenster u −9,35…−8,33): drei Möglichkeiten
const B1_TREES = {
  fireglow: { name: "Kleiner Fächerahorn 'Fireglow' (ca. 2,4 m)", plants: () => [mk('faecherahornK', -8.85, 11.6, { top: 2.4, w: 1.8, d: 1.8, stem: 0.3 })] },
  bloodgood: { name: "Fächerahorn 'Bloodgood' (ca. 3,5 m, alt 5 m)", plants: () => [mk('faecherahorn', -8.85, 12.25, { top: 3.5, w: 3.0, d: 3.0, stem: 0.5 })] },
  gras: { name: 'Zwei Horste Chinaschilf (ca. 1,9 m)', plants: () => [mk('chinaschilf', -9.25, 11.3, { top: 1.9, w: 0.9, d: 0.9 }), mk('chinaschilf', -8.4, 11.3, { top: 1.9, w: 0.9, d: 0.9 })] },
};
const B1_TREE_SP = ['faecherahorn', 'faecherahornK', 'chinaschilf'];
function b1Plan() {
  return [
    ...(B1_TREES[CFG.vp.b1.tree] || B1_TREES.fireglow).plants(),
    mk('hortensie', -11.0, 12.6), mk('hortensie', -7.45, 11.55, { w: 1.1, d: 1.1, top: 1.2 }),
    mk('anemone', -10.2, 11.45), mk('anemone', -7.75, 12.95, { w: 0.9, d: 0.9 }),
    mk('phlox', -10.0, 13.15), mk('phlox', -11.15, 11.3, { top: 1.3 }),
  ];
}
// ---------- Zustand ----------
const ST = {
  variant: 'H', season: 'S', stage: 2, plants: [], sel: null, showWin: 'OG2', view: 'overview', sunT: 11, sunDay: 172, target: 'balcony',
  tab: 't-cov', vpTgt: 'haus', vpShow: 'gOG',
};
// Pflanzen auf der Straßenseite bzw. am NW-Giebel gehören nicht zu den Sichtschutz-Varianten am Südost-Giebel
const isVP = (p) => p.v > CFG.haus.v1 + 0.05 || p.u < CFG.haus.u0 - 0.05;
const LS_KEY = 'haus-garten-v1';
const SITE_KEYS = ['terrasse', 'kalk', 'jura', 'bach', 'zaunNb', 'stair', 'survey', 'sauna'];
function save() {
  try { localStorage.setItem(LS_KEY, JSON.stringify({ variant: ST.variant, plants: ST.plants, balcony: CFG.balcony, terrace: CFG.terrace, floor0: CFG.haus.floor0, lattice: CFG.lattice, site2: Object.fromEntries(SITE_KEYS.map(k => [k, CFG[k]])), siteRev: 3, vp: CFG.vp, ga: CFG.ga })); } catch (e) { /* ignorieren */ }
}
function load() {
  try {
    const s = JSON.parse(localStorage.getItem(LS_KEY) || 'null');
    if (!s || !Array.isArray(s.plants)) return false;
    ST.variant = s.variant || 'H';
    ST.plants = s.plants.filter(p => SPECIES[p.sp]);
    ST.plants.forEach(p => { const n = parseInt(String(p.id).slice(1), 10); if (n >= pid) pid = n + 1; });
    if (s.balcony) Object.assign(CFG.balcony, s.balcony);
    if (s.terrace) Object.assign(CFG.terrace, s.terrace);
    if (typeof s.floor0 === 'number' && s.siteRev >= 3) CFG.haus.floor0 = s.floor0; // vorher geschätzt (0,25), jetzt = Alu-Leiste
    if (typeof s.lattice === 'boolean') CFG.lattice = s.lattice;
    if (s.ga && typeof s.ga === 'object') for (const [f, x] of Object.entries(s.ga)) if (f in CFG.ga && typeof x === typeof CFG.ga[f] && (typeof x !== 'number' || isFinite(x))) CFG.ga[f] = x;
    if (!['sek', 'dach', 'roll'].includes(CFG.ga.tor)) CFG.ga.tor = 'sek';
    if (!s.ga || s.ga.rev !== 3) Object.assign(CFG.ga, { torH: 2.37, sinkX: 0.93, wbxX: 1.93, rev: 3 }); // Torhöhe, Ausguss, Wallbox jetzt gemessen
    if (!['aus', 'eins', 'drei'].includes(CFG.ga.lift)) CFG.ga.lift = 'aus'; if (CFG.ga.lift !== 'aus') CFG.ga.tor = 'roll';
    if (s.vp && typeof s.vp === 'object') {
      if (s.vp.garage && s.vp.garage.src !== 'aufmass') delete s.vp.garage; // ältere Werte durch Aufmaß ersetzt
      for (const k of ['garage', 'pav', 'nb', 'zaun']) if (s.vp[k]) for (const [f, x] of Object.entries(s.vp[k])) if (f in CFG.vp[k] && typeof x === typeof CFG.vp[k][f] && (typeof x === 'string' || isFinite(x))) CFG.vp[k][f] = x;
      if (!ZAUN[CFG.vp.zaun.typ]) CFG.vp.zaun.typ = 'bau';
      if (typeof s.vp.car === 'boolean') CFG.vp.car = s.vp.car;
      if (typeof s.vp.cars === 'boolean') CFG.vp.cars = s.vp.cars;
      if (s.vp.cp && ['', 'pult', 'sattel'].includes(s.vp.cp.typ)) CFG.vp.cp.typ = s.vp.cp.typ;
      if (['', 'fahrer', 'beifahrer', 'alle'].includes(s.vp.doors)) CFG.vp.doors = s.vp.doors;
      if (CAR_TYPES[s.vp.carType]) CFG.vp.carType = s.vp.carType;
      if ([2.3, 2.5, 2.7, 2.9].includes(s.vp.spW)) CFG.vp.spW = s.vp.spW;
      if (s.vp.spN === 2 || s.vp.spN === 3) CFG.vp.spN = s.vp.spN;
      if (s.vp.b3) { const t = s.vp.b3; if (typeof t.on === 'boolean') CFG.vp.b3.on = t.on; if (TRAMP[t.size]) CFG.vp.b3.size = t.size; for (const f of ['sink', 'du']) if (isFinite(t[f])) CFG.vp.b3[f] = t[f]; }
      if (s.vp.altzaun) for (const f of typeof s.vp.altzaun.stein === 'number' ? ['hof', 'str', 'stein', 'h'] : ['h']) if (typeof s.vp.altzaun[f] === 'number' && isFinite(s.vp.altzaun[f])) CFG.vp.altzaun[f] = s.vp.altzaun[f];
      if (s.vp.zaun && s.vp.zaun.v1 === 28.4) CFG.vp.zaun.v1 = CFG0.vp.zaun.v1; // alter Standard endete vor dem Zaun der Schwiegereltern
      if (s.vp.hz && typeof s.vp.hz === 'object') { const t = s.vp.hz, C = CFG.vp.hz;
        for (const f of ['on', 'ped', 'linien']) if (typeof t[f] === 'boolean') C[f] = t[f]; if (HZ_V[t.v]) C.v = t.v; if (typeof t.h === 'number' && isFinite(t.h)) C.h = t.h;
        for (const k of Object.keys(HZ_V)) { const q = t.vars && t.vars[k]; if (q) for (const f of Object.keys(C.vars[k])) if (typeof q[f] === typeof C.vars[k][f] && (typeof q[f] !== 'number' || isFinite(q[f]))) C.vars[k][f] = q[f];
          if (!HZ_TYP[C.vars[k].typ]) C.vars[k].typ = 'dreh'; if (C.vars[k].dir !== 'out') C.vars[k].dir = 'in'; } }
      if (s.vp.tonne && typeof s.vp.tonne === 'object') { const t = s.vp.tonne, C = CFG.vp.tonne, ok = { design: Object.keys(TH.DESIGNS), mat: Object.keys(TH.MATS), handle: ['front', 'back'], pullMode: ['swing', 'slide'], wash: ['none', 'left', 'right'] };
        for (const [f, x] of Object.entries(t)) if (f in C && f !== 'order' && typeof x === typeof C[f] && (typeof x !== 'number' || isFinite(x)) && (!ok[f] || ok[f].includes(x))) C[f] = x;
        if (Array.isArray(t.order)) { const o = t.order.filter(k => TH.BINS[k]).slice(0, 6); if (o.length) C.order = o; } }
      if (s.vp.b1 && B1_TREES[s.vp.b1.tree]) CFG.vp.b1.tree = s.vp.b1.tree; else ST.b1Migrate = true;
      if (s.vp.b1) for (const f of ['zaun', 'mulch']) if (typeof s.vp.b1[f] === 'boolean') CFG.vp.b1[f] = s.vp.b1[f];
    }
    if (s.site2 && !(s.siteRev >= 2) && s.site2.terrasse) delete s.site2.terrasse.top; // jetzt gemessen (12 cm), alte Schätzung verwerfen
    if (s.site2 && !(s.siteRev >= 3) && s.site2.stair) delete s.site2.stair.s;      // Ziel-Steigung jetzt aus dem alten Verlauf (16 cm)
    if (s.site2) for (const k of SITE_KEYS) if (s.site2[k]) for (const [f, x] of Object.entries(s.site2[k])) if (f in CFG[k] && typeof x === typeof CFG[k][f] && (typeof x === 'boolean' || typeof x === 'string' || isFinite(x))) CFG[k][f] = x;
    const SA = CFG.sauna, SA0 = CFG0.sauna;
    if (!(s.site2 && s.site2.sauna && s.site2.sauna.rev === 2)) Object.assign(SA, { fbAuto: SA0.fbAuto, fb: SA0.fb, rev: SA0.rev }); // Sauna jetzt 1,30 m tiefer (Gelände wird abgegraben)
    for (const [f, ok] of [['dach', ['sattel', 'pult']], ['win', ['rechts', 'eck', 'mitte']], ['ofen', ['tuer', 'fenster', 'hinten']]]) if (!ok.includes(SA[f])) SA[f] = SA0[f];
    return true;
  } catch (e) { return false; }
}

// ---------- Anbindung an die Szene des Hausmodells ----------
// root liegt in Gartenkoordinaten; Welt = lokal + root.position (x um 13,54 m, Höhe um FFB EG über Gelände verschoben)
const { canvas, camera, controls, sun, hemi } = api;
const root = api.root;
const OFF_X = api.houseLength;
function placeRoot() { root.position.set(OFF_X, -CFG.haus.floor0, 0); root.updateMatrixWorld(true); }
placeRoot();
const W = (u, h, v) => new THREE.Vector3(u, h, -v);
const toWorld = (p) => p.clone().add(root.position);              // lokaler Punkt → Welt
const toLocal = (p) => p.clone().sub(root.position);              // Welt → lokal
const req = () => api.requestRender();
const active = () => api.active();
// Im Garten die Kamera nie unter das Gelände
controls.addEventListener('change', () => {
  if (!active()) return;
  const l = toLocal(camera.position), m = surfaceH(l.x, -l.z) + 0.3 - CFG.haus.floor0;
  if (camera.position.y < m) camera.position.y = m;
});
sun.shadow.mapSize.set(4096, 4096);
Object.assign(sun.shadow.camera, { left: -30, right: 30, top: 30, bottom: -30, near: 1, far: 170 });
sun.shadow.camera.updateProjectionMatrix();
sun.shadow.bias = -0.0006; sun.shadow.normalBias = 0.03;

// ---------- Materialien ----------
const lam = (c, o = {}) => new THREE.MeshLambertMaterial(Object.assign({ color: c }, o));
const MAT = {
  plaster: lam(0xf1efe8), plinth: lam(0x77736c), larch: lam(0xc69863), larchDark: lam(0xb4844f),
  roofH: lam(0x6e3b2b), frame: lam(0x4a4541), glass: lam(0x3b4a56), sill: lam(0x5d5853),
  cream: lam(0xebe2cc), woodNb: lam(0x6a4730), roofNb: lam(0x5b4637), roofRed: lam(0x974b33),
  shed: lam(0x5a3a27), shedRoof: lam(0x6f706c), fence: lam(0x9d968a), fenceNew: lam(0xd9c49c), post: lam(0x2f5a3c),
  gate: lam(0xe7e5dd), balcony: lam(0x6c4e36), box: lam(0x8c2b58), awning: lam(0xe3d39f),
  trunk: lam(0x6b5442), branch: lam(0x5e4a3a), street: lam(0x8f8f8a), mountain: lam(0x9fb0bd), house: lam(0xd9d3c4),
  roofGrey: lam(0x6d5a4d), culm: lam(0x7a9a45),
};
function stoneTexture() { // Natursteinmauer: graue Bruchsteine in Mörtel, kachelbar in u
  const c = document.createElement('canvas'); c.width = c.height = 256; const x = c.getContext('2d'), R = rng(11);
  x.fillStyle = '#8f8b82'; x.fillRect(0, 0, 256, 256);
  for (let y = 0; y < 256;) {
    const h = Math.min(256 - y, 38 + Math.round(R() * 22));
    for (let px = -Math.round(R() * 50); px < 256;) {
      const w = 44 + Math.round(R() * 70), l = 36 + R() * 20, hue = 205 + R() * 25, sat = 4 + R() * 6;
      for (const off of [0, 256]) {
        x.fillStyle = `hsl(${hue}, ${sat}%, ${l}%)`; x.fillRect(px + 3 - off, y + 3, w - 6, h - 6);
        x.fillStyle = `hsl(${hue}, ${sat}%, ${l + 9}%)`; x.fillRect(px + 3 - off, y + 3, w - 6, 4);
        x.fillStyle = `hsl(${hue}, ${sat}%, ${l - 9}%)`; x.fillRect(px + 3 - off, y + h - 8, w - 6, 5);
      }
      px += w;
    }
    y += h;
  }
  const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 4; return t;
}
Object.assign(MAT, {
  stone: lam(0xffffff, { map: stoneTexture() }), concrete: lam(0xbdbab1), gravel: lam(0xa69e92), galv: lam(0xaab1b4),
  kalk: [lam(0xd6c69c), lam(0xc9b88c), lam(0xddcfaa)], water: lam(0x5f8ea6, { transparent: true, opacity: 0.9 }),
  pallet: lam(0x8a6f52), chest: lam(0x5e5046), paving: lam(0xc8c2b4), stepC: lam(0x8f7466), deck: lam(0x8a7458), outer: lam(0x7b955a),
  glassNb: lam(0xa9c2b4, { transparent: true, opacity: 0.6 }), blockstep: lam(0xb7b4ac), stairBlock: lam(0xb7b4ac, { side: THREE.DoubleSide }), stairLand: lam(0xa9a69e, { side: THREE.DoubleSide }), stairBase: lam(0x7d7a74, { side: THREE.DoubleSide }), stairKerb: lam(0x8f8b83, { side: THREE.DoubleSide }),
});
function clearGroup(g) {
  g.traverse(o => { if (o.geometry && o.geometry !== ICO) o.geometry.dispose(); if (o.isSprite) { o.material.map.dispose(); o.material.dispose(); } });
  g.clear();
}
// Kasten mit Textur im Maßstab (tile = Meter je Kachel)
function texBox(u0, u1, v0, v1, h0, h1, mat, tile = 1.6) {
  const m = box(u0, u1, v0, v1, h0, h1, mat), uv = m.geometry.attributes.uv, dx = u1 - u0, dy = h1 - h0, dz = v1 - v0;
  const F = [[dz, dy], [dz, dy], [dx, dz], [dx, dz], [dx, dy], [dx, dy]];
  for (let f = 0; f < 6; f++) for (let i = 0; i < 4; i++) { const k = f * 4 + i; uv.setXY(k, uv.getX(k) * F[f][0] / tile, uv.getY(k) * F[f][1] / tile); }
  uv.needsUpdate = true; return m;
}
function box(u0, u1, v0, v1, h0, h1, mat, cast = true) {
  const m = new THREE.Mesh(new THREE.BoxGeometry(u1 - u0, h1 - h0, v1 - v0), mat);
  m.position.copy(W((u0 + u1) / 2, (h0 + h1) / 2, (v0 + v1) / 2));
  m.castShadow = cast; m.receiveShadow = true; return m;
}
// Giebelkörper, First entlang u (Profil in v-h-Ebene)
function prismU(u0, u1, v0, v1, h0, eaveH, ridgeH, mat) {
  const vc = (v0 + v1) / 2, s = new THREE.Shape();
  s.moveTo(v0, h0); s.lineTo(v1, h0); s.lineTo(v1, eaveH); s.lineTo(vc, ridgeH); s.lineTo(v0, eaveH); s.lineTo(v0, h0);
  const g = new THREE.ExtrudeGeometry(s, { depth: u1 - u0, bevelEnabled: false });
  g.rotateY(Math.PI / 2);
  const m = new THREE.Mesh(g, mat); m.position.x = u0; m.castShadow = true; m.receiveShadow = true; return m;
}
// Giebelkörper, First entlang v (Profil in u-h-Ebene)
function prismV(u0, u1, v0, v1, h0, eaveH, ridgeH, mat) {
  const uc = (u0 + u1) / 2, s = new THREE.Shape();
  s.moveTo(u0, h0); s.lineTo(u1, h0); s.lineTo(u1, eaveH); s.lineTo(uc, ridgeH); s.lineTo(u0, eaveH); s.lineTo(u0, h0);
  const g = new THREE.ExtrudeGeometry(s, { depth: v1 - v0, bevelEnabled: false });
  const m = new THREE.Mesh(g, mat); m.position.z = -v1; m.castShadow = true; m.receiveShadow = true; return m;
}
function roof(axis, u0, u1, v0, v1, eaveH, ridgeH, ohE, ohG, mat, th = 0.28) {
  const grp = new THREE.Group();
  const span = axis === 'u' ? (v1 - v0) : (u1 - u0), half = span / 2, rise = ridgeH - eaveH, ang = Math.atan2(rise, half);
  const run = half + ohE, len = run / Math.cos(ang);
  const lenL = (axis === 'u' ? (u1 - u0) : (v1 - v0)) + 2 * ohG;
  for (const side of [-1, 1]) {
    const geo = axis === 'u' ? new THREE.BoxGeometry(lenL, th, len) : new THREE.BoxGeometry(len, th, lenL);
    const m = new THREE.Mesh(geo, mat); m.castShadow = true; m.receiveShadow = true;
    const off = th / 2 / Math.cos(ang);
    const hm = ridgeH - (run / 2) * Math.tan(ang) + off;
    if (axis === 'u') {
      const vm = (v0 + v1) / 2 + side * run / 2;
      m.position.copy(W((u0 + u1) / 2, hm, vm)); m.rotation.x = side < 0 ? ang : -ang;
    } else {
      const um = (u0 + u1) / 2 + side * run / 2;
      m.position.copy(W(um, hm, (v0 + v1) / 2)); m.rotation.z = side < 0 ? ang : -ang;
    }
    grp.add(m);
  }
  return grp;
}
// Fenster in einer Fassade. face: '+u' | '-u' | '+v' | '-v'; a0..a1 entlang Fassade, h0..h1
function windowAt(face, plane, a0, a1, h0, h1, door = false) {
  const g = new THREE.Group(), t = 0.06, inset = 0.06;
  const mk = (b0, b1, c0, c1, e0, e1, mat) => {
    let m;
    if (face === '+u' || face === '-u') { const s = face === '+u' ? 1 : -1; m = box(plane + (s > 0 ? b0 : -b1), plane + (s > 0 ? b1 : -b0), c0, c1, e0, e1, mat, false); }
    else { const s = face === '+v' ? 1 : -1; m = box(c0, c1, plane + (s > 0 ? b0 : -b1), plane + (s > 0 ? b1 : -b0), e0, e1, mat, false); }
    g.add(m);
  };
  mk(0, t, a0, a1, h0, h1, MAT.frame);
  mk(t, t + 0.01, a0 + inset, a1 - inset, h0 + inset, h1 - inset, MAT.glass);
  if (!door) mk(0, 0.12, a0 - 0.03, a1 + 0.03, h0 - 0.05, h0, MAT.sill);
  return g;
}
function label(text, opts = {}) {
  const c = document.createElement('canvas'), ctx = c.getContext('2d'), fs = opts.fs || 44;
  ctx.font = `700 ${fs}px "Source Sans 3", system-ui, sans-serif`;
  const w = Math.ceil(ctx.measureText(text).width) + fs, h = Math.ceil(fs * 1.6);
  c.width = w; c.height = h;
  ctx.font = `700 ${fs}px "Source Sans 3", system-ui, sans-serif`;
  ctx.fillStyle = opts.bg || 'rgba(28,36,29,0.82)';
  const r = h / 2; ctx.beginPath(); ctx.moveTo(r, 0); ctx.lineTo(w - r, 0); ctx.arc(w - r, r, r, -Math.PI / 2, Math.PI / 2); ctx.lineTo(r, h); ctx.arc(r, r, r, Math.PI / 2, Math.PI * 1.5); ctx.fill();
  ctx.fillStyle = opts.fg || '#fff'; ctx.textBaseline = 'middle'; ctx.textAlign = 'center'; ctx.fillText(text, w / 2, h / 2 + 1);
  const tex = new THREE.CanvasTexture(c); tex.anisotropy = 4;
  const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, depthTest: opts.depthTest !== false, transparent: true }));
  const sc = (opts.size || 0.55); sp.scale.set(sc * w / h, sc, 1); sp.renderOrder = 10; return sp;
}

// ---------- Boden (Lageplan als Textur) ----------
const GA = { u0: -32, u1: 36, v0: -26, v1: 42, px: 30 };
const gCanvas = document.createElement('canvas');
gCanvas.width = Math.round((GA.u1 - GA.u0) * GA.px); gCanvas.height = Math.round((GA.v1 - GA.v0) * GA.px);
const gTex = new THREE.CanvasTexture(gCanvas); gTex.anisotropy = 8;
const groundMat = new THREE.MeshLambertMaterial({ map: gTex });
const terrGrp = new THREE.Group(); root.add(terrGrp);
let ground = null;
function uniq(a) { a.sort((x, y) => x - y); return a.filter((x, i) => !i || x - a[i - 1] > 1e-4); }
// Gitter-Mesh über sortierten u-/v-Linien; hFn(u, v, i, j, nu, nv) liefert die Höhe
function gridMesh(us, vs, hFn, mat, withUV) {
  const nu = us.length, nv = vs.length, pos = new Float32Array(nu * nv * 3), uv = withUV ? new Float32Array(nu * nv * 2) : null, idx = [];
  for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) {
    const k = j * nu + i, u = us[i], v = vs[j];
    pos[k * 3] = u; pos[k * 3 + 1] = hFn(u, v, i, j, nu, nv); pos[k * 3 + 2] = -v;
    if (uv) { uv[k * 2] = (u - GA.u0) / (GA.u1 - GA.u0); uv[k * 2 + 1] = (v - GA.v0) / (GA.v1 - GA.v0); }
  }
  for (let j = 0; j < nv - 1; j++) for (let i = 0; i < nu - 1; i++) { const a = j * nu + i, b = a + 1, c = a + nu, d = c + 1; idx.push(a, b, d, a, d, c); }
  const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  if (uv) geo.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
  geo.setIndex(idx); geo.computeVertexNormals();
  return new THREE.Mesh(geo, mat);
}
// Gelände: fein um Terrasse und Hang, grob im Lageplan-Ausschnitt, dazu das Umland und der Bach
function buildTerrain() {
  clearGroup(terrGrp);
  const T = CFG.terrasse, K = CFG.kalk, B = CFG.bach, e = 0.03, us = [GA.u0 - 0.01, GA.u1 + 0.01], vs = [GA.v0 - 0.01, GA.v1 + 0.01];
  for (let u = GA.u0; u <= GA.u1 + 1e-6; u += 1) us.push(u);
  for (let v = GA.v0; v <= GA.v1 + 1e-6; v += 1) vs.push(v);
  for (let u = Math.min(-17, T.uA - 3); u <= 9; u += 0.25) us.push(u);
  for (let v = -14; v <= 1.5; v += 0.25) vs.push(v);
  const kv = Math.max(K.v, -T.depth + 0.3), pair = (arr, x) => arr.push(x - 0.004, x + 0.004);
  [T.uA + e, T.over - e, kalkU0(), kalkU0() + 0.45].forEach(x => pair(us, x));
  [-T.depth + e, -e, kv + 0.05, kv + K.d + 0.15].forEach(x => pair(vs, x));
  if (CFG.stair.on) pair(vs, stairPlan().vTop + 0.02);
  const Wj = juraWalls(); // feine Linien an den Mauern, damit der Geländesprung hinter der Mauerfront liegt
  for (const w of [Wj.m2, Wj.m3, Wj.m4, Wj.beton]) { const vv = w.pts.map(q => q[1]); for (let v = Math.min(...vv) - 0.15; v <= Math.max(...vv) + 0.2; v += 0.05) vs.push(v); }
  if (CFG.sauna.on) { const b = saunaFrame().bb; for (let u = b[0] - 1.2; u <= b[2] + 1.2; u += 0.15) us.push(u); for (let v = b[1] - 1.2; v <= b[3] + 1.2; v += 0.15) vs.push(v); } // Aushub um die Sauna
  ground = gridMesh(uniq(us), uniq(vs), (u, v, i, j, nu, nv) => groundH(u, v) - (i === 0 || j === 0 || i === nu - 1 || j === nv - 1 ? 1.5 : 0), groundMat, true);
  ground.receiveShadow = true; terrGrp.add(ground);
  const ou = [GA.u0, GA.u1], ov = [GA.v0, GA.v1];
  for (let u = -150; u <= 150; u += 1.5) ou.push(u);
  for (let v = -111; v <= 111; v += 1.5) ov.push(v);
  const inside = (u, v) => u > GA.u0 + 0.01 && u < GA.u1 - 0.01 && v > GA.v0 + 0.01 && v < GA.v1 - 0.01;
  const far = gridMesh(uniq(ou), uniq(ov), (u, v) => groundH(u, v) - (inside(u, v) ? 2.5 : 0.02), MAT.outer, false);
  far.receiveShadow = true; terrGrp.add(far);
  const wp = [], wn = [], wi = [];
  for (let u = -150, n = 0; u <= 150; u += 3, n++) {
    const vw = waterV(u), lvl = bachLevel(); wp.push(u, lvl, -(vw + 0.5), u, lvl, -(vw - B.width - 0.5)); wn.push(0, 1, 0, 0, 1, 0);
    if (n) { const a = (n - 1) * 2; wi.push(a, a + 3, a + 2, a, a + 1, a + 3); }
  }
  const wg = new THREE.BufferGeometry(); wg.setAttribute('position', new THREE.Float32BufferAttribute(wp, 3)); wg.setAttribute('normal', new THREE.Float32BufferAttribute(wn, 3)); wg.setIndex(wi);
  const water = new THREE.Mesh(wg, MAT.water); water.receiveShadow = true; terrGrp.add(water);
  req();
}
// begehbare Oberfläche: Gelände bzw. Kies der Terrasse
function surfaceH(u, v) { const T = CFG.terrasse; return (u > T.uA && u < T.over && v > -T.depth && v < 0) ? (CFG.stair.on ? terrLevel(v) : T.top - T.fill) : groundH(u, v); }
function drawGround() {
  const c = gCanvas.getContext('2d'), P = GA.px;
  const X = (u) => (u - GA.u0) * P, Y = (v) => (GA.v1 - v) * P;
  const poly = (pts, fill) => { c.beginPath(); pts.forEach(([u, v], i) => i ? c.lineTo(X(u), Y(v)) : c.moveTo(X(u), Y(v))); c.closePath(); c.fillStyle = fill; c.fill(); };
  const winter = ST.season === 'W';
  c.fillStyle = winter ? '#8a917a' : '#7b955a'; c.fillRect(0, 0, gCanvas.width, gCanvas.height);
  MAT.outer.color.set(winter ? 0x8a917a : 0x7b955a);
  poly(CFG.parcel, winter ? '#8f977f' : '#809c5d');
  // Hang: Treppe/Rampe zwischen Terrassenmauer und Kalksteinmauer, Beet im Giebelgarten (Gründüngung)
  const T27 = CFG.terrasse, K = CFG.kalk, Bc = CFG.bach, ub = T27.over, uK = kalkU0(), kv = Math.max(K.v, -T27.depth + 0.3), vP = kv + K.d + 0.15;
  poly([[ub, -T27.depth - 0.5], [uK, -T27.depth - 0.5], [uK, vP], [uK + 0.45, vP], [uK + 0.45, 0.6], [ub, 0.6]], '#b2a792');
  poly([[uK, kv + 0.05], [boundaryUAt(kv) - 0.25, kv + 0.05], [boundaryUAt(7.7) - 0.25, 7.7], [1.6, 7.7], [1.6, 0.6], [uK + 0.45, 0.6], [uK + 0.45, vP], [uK, vP]], winter ? '#86876c' : '#6f9450');
  // Beete auf den Terrassen hinter den Jurakalk-Mauern
  const Wj = juraWalls(), bed = winter ? '#87856a' : '#76914f', fr = (w) => w.pts.map(q => [q[0], q[1]]), bk = (w) => w.pts.map(q => [q[0], q[1] + w.d]).reverse();
  poly(fr(Wj.m1).concat(bk(Wj.m2)), bed);
  poly([[uK + 0.3, Wj.m2.pts[0][1]]].concat(fr(Wj.m2).slice(1), bk(Wj.m3), [[Wj.m3.pts[0][0], Wj.beton.pts[2][1] + Wj.beton.d], [uK + 0.3, Wj.beton.pts[2][1] + Wj.beton.d]]), bed);
  poly(Wj.m4.pts.map(q => [q[0], q[1] + Wj.m4.d]).concat(Wj.m4.pts.map(q => [q[0], q[1] + 1.4]).reverse()), bed);
  // Bach mit Böschungen, Gegenufer mit Weg
  const wline = (off) => { const a = []; for (let u = GA.u0; u <= GA.u1 + 1e-6; u += 1) a.push([u, waterV(u) + off]); return a; };
  const band = (o1, o0, fill) => poly(wline(o1).concat(wline(o0).reverse()), fill);
  band(0.7, 0, winter ? '#7f8468' : '#6f8a52');
  band(0, -Bc.width, '#5f8ea6');
  band(-Bc.width, -Bc.width - 2.6, winter ? '#7f8468' : '#6f8a52');
  band(-Bc.width - 4.6, -Bc.width - 6.0, '#b3aa98');
  // Bestand laut Aufmaß 2024: alte Treppe, Geländekanten, Ebenen am Bach
  c.strokeStyle = 'rgba(40,34,26,0.45)'; c.lineWidth = 1.5;
  for (const pl of SURVEY.treppe.concat(SURVEY.kanten)) { c.beginPath(); pl.forEach(([u, v], i) => i ? c.lineTo(X(u), Y(v)) : c.moveTo(X(u), Y(v))); c.stroke(); }
  c.fillStyle = 'rgba(28,36,29,0.8)'; c.font = `600 ${Math.round(0.3 * P)}px "Source Sans 3", sans-serif`; c.textAlign = 'center'; c.textBaseline = 'middle';
  c.fillText('Grillplatz 741,7', X(-7.3), Y(-7.25)); c.fillText('Ebene am Bach 741,5', X(-1.7), Y(-8.7));
  if (CFG.sauna.on) { const F = saunaFrame(); poly(F.poly, '#a98a68'); const m = F.P(CFG.sauna.B / 2, CFG.sauna.T / 2); c.fillStyle = 'rgba(255,255,255,0.95)'; c.fillText('Sauna', X(m[0]), Y(m[1])); }
  // Straßenseite: Straße, Bahn, Hof mit Pflaster, Beete, Kies, Nachbargarten NW
  drawVorplatz(c, X, Y, poly, winter);
  // Terrasse des Nachbarn (Annahme)
  const T = CFG.terrace; poly([[T.u0, T.v0], [T.u1, T.v0], [T.u1, T.v1], [T.u0, T.v1]], winter ? '#a59d8e' : '#b8ad99');
  c.strokeStyle = 'rgba(90,80,64,0.35)'; c.lineWidth = 1;
  for (let u = T.u0; u <= T.u1 + 1e-6; u += 0.5) { c.beginPath(); c.moveTo(X(u), Y(T.v0)); c.lineTo(X(u), Y(T.v1)); c.stroke(); }
  for (let v = T.v0; v <= T.v1 + 1e-6; v += 0.5) { c.beginPath(); c.moveTo(X(T.u0), Y(v)); c.lineTo(X(T.u1), Y(v)); c.stroke(); }
  // Kiesstreifen am Giebel
  poly([[0, 0], [ub, 0], [ub, 0.6], [1.6, 0.6], [1.6, 7.9], [boundaryUAt(9.6), 9.6], [0, 9.6]], '#bcae97');
  // Grenzabstands-Zonen (Art. 47 AGBGB)
  for (const [zu0, zv1, zw, zh] of [[-0.6, 30.2, 7.2, 42], [-16.9, 30.6, 2.4, 38.6]]) { // NW nur bis zum Asphalt an der Straße
  const img = c.getImageData(X(zu0), Y(zv1), Math.ceil(zw * P), Math.ceil(zh * P));
  const d = img.data, wpx = img.width;
  for (let j = 0; j < img.height; j++) for (let i = 0; i < wpx; i++) {
    const u = zu0 + (i + 0.5) / P, v = zv1 - (j + 0.5) / P;
    if (!inPoly(u, v, CFG.parcel) || v < waterV(u) + 0.3) continue;
    const dd = distToBoundary(u, v);
    let a = 0, rgb = null;
    if (dd < 0.5) { rgb = [200, 86, 52]; a = 0.55; } else if (dd < 2.0) { rgb = [236, 186, 74]; a = 0.42; if (((i + j) % 18) < 2) a = 0.62; } else if (dd < 2.06) { rgb = [150, 104, 26]; a = 0.85; }
    if (!rgb) continue;
    const k = (j * wpx + i) * 4;
    d[k] = d[k] * (1 - a) + rgb[0] * a; d[k + 1] = d[k + 1] * (1 - a) + rgb[1] * a; d[k + 2] = d[k + 2] * (1 - a) + rgb[2] * a;
  }
  c.putImageData(img, X(zu0), Y(zv1));
  }
  // 1-m-Raster im Giebelgarten
  c.strokeStyle = 'rgba(255,255,255,0.32)'; c.lineWidth = 1;
  for (let u = 0; u <= 5; u++) { c.beginPath(); c.moveTo(X(u), Y(u < uK + 0.45 ? 0 : kv + K.d)); c.lineTo(X(u), Y(u <= 1.5 ? 9.6 : 7.6)); c.stroke(); }
  for (let v = Math.ceil(kv + K.d); v <= 9; v++) { c.beginPath(); c.moveTo(X(v < 0 ? uK + 0.45 : 0), Y(v)); c.lineTo(X(boundaryUAt(v)), Y(v)); c.stroke(); }
  // Masszahlen
  c.fillStyle = 'rgba(28,36,29,0.85)'; c.font = `600 ${Math.round(0.36 * P)}px "IBM Plex Mono", monospace`; c.textAlign = 'center'; c.textBaseline = 'middle';
  for (let u = 2; u <= 4; u++) c.fillText(u + ' m', X(u), Y(kv + K.d + 0.35));
  c.textAlign = 'left';
  for (let v = 0; v <= 8; v += 2) c.fillText(v + ' m', X(1.12), Y(v));
  // Grenze
  c.strokeStyle = '#8c2f22'; c.lineWidth = 0.12 * P; c.setLineDash([0.5 * P, 0.25 * P]);
  c.beginPath(); CFG.boundary.forEach(([u, v], i) => i ? c.lineTo(X(u), Y(v)) : c.moveTo(X(u), Y(v))); c.stroke();
  c.beginPath(); NWB.forEach(([u, v], i) => i ? c.lineTo(X(u), Y(v)) : c.moveTo(X(u), Y(v))); c.stroke(); c.setLineDash([]);
  c.fillStyle = '#8c2f22'; CFG.boundary.concat(NWB).forEach(([u, v]) => { c.beginPath(); c.arc(X(u), Y(v), 0.16 * P, 0, 7); c.fill(); });
  c.save(); c.translate(X(nwU(6.0) - 0.3), Y(6.0)); c.rotate(-Math.PI / 2); c.fillStyle = '#8c2f22'; c.textAlign = 'center';
  c.font = `700 ${Math.round(0.36 * P)}px "Source Sans 3", sans-serif`; c.fillText('Grenze zum Nachbarn NW', 0, 0); c.restore();
  // Beschriftung entlang der 2-m-Linie
  const bA = CFG.boundary[CFG.boundary.length - 2], bB = CFG.boundary[CFG.boundary.length - 1], bRot = -Math.PI / 2 - Math.atan2(bA[0] - bB[0], bA[1] - bB[1]);
  c.save(); c.translate(X(boundaryUAt(-4.8) - 2.3), Y(-4.8)); c.rotate(bRot); c.fillStyle = 'rgba(120,80,14,0.95)'; c.textAlign = 'center';
  c.font = `700 ${Math.round(0.34 * P)}px "Source Sans 3", sans-serif`; c.fillText('2 m Grenzabstand (Pflanzen über 2 m)', 0, 0); c.restore();
  c.save(); c.translate(X(boundaryUAt(-4.8) + 0.35), Y(-4.8)); c.rotate(bRot); c.fillStyle = '#8c2f22'; c.textAlign = 'center';
  c.font = `700 ${Math.round(0.36 * P)}px "Source Sans 3", sans-serif`; c.fillText('Grenze zum Nachbarn', 0, 0); c.restore();
  gTex.needsUpdate = true; req();
}

// ---------- Gebäude ----------
const statics = new THREE.Group(); root.add(statics);
let houseNb = null, winLabels = null;
// Das Haus selbst kommt aus dem Hausmodell. Hier nur die Kennungen der OG-Fenster am Südost-Giebel.
function buildWinLabels() {
  if (winLabels) statics.remove(winLabels);
  const H = CFG.haus, g = new THREE.Group(), fo = H.floor0 + H.og;
  CFG.winOG.forEach((w, i) => { const l = label('OG ' + (i + 1), { size: 0.36, bg: 'rgba(156,90,34,0.92)' }); l.position.copy(W(0.25, fo + CFG.brh + CFG.winH + 0.32, (w.v0 + w.v1) / 2)); g.add(l); });
  winLabels = g; statics.add(g);
}
function railing(u0, u1, v0, v1, h, H = 1.0) {
  // Geländer: Pfosten + Stäbe auf drei Seiten (vorn, links, rechts)
  const g = new THREE.Group();
  const front = [[u0, v0], [u1, v0]], left = [[u0, v1], [u0, v0]], right = [[u1, v0], [u1, v1]];
  const geo = new THREE.BoxGeometry(0.05, H - 0.1, 0.05);
  let count = 0; const pts = [];
  for (const [[a0, b0], [a1, b1]] of [front, left, right]) {
    const L = Math.hypot(a1 - a0, b1 - b0), n = Math.max(2, Math.round(L / 0.13));
    for (let i = 0; i <= n; i++) pts.push([a0 + (a1 - a0) * i / n, b0 + (b1 - b0) * i / n]);
  }
  const im = new THREE.InstancedMesh(geo, MAT.balcony, pts.length); const M = new THREE.Matrix4();
  pts.forEach(([u, v], i) => { M.makeTranslation(u, h + (H - 0.1) / 2, -v); im.setMatrixAt(i, M); count++; });
  im.castShadow = true; g.add(im);
  g.add(box(u0 - 0.05, u1 + 0.05, v0 - 0.05, v0 + 0.06, h + H - 0.1, h + H, MAT.balcony));
  g.add(box(u0 - 0.05, u0 + 0.06, v0, v1, h + H - 0.1, h + H, MAT.balcony));
  g.add(box(u1 - 0.06, u1 + 0.05, v0, v1, h + H - 0.1, h + H, MAT.balcony));
  return g;
}
function lattice(u, v0, v1, h0, h1) {
  const c = document.createElement('canvas'); c.width = 128; c.height = 192; const x = c.getContext('2d');
  x.strokeStyle = '#6c4e36'; x.lineWidth = 7;
  for (let i = -192; i < 320; i += 30) { x.beginPath(); x.moveTo(i, 0); x.lineTo(i + 192, 192); x.stroke(); x.beginPath(); x.moveTo(i + 192, 0); x.lineTo(i, 192); x.stroke(); }
  x.lineWidth = 14; x.strokeRect(0, 0, 128, 192);
  const t = new THREE.CanvasTexture(c);
  const m = new THREE.Mesh(new THREE.PlaneGeometry(v1 - v0, h1 - h0), new THREE.MeshLambertMaterial({ map: t, transparent: true, alphaTest: 0.4, side: THREE.DoubleSide }));
  m.rotation.y = Math.PI / 2; m.position.copy(W(u, (h0 + h1) / 2, (v0 + v1) / 2)); m.castShadow = true; return m;
}
function buildHouseNb() {
  if (houseNb) statics.remove(houseNb);
  const g = new THREE.Group(), B = CFG.balcony;
  const og = B.floor, eave = og + 2.65, ridge = eave + 1.55, wv = B.wallV;
  const u0 = 2.6, u1 = 11.6, v1 = 17.0, uw = 4.6;
  g.add(box(u0, u1, wv, v1, 0, og, MAT.cream));
  g.add(prismU(u0, uw, wv, v1, og, eave, ridge, MAT.cream));
  g.add(prismU(uw, u1, wv, v1, og, eave, ridge, MAT.woodNb));
  g.add(roof('u', u0, u1, wv, v1, eave, ridge, 1.1, 0.7, MAT.roofNb, 0.26));
  // Anbau mit rotem Dach
  g.add(box(u1, 14.6, 10.2, v1, 0, 3.0, MAT.cream));
  g.add(prismU(u1, 14.6, 10.2, v1, 3.0, 3.0, 4.4, MAT.cream));
  g.add(roof('u', u1, 14.6, 10.2, v1, 3.0, 4.4, 0.6, 0.4, MAT.roofRed, 0.2));
  // Flügel zur Strasse
  g.add(box(2.2, 10.9, v1, 27.3, 0, og, MAT.cream));
  g.add(prismV(2.2, 10.9, v1, 27.3, og, eave, ridge + 0.4, MAT.woodNb));
  g.add(roof('v', 2.2, 10.9, v1, 27.3, eave, ridge + 0.4, 0.9, 0.5, MAT.roofNb, 0.26));
  // Fenster EG / OG an der Balkonseite
  for (const [a, b] of [[5.2, 6.3], [7.2, 8.3], [9.3, 10.4]]) g.add(windowAt('-v', wv, a, b, 0.9, 2.1));
  g.add(windowAt('-v', wv, 3.2, 3.9, 1.0, 1.9));
  const doorU = Math.min(Math.max(B.u0 + 1.2, u0 + 0.6), u1 - 1.6);
  g.add(windowAt('-v', wv, doorU, doorU + 1.0, og, og + 2.1, true));
  for (let a = doorU + 1.5; a + 1.1 <= Math.min(B.u1, u1) - 0.3; a += 1.6) g.add(windowAt('-v', wv, a, a + 1.1, og + 0.9, og + 2.1));
  g.add(windowAt('-v', wv, 3.3, 4.0, og + 0.9, og + 2.0));
  // Balkon
  const bv0 = wv - B.depth;
  g.add(box(B.u0, B.u1, bv0, wv, og - 0.18, og, MAT.balcony));
  g.add(railing(B.u0, B.u1, bv0, wv, og));
  for (let a = B.u0 + 0.8; a < B.u1 - 0.5; a += 1.7) g.add(box(a, a + 0.6, bv0 - 0.16, bv0 - 0.02, og + 0.82, og + 1.0, MAT.box, false));
  if (CFG.lattice) g.add(lattice(B.u0 + 0.02, bv0 + 0.1, wv - 0.05, og + 1.0, og + 2.25));
  g.add(box(B.u0 + 0.4, B.u1 - 0.4, wv - 0.22, wv, og + 2.35, og + 2.5, MAT.awning, false));
  // Treppe vom Balkon nach Suedost
  const steps = 14, rise = og / steps, sU0 = B.u1, run = 0.25, sv0 = bv0 + 0.1, sv1 = bv0 + 1.1;
  for (let i = 0; i < steps; i++) { const h1 = og - i * rise; g.add(box(sU0 + i * run, sU0 + (i + 1) * run, sv0, sv1, h1 - rise - 0.05, h1 - rise + 0.04, MAT.balcony)); }
  const sl = steps * run, hyp = Math.hypot(sl, og);
  for (const vv of [sv0, sv1]) {
    const r = new THREE.Mesh(new THREE.BoxGeometry(hyp, 0.06, 0.06), MAT.balcony);
    r.position.copy(W(sU0 + sl / 2, og / 2 + 0.95, vv)); r.rotation.z = -Math.atan2(og, sl); r.castShadow = true; g.add(r);
  }
  // Terrassenmöbel (Annahme)
  const T = CFG.terrace, tu = Math.min(T.u1 - 1.0, Math.max(T.u0 + 1.0, T.u0 + 2.4)), tv = Math.max(T.v0 + 0.9, Math.min(T.v1 - 0.9, bv0 - 0.9));
  g.add(box(tu - 0.45, tu + 0.45, tv - 0.45, tv + 0.45, 0.72, 0.76, MAT.balcony));
  g.add(box(tu - 0.04, tu + 0.04, tv - 0.04, tv + 0.04, 0, 0.72, MAT.frame));
  for (const [du, dv] of [[-0.8, 0], [0.8, 0], [0, -0.8], [0, 0.8]]) {
    g.add(box(tu + du - 0.22, tu + du + 0.22, tv + dv - 0.22, tv + dv + 0.22, 0.42, 0.47, MAT.frame));
    const bu = du ? Math.sign(du) * 0.2 : 0, bv = dv ? Math.sign(dv) * 0.2 : 0;
    if (du) g.add(box(tu + du + bu - 0.03, tu + du + bu + 0.03, tv - 0.22, tv + 0.22, 0.47, 0.9, MAT.frame));
    else g.add(box(tu - 0.22, tu + 0.22, tv + dv + bv - 0.03, tv + dv + bv + 0.03, 0.47, 0.9, MAT.frame));
  }
  const lt = label('Nachbarterrasse', { size: 0.4, bg: 'rgba(178,63,44,0.92)' }); lt.position.copy(W(tu, 2.1, tv)); g.add(lt);
  // Schuppen am Grenzversatz
  g.add(box(1.85, 4.95, 8.05, wv - 0.02, 0, 2.35, MAT.shed));
  const sr = box(1.7, 5.1, 7.85, wv, 2.35, 2.47, MAT.shedRoof); g.add(sr);
  const lab = label('Nachbar', { size: 0.75 }); lab.position.copy(W(8, ridge + 1.0, 13)); g.add(lab);
  const lb = label('Nachbarbalkon', { size: 0.42, bg: 'rgba(178,63,44,0.92)' }); lb.position.copy(W((B.u0 + B.u1) / 2, og + 2.9, bv0 + 0.3)); g.add(lb);
  houseNb = g; statics.add(g);
}
function fenceAlong(a, b, h, mat, panel = 1.8, offset = 0.15) {
  const g = new THREE.Group();
  const du = b[0] - a[0], dv = b[1] - a[1], L = Math.hypot(du, dv), n = Math.max(1, Math.round(L / panel));
  const nu = -dv / L, nv = du / L; // Normale Richtung Nachbar (+u)
  const ang = Math.atan2(dv, du); // Drehung um y (Welt-z = -v)
  for (let i = 0; i < n; i++) {
    const t0 = i / n, t1 = (i + 1) / n, tm = (t0 + t1) / 2;
    const pu = a[0] + du * tm + nu * offset, pv = a[1] + dv * tm + nv * offset;
    const m = new THREE.Mesh(new THREE.BoxGeometry(L / n - 0.06, h, 0.035), mat);
    m.position.copy(W(pu, h / 2, pv)); m.rotation.y = ang; m.castShadow = true; m.receiveShadow = true; g.add(m);
    const qu = a[0] + du * t0 + nu * offset, qv = a[1] + dv * t0 + nv * offset;
    const p = new THREE.Mesh(new THREE.BoxGeometry(0.08, h + 0.08, 0.08), MAT.post); p.position.copy(W(qu, (h + 0.08) / 2, qv)); p.castShadow = true; g.add(p);
  }
  return g;
}
function lerpB(v) { return [boundaryUAt(v), v]; }
// ---------- Bachseite: Terrasse, Balkon, Kalksteinmauer, Zäune (nach Fotos vom 11.11.) ----------
const siteGrp = new THREE.Group(); root.add(siteGrp);
// Geländer der Terrasse: verzinkte Pfosten außen am Betonbalken, zwei Lärchenriegel, wahlweise senkrechte Latten
function railT(a, b, out, base, H, postAt, slats) {
  const g = new THREE.Group(), du = b[0] - a[0], dv = b[1] - a[1], L = Math.hypot(du, dv), ang = Math.atan2(dv, du);
  const at = (t, off) => [a[0] + du * t / L + out[0] * off, a[1] + dv * t / L + out[1] * off];
  for (const hc of [base + 0.26, base + H - 0.045]) {
    const m = new THREE.Mesh(new THREE.BoxGeometry(L, 0.09, 0.045), MAT.larch), [pu, pv] = at(L / 2, 0.085);
    m.position.copy(W(pu, hc, pv)); m.rotation.y = ang; m.castShadow = true; g.add(m);
  }
  for (const t of postAt) {
    const [pu, pv] = at(t, 0.03), po = new THREE.Mesh(new THREE.BoxGeometry(0.06, H + 0.2, 0.05), MAT.galv);
    po.position.copy(W(pu, base - 0.22 + (H + 0.2) / 2, pv)); po.rotation.y = ang; po.castShadow = true; g.add(po);
    const [qu, qv] = at(t, 0.006), pl = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.13, 0.012), MAT.galv);
    pl.position.copy(W(qu, base - 0.14, qv)); pl.rotation.y = ang; g.add(pl);
  }
  if (slats) {
    const n = Math.max(1, Math.round(L / 0.095)), im = new THREE.InstancedMesh(new THREE.BoxGeometry(0.045, H + 0.17, 0.028), MAT.larch, n), M = new THREE.Matrix4();
    for (let i = 0; i < n; i++) { const [pu, pv] = at((i + 0.5) * L / n, 0.122); M.makeRotationY(ang); M.setPosition(W(pu, base - 0.11 + (H + 0.17) / 2, pv)); im.setMatrixAt(i, M); }
    im.castShadow = true; g.add(im);
  }
  return g;
}
function buildTerrasse(g) {
  const T = CFG.terrasse, ub = T.over, vT = -T.depth, top = T.top, wallTop = top - T.curbH, floor = top - T.fill, c = T.curb;
  let hBot = 0; for (let u = T.uA; u <= ub; u += 0.5) hBot = Math.min(hBot, groundNat(u, vT - 0.3));
  hBot -= 0.8; const vB = -Math.min(T.board, T.depth - 0.5);
  // Natursteinmauer (steht 5 cm vor dem Betonbalken), Kiesfläche, Betonbalken, Holzbohle am Südost-Ende
  g.add(texBox(T.uA - 0.05, ub + 0.05, vT - 0.05, 0, hBot, wallTop, MAT.stone));
  g.add(box(T.uA, ub, vT, 0, wallTop, floor, MAT.gravel, false));
  g.add(box(T.uA, ub, vT, vT + c, wallTop, top, MAT.concrete));
  g.add(box(ub - c, ub, vT + c, vB, wallTop, top, MAT.concrete));
  g.add(box(T.uA, T.uA + c, vT + c, 0, wallTop, top, MAT.concrete));
  g.add(box(ub - 0.05, ub, vB, 0, wallTop + 0.03, top - 0.03, MAT.larchDark));
  const posts = (L, sp = 1.35) => { const n = Math.max(1, Math.round((L - 0.5) / sp)), a = []; for (let i = 0; i <= n; i++) a.push(0.25 + (L - 0.5) * i / n); return a; };
  g.add(railT([T.uA - 0.11, vT], [ub + 0.11, vT], [0, -1], top, T.rail, posts(ub - T.uA + 0.22), true));   // Bachseite, mit Latten
  const ls = Math.min(T.sideRail, T.depth - 0.2);
  g.add(railT([ub, vT - 0.11], [ub, vT + ls], [1, 0], top, T.rail, [0.59, Math.min(1.69, ls - 0.1)], false)); // Südost: Latten fehlen noch
  g.add(railT([T.uA, vT - 0.11], [T.uA, -0.05], [-1, 0], top, T.rail, posts(T.depth), true));               // Nordwest-Ende (Annahme)
  const lb = label('Terrasse', { size: 0.4, bg: 'rgba(156,90,34,0.92)' }); lb.position.copy(W((T.uA + ub) / 2, top + T.rail + 0.45, vT - 0.2)); g.add(lb);
}
// Jurakalk-Mauer entlang der Vorderkante: Lagen grober Blöcke, jede tiefere Lage steht etwas vor (Anzug). Die Lagenhöhe
// ergibt sich aus der größten sichtbaren Höhe und der Zahl der Lagen; am Fuß reichen die Blöcke 15 cm in den Boden.
function footAt(w, u) { return w.foot != null ? w.foot : groundH(u, wallV(w, u) - 0.12); }
function buildWall(g, w, R) {
  const P = w.pts, S = (a, b) => Math.hypot(b[0] - a[0], b[1] - a[1]);
  if (w.beton) { // alte Betonmauer: glatte Scheibe, Krone folgt dem Aufmaß
    for (let i = 1; i < P.length; i++) {
      const a = P[i - 1], b = P[i], L = S(a, b), n = Math.max(1, Math.ceil(L / 0.3)), tu = (b[0] - a[0]) / L, tv = (b[1] - a[1]) / L;
      for (let k = 0; k < n; k++) {
        const f0 = k / n, f1 = (k + 1) / n, fm = (f0 + f1) / 2, u = a[0] + (b[0] - a[0]) * fm, v = a[1] + (b[1] - a[1]) * fm, top = a[2] + (b[2] - a[2]) * fm;
        const m = new THREE.Mesh(new THREE.BoxGeometry(L / n + 0.005, top - footAt(w, u) + 0.3, w.d), MAT.concrete);
        m.position.copy(W(u - tv * w.d / 2, (top + footAt(w, u) - 0.3) / 2, v + tu * w.d / 2)); m.rotation.y = Math.atan2(tv, tu); m.castShadow = m.receiveShadow = true; g.add(m);
      }
    }
    return;
  }
  let hMax = 0;
  for (let i = 1; i < P.length; i++) for (let k = 0; k <= 10; k++) { const u = P[i - 1][0] + (P[i][0] - P[i - 1][0]) * k / 10; hMax = Math.max(hMax, wallT(w, u) - footAt(w, u)); }
  const ch = Math.max(0.18, hMax / Math.max(1, w.n));
  for (let i = 1; i < P.length; i++) {
    const a = P[i - 1], b = P[i], L = S(a, b), tu = (b[0] - a[0]) / L, tv = (b[1] - a[1]) / L, nu = -tv, nv = tu; // n zeigt zur Bergseite
    for (let k = 0; k < w.n + 2; k++) {
      for (let s0 = k % 2 ? -0.35 * R() : 0; s0 < L - 0.02;) {
        let len = 0.6 + R() * 0.45; if (L - (s0 + len) < 0.35) len = L - s0;
        const sa = Math.max(0, s0), sb = Math.min(L, s0 + len), sm = (sa + sb) / 2; s0 += len;
        if (sb - sa < 0.12) continue;
        const um = a[0] + tu * sm, vm = a[1] + tv * sm, tm = wallT(w, um);
        const fMin = Math.min(footAt(w, a[0] + tu * sa), footAt(w, um), footAt(w, a[0] + tu * sb));
        const z1 = tm - k * ch - (k ? 0.012 : 0), z0r = tm - (k + 1) * ch;
        if (z1 < fMin - 0.02) continue;                                   // ganz im Boden
        const z0 = z0r <= fMin + 0.01 ? Math.min(z0r, fMin - 0.15) : z0r;  // unterste Lage: in den Boden einbinden
        const dep = w.d * (0.85 + 0.3 * R()), fwd = k * 0.035 + R() * 0.02;
        const m = new THREE.Mesh(new THREE.BoxGeometry(sb - sa - 0.02, z1 - z0, dep), MAT.kalk[Math.floor(R() * 3)]);
        m.position.copy(W(um + nu * (dep / 2 - fwd), (z0 + z1) / 2, vm + nv * (dep / 2 - fwd))); m.rotation.y = Math.atan2(tv, tu);
        m.castShadow = m.receiveShadow = true; g.add(m);
      }
    }
  }
}
function buildJura(g) {
  const T = CFG.terrasse, Wj = juraWalls(), R = rng(31), uK = kalkU0(), kv = kalkV();
  for (const w of [Wj.m1, Wj.m2, Wj.m3, Wj.m4, Wj.beton]) {
    buildWall(g, w, R);
    const P = w.pts, um = w.id === 4 ? P[0][0] + 0.35 * (P[P.length - 1][0] - P[0][0]) : (P[0][0] + P[P.length - 1][0]) / 2;
    const lb = label(w.name, { size: 0.24, bg: w.beton ? 'rgba(96,96,92,0.9)' : 'rgba(132,104,52,0.92)', depthTest: false });
    lb.position.copy(W(um, wallT(w, um) + 0.3, wallV(w, um) + 0.15)); g.add(lb);
  }
  // Steinhaufen am Nordwest-Ende von Mauer 4 (Foto)
  const e = Wj.m4.pts[0], RS = rng(7);
  for (let i = 0; i < 11; i++) {
    const u = e[0] - 0.2 - RS() * 0.9, v = e[1] - 0.15 - RS() * 0.8, r = 0.18 + RS() * 0.22, m = new THREE.Mesh(ICO, MAT.kalk[i % 3]);
    m.scale.set(r * (1 + RS() * 0.5), r * 0.75, r); m.rotation.set(RS() * 3, RS() * 3, RS() * 3); m.position.copy(W(u, groundH(u, v) + r * 0.35 + (i > 6 ? r * 0.8 : 0), v));
    m.castShadow = m.receiveShadow = true; g.add(m);
  }
  if (CFG.stair.on) return; // mit der geplanten Treppe entfallen die alten Betonkanten und die Paletten
  // alte Betonkanten als Stufen zwischen Terrassenmauer und Kalksteinmauer
  for (let v = -T.depth + 0.25; v < Math.min(-0.5, kv + 1.0); v += 0.42) { const z = groundH((T.over + uK) / 2, v); g.add(box(T.over + 0.1, uK - 0.05, v - 0.03, v + 0.03, z - 0.14, z + 0.07, MAT.stepC)); }
  // Paletten mit Truhe oben an der Lücke (stehen dort im Foto)
  const pu = T.over + 0.15, va = kv + 0.7, za = groundH(pu + 0.6, va + 0.3) - 0.02, vb = va + 0.85, zb = groundH(pu + 0.6, vb + 0.3) - 0.02;
  for (let i = 0; i < 2; i++) g.add(box(pu, pu + 1.2, va, va + 0.8, za + i * 0.15, za + i * 0.15 + 0.14, MAT.pallet));
  g.add(box(pu + 0.1, pu + 1.1, va + 0.12, va + 0.68, za + 0.29, za + 0.79, MAT.chest));
  g.add(box(pu, pu + 1.2, vb, vb + 0.8, zb, zb + 0.14, MAT.pallet));
}
function buildFences(g) {
  // Sichtschutzelemente des Nachbarn (alt grau, zwei neue helle mit grünen Pfosten), Gartentür, alter Staketenzaun bis zur Böschung
  const F = CFG.zaunNb, v1 = Math.min(7.0, Math.max(F.newV1, F.newV0 + 0.9));
  const seg = (va, vb, h, mat, panel) => {
    const n = Math.max(1, Math.round((va - vb) / panel));
    for (let i = 0; i < n; i++) {
      const a = va - (va - vb) * i / n, b = va - (va - vb) * (i + 1) / n, f = fenceAlong(lerpB(a), lerpB(b), h, mat, panel + 2);
      f.position.y = groundH(boundaryUAt((a + b) / 2) + 0.15, (a + b) / 2); g.add(f);
    }
  };
  seg(CFG.boundary[2][1], v1, 1.8, MAT.fence, 1.8);
  seg(v1, F.newV0, 1.8, MAT.fenceNew, 1.8);
  g.add(fenceAlong(lerpB(5.9), lerpB(5.0), 1.75, MAT.gate, 1.0, 0.1));
  const pts = []; // alter Staketenzaun: Verlauf aus dem Aufmaß, steht 0,2–0,3 m innerhalb der Grenze auf unserem Grund
  for (const [a, b] of SURVEY.zaun) { const L = Math.hypot(b[0] - a[0], b[1] - a[1]), n = Math.max(1, Math.round(L / 0.09)); for (let i = 0; i < n; i++) { const u = a[0] + (b[0] - a[0]) * i / n, v = a[1] + (b[1] - a[1]) * i / n; pts.push([u, v, groundH(u, v)]); } }
  const pk = new THREE.InstancedMesh(new THREE.BoxGeometry(0.02, 1.0, 0.045), MAT.fence, pts.length), rl = new THREE.InstancedMesh(new THREE.BoxGeometry(0.03, 0.05, 0.1), MAT.fence, pts.length * 2), M = new THREE.Matrix4();
  pts.forEach(([u, v, z], i) => {
    M.makeTranslation(u, z + 0.52, -v); pk.setMatrixAt(i, M);
    M.makeTranslation(u - 0.025, z + 0.3, -v); rl.setMatrixAt(i * 2, M); M.makeTranslation(u - 0.025, z + 0.78, -v); rl.setMatrixAt(i * 2 + 1, M);
  });
  pk.castShadow = true; g.add(pk, rl);
}
function buildPavilionNb(g) {
  // Gartenhaus des Nachbarn Richtung Bach: nur Kulisse, Lage und Größe aus einem Foto geschätzt
  const u0 = 8.0, u1 = 11.4, v0 = -5.8, v1 = -1.0, hp = -0.25, zmin = Math.min(groundH(u0, v0 - 0.3), groundH(u1, v0 - 0.3)) - 0.4;
  g.add(box(u0 - 0.3, u1 + 0.3, v0 - 0.3, v1 + 0.3, zmin, hp, MAT.deck));
  g.add(box(u0 + 0.03, u1 - 0.03, v0 + 0.03, v1 - 0.03, hp, hp + 0.8, MAT.fenceNew));
  g.add(box(u0 + 0.03, u1 - 0.03, v0 + 0.03, v1 - 0.03, hp + 0.8, hp + 2.25, MAT.glassNb, false));
  const um = (u0 + u1) / 2, vm = (v0 + v1) / 2;
  for (const [a, b] of [[u0, v0], [u1, v0], [u0, v1], [u1, v1], [um, v0], [um, v1], [u0, vm], [u1, vm]]) g.add(box(a - 0.06, a + 0.06, b - 0.06, b + 0.06, hp, hp + 2.3, MAT.post));
  g.add(box(u0 - 0.5, u1 + 0.5, v0 - 0.5, v1 + 0.5, hp + 2.3, hp + 2.42, MAT.roofNb));
}
// Körper entlang der Laufachse zwischen den Bogenlängen sA und sB (im Bogen keilförmig), Breite 2·hw, Höhe zBot…zTop
function prismAlong(P, sA, sB, zTop, zBot, mat, hw) {
  const n = Math.max(1, Math.ceil((sB - sA) / 0.12)), pos = [], idx = [];
  for (let j = 0; j <= n; j++) {
    const q = stairAt(P, sA + (sB - sA) * j / n), lu = q.u - q.tv * hw, lv = q.v + q.tu * hw, ru = q.u + q.tv * hw, rv = q.v - q.tu * hw;
    pos.push(lu, zTop, -lv, ru, zTop, -rv, lu, zBot, -lv, ru, zBot, -rv);
  }
  for (let j = 0; j < n; j++) { const a = j * 4, b = a + 4; idx.push(a, a + 1, b + 1, a, b + 1, b, a, b, b + 2, a, b + 2, a + 2, a + 1, a + 3, b + 3, a + 1, b + 3, b + 1); }
  const e = n * 4; idx.push(0, 2, 3, 0, 3, 1, e, e + 1, e + 3, e, e + 3, e + 2);
  let geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); geo.setIndex(idx);
  geo = geo.toNonIndexed(); geo.computeVertexNormals();
  const m = new THREE.Mesh(geo, mat); m.castShadow = true; m.receiveShadow = true; return m;
}
// Platte mit geneigter Oberseite zAt(v), Dicke th
function slopeSlab(u0, u1, v0, v1, zAt, th, mat) {
  const geo = new THREE.BoxGeometry(u1 - u0, 1, v1 - v0), p = geo.attributes.position, vc = (v0 + v1) / 2;
  for (let i = 0; i < p.count; i++) { const z = zAt(vc - p.getZ(i)); p.setY(i, p.getY(i) > 0 ? z : z - th); }
  geo.computeVertexNormals();
  const m = new THREE.Mesh(geo, mat); m.position.set((u0 + u1) / 2, 0, -vc); m.castShadow = true; m.receiveShadow = true; return m;
}
// Geplante Treppe: Terrassenbelag und Podest mit 2 % Gefälle, Stufen aus Leistensteinen (Stirn) und Terrassenplatten
// (Auftritt, 3 cm Überstand), Podeste im Lauf ebenso mit Platten; darunter Unterbau bis zum Boden
function buildStair(g) {
  if (!CFG.stair.on) return;
  const S = CFG.stair, T = CFG.terrasse, P = stairPlan(), uE = kalkU0(), hw = S.w / 2, c = T.curb, pd = podDepth(), zP = (v) => P.top + T.fall * (v - P.vTop);
  g.add(slopeSlab(T.uA + c, T.over - c, -T.depth + c, 0, terrLevel, 0.06, MAT.paving));                  // Terrassenbelag (geplant)
  g.add(slopeSlab(T.over - c, T.over, P.vTop, 0, terrLevel, 0.06, MAT.paving));                           // über dem Balkenende am Zugang
  g.add(slopeSlab(T.over, uE, P.vTop, 0, zP, Math.max(0.16, zP(0) - Math.min(0, groundNat(P.uc, P.vTop + 0.3)) + 0.1), MAT.blockstep)); // Podest
  if (terrLevel(-pd) - P.top > 0.02) g.add(box(T.over - 0.08, T.over, P.vTop, 0, P.top - 0.1, terrLevel(-pd) - 0.04, MAT.stairKerb)); // Stufe Terrasse → Podest
  g.add(prismAlong(P, -0.08, 0, P.top - 0.04, P.top - P.s - 0.12, MAT.stairKerb, hw));                  // Stirn unter der Podestkante
  for (const st of P.steps) {
    let gm = Infinity;
    for (let k = 0; k <= 4; k++) { const q = stairAt(P, st.s0 + (st.s1 - st.s0) * k / 4); gm = Math.min(gm, groundH(q.u, q.v), groundNat(q.u, q.v)); }
    g.add(prismAlong(P, st.s0, st.s1 + 0.03, st.z, st.z - 0.04, st.land ? MAT.stairLand : MAT.stairBlock, hw));     // Platte
    g.add(prismAlong(P, st.s1 - 0.08, st.s1, st.z - 0.04, st.z - P.s - 0.12, MAT.stairKerb, hw));                    // Leistenstein
    g.add(prismAlong(P, st.s0, st.s1 - 0.08, st.z - 0.04, Math.min(st.z - 0.1, gm - 0.05), MAT.stairBase, hw - 0.01)); // Unterbau
  }
  const lb = label('Treppe (geplant)', { size: 0.36, bg: 'rgba(60,66,70,0.92)' }); lb.position.copy(W(P.uc, P.top + 0.75, P.vTop - 0.5)); g.add(lb);
}
// Bestehender Weg laut Aufmaß 2024 (alte Treppe in der Lücke, schräg hinunter zum Grillplatz). Seine Höhen gelten weiter;
// der Hang daneben ist seither mit Jurakalk-Blöcken terrassiert und im Modell noch auf dem Stand des Aufmaßes.
// Die geplante Treppe folgt diesem Weg.
const OLD_PATH = [[1.2, -1.4], [1.2, -3.08], [1.2, -4.55], [-1.9, -6.6], [-4.35, -6.7], [-7.3, -7.25], [-1.7, -8.7]];
function buildOldPath(g) {
  if (!CFG.stair.showOld) return;
  const mat = new THREE.LineBasicMaterial({ color: 0xd2601a });
  for (const pl of SURVEY.treppe) for (let i = 1; i < pl.length; i++) {
    const a = pl[i - 1], b = pl[i]; if (Math.max(a[1], b[1]) > 0.3) continue; // nur der Teil am Hang
    const n = Math.max(1, Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) / 0.2)), pts = [];
    for (let k = 0; k <= n; k++) { const u = a[0] + (b[0] - a[0]) * k / n, v = a[1] + (b[1] - a[1]) * k / n; pts.push(W(u, Math.max(groundH(u, v), groundNat(u, v)) + 0.07, v)); }
    g.add(new THREE.Line(new THREE.BufferGeometry().setFromPoints(pts), mat));
  }
  for (const [u, v] of OLD_PATH) { const lb = label(fmt(surveyH(u, v), 2), { size: 0.24, bg: 'rgba(178,82,20,0.92)', depthTest: false }); lb.position.copy(W(u, groundNat(u, v) + 0.45, v)); g.add(lb); }
}
// ---------- Sauna auf der Ebene am Bach (Bauweise aus dem Modell „Sauna – 3D-Planung“) ----------
// Gebaut in den lokalen Achsen der Sauna (x Breite ab Bachseite, y Höhe ab OK Fußboden, z Länge ab Türwand), dann
// gedreht und auf die Ebene am Bach gesetzt. Die Wände entstehen wie im Sauna-Modell aus einzelnen Blockbohlen.
const SMAT = {
  plA: lam(0xc49a64), plB: lam(0xb2864f), frame: lam(0x7d5f3f), conc: lam(0xa8a49c), beam: lam(0x9a7448), board: lam(0xd9bc8c),
  bench: lam(0xe6c99a), bench2: lam(0xd2b080), door: lam(0x6b4a2e), oven: lam(0x2e2f31), stone: lam(0x7a7671),
  glass: lam(0x7fb8e0, { transparent: true, opacity: 0.4, depthWrite: false }), sglass: lam(0xa4794a, { transparent: true, opacity: 0.5, depthWrite: false }),
  shingle: lam(0x6e3b2c), epdm: lam(0x2f3332), step: lam(0xb7b4ac),
};
function buildSauna(g) {
  const S = CFG.sauna; if (!S.on) return;
  const F = saunaFrame(), SP = SAUNA_P, P = Object.assign({}, SP, S), { B, T, w, Hc, dv } = P, e = SP.e, sat = P.dach === 'sattel';
  const ta = Math.tan(P.dn * Math.PI / 180), H = sat ? (x => P.Ht + ta * (B / 2 - Math.abs(x - B / 2))) : (x => P.Hl + (P.Hr - P.Hl) * x / B);
  // Lage: lokale Achsen → Gartenkoordinaten (Welt x = u, z = −v)
  const holder = new THREE.Group(), ex = new THREE.Vector3(F.n[0], 0, -F.n[1]), ez = new THREE.Vector3(F.d[0], 0, -F.d[1]);
  holder.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(ex, new THREE.Vector3(0, 1, 0), ez)); holder.position.copy(W(F.O[0], F.zF, F.O[1])); g.add(holder);
  const grp = new THREE.Group(); grp.scale.x = -1; grp.position.x = B; holder.add(grp); // wie im Sauna-Modell: links/rechts von der Tür aus
  const bx = (sw, sh, sd, m, x, y, z, par = grp) => { const o = new THREE.Mesh(new THREE.BoxGeometry(sw, sh, sd), m); o.position.set(x, y, z); o.castShadow = o.receiveShadow = true; par.add(o); return o; };
  const extr = (pts, depth) => { const sh = new THREE.Shape(); sh.moveTo(pts[0][0], pts[0][1]); for (let i = 1; i < pts.length; i++) sh.lineTo(pts[i][0], pts[i][1]); sh.closePath(); return new THREE.ExtrudeGeometry(sh, { depth, bevelEnabled: false }); };
  const area = (p) => { let a = 0; for (let i = 0; i < p.length; i++) { const q = p[i], r = p[(i + 1) % p.length]; a += q[0] * r[1] - r[0] * q[1]; } return Math.abs(a / 2); };
  const clip = (pts, top) => { const out = []; for (let i = 0; i < pts.length; i++) { const a = pts[i], b = pts[(i + 1) % pts.length], da = a[1] - top(a[0]), db = b[1] - top(b[0]); if (da <= 1e-9) out.push(a); if ((da <= 1e-9) !== (db <= 1e-9)) { const t = da / (da - db); out.push([a[0] + t * (b[0] - a[0]), a[1] + t * (b[1] - a[1])]); } } return out; };
  const placeT = (o, axis, fixed, start) => { if (axis === 'x') o.position.set(start, 0, fixed); else { o.rotation.y = -Math.PI / 2; o.position.set(fixed + w, 0, start); } };
  const opening = (og, o) => {
    const fr = 0.045, dd = w + 0.02, zc = w / 2, Wd = o.b - o.a, Ho = o.y1 - o.y0, cx = (o.a + o.b) / 2, cy = (o.y0 + o.y1) / 2, isD = o.k !== 'glass';
    bx(Wd, fr, dd, SMAT.frame, cx, o.y1 - fr / 2, zc, og); if (!isD) bx(Wd, fr, dd, SMAT.frame, cx, o.y0 + fr / 2, zc, og);
    bx(fr, Ho, dd, SMAT.frame, o.a + fr / 2, cy, zc, og); bx(fr, Ho, dd, SMAT.frame, o.b - fr / 2, cy, zc, og);
    const lm = o.k === 'door' ? SMAT.door : o.k === 'sdoor' ? SMAT.sglass : SMAT.glass, lw = Wd - 2 * fr, lh = Ho - fr * (isD ? 1 : 2);
    if (isD && S.open) { // Türblatt offen: Band an der Seite b, öffnet nach außen (Außentür ins Freie, Saunatür in den Vorraum)
      const pv = new THREE.Group(); pv.position.set(o.b - fr, 0, 0); pv.rotation.y = -1.75; og.add(pv); bx(lw, lh, 0.04, lm, -lw / 2, o.y0 + lh / 2, -0.02, pv);
      if (o.k === 'door') bx(0.03, 0.03, 0.14, SMAT.frame, -lw + 0.08, o.y0 + 1.05, -0.09, pv); // Griff
    } else bx(lw, lh, 0.03, lm, cx, isD ? (o.y0 + o.y1 - fr) / 2 : cy, zc, og);
  };
  const blockWall = (axis, fixed, start, len, h0, h1, ops) => {
    const wg = new THREE.Group(); placeT(wg, axis, fixed, start); grp.add(wg);
    const fn = typeof h0 === 'function', top = fn ? (u => h0(start + u)) : (u => h0 + (h1 - h0) * u / len);
    const kinks = fn && sat ? [B / 2 - start].filter(k => k > 0 && k < len) : [], mx = Math.max(top(0), top(len), ...kinks.map(top));
    const o2 = ops.map(o => ({ ...o, a: Math.max(0, o.a - start), b: Math.min(len, o.b - start) })), hb = P.hb, nL = Math.ceil(mx / hb - 1e-6);
    for (let c = 0; c < nL; c++) {
      const cy0 = c * hb, cy1 = cy0 + hb, ov = o2.filter(o => o.y0 < cy1 && o.y1 > cy0), br = new Set([0, len, ...kinks]); ov.forEach(o => { br.add(o.a); br.add(o.b); });
      const xs = [...br].sort((a, b) => a - b), rects = [];
      for (let i = 0; i < xs.length - 1; i++) {
        const u0 = xs[i], u1 = xs[i + 1]; if (u1 - u0 < 1e-4) continue; const mid = (u0 + u1) / 2, o = ov.find(o => mid > o.a && mid < o.b);
        if (!o) rects.push([u0, u1, cy0, cy1]); else { if (o.y0 > cy0 + 0.01) rects.push([u0, u1, cy0, Math.min(o.y0, cy1)]); if (o.y1 < cy1 - 0.01) rects.push([u0, u1, Math.max(o.y1, cy0), cy1]); }
      }
      const mg = []; rects.forEach(r => { const m = mg.find(m => Math.abs(m[1] - r[0]) < 1e-6 && m[2] === r[2] && m[3] === r[3]); if (m) m[1] = r[1]; else mg.push(r.slice()); });
      mg.forEach(r => { const cut = [r[0], ...kinks.filter(k => k > r[0] + 1e-6 && k < r[1] - 1e-6), r[1]];
        for (let j = 0; j < cut.length - 1; j++) { const pts = clip([[cut[j], r[2]], [cut[j + 1], r[2]], [cut[j + 1], r[3]], [cut[j], r[3]]], top); if (pts.length < 3 || area(pts) < 3e-4) continue;
          const m = new THREE.Mesh(extr(pts, w), c % 2 ? SMAT.plB : SMAT.plA); m.castShadow = m.receiveShadow = true; wg.add(m); } });
    }
    o2.forEach(o => { const og = new THREE.Group(); placeT(og, axis, fixed, start); grp.add(og); opening(og, o); });
  };
  // Öffnungen (Koordinaten wie im Sauna-Modell, vor der Spiegelung)
  const zS0 = P.vr ? w + dv + w : w, sd = T - w - zS0, sx0 = B - w - 0.8, sx1 = B - w - 0.1, front = [], back = [], right = [], div = [];
  if (P.vr) { front.push({ a: B / 2 - 0.45, b: B / 2 + 0.45, y0: 0, y1: 2.0, k: 'door' }); div.push({ a: sx0, b: sx1, y0: 0, y1: 1.9, k: 'sdoor' }); }
  else front.push({ a: sx0, b: sx1, y0: 0, y1: 1.9, k: 'sdoor' });
  let winZ0;
  if (P.win === 'eck') { back.push({ a: B - w - P.fw, b: B, y0: 0, y1: Hc, k: 'glass' }); right.push({ a: T - w - P.fw, b: T, y0: 0, y1: Hc, k: 'glass' }); winZ0 = T - w - P.fw; }
  else if (P.win === 'mitte') { const zc = zS0 + sd / 2; right.push({ a: zc - P.fw / 2, b: zc + P.fw / 2, y0: P.wy, y1: Math.min(Hc - 0.05, P.wy + P.fh), k: 'glass' }); winZ0 = zc - P.fw / 2; }
  else { right.push({ a: T - w - 0.1 - P.fw, b: T - w - 0.1, y0: 0, y1: Hc, k: 'glass' }); winZ0 = T - w - 0.1 - P.fw; }
  if (P.vr && P.vrwin) right.push({ a: w + dv / 2 - P.vw / 2, b: w + dv / 2 + P.vw / 2, y0: 1.4, y1: 1.4 + P.vw, k: 'glass' });
  const eck = P.win === 'eck';
  // Unterbau: Streifenfundament bis unter das tiefste Gelände, Lagerhölzer, Dielen
  const fd = Math.min(-0.53, F.gMin - F.zF - 0.3), fh = -0.13 - fd, fy = (fd - 0.13) / 2;
  bx(B + 0.3, fh, 0.3, SMAT.conc, B / 2, fy, w / 2); bx(B + 0.3, fh, 0.3, SMAT.conc, B / 2, fy, T - w / 2);
  bx(0.3, fh, T - 0.3, SMAT.conc, w / 2, fy, T / 2); bx(0.3, fh, T - 0.3, SMAT.conc, B - w / 2, fy, T / 2);
  if (P.vr) bx(B - 0.3, fh, 0.3, SMAT.conc, B / 2, fy, w + dv + w / 2);
  const nl = Math.floor(T / 0.5) + 1; for (let i = 0; i < nl; i++) bx(B, 0.10, 0.07, SMAT.beam, B / 2, -0.08, 0.04 + (T - 0.08) * i / (nl - 1));
  bx(B, 0.028, T, SMAT.board, B / 2, -0.014, T / 2);
  // Wände
  blockWall('x', 0, -e, B + 2 * e, H, null, front);
  blockWall('x', T - w, -e, eck ? B + e : B + 2 * e, H, null, back);
  blockWall('z', 0, -e, T + 2 * e, H(w / 2), H(w / 2), []);
  blockWall('z', B - w, -e, eck ? T + e : T + 2 * e, H(B - w / 2), H(B - w / 2), right);
  if (P.vr) blockWall('x', w + dv, -e, B + 2 * e, H, null, div);
  if (eck) bx(w, Hc, w, SMAT.beam, B - w / 2, Hc / 2, T - w / 2);
  // Bänke an der Mauerseite, Ofen an der Bachseite
  const up = Hc - 1.05, lo = up - 0.45, bl = sd - 0.02, bz = zS0 + sd / 2;
  bx(0.6, 0.05, bl, SMAT.bench, w + 0.3, up - 0.025, bz); bx(0.03, 0.40, bl, SMAT.bench2, w + 0.585, up - 0.25, bz);
  bx(0.45, 0.05, bl, SMAT.bench, w + 0.825, lo - 0.025, bz); bx(0.03, lo - 0.05, bl, SMAT.bench2, w + 1.035, (lo - 0.05) / 2, bz);
  if (P.vr) { const L = Math.max(0.3, dv - 0.2); bx(0.4, 0.05, L, SMAT.bench, w + 0.2, 0.45, w + dv / 2); bx(0.03, 0.43, L, SMAT.bench2, w + 0.385, 0.215, w + dv / 2); }
  const ox = B - w - 0.06 - 0.165; let oz = P.ofen === 'tuer' ? zS0 + 0.45 : P.ofen === 'hinten' ? T - w - 0.06 - 0.2 : winZ0 - 0.35; oz = Math.max(zS0 + 0.25, Math.min(T - w - 0.25, oz));
  bx(0.33, 0.70, 0.40, SMAT.oven, ox, 0.50, oz); bx(0.30, 0.12, 0.36, SMAT.stone, ox, 0.91, oz); bx(0.03, 0.90, 0.62, SMAT.bench2, ox - 0.245, 0.45, oz);
  // Saunadecke und Dach
  if (S.roof) {
    bx(B - 2 * w, 0.12, sd, SMAT.board, B / 2, Hc + 0.06, zS0 + sd / 2);
    const ph = 0.16;
    if (!sat) {
      const ang = Math.atan2(P.Hl - P.Hr, B), Lz = T + 2 * e + 0.3, Lx = (B + 2 * e + 0.3) / Math.cos(ang), np = Math.max(3, Math.ceil((B - w) / 0.8) + 1);
      for (let i = 0; i < np; i++) { const x = w / 2 + (B - w) * i / (np - 1); bx(0.10, ph, Lz, SMAT.beam, x, H(x) + ph / 2, T / 2); }
      const rg = new THREE.Group(); rg.position.set(B / 2, H(B / 2) + ph + 0.015, T / 2); rg.rotation.z = -ang; grp.add(rg);
      bx(Lx, 0.024, Lz, SMAT.board, 0, 0, 0, rg); bx(Lx, 0.006, Lz, SMAT.epdm, 0, 0.015, 0, rg);
    } else {
      const a = Math.atan(ta), ca = Math.cos(a), ov = 0.3, zr0 = -e - 0.5, zr1 = T + e + 0.25, Lzs = zr1 - zr0, zc = (zr0 + zr1) / 2, Ls = (B / 2 + e + ov) / ca;
      const half = (sg, o, t) => { const hg = new THREE.Group(); hg.position.set(B / 2, H(B / 2) + o + (t / 2) / ca, zc); hg.rotation.z = sg * a; grp.add(hg); return hg; };
      for (const x of [w / 2, B / 2, B - w / 2]) bx(0.10, ph, Lzs, SMAT.beam, x, H(x) + ph / 2, zc);
      const os = ph + 0.12 / ca, od = os + 0.024 / ca;
      for (const sg of [1, -1]) {
        const g1 = half(sg, ph, 0.12); for (let z = zr0 + 0.03; z <= zr1 - 0.03 + 1e-6; z += (Lzs - 0.06) / Math.max(1, Math.round((Lzs - 0.06) / 0.7))) bx(Ls, 0.12, 0.06, SMAT.beam, -sg * Ls / 2, 0, z - zc, g1);
        const g2 = half(sg, os, 0.024); bx(Ls, 0.024, Lzs, SMAT.board, -sg * Ls / 2, 0, 0, g2); for (const dd of [-1, 1]) bx(Ls, 0.2, 0.025, SMAT.frame, -sg * Ls / 2, -0.07, dd * (Lzs / 2 + 0.013), g2);
        const g3 = half(sg, od, 0.012); bx(Ls + 0.02, 0.012, Lzs + 0.02, SMAT.shingle, -sg * Ls / 2, 0, 0, g3);
      }
      bx(0.18, 0.05, Lzs + 0.02, SMAT.shingle, B / 2, H(B / 2) + od + 0.03, zc);
    }
  }
  // Stufen vor der Tür (Blockstufen, gleich hoch, Auftritt 28 cm), im nicht gespiegelten Rahmen
  // Fußboden über dem Gelände: Stufen von der Tür hinunter. Fußboden in der Grube: Podest vor der Tür, Stufen hinauf zur Ebene.
  const nS = F.nS, sh = nS ? F.rise / nS : 0, goUp = F.rise < 0, z00 = goUp ? -1.0 : 0;
  const step = (z0, yT) => { const pu = F.P(F.doorX, z0 + 0.14), yB = Math.min(groundNat(pu[0], pu[1]) - F.zF, yT) - 0.15; bx(1.0, yT - yB, 0.28, SMAT.step, F.doorX, (yT + yB) / 2, z0 + 0.14, holder); };
  if (goUp) bx(1.0, 0.2, 1.0, SMAT.step, F.doorX, -0.12, -0.5, holder); // Podest vor der Tür
  for (let i = 1; i < nS; i++) step(z00 - 0.28 * i, -i * sh);
  const top = sat ? P.Ht + ta * B / 2 + 0.5 : Math.max(P.Hl, P.Hr) + 0.3, c = F.P(B / 2, T / 2);
  const lb = label('Sauna', { size: 0.36, bg: 'rgba(110,74,44,0.92)' }); lb.position.copy(W(c[0], F.zF + top + 0.4, c[1])); g.add(lb);
}
function buildSite() {
  clearGroup(siteGrp);
  buildTerrasse(siteGrp); buildJura(siteGrp); buildFences(siteGrp); buildPavilionNb(siteGrp); buildStair(siteGrp); buildOldPath(siteGrp); buildSauna(siteGrp);
  const B = CFG.bach, lb = label('Bach', { size: 0.5, bg: 'rgba(52,104,130,0.92)' }); lb.position.copy(W(-3, bachLevel() + 1.3, waterV(-3) - B.width / 2)); siteGrp.add(lb);
  req();
}
function buildContext() {
  // weiteres Nachbarhaus (nur Volumen)
  for (const [a0, a1, b0, b1] of [[22.0, 31.0, 9.5, 19.0]]) {
    statics.add(box(a0, a1, b0, b1, 0, 5.4, MAT.house));
    statics.add(prismU(a0, a1, b0, b1, 5.4, 5.4, 7.6, MAT.house));
    statics.add(roof('u', a0, a1, b0, b1, 5.4, 7.6, 0.9, 0.7, MAT.roofGrey, 0.24));
  }
  // Straße und Bahn außerhalb des Lageplan-Ausschnitts (innerhalb: Bodentextur)
  for (const [a, b] of [[-150, GA.u0], [GA.u1, 150]]) { statics.add(box(a, b, 31.0, 36.0, -0.02, 0.03, MAT.street, false)); statics.add(box(a, b, 37.6, 40.6, -0.02, 0.06, MAT.ballast, false)); }
  for (const rv of [38.4, 39.835]) statics.add(box(-150, 150, rv - 0.035, rv + 0.035, 0.06, 0.2, MAT.rail, false));
  // Berge (Richtung Sueden, mit Dunst)
  const mts = [[-60, -150, 48, 70], [10, -175, 60, 85], [80, -140, 40, 65], [-120, -95, 35, 55], [140, -110, 45, 60]];
  for (const [u, v, h, r] of mts) {
    const m = new THREE.Mesh(new THREE.ConeGeometry(r, h, 7), MAT.mountain); m.position.copy(W(u, h / 2 - 2, v)); statics.add(m);
  }
}
// ---------- Umgebungsbäume ----------
const ctxTrees = new THREE.Group(); root.add(ctxTrees);
const ICO = new THREE.IcosahedronGeometry(1, 0);
function rng(seed) { let s = seed >>> 0; return () => { s = (s + 0x6D2B79F5) >>> 0; let t = s; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
function hashStr(s) { let h = 2166136261; for (const ch of s) { h ^= ch.charCodeAt(0); h = Math.imul(h, 16777619); } return h >>> 0; }
function buildCtxTrees() {
  ctxTrees.clear();
  const R = rng(7), winter = ST.season === 'W';
  const spots = [];
  // Bäume am Gegenufer
  for (let u = -30; u <= 34; u += 4.2) { const uu = u + R() * 2, vv = waterV(uu) - CFG.bach.width - 0.8 - R() * 2.0, hh = 9 + R() * 8; if (uu < -27 || uu > 23) spots.push([uu, vv, hh]); } // vor Haus und Giebelgarten ausgespart (Blick von der Bachseite)
  spots.push([16.5, 20, 13], [-18.0, 21.5, 7], [-18.2, 4.5, 7.5], [27, -2, 10], [-22, -1, 9]); // NW: Baum hinter dem Pavillon, alter Obstbaum am Kiesweg (Fotos)
  for (const [u, v, h] of spots) {
    const g = new THREE.Group(); g.position.copy(W(u, groundH(u, v), v));
    const tr = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.26, h * 0.6, 6), MAT.trunk); tr.position.y = h * 0.3; tr.castShadow = true; g.add(tr);
    const n = winter ? 0 : 14, im = new THREE.InstancedMesh(ICO, lam(0xffffff, { flatShading: true }), Math.max(n, 1)); im.count = n;
    const M = new THREE.Matrix4(), col = new THREE.Color(), rr = h * 0.28;
    for (let i = 0; i < n; i++) {
      const a = R() * 6.28, r = Math.sqrt(R()) * rr, y = h * 0.62 + (R() - 0.3) * h * 0.38;
      const s = rr * (0.45 + R() * 0.3);
      M.compose(new THREE.Vector3(Math.cos(a) * r, y, Math.sin(a) * r), new THREE.Quaternion().setFromEuler(new THREE.Euler(R() * 3, R() * 3, 0)), new THREE.Vector3(s, s * 0.9, s));
      im.setMatrixAt(i, M); col.setHSL(0.24 + R() * 0.06, 0.38, 0.33 + R() * 0.08); im.setColorAt(i, col);
    }
    im.castShadow = true; g.add(im);
    if (winter) for (let i = 0; i < 6; i++) {
      const b = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.08, h * 0.45, 4), MAT.branch);
      const a = i / 6 * 6.28; b.position.set(Math.cos(a) * h * 0.08, h * 0.68, Math.sin(a) * h * 0.08); b.rotation.set(Math.sin(a) * 0.5, 0, -Math.cos(a) * 0.5); g.add(b);
    }
    ctxTrees.add(g);
  }
  req();
}

// ---------- Straßenseite: Bauteile in 3D (Bestand nach Fotos vom 23.11., Zaun NW als Planung) ----------
const vpGrp = new THREE.Group(); root.add(vpGrp);
function boardTexture() { // Lärchenschalung senkrecht, Boden-Deckel-Schalung
  const c = document.createElement('canvas'); c.width = c.height = 128; const x = c.getContext('2d'), R = rng(5);
  for (let i = 0; i < 8; i++) { x.fillStyle = `hsl(${26 + R() * 6}, ${42 + R() * 10}%, ${44 + R() * 8}%)`; x.fillRect(i * 16, 0, 16, 128); }
  for (let i = 0; i < 8; i++) { x.fillStyle = 'rgba(70,40,20,0.35)'; x.fillRect(i * 16 + 13, 0, 3, 128); }
  const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 4; return t;
}
function meshTexture() { // Bauzaun-Gitter, Maschen ca. 10 × 25 cm
  const c = document.createElement('canvas'); c.width = 32; c.height = 64; const x = c.getContext('2d');
  x.clearRect(0, 0, 32, 64); x.fillStyle = '#c3c8ca'; x.fillRect(0, 0, 3, 64); x.fillRect(0, 0, 32, 3);
  const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; return t;
}
Object.assign(MAT, {
  boards: lam(0xffffff, { map: boardTexture() }), door: lam(0x7a4a2a), gutter: lam(0x3a3d40),
  hp: lam(0x9a9ea2), hpDark: lam(0x2a2d30), car: lam(0x1c1e21), carGlass: lam(0x2c3742), tyre: lam(0x151515),
  mesh: new THREE.MeshLambertMaterial({ map: meshTexture(), transparent: true, alphaTest: 0.3, side: THREE.DoubleSide }),
  reed: lam(0xa08c63, { transparent: true, opacity: 0.6, side: THREE.DoubleSide }), foot: lam(0x9a968e),
  pavWood: lam(0x7b5a3d), pavRoof: lam(0x7d8082), bin: lam(0x2d68a8), ballast: lam(0x8a857c), rail: lam(0x5b534c),
  staket: lam(0x9b8468), trMat: lam(0x1f2123), trPad: lam(0x4f6e5a), trNet: new THREE.MeshLambertMaterial({ color: 0x2b2d2f, transparent: true, opacity: 0.28, side: THREE.DoubleSide, depthWrite: false }), shutter: lam(0x9a7a52), white: lam(0xf2f0ea), grill: lam(0x1d1d1d), granite: lam(0xc9c8c3), woodOld: lam(0x9a7b5f), pv: lam(0x34465a),
});
function cyl(u, v, r, h0, h1, mat, seg = 10) { const m = new THREE.Mesh(new THREE.CylinderGeometry(r, r, h1 - h0, seg), mat); m.position.copy(W(u, (h0 + h1) / 2, v)); m.castShadow = true; m.receiveShadow = true; return m; }
function doorAt(face, plane, a0, a1, h, glass = true) { // Holztür mit kleinem Glasfeld
  const g = new THREE.Group(), mk = (b0, b1, c0, c1, e0, e1, mat) => {
    if (face === '+u' || face === '-u') { const sg = face === '+u' ? 1 : -1; g.add(box(plane + (sg > 0 ? b0 : -b1), plane + (sg > 0 ? b1 : -b0), c0, c1, e0, e1, mat, false)); }
    else { const sg = face === '+v' ? 1 : -1; g.add(box(c0, c1, plane + (sg > 0 ? b0 : -b1), plane + (sg > 0 ? b1 : -b0), e0, e1, mat, false)); }
  };
  mk(0, 0.05, a0, a1, 0.02, h, MAT.door);
  if (glass) mk(0.05, 0.06, a0 + 0.15, a1 - 0.15, h * 0.62, h - 0.15, MAT.glass);
  return g;
}
// ---------- Garage (Nebengebäude) nach Plan ----------
// Quellen: Grundriss und Schnitt Garage (außen 6,00 × 8,33 m, Wände 24 cm, DN 26°, Wandhöhe 3,00 m), Kammerl-Planer (2 × 2,75 × 2,00 m),
// Werkbank Entwurf 6 (3,81 × 0,70 m). Noch nicht gemessen (Regler, geschätzt): lichte Torhöhe, Lage Wasseranschluss und Wallbox.
// Lokal: a quer ab Außenkante SO-Wand Richtung Hof, b längs ab Außenkante Hausgiebel; x = ab Innenkante Hofwand in die Garage.
const GI = {
  wIn: 5.632,                                   // Innenbreite Hofwand–Grenzwand (Aufmaß)
  tg: 0.184,                                    // Giebelwände: wie die Längswände angenommen (Gesamtlänge noch nicht gemessen)
  tec: { d: 1.783, w: 3.336, t: 0.115, doorOff: 1.138, doorW: 1.015 }, // Technikraum innen (Aufmaß); Tür im Hausgiebel, Abstand ab Seitenwand innen
  open: 3.59, openH: 2.37, post: 0.163, kw: 0.115,           // Toröffnung und Pfosten links/rechts bis Technik- bzw. Kammerlwand (Aufmaß)
  firstUK: 3.764,                               // Unterkante Firstbalken (Aufmaß)
  kam: { w: 2.75, d: 2.00, t: 0.06, beamW: 0.10, beamH: 0.16, beams: [0.55, 1.375, 2.20], clear: 2.45, doorOff: 0.60, doorW: 1.00, doorH: 2.00 }, // Kammerl-Planer
  raf: { s: 0.661, b: 0.10, h: 0.18 },          // Sparren: Abstand Aufmaß, Querschnitt Annahme
  roofT: 0.14,                                  // Ziegel, Lattung, Schalung (Annahme)
  sink: { w: 0.50, d: 0.40, z0: 0.45, top: 0.80 }, // Ausgussbecken (typische Größe)
  wbx: { w: 0.20, d: 0.13, z0: 0.95, z1: 1.30 },   // Wallbox
  wbD: 0.70, wbH: 0.90, wbL: 3.81, wbLs: 4.215,    // Werkbank Entwurf 6: gekoppelt / mit Schiebetisch
  heckH: 2.10, heckS: 0.30,                        // Model Y: Heckklappe offen (Höhe, Schwenkraum hinter dem Heck), geschätzt
  loftT: 0.14,                                     // Lagerboden: Balken 12 cm + Platte
};
const TORE = {
  sek: { name: 'Sektionaltor, läuft waagrecht unter die Decke', short: 'Sektionaltor', side: 0.12, sturz: 0.21 },
  dach: { name: 'Sektionaltor, läuft parallel zum Dach hoch', short: 'Sektional, Dachneigung', side: 0.12, sturz: 0.21 },
  roll: { name: 'Rolltor, Wickel über der Öffnung', short: 'Rolltor', side: 0.10, sturz: 0.40 },
};
function giGeo() {
  const G = CFG.vp.garage, tw = Math.max(0.10, (G.W - GI.wIn) / 2);
  const aS = tw, aH = G.W - tw, tan = (G.ridge - G.eave) / (G.W / 2), cosA = Math.cos(Math.atan(tan));
  const b0 = GI.tg, bT1 = b0 + GI.tec.d, bG0 = bT1 + GI.tec.t, bay = GI.open + 2 * GI.post, bG1 = bG0 + bay, bK0 = bG1 + GI.kw, bK1 = G.L - GI.tg;
  const aT0 = aH - GI.tec.w, aTw = aT0 - GI.tec.t, gO0 = bG0 + GI.post, gO1 = bG1 - GI.post;
  const roofU = a => G.eave + Math.min(a, G.W - a) * tan;   // Unterkante Schalung
  const ceil = a => roofU(a) - GI.raf.h / cosA;              // Unterkante Sparren
  return { G, tw, aS, aH, b0, bT1, bG0, bG1, bay, gO0, gO1, bK0, bK1, aT0, aTw, tan, cosA, roofU, ceil, ceilF: a => Math.abs(a - G.W / 2) < 0.09 ? Math.min(ceil(a), GI.firstUK) : ceil(a), Win: aH - aS, xC: x => ceil(aH - x), a: x => aH - x, xTec: aH - aTw, bc: (bG0 + bG1) / 2 };
}
function rollD(H) { return Math.round((0.26 + 0.05 * H) * 100) / 100; } // Wickel-Ø mit Blende, grob für Alu-Lamellen 77 mm
// Raum, den das geöffnete Tor über der Öffnung belegt: x-Bereich und Höhe unten/oben je x
function torZones(typ, g) {
  const H = CFG.ga.torH, C = g.xC;
  if (typ === 'sek') return [{ x0: 0, x1: H + 1.05, bot: () => H, top: () => H + 0.35, what: 'Torblatt, Laufschienen, Deckenantrieb' }];
  if (typ === 'roll') { const D = rollD(H); return [{ x0: 0, x1: D + 0.05, bot: () => H, top: () => H + D, what: 'Wickel mit Panzer' }]; }
  const xe = 0.45 + (H + 0.2) * g.cosA;
  return [{ x0: 0, x1: 0.6, bot: () => H - 0.05, top: x => C(x), what: 'Bogen der Laufschiene' }, { x0: 0.6, x1: xe, bot: x => C(x) - 0.30, top: x => C(x), what: 'Torblatt unter den Sparren' }];
}
function gateCalc(typ) {
  const g = giGeo(), T = TORE[typ], H = CFG.ga.torH, Z = torZones(typ, g), lb = CFG.ga.loftZ, lt = lb + GI.loftT;
  const sturzHave = g.xC(0) - H, occ = Math.max(...Z.map(z => z.x1));
  let x0 = 0.10;
  for (const z of Z) for (let x = z.x0; x <= z.x1 + 1e-9; x += 0.05) if (z.bot(x) < lt + 0.5 && z.top(x) > lb) { x0 = Math.max(x0, z.x1 + 0.05); break; }
  while (x0 < g.Win && g.xC(x0) < lt + 0.05) x0 += 0.05;              // Lagerboden muss unter die Sparren passen
  const depth = Math.max(0, g.Win - x0);
  let a1 = 0, hmax = 0; for (let x = x0; x < g.Win - 1e-9; x += 0.05) { const h = g.ceilF(g.a(x)) - lt; hmax = Math.max(hmax, h); if (h >= 1.0) a1 += 0.05 * g.bay; }
  const behind = T.side <= GI.post + 1e-9;   // Zarge und Führungen innen auf den Pfosten
  const gb = behind ? [g.gO0 - T.side, g.gO1 + T.side] : [g.bG0 + T.side, g.bG1 - T.side];
  return { typ, T, H, sturzHave, sturzOk: sturzHave >= T.sturz - 1e-9, behind, gb, clearW: behind ? GI.open : g.bay - 2 * T.side, occ, x0, depth, area: depth * g.bay, a1, hmax, hFirst: GI.firstUK - lt, Z };
}
// Hindernisse neben dem Auto (x, b, Höhe); Wände als Flächen mit großer Tiefe
function gaObstacles(g) {
  const C = CFG.ga, T = TORE[C.tor], ob = [], add = (name, x0, x1, b0, b1, z0, z1) => ob.push({ name, x0, x1, b0, b1, z0, z1 });
  add('Technikwand', 0, g.xTec, -9, g.bG0, 0, 9);
  add('Flur zur Tür (offen)', g.xTec, g.Win, -9, g.b0, 0, 9);
  add('Kammerlwand', 0, g.Win, g.bG1, 9, 0, 9);
  const gb = gateCalc(C.tor).gb; add('Torführung', 0, 0.12, -9, gb[0] + T.side, 0, 9); add('Torführung', 0, 0.12, gb[1] - T.side, 9, 0, 9);
  add('Rückwand', g.Win, 9, -9, 9, 0, 9);
  const s = GI.sink; add('Ausgussbecken', C.sinkX - s.w / 2, C.sinkX + s.w / 2, g.bG0, g.bG0 + s.d, s.z0, s.top);
  const w = GI.wbx; add('Wallbox', C.wbxX - w.w / 2, C.wbxX + w.w / 2, g.bG0, g.bG0 + w.d, w.z0, w.z1);
  const B = benchRect(g); if (B) for (const r of B.rects) add('Werkbank', r.x0, r.x1, r.b0, r.b1, 0, GI.wbH);
  return ob;
}
const RATE = g => g >= 0.80 ? ['bequem', 'ok'] : g >= 0.60 ? ['eng', 'warn'] : g >= 0.45 ? ['sehr eng', 'warn'] : ['kaum aussteigen', 'bad'];
function gaCarCalc() {
  const g = giGeo(), C = CFG.ga, T = MY_T, L = T.L, B2 = T.B / 2, M2 = B2 + T.mir;
  const xw = g.Win - C.carGap, xt = xw - L;          // Wandseite / Torseite des Autos
  const bc = g.bc + C.carOff, fx = C.carRev ? xt : xw, dir = C.carRev ? 1 : -1;
  const span = (d0, d1) => { const p = fx + dir * d0, q = fx + dir * d1; return [Math.min(p, q), Math.max(p, q)]; };
  const dF = span(1.62, 1.62 + T.df), dR = span(1.62 + T.df, 1.62 + T.df + T.dr), ob = gaObstacles(g);
  const gap = (sgn, x0, x1) => { let m = Infinity, who = '';
    for (const o of ob) { if (o.x1 <= x0 || o.x0 >= x1 || o.z1 < 0.3 || o.z0 > 1.45) continue;
      const oc = (Math.max(o.b0, -1) + Math.min(o.b1, 99)) / 2; if ((oc - bc) * sgn <= 0) continue;
      const d = sgn < 0 ? bc - B2 - o.b1 : o.b0 - (bc + B2); if (d < m) { m = d; who = o.name; } }
    return { g: m, who }; };
  const ang = (g0, Ld) => Math.min(DOOR_MAX, Math.asin(Math.max(0, Math.min(1, (g0 - 0.03) / Ld))) * 180 / Math.PI);
  const side = sgn => { const f = gap(sgn, dF[0], dF[1]), r = gap(sgn, dR[0], dR[1]), all = gap(sgn, Math.min(xt, xw), Math.max(xt, xw));
    return { front: ang(f.g, T.df), rear: ang(r.g, T.dr), gF: f.g, gR: r.g, gMin: all.g, who: f.g <= r.g ? f.who : r.who }; };
  const tech = side(-1), kam = side(1);
  const driver = C.carRev ? tech : kam, pass = C.carRev ? kam : tech;
  // Kollision der Grundfläche (mit Spiegeln)
  const hits = ob.filter(o => o.x1 > xt && o.x0 < xw && o.b1 > bc - M2 && o.b0 < bc + M2 && o.z1 > 0.3 && o.name !== 'Rückwand').map(o => o.name);
  if (C.carGap < 0) hits.push('Rückwand');
  // Heckklappe
  const xr = C.carRev ? xw : xt, hk = { x0: C.carRev ? xr - 1.0 : xr - GI.heckS, x1: C.carRev ? xr + GI.heckS : xr + 1.0 };
  const behind = C.carRev ? C.carGap : xt;
  const gc = gateCalc(C.tor), Lf = liftCalc(), loftOver = Lf ? true : C.loft && hk.x1 > gc.x0, heckLoft = Lf ? Math.min(...Lf.pf.map(p => p.z)) - GI.heckH : loftOver ? CFG.ga.loftZ - GI.heckH : Infinity;
  let heckGate = Infinity; if (!C.carRev) for (const z of gc.Z) if (hk.x0 < z.x1) heckGate = Math.min(heckGate, z.bot(Math.max(hk.x0, z.x0)) - GI.heckH);
  // Ladeanschluss hinten links (Fahrerseite) → Wallbox
  const portX = C.carRev ? xw - 0.25 : xt + 0.25, portB = C.carRev ? bc - B2 : bc + B2;
  const cable = Math.abs(portX - C.wbxX) + Math.abs(portB - g.bG0) + 1.0;
  return { g, xt, xw, bc, tech, kam, driver, pass, hits, behind, heckLoft, heckGate, cable, front: xt, dF, dR };
}
// ---------- Werkbank Entwurf 6: fünf Module auf Hebelrollen (Maße aus dem Werkbank-Modell) ----------
// Lokal: lx längs (links → rechts von vorn gesehen), y hoch, lz Tiefe ab Rückseite (0 = hinten, 0,70 = vorn). Module: TKS, Werktisch, KS, VAC, RT.
const WB = { D: 0.70, H: 0.90, mods: [['TKS', 0.70], ['MFT', 0.80], ['KS', 0.76], ['VAC', 0.90], ['RT', 0.65]], split: 0.40, sled: 0.405, wingOpen: 0.62, wingShut: 0.141, rail: 0.15, out: 0.40 };
function benchDims(C = CFG.ga) {
  const sled = C.wbSlide ? WB.sled : 0, gap = C.wbSplit ? WB.split : 0, wing = C.wbWing ? WB.wingOpen : WB.wingShut;
  let x = 0; const xs = WB.mods.map(([n, w], i) => { const s = x; x += w + (i < 4 ? gap : 0); return { n, w, x: s }; });
  const Lm = x, back = C.wbRail ? WB.rail : 0, out = C.wb === 'frei' && C.wbOut ? WB.out : 0;
  return { sled, gap, wing, xs, Lm, back, out, L: sled + Lm + wing };
}
// Lage in der Garage: Ursprung (lx = 0, lz = 0) in (x, b), Richtung A der Bank (längs) und F (nach vorn)
function benchRect(g) {
  const C = CFG.ga; if (C.wb === 'aus') return null;
  const d = benchDims(C), D = WB.D; let A, o, where, wall;
  if (C.wb === 'kammer') { A = [1, 0]; const x0 = C.wbEnd === 'vorne' ? 0.15 : g.Win - d.L; o = [x0 + d.sled, g.bG1 - d.back]; where = 'an der Kammerlwand'; wall = [0.15, g.Win]; }
  else if (C.wb === 'technik') { A = [-1, 0]; const x1 = C.wbEnd === 'vorne' ? 0.15 + d.L : g.Win; o = [x1 - d.sled, g.bG0 + d.back]; where = 'an der Technikwand'; wall = [0.15, g.Win]; }
  else if (C.wb === 'rueck') { A = [0, -1]; o = [g.Win - d.back, g.bG1 - d.sled]; where = 'an der Rückwand (SO)'; wall = [g.b0, g.bG1]; }
  else { const r = (parseFloat(C.wbRot) || 0) * Math.PI / 180; A = [Math.round(Math.cos(r)), Math.round(Math.sin(r))];
    const F0 = [A[1], -A[0]], lc = (-d.sled + d.Lm + d.wing) / 2; o = [C.wbX - A[0] * lc - F0[0] * D / 2, C.wbB - A[1] * lc - F0[1] * D / 2]; where = 'frei in der Garage'; wall = null; }
  const F = [A[1], -A[0]], T = (lx, lz) => [o[0] + A[0] * lx + F[0] * lz, o[1] + A[1] * lx + F[1] * lz];
  const rectOf = (lx0, lx1, lz0, lz1, name) => { const p = T(lx0, lz0), q = T(lx1, lz1); return { name, x0: Math.min(p[0], q[0]), x1: Math.max(p[0], q[0]), b0: Math.min(p[1], q[1]), b1: Math.max(p[1], q[1]) }; };
  const rects = [rectOf(-d.sled, d.Lm + d.wing, 0, D, 'Werkbank')];
  if (d.back) rects.push(rectOf(d.xs[1].x + 0.44, d.xs[1].x + 0.63, -d.back, 0, 'Tauchsägen-Station'));
  if (d.out) rects.push(rectOf(0, 0.70, -d.out, 0, 'Auslagetisch'));
  const all = rects.reduce((m, r) => ({ x0: Math.min(m.x0, r.x0), x1: Math.max(m.x1, r.x1), b0: Math.min(m.b0, r.b0), b1: Math.max(m.b1, r.b1) }), { x0: Infinity, x1: -Infinity, b0: Infinity, b1: -Infinity });
  return { ...rects[0], all, rects, A, F, o, rot: Math.atan2(A[1], A[0]), L: d.L, d, where, wall };
}
function benchCalc() {
  const g = giGeo(), B = benchRect(g); if (!B) return null;
  const issues = [], C = CFG.ga, s = GI.sink, w = GI.wbx, R = B.all, ov = (r, x0, x1, b0, b1) => r.x0 < x1 - 1e-6 && r.x1 > x0 + 1e-6 && r.b0 < b1 - 1e-6 && r.b1 > b0 + 1e-6;
  if (C.wb === 'kammer' || C.wb === 'technik') { if (R.x1 > g.Win + 1e-6 || R.x0 < 0.15 - 1e-6) issues.push(`zu lang für die Wand (${fmt(B.L, 2)} m)`); }
  if (C.wb === 'rueck' && R.b0 < g.b0 - 1e-6) issues.push(`zu lang für die Rückwand (${fmt(B.L, 2)} m)`);
  if (C.wb === 'frei') {
    if (R.x0 < -1e-6 || R.x1 > g.Win + 1e-6 || R.b1 > g.bG1 + 1e-6 || R.b0 < g.b0 - 1e-6) issues.push('steht in einer Wand');
    else if (ov(R, -9, g.xTec, -9, g.bG0)) issues.push('steht im Technikraum');
  }
  for (const r of B.rects) {
    if (ov(r, C.sinkX - s.w / 2, C.sinkX + s.w / 2, g.bG0, g.bG0 + s.d)) { issues.push('stößt an das Ausgussbecken'); break; }
  }
  if (C.wb === 'technik' && C.wbxX + w.w / 2 > R.x0 && C.wbxX - w.w / 2 < R.x1) issues.push('Wallbox über der Arbeitsplatte');
  if (R.x0 < 0.55 && R.b0 < g.bG1 && R.b1 > g.bG0) issues.push('reicht in den Bereich der Torführung');
  return { B, issues };
}
// 3D-Modell der Werkbank (lokale Koordinaten wie oben, Gruppe wird in der Garage gedreht und verschoben)
const WBM = {
  wood: lam(0xd8b57f), ply: lam(0xcfae7c), top: lam(0xe0c493), fence: lam(0xc39a62), back: lam(0xbfa06f), wheel: lam(0x26292b), steel: lam(0x8d969b),
  alu: lam(0xb9c0c4), track: lam(0x2f5d8a), mach: lam(0x30393e), teal: lam(0x0b8f99), blade: lam(0xc3c9cc), vac: lam(0x2f6f4e), sep: lam(0x3d464d), red: lam(0xc0502a), hole: lam(0x3a2d20),
};
function benchMesh(C = CFG.ga) {
  const d = benchDims(C), D = WB.D, H = WB.H, grp = new THREE.Group();
  const B = (sx, sy, sz, x, y, z, m, par = grp) => { const o = new THREE.Mesh(new THREE.BoxGeometry(sx, sy, sz), m); o.position.set(x + sx / 2, y + sy / 2, z + sz / 2); o.castShadow = true; par.add(o); return o; };
  const Cy = (r, h, x, y, z, m, ax = 'y', par = grp) => { const o = new THREE.Mesh(new THREE.CylinderGeometry(r, r, h, 20), m); o.position.set(x, y, z); if (ax === 'x') o.rotation.z = Math.PI / 2; if (ax === 'z') o.rotation.x = Math.PI / 2; o.castShadow = true; par.add(o); return o; };
  const feet = (g, W) => { for (const [x, z] of [[0.04, 0.04], [W - 0.04, 0.04], [0.04, D - 0.04], [W - 0.04, D - 0.04]]) { Cy(0.025, 0.014, x, 0.007, z, WBM.mach, 'y', g); Cy(0.005, 0.111, x, 0.07, z, WBM.steel, 'y', g); }
    for (const [x, z] of [[0.12, 0.03], [W - 0.12, 0.03], [0.12, D - 0.03], [W - 0.12, D - 0.03]]) { Cy(0.038, 0.028, x, 0.062, z, WBM.wheel, 'x', g); B(0.05, 0.025, 0.05, x - 0.025, 0.1, z - 0.025, WBM.steel, g); }
    B(0.04, 0.014, 0.09, 0.10, 0.088, D - 0.02, WBM.red, g); };
  const carcass = (g, W, shelfY) => {
    B(W, 0.018, D, 0, 0.125, 0, WBM.ply, g);
    for (const x of [0, W - 0.058]) for (const z of [0, D - 0.058]) B(0.058, 0.736, 0.058, x, 0.143, z, WBM.wood, g);
    for (const z of [0, D - 0.058]) B(W - 0.116, 0.058, 0.058, 0.058, 0.821, z, WBM.wood, g);
    for (const x of [0, W - 0.058]) for (const y of [0.143, 0.821]) B(0.058, 0.058, D - 0.116, x, y, 0.058, WBM.wood, g);
    B(W - 0.116, 0.678, 0.012, 0.058, 0.143, 0, WBM.back, g);
    if (shelfY) B(W, 0.018, 0.526, 0, shelfY - 0.018, 0.087, WBM.ply, g);
    feet(g, W);
  };
  const clamps = (g, W) => { for (const y of [H - 0.12, 0.205]) B(0.03, 0.03, 0.014, W - 0.03, y, D, WBM.steel, g); };
  for (const m of d.xs) {
    const g = new THREE.Group(); g.position.x = m.x; grp.add(g); const W = m.w;
    if (m.n === 'TKS') {
      carcass(g, W); clamps(g, W);
      B(0.70, 0.018, 0.526, 0, 0.552, 0.087, WBM.ply, g);
      B(0.56, 0.318, 0.48, 0.07, 0.57, 0.11, WBM.teal, g); B(0.60, 0.012, 0.52, 0.05, 0.888, 0.09, WBM.steel, g);
      Cy(0.095, 0.003, 0.29, 0.86, 0.35, WBM.blade, 'x', g); B(0.03, 0.05, 0.52, 0.47, 0.90, 0.09, WBM.mach, g);
      if (d.out) { B(0.70, 0.021, 0.40, 0, 0.879, -0.40, WBM.top, g); for (const x of [0.06, 0.62]) B(0.02, 0.02, 0.38, x, 0.859, -0.39, WBM.steel, g); }
      if (d.sled) { // Schiebeschlitten links an der TKS
        for (const x of [-0.385, -0.07]) B(0.058, 0.058, 0.70, x, 0.801, 0, WBM.wood, g);
        for (const x of [-0.365, -0.05]) B(0.02, 0.02, 0.70, x, 0.859, 0, WBM.steel, g);
        for (const z of [0, 0.642]) B(0.405, 0.058, 0.058, -0.405, 0.743, z, WBM.wood, g);
        const sz = C.wbSled || 0; B(0.45, 0.021, 0.60, -0.405, 0.879, 0.05 + sz, WBM.top, g);
        for (const x of [-0.315, -0.075]) B(0.019, 0.011, 0.60, x, 0.889, 0.05 + sz, WBM.track, g);
        B(1.0, 0.04, 0.04, -0.97, 0.90, 0.61 + sz, WBM.alu, g); B(0.05, 0.06, 0.07, -0.60, 0.90, 0.58 + sz, WBM.red, g);
        B(0.058, 0.786, 0.058, -0.385, 0.015, 0.321, WBM.wood, g); Cy(0.025, 0.014, -0.356, 0.007, 0.35, WBM.mach, 'y', g);
      }
    } else if (m.n === 'MFT') {
      carcass(g, W, 0.45); clamps(g, W);
      B(0.80, 0.021, 0.70, 0, 0.879, 0, WBM.top, g);
      for (let x = 0.064; x < 0.78; x += 0.096) for (let z = 0.062; z < 0.68; z += 0.096) Cy(0.01, 0.002, x, 0.9005, z, WBM.hole, 'y', g);
      B(0.415, 0.05, 0.042, 0, 0.90, 0.09, WBM.fence, g);
      if (d.back) { // Tauchsägen-Station hinten, Schiene hochgeklappt
        for (const x of [0.47, 0.589]) B(0.021, 0.282, 0.15, x, 0.605, -0.15, WBM.ply, g);
        const rg = new THREE.Group(); rg.position.set(0.445, 0.859, -0.12); rg.rotation.x = -1.25; g.add(rg);
        B(0.19, 0.008, 1.0, 0, 0.06, 0, WBM.alu, rg); B(0.20, 0.17, 0.30, 0.17 - 0.1, 0.068, 0.42, WBM.teal, rg);
      }
    } else if (m.n === 'KS') {
      B(W, 0.018, D, 0, 0.125, 0, WBM.ply, g);
      for (const x of [0, W - 0.021]) B(0.021, 0.757, D, x, 0.143, 0, WBM.ply, g);
      B(W - 0.042, 0.073, 0.018, 0.021, 0.143, 0, WBM.back, g); B(W - 0.042, 0.058, 0.058, 0.021, 0.143, D - 0.058, WBM.wood, g);
      feet(g, W); clamps(g, W);
      const px = W / 2, py = 0.779, pz = D / 2;
      B(0.708, 0.042, 0.69, px - 0.354, py - 0.021, pz - 0.345, WBM.ply, g); B(0.708, 0.021, 0.69, px - 0.354, py - 0.121, pz - 0.345, WBM.top, g);
      Cy(0.01, 0.82, px, py, pz, WBM.steel, 'x', g);
      B(0.42, 0.085, 0.42, px - 0.21, py + 0.021, pz - 0.21, WBM.mach, g); Cy(0.157, 0.015, px, py + 0.113, pz, WBM.steel, 'y', g);
      B(0.07, 0.23, 0.07, px - 0.035, py + 0.12, pz - 0.30, WBM.mach, g); B(0.392, 0.11, 0.16, px - 0.196, py + 0.331, pz - 0.26, WBM.teal, g);
      Cy(0.105, 0.003, px, py + 0.211, pz - 0.03, WBM.blade, 'x', g);
    } else if (m.n === 'VAC') {
      carcass(g, W); clamps(g, W);
      B(0.90, 0.021, 0.70, 0, 0.879, 0, WBM.top, g);
      B(0.33, 0.38, 0.43, 0.078, 0.143, 0.25, WBM.sep, g); B(0.377, 0.357, 0.50, 0.445, 0.143, 0.18, WBM.vac, g); B(0.357, 0.153, 0.48, 0.455, 0.50, 0.19, WBM.vac, g);
      B(0.30, 0.042, 0.24, 0.60, 0.90, 0.46, WBM.ply, g); B(0.18, 0.08, 0.19, 0.66, 0.942, 0.50, WBM.track, g); B(0.20, 0.095, 0.03, 0.65, 0.94, 0.69, WBM.track, g);
      B(0.36, 0.11, 0.063, 0.27, 0.711, 0.637, WBM.sep, g);
    } else {
      carcass(g, W, 0.40);
      B(0.125, 0.021, D, 0, 0.879, 0, WBM.top, g); B(0.125, 0.021, D, 0.525, 0.879, 0, WBM.top, g);
      B(0.40, 0.021, 0.19, 0.125, 0.879, 0, WBM.top, g); B(0.40, 0.021, 0.11, 0.125, 0.879, 0.59, WBM.top, g);
      B(0.398, 0.021, 0.398, 0.126, 0.879, 0.191, WBM.alu, g); for (const x of [0.07, 0.561]) B(0.019, 0.011, D, x, 0.889, 0, WBM.track, g);
      Cy(0.075, 0.25, 0.325, 0.749, 0.39, WBM.teal, 'y', g);
      B(0.65, 0.021, 0.11, 0, 0.90, 0.17, WBM.ply, g); for (const x of [0, 0.365]) B(0.285, 0.12, 0.021, x, 0.921, 0.259, WBM.ply, g);
      B(0.09, 0.12, 0.06, 0.50, 0.679, 0.70, WBM.red, g);
      B(0.12, 0.021, D, 0.65, 0.879, 0, WBM.top, g); B(0.058, 0.058, D, 0.65, 0.821, 0, WBM.wood, g);
      if (C.wbWing) { B(0.50, 0.021, 0.60, 0.77, 0.879, 0.05, WBM.top, g); B(0.058, 0.058, 0.60, 1.212, 0.821, 0.05, WBM.wood, g);
        for (const x of [0.65, 1.092]) B(0.058, 0.806, 0.058, x, 0.015, 0.611, WBM.wood, g); B(0.50, 0.04, 0.04, 0.65, 0.12, 0.62, WBM.wood, g); }
      else B(0.021, 0.50, 0.60, 0.77, 0.379, 0.05, WBM.top, g);
    }
  }
  return grp;
}
// ---------- Hubboden über dem Auto (nur mit Rolltor) ----------
// Plattform aus Kantholzrahmen und OSB, an Stahlseilen über Umlenkrollen an den Sparren, Kurbelwinde mit Lastdruckbremse an der Technikwand hinten.
// Oben hängt sie über der offenen Heckklappe; zum Beladen fährt sie auf Ladehöhe herunter, dann muss das Auto draußen sein.
const LIFT = {
  eins: { n: 1, short: 'A: ein Hubboden', name: 'Version A: ein großer Hubboden mit einer Kurbel', ropes: 6, kgm2: 14, load: 250,
    winch: 'eine Kurbelwinde ca. 900 kg, alle 6 Seile auf einer Welle (Boden bleibt waagrecht)',
    pro: 'größte zusammenhängende Fläche, eine Kurbel', con: 'schwer (Rahmen muss steif sein), immer alles auf einmal unten' },
  drei: { n: 3, short: 'B: drei Hubböden', name: 'Version B: drei schmale Hubböden, jeder mit eigener Kurbel', ropes: 4, kgm2: 12, load: 100,
    winch: 'je eine kleine Kurbelwinde ca. 300 kg, je 4 Seile auf einer Welle',
    pro: 'leicht, günstige Standardwinden, nur der gebrauchte Boden kommt herunter', con: 'drei Kurbeln, Spalt zwischen den Böden' },
};
const LIFT_LOW = 1.00, LIFT_LOW_WB = 1.45, LIFT_T = 0.12, LIFT_GAP = 0.06;   // Ladehöhe Unterkante, Bauhöhe Rahmen + Platte, Spalt zwischen den Böden
function liftCalc(typ = CFG.ga.lift, any = false) {
  const C = CFG.ga, V = LIFT[typ]; if (!V || (!any && C.tor !== 'roll')) return null;
  const g = giGeo(), x0 = rollD(C.torH) + 0.15, x1 = g.Win - 0.15, b0 = g.bG0 + 0.20, b1 = g.bG1 - 0.20, n = V.n;
  const w = (b1 - b0 - (n - 1) * LIFT_GAP) / n, wSum = n * w, pf = [], Bn = benchRect(g);
  for (let i = 0; i < n; i++) {
    const pb0 = b0 + i * (w + LIFT_GAP), down = (n === 1 || Number(C.liftSel) === i + 1) && typ === C.lift ? C.liftDown : 0;
    const under = Bn && Bn.rects.some(r => r.x0 < x1 && r.x1 > x0 && r.b0 < pb0 + w && r.b1 > pb0), low = under ? LIFT_LOW_WB : LIFT_LOW;   // über der Werkbank (Kappsäge bis 1,34 m) nicht tiefer
    pf.push({ i, x0, x1, b0: pb0, b1: pb0 + w, z: C.liftUp + (low - C.liftUp) * down, down, low, under, area: (x1 - x0) * w });
  }
  const top = C.liftUp + LIFT_T; let vol = 0, a1 = 0, hmax = 0, hEdge = Infinity;
  for (let x = x0; x < x1 - 1e-9; x += 0.05) { const h = Math.max(0, g.ceilF(g.a(x + 0.025)) - 0.06 - top); hEdge = Math.min(hEdge, h); hmax = Math.max(hmax, h); vol += h * 0.05 * wSum; if (h >= 1) a1 += 0.05 * wSum; }
  const lowered = pf.some(p => p.down > 0.02), issues = [];
  if (lowered && C.car && !DRIVE.mode) issues.push('abgesenkt nur ohne Auto');
  return { typ, V, g, pf, x0, x1, b0, b1, w, area: pf.reduce((s, p) => s + p.area, 0), vol, a1, hmax, hEdge, hFirst: GI.firstUK - top,
    self: Math.round(pf[0].area * V.kgm2 / 5) * 5, stroke: C.liftUp - LIFT_LOW, heck: C.liftUp - GI.heckH, issues, lowered };
}
function buildLift(h, gi, lbl) {
  const L = liftCalc(); if (!L) return; const X = x => gi.a(x), r = 0.006;
  L.pf.forEach((p, i) => {
    const z = p.z, bad = L.issues.length && p.down > 0.02;
    for (const b of [p.b0, p.b1 - 0.06]) h.add(bx(X(p.x1), X(p.x0), b, b + 0.06, z, z + 0.10, GIM.timber));        // Rahmen längs
    for (const x of [p.x0, (p.x0 + p.x1) / 2, p.x1 - 0.06]) h.add(bx(X(x + 0.06), X(x), p.b0, p.b1, z, z + 0.10, GIM.timber));
    h.add(bx(X(p.x1), X(p.x0), p.b0, p.b1, z + 0.10, z + LIFT_T, bad ? GIM.bad : GIM.loft));                  // OSB
    const xs = L.V.ropes === 6 ? [p.x0 + 0.08, (p.x0 + p.x1) / 2, p.x1 - 0.08] : [p.x0 + 0.08, p.x1 - 0.08];
    for (const x of xs) for (const b of [p.b0 + 0.06, p.b1 - 0.06]) {
      const zc = gi.ceilF(gi.a(x)) - 0.03;
      h.add(bx(X(x) - r, X(x) + r, b - r, b + r, z + LIFT_T, zc - 0.08, GIM.steel));                            // Seil
      h.add(bx(X(x) - 0.05, X(x) + 0.05, b - 0.025, b + 0.025, zc - 0.10, zc, GIM.steel));                       // Umlenkrolle
    }
    const xw = gi.Win - 0.12, zw = gi.ceilF(gi.a(xw)) - 0.12;                                                     // Welle an der Rückwand
    h.add(bx(X(xw) - 0.025, X(xw) + 0.025, p.b0 + 0.06, p.b1 - 0.06, zw - 0.05, zw, GIM.steel));
    // Kurbelwinde an der Technikwand, hinten neben dem Heck
    const xk = gi.Win - 0.30 - i * 0.32, zk = 1.15;
    h.add(bx(X(xk + 0.09), X(xk - 0.09), gi.bG0, gi.bG0 + 0.15, zk - 0.12, zk + 0.12, GIM.winch));
    h.add(bx(X(xk + 0.02), X(xk - 0.02), gi.bG0 + 0.15, gi.bG0 + 0.20, zk - 0.02, zk + 0.02, GIM.steel));
    h.add(bx(X(xk + 0.02), X(xk - 0.02), gi.bG0 + 0.18, gi.bG0 + 0.21, zk - 0.18, zk + 0.02, GIM.steel));      // Kurbelarm
    h.add(bx(X(xk) - r, X(xk) + r, gi.bG0 + 0.07 - r, gi.bG0 + 0.07 + r, zk + 0.12, gi.ceilF(gi.a(xk)) - 0.05, GIM.steel));
    if (L.pf.length === 1 || p.down > 0.02 || (i === 1 && !L.lowered)) lbl(L.pf.length > 1 ? (p.down > 0.02 ? `Hubboden ${i + 1} (${fmt(p.area, 1)} m²)` : `3 Hubböden je ${fmt(p.area, 1)} m²`) : `Hubboden ${fmt(p.area, 1)} m²`, X((p.x0 + p.x1) / 2), z + LIFT_T + 0.35, (p.b0 + p.b1) / 2, 0.22);
  });
  lbl(L.pf.length > 1 ? 'Kurbeln' : 'Kurbel', X(gi.Win - 0.45), 1.55, gi.bG0 + 0.25, 0.2);
}
// ---------- Garage zeichnen ----------
const GIM = {
  gips: lam(0xe8e5de), osb: lam(0xcaa46b), timber: lam(0xd9b98a), floor: lam(0xb9b6ae), leaf: lam(0xd3d6d8), steel: lam(0x7d8389),
  env: lam(0xd9534f, { transparent: true, opacity: 0.16, depthWrite: false }), ghost: lam(0x9aa3ab, { transparent: true, opacity: 0.22, depthWrite: false }),
  loft: lam(0xb98a55, { transparent: true, opacity: 0.55 }), bench: lam(0xb08a5a), top: lam(0x8a6a44), sink: lam(0xf4f4f2), wbx: lam(0xf2f2f2),
  bad: lam(0xd9534f, { transparent: true, opacity: 0.45, depthWrite: false }), car: lam(0x3b4249), winch: lam(0x2f5f8a),
};
let GA_CUT = null; // Teile, die in den Garagen-Ansichten ausgeblendet werden
function profA(pts, b0, b1, mat) { // Profil in der a-h-Ebene (lokal u = −a), über b extrudiert
  const s = new THREE.Shape(); pts.forEach(([a, z], i) => i ? s.lineTo(-a, z) : s.moveTo(-a, z));
  const geo = new THREE.ExtrudeGeometry(s, { depth: b1 - b0, bevelEnabled: false });
  const m = new THREE.Mesh(geo, mat); m.position.z = -b1; m.castShadow = true; m.receiveShadow = true; return m;
}
function topPts(a0, a1, f, Wd) { const xs = [a0, a1]; if (Wd / 2 > Math.min(a0, a1) && Wd / 2 < Math.max(a0, a1)) xs.splice(1, 0, Wd / 2); return xs.map(a => [a, f(a)]); }
function slopeBox(a0, z0, a1, z1, b0, b1, th, mat) { // Platte zwischen zwei Punkten der a-h-Ebene
  const du = -(a1 - a0), dz = z1 - z0, L = Math.hypot(du, dz), m = new THREE.Mesh(new THREE.BoxGeometry(L, th, b1 - b0), mat);
  m.position.copy(W(-(a0 + a1) / 2, (z0 + z1) / 2, (b0 + b1) / 2)); m.rotation.z = Math.atan2(dz, du); m.castShadow = true; m.receiveShadow = true; return m;
}
const bx = (a0, a1, b0, b1, z0, z1, mat, cast) => box(-a1, -a0, b0, b1, z0, z1, mat, cast); // Kasten in a/b
function buildGarage(g) {
  const F = garFrame(), G = F.G, Wd = G.W, L = G.L, oh = G.oh, gi = giGeo(), C = CFG.ga, H = C.torH, tw = gi.tw, tg = GI.tg;
  const ang = Math.atan2(G.ridge - G.eave, Wd / 2), eaveOut = G.eave - oh * Math.tan(ang);
  const h = new THREE.Group(); h.position.copy(W(F.O[0], 0, F.O[1])); h.rotation.y = F.phi; g.add(h);
  const cut = { roof: new THREE.Group(), street: new THREE.Group(), kam: new THREE.Group(), hof: new THREE.Group() };
  Object.values(cut).forEach(x => h.add(x)); GA_CUT = cut;
  // lokal: u = −a (0 = SO-Wand, −W = Hofseite), v = b (0 = Giebel zum Haus, L = Giebel zur Straße)
  h.add(bx(0, Wd, 0, L, 0, 0.02, GIM.floor, false));
  h.add(texBox(-tw, 0, 0, L, 0, G.eave, MAT.boards, 1.0));                                   // SO-Wand
  cut.hof.add(texBox(-Wd, -(Wd - tw), 0, gi.gO0, 0, G.eave, MAT.boards, 1.0));               // Hofwand mit Toröffnung (Pfosten 16 cm)
  cut.hof.add(texBox(-Wd, -(Wd - tw), gi.gO1, L, 0, G.eave, MAT.boards, 1.0));
  cut.hof.add(texBox(-Wd, -(Wd - tw), gi.gO0, gi.gO1, GI.openH, G.eave, MAT.boards, 1.0)); // Sturz auf gemessener Höhe
  for (const c of [gi.gO0 - GI.post, gi.gO1]) cut.hof.add(bx(gi.aH - 0.01, gi.aH + 0.005, c, c + GI.post, 0, GI.openH, GIM.timber));
  h.add(prismV(-Wd, 0, 0, tg, 0, G.eave, G.ridge, MAT.boards));                              // Giebel zum Haus
  cut.street.add(prismV(-Wd, 0, L - tg, L, 0, G.eave, G.ridge, MAT.boards));                 // Giebel zur Straße
  // Innenseiten hell (Platten), Boden Beton
  h.add(bx(tw, tw + 0.012, tg, gi.bK0, 0, gi.ceil(tw), GIM.gips, false));
  cut.roof.add(roof('v', -Wd, 0, 0, L, G.eave, G.ridge, oh, oh, MAT.roofRed, GI.roofT));
  for (const uu of [-Wd - oh + 0.05, oh - 0.05]) cut.roof.add(box(uu - 0.06, uu + 0.06, -oh, L + oh, eaveOut - 0.12, eaveOut, MAT.gutter, false));
  // Sparren und Firstpfette
  const rh = GI.raf.h / gi.cosA;
  for (let b = tg + 0.05; b < L - tg; b += GI.raf.s) for (const [a0, a1] of [[0, Wd / 2], [Wd, Wd / 2]])
    cut.roof.add(slopeBox(a0, gi.roofU(a0) - rh / 2, a1, gi.roofU(a1) - rh / 2, b, b + GI.raf.b, GI.raf.h, GIM.timber));
  cut.roof.add(bx(Wd / 2 - 0.08, Wd / 2 + 0.08, 0, L, GI.firstUK, G.ridge - rh, GIM.timber));   // Firstbalken, Unterkante gemessen
  // Türen: Hausgiebel (Angabe), Kammerl am Straßengiebel (Kammerl-Planer, spiegelbildlich zur Trennwand)
  { const xd = GI.tec.w - GI.tec.doorOff; h.add(doorAt('-v', 0, -gi.a(xd - GI.tec.doorW), -gi.a(xd), 2.05, false)); } // Technik-Tür im Hausgiebel (Aufmaß)
  h.add(doorAt('-v', 0, -1.45, -0.5, 2.05));
  const K = GI.kam, aP0 = gi.aS + K.w, aP1 = aP0 + K.t;                                      // Trennwand der Kammerl
  cut.street.add(doorAt('+v', L, -(aP1 + K.doorOff + K.doorW), -(aP1 + K.doorOff), K.doorH));
  cut.street.add(doorAt('+v', L, -(aP0 - K.doorOff), -(aP0 - K.doorOff - K.doorW), K.doorH));
  // Technikraum: Wände bis unter das Dach (Foto)
  h.add(profA([[gi.aTw, 0], [gi.aH, 0], ...topPts(gi.aH, gi.aTw, gi.ceil, Wd)], gi.bT1, gi.bG0, GIM.gips));
  h.add(profA([[gi.aTw, 0], [gi.aT0, 0], ...topPts(gi.aT0, gi.aTw, gi.ceil, Wd)], gi.b0, gi.bT1, GIM.gips));
  // Kammerl: OSB-Wände bis zur Decke, Balken, Platte oben (Lagerfläche)
  const kTop = K.clear + K.beamH, kSurf = kTop + 0.025;
  cut.kam.add(bx(gi.aS, gi.aH, gi.bG1, gi.bK0, 0, kSurf, GIM.osb));
  cut.kam.add(bx(aP0, aP1, gi.bK0, gi.bK1, 0, kTop, GIM.osb));
  for (const a0 of [gi.aS, aP1]) for (const c of K.beams) { const am = a0 + (a0 === gi.aS ? K.w - c : c); cut.kam.add(bx(am - K.beamW / 2, am + K.beamW / 2, gi.bK0, gi.bK1, K.clear, kTop, GIM.timber)); }
  cut.kam.add(bx(gi.aS, gi.aH, gi.bK0, gi.bK1, kTop, kSurf, GIM.osb));
  // Ausgussbecken (Wasseranschluss fest, Lage geschätzt) und Wallbox an der Technikwand
  const s = GI.sink; h.add(bx(gi.a(C.sinkX + s.w / 2), gi.a(C.sinkX - s.w / 2), gi.bG0, gi.bG0 + s.d, s.z0, s.top, GIM.sink));
  h.add(bx(gi.a(C.sinkX + 0.06), gi.a(C.sinkX - 0.06), gi.bG0, gi.bG0 + 0.05, 0.2, s.z0, GIM.steel));
  const w = GI.wbx; h.add(bx(gi.a(C.wbxX + w.w / 2), gi.a(C.wbxX - w.w / 2), gi.bG0, gi.bG0 + w.d, w.z0, w.z1, GIM.wbx));
  const lbl = (t, a, z, b, size = 0.22) => { const l = label(t, { size }); l.position.copy(W(-a, z, b)); h.add(l); };
  lbl('Ausguss', gi.a(C.sinkX), 1.05, gi.bG0 + 0.25); lbl('Wallbox', gi.a(C.wbxX), 1.55, gi.bG0 + 0.2);
  lbl('Technik', (gi.aT0 + gi.aH) / 2, 2.2, (gi.b0 + gi.bT1) / 2, 0.26);
  { const l1 = label('Kammerl 1', { size: 0.26 }), l2 = label('Kammerl 2', { size: 0.26 }); l1.position.copy(W(-(aP1 + gi.aH) / 2, 2.0, (gi.bK0 + gi.bK1) / 2)); l2.position.copy(W(-(gi.aS + aP0) / 2, 2.0, (gi.bK0 + gi.bK1) / 2)); cut.kam.add(l1, l2); }
  buildGate(h, gi);
  // Lagerboden über dem Auto (zwischen Technik- und Kammerlwand)
  if (liftCalc()) buildLift(h, gi, lbl);
  else if (C.loft) { const gc = gateCalc(C.tor); if (gc.depth > 0.3) { h.add(bx(gi.aS, gi.a(gc.x0), gi.bG0, gi.bG1, C.loftZ, C.loftZ + GI.loftT, GIM.loft)); lbl(`Lagerboden ${fmt(gc.area, 1)} m²`, gi.a((gc.x0 + gi.Win) / 2), C.loftZ + 0.45, gi.bc, 0.24); } }
  // Werkbank (Module einzeln gebaut), ziehbar
  GA_BENCH = null;
  const Bn = benchRect(gi); if (Bn) { const bc2 = benchCalc(), m = benchMesh();
    m.position.set(Bn.o[0] - gi.aH, 0, -Bn.o[1]); m.rotation.y = Bn.rot; m.traverse(o => { o.userData.bench = true; }); h.add(m); GA_BENCH = m;
    if (bc2.issues.length) for (const r of Bn.rects) h.add(bx(gi.a(r.x1), gi.a(r.x0), r.b0, r.b1, 0.02, 0.95, GIM.bad, false));
    lbl(`Werkbank ${fmt(Bn.L, 2)} m`, gi.a((Bn.x0 + Bn.x1) / 2), 1.35, (Bn.b0 + Bn.b1) / 2); }
  // Tesla Model Y (nicht während eines Fahrwegs)
  if (C.car && !DRIVE.mode) buildGaCar(h, gi);
  const ln = label('Garage', { size: 0.4 }); ln.position.copy(W(-Wd / 2, G.ridge + 0.7, L / 2)); cut.roof.add(ln);
  // Wärmepumpe außen an der Hofseite (unverändert)
  const P = WP_LOC;
  h.add(box(-(Wd + P.a1), -(Wd + P.a0), P.b0, P.b1, P.h0, P.h1, MAT.hp));
  h.add(box(-(Wd + P.a0), -Wd, P.b0 + 0.15, P.b1 - 0.15, 0, 0.5, MAT.hpDark));
  const fan = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.42, 0.02, 28), MAT.hpDark); fan.rotation.z = Math.PI / 2;
  fan.position.copy(W(-(Wd + P.a1) - 0.01, (P.h0 + P.h1) / 2 + 0.08, (P.b0 + P.b1) / 2)); h.add(fan);
  const lw = label('Wärmepumpe', { size: 0.3 }); lw.position.copy(W(-(Wd + P.a1) - 0.2, P.h1 + 0.4, (P.b0 + P.b1) / 2)); h.add(lw);
  applyGaCut();
}
function buildGate(h, gi) {
  const C = CFG.ga, T = TORE[C.tor], H = C.torH, gc = gateCalc(C.tor), b0 = gc.behind ? gc.gb[0] + T.side : gc.gb[0], b1 = gc.behind ? gc.gb[1] - T.side : gc.gb[1], X = x => gi.a(x);
  h.add(bx(X(0.06), X(0.02), b0, b1, 0.02, H, GIM.ghost, false));                                     // geschlossen (durchscheinend)
  for (const [c0, c1] of [[b0 - T.side, b0], [b1, b1 + T.side]]) h.add(bx(X(0.10), X(0), c0, c1, 0, H + (C.tor === 'roll' ? rollD(H) : 0.15), GIM.steel));
  for (const z of torZones(C.tor, gi)) { const pts = []; for (let x = z.x0; x <= z.x1 + 1e-9; x += 0.05) pts.push([X(x), z.bot(x)]); for (let x = z.x1; x >= z.x0 - 1e-9; x -= 0.05) pts.push([X(x), z.top(x)]); h.add(profA(pts, gi.bG0, gi.bG1, GIM.env)); }
  if (C.tor === 'sek') {
    h.add(bx(X(H + 0.15), X(0.10), b0, b1, H + 0.08, H + 0.12, GIM.leaf));                             // Blatt offen, waagrecht
    for (const c of [b0 - 0.05, b1]) h.add(bx(X(H + 0.5), X(0), c, c + 0.05, H + 0.05, H + 0.15, GIM.steel));
    h.add(bx(X(H + 1.0), X(0.05), gi.bc - 0.03, gi.bc + 0.03, H + 0.18, H + 0.24, GIM.steel));         // Antriebsschiene
    h.add(bx(X(H + 1.05), X(H + 0.75), gi.bc - 0.15, gi.bc + 0.15, H + 0.05, H + 0.30, GIM.steel));     // Antrieb
  } else if (C.tor === 'dach') {
    const xa = 0.45, za = gi.xC(xa) - 0.15, xb = xa + H * gi.cosA, zb = gi.xC(xb) - 0.15;
    h.add(slopeBox(X(xa), za, X(xb), zb, b0, b1, 0.045, GIM.leaf));                                     // Blatt parallel zu den Sparren
    for (const c of [b0 - 0.05, b1]) h.add(slopeBox(X(0.1), H, X(xb + 0.3), gi.xC(xb + 0.3) - 0.1, c, c + 0.05, 0.08, GIM.steel));
  } else {
    const D = rollD(H), m = new THREE.Mesh(new THREE.CylinderGeometry(D / 2 - 0.03, D / 2 - 0.03, b1 - b0, 24), GIM.leaf);
    m.rotation.x = Math.PI / 2; m.position.copy(W(-X(D / 2 + 0.02), H + D / 2, (b0 + b1) / 2)); m.castShadow = true; h.add(m);
  }
  const l = label(T.short, { size: 0.24 }); l.position.copy(W(-X(0.5), H + 0.6, gi.bc)); h.add(l);
}
function buildGaCar(h, gi) {
  const R = gaCarCalc(), C = CFG.ga, T = MY_T;
  const d = C.doors ? [R.driver.front, R.driver.rear, R.pass.front, R.pass.rear] : null;
  const m = carMesh(GIM.car, T, d), xc = (R.xt + R.xw) / 2;
  m.position.copy(W(-gi.a(xc), 0, R.bc)); m.rotation.y = C.carRev ? Math.PI / 2 : -Math.PI / 2;
  if (C.heck) { // Heckklappe offen: Drehpunkt am Dach, Spitze über dem Heck
    const L2 = T.L / 2, p = [1.60, L2 - 0.95], q = [GI.heckH, L2 + 0.15], dy = q[0] - p[0], dz = q[1] - p[1], len = Math.hypot(dy, dz);
    const tg = new THREE.Mesh(new THREE.BoxGeometry(T.B - 0.25, 0.05, len), R.heckLoft < 0.05 ? GIM.bad : GIM.car);
    tg.position.set(0, (p[0] + q[0]) / 2, (p[1] + q[1]) / 2); tg.rotation.x = -Math.atan2(dy, dz); m.add(tg);
  }
  if (R.hits.length) { const bad = new THREE.Mesh(new THREE.BoxGeometry(T.B + 2 * T.mir, 0.05, T.L), GIM.bad); bad.position.set(0, 1.7, 0); m.add(bad); }
  h.add(m);
}
const GA_VIEWS = ['gaIn', 'gaPlan', 'gaCut'];
function applyGaCut() {
  if (!GA_CUT) return; const v = ST.view;
  GA_CUT.roof.visible = v !== 'gaPlan';
  GA_CUT.street.visible = v !== 'gaCut'; GA_CUT.kam.visible = v !== 'gaCut';
  GA_CUT.hof.visible = true; req();
}
function podestTop() { return (VP.podest.steps + 1) * (2.74 + CFG.haus.floor0) / 17; } // Außentreppe mit 17 gleichen Steigungen
function buildPodest(g) {
  const P = VP.podest, n = P.steps + 1, zTop = podestTop();   // Außentreppe mit 17 gleichen Steigungen: 13 Stahlstufen, Podest, 2 Betonstufen zum Hof
  g.add(box(P.u0, P.u1, P.v0, P.v1, 0, zTop, MAT.concrete));
  for (let i = 1; i <= P.steps; i++) g.add(box(P.u0, P.u1, P.v1, P.v1 + i * P.stepD, 0, zTop * (n - i) / n, MAT.concrete));
  const rl = (a, b, h) => { const du = b[0] - a[0], dv = b[1] - a[1], L = Math.hypot(du, dv), m = new THREE.Mesh(new THREE.BoxGeometry(L, 0.04, 0.12), MAT.larch); m.position.copy(W((a[0] + b[0]) / 2, h, (a[1] + b[1]) / 2)); m.rotation.y = Math.atan2(dv, du); m.castShadow = true; g.add(m); };
  // Sichtschutz über Eck: NW-Seite über Podest und Stufen, Rückseite (zum Giebelweg) bis an die Treppe.
  // Pfosten 9 × 9 cm, waagrechte Lärchenbretter innen, oben Abdeckleiste. Die Stufen zum Hof bleiben auf ganzer Breite frei.
  const sv1 = P.v1 + P.steps * P.stepD, su = P.u0 - 0.06, sv = P.v0 - 0.06, H = zTop + P.screenH;
  for (const v of [sv, (P.v0 + sv1) / 2, sv1 - 0.045]) g.add(box(su - 0.045, su + 0.045, v - 0.045, v + 0.045, 0, H + 0.03, MAT.larchDark));
  for (const u of [(su + P.u1) / 2, P.u1 - 0.045]) g.add(box(u - 0.045, u + 0.045, sv - 0.045, sv + 0.045, 0, H + 0.03, MAT.larchDark));
  for (let z = 0.05; z < H - 0.05; z += 0.12) {
    const z1 = Math.min(H, z + 0.115);
    g.add(box(su + 0.045, su + 0.065, sv + 0.045, sv1, z, z1, MAT.larch));       // NW-Seite
    g.add(box(su + 0.045, P.u1, sv + 0.045, sv + 0.065, z, z1, MAT.larch));      // Rückseite
  }
  g.add(box(su - 0.05, su + 0.07, sv - 0.05, sv1 + 0.01, H, H + 0.03, MAT.larchDark));
  g.add(box(su - 0.05, P.u1, sv - 0.05, sv + 0.07, H, H + 0.03, MAT.larchDark));
}
function buildPavillon(g) {
  const P = CFG.vp.pav, wall = new THREE.Mesh(new THREE.CylinderGeometry(P.r, P.r, 2.1, 8), MAT.pavWood);
  wall.position.copy(W(P.u, 1.05, P.v)); wall.rotation.y = Math.PI / 8; wall.castShadow = wall.receiveShadow = true; g.add(wall);
  const rf = new THREE.Mesh(new THREE.ConeGeometry(P.r + 0.3, 1.1, 8), MAT.pavRoof); rf.position.copy(W(P.u, 2.1 + 0.55, P.v)); rf.rotation.y = Math.PI / 8; rf.castShadow = true; g.add(rf);
  const lp = label('Pavillon', { size: 0.32 }); lp.position.copy(W(P.u, 3.5, P.v)); g.add(lp);
}
function buildBauzaun(g, v0, v1) {
  const L = 3.45, n = Math.max(1, Math.round((v1 - v0) / L)), pl = (v1 - v0) / n;
  for (let i = 0; i < n; i++) {
    const va = v0 + i * pl, vb = va + pl, vm = (va + vb) / 2, u = nwU(vm) + 0.05, z = groundH(u, vm);
    const m = new THREE.Mesh(new THREE.PlaneGeometry(pl - 0.06, 1.9), MAT.mesh.clone()); m.material.map = MAT.mesh.map.clone(); m.material.map.repeat.set((pl - 0.06) / 0.1, 1.9 / 0.25); m.material.map.needsUpdate = true;
    m.rotation.y = Math.PI / 2; m.position.copy(W(u, z + 0.15 + 0.95, vm)); g.add(m);
    if (vm < 19 && i % 4 !== 3) { const r = new THREE.Mesh(new THREE.PlaneGeometry(pl * 0.7, 1.75), MAT.reed); r.rotation.y = Math.PI / 2; r.position.copy(W(u + 0.03, z + 0.15 + 0.9, vm - pl * 0.1)); g.add(r); }
    g.add(box(u - 0.015, u + 0.015, va + 0.02, vb - 0.02, z + 2.06, z + 2.1, MAT.galv, false));
    g.add(box(u - 0.015, u + 0.015, va + 0.02, vb - 0.02, z + 0.15, z + 0.19, MAT.galv, false));
    for (const vv of [va + 0.03, vb - 0.03]) g.add(cyl(u, vv, 0.02, z + 0.12, z + 2.1, MAT.galv, 6));
    g.add(box(u - 0.33, u + 0.33, va - 0.1, va + 0.1, z, z + 0.15, MAT.foot));
  }
}
function buildZaunNW(g) {
  const Z = CFG.vp.zaun, T = ZAUN[Z.typ];
  if (!T || Z.typ === 'kein') return;
  if (Z.typ === 'bau') { buildBauzaun(g, Z.v0, Z.v1); return; }
  const n = Math.max(1, Math.floor((Z.v1 - Z.v0) / T.sp)), im = new THREE.InstancedMesh(new THREE.BoxGeometry(T.bd || 0.022, 1, T.bw), Z.typ === 'stak' ? MAT.larch : MAT.fenceNew, n);
  const M = new THREE.Matrix4(), q = new THREE.Quaternion(), sc = new THREE.Vector3();
  for (let i = 0; i < n; i++) {
    const v = Z.v0 + (i + 0.5) * (Z.v1 - Z.v0) / n, u = nwU(v) + Z.off, z = groundH(u, v), hh = Z.h - 0.05;
    sc.set(1, hh, 1); M.compose(W(u, z + 0.05 + hh / 2, v), q, sc); im.setMatrixAt(i, M);
  }
  im.castShadow = true; im.receiveShadow = true; g.add(im);
  const np = Math.max(1, Math.round((Z.v1 - Z.v0) / 1.9)), T0 = VP.wegNb, tv0 = (T0.v0 + T0.v1) / 2 - 0.55, tv1 = tv0 + 1.1;
  for (let i = 0; i <= np; i++) {
    const v = Z.v0 + (Z.v1 - Z.v0) * i / np, u = nwU(v) + Z.off + 0.06, z = groundH(u, v);
    if (v > tv0 - 0.3 && v < tv1 + 0.3) { if (i < np) { const v2 = Z.v0 + (Z.v1 - Z.v0) * (i + 1) / np; for (const hh of [0.3, Z.h - 0.3]) g.add(box(u - 0.035, u + 0.015, v, v2, z + hh - 0.035, z + hh + 0.035, MAT.larchDark, false)); } continue; } // kein Zaunpfosten im Tor
    g.add(box(u - 0.045, u + 0.045, v - 0.045, v + 0.045, z, z + Z.h + 0.04, MAT.larchDark));
    if (i < np) { const v2 = Z.v0 + (Z.v1 - Z.v0) * (i + 1) / np; for (const hh of [0.3, Z.h - 0.3]) g.add(box(u - 0.035, u + 0.015, v, v2, z + hh - 0.035, z + hh + 0.035, MAT.larchDark, false)); }
  }
  // Tor zum Nachbarn NW vor dem Pavillon (1,1 m): stärkere Pfosten
  if (tv0 > Z.v0 && tv1 < Z.v1) {
    for (const v of [tv0, tv1]) { const u = nwU(v) + Z.off + 0.06; g.add(box(u - 0.06, u + 0.06, v - 0.06, v + 0.06, 0, Z.h + 0.12, MAT.larchDark)); }
    // Torflügel: eigene Querriegel und Z-Strebe auf der Hofseite, Band am Pfosten zum Haus
    const u = nwU((tv0 + tv1) / 2) + Z.off + 0.05, z0 = groundH(u, tv0), a = [tv1 - 0.08, z0 + 0.3], b = [tv0 + 0.08, z0 + Z.h - 0.3];  // Strebe steigt vom Band zum Schloss
    for (const hh of [0.3, Z.h - 0.3]) g.add(box(u - 0.01, u + 0.035, tv0 + 0.06, tv1 - 0.06, z0 + hh - 0.05, z0 + hh + 0.05, MAT.larchDark, false));
    const L = Math.hypot(b[0] - a[0], b[1] - a[1]), st = new THREE.Mesh(new THREE.BoxGeometry(0.035, L, 0.09), MAT.larchDark);
    st.position.copy(W(u + 0.012, (a[1] + b[1]) / 2, (a[0] + b[0]) / 2)); st.rotation.x = Math.atan2(-(b[0] - a[0]), b[1] - a[1]); st.castShadow = true; g.add(st);
    for (const hh of [0.3, Z.h - 0.3]) g.add(box(u + 0.035, u + 0.045, tv1 - 0.35, tv1 - 0.02, z0 + hh - 0.02, z0 + hh + 0.02, MAT.galv, false));
  }
}
function buildNbNW(g) { // Nachbarhaus NW: altes Bauernhaus, Fensterläden, Balkon an der Hofseite (Fotos, Maße geschätzt)
  const N = CFG.vp.nb, F = nbFrame(), h = new THREE.Group();
  h.position.copy(W(N.u, 0, N.v)); h.rotation.y = F.phi;
  h.add(box(0, N.len, -N.dep, 0, 0, N.og, MAT.cream));
  h.add(box(0, N.len, -N.dep, 0, N.og, N.eave, MAT.woodOld));
  h.add(prismU(0, N.len, -N.dep, 0, N.eave, N.eave, N.ridge, MAT.woodOld));
  h.add(roof('u', 0, N.len, -N.dep, 0, N.eave, N.ridge, 1.0, 0.9, MAT.roofNb, 0.26));
  const win = (a0, a1, z0, z1) => { h.add(windowAt('+v', 0, a0, a1, z0, z1)); for (const [b0, b1] of [[a0 - 0.48, a0 - 0.04], [a1 + 0.04, a1 + 0.48]]) h.add(box(b0, b1, 0.0, 0.04, z0, z1, MAT.shutter, false)); };
  for (const a of [1.2, 3.2, 6.2, 8.4]) win(a, a + 0.95, N.floor + 0.9, N.floor + 2.1);
  for (const a of [1.5, 8.4]) win(a, a + 0.95, N.og + 0.9, N.og + 2.1);
  for (const a of [3.6, 6.0]) h.add(windowAt('+v', 0, a, a + 0.95, N.og, N.og + 2.1, true));
  // Balkon über die ganze Hofseite, Brüstung mit Brettern, Zierleiste darunter (Foto)
  const b0 = 0.2, b1 = N.len - 0.2;
  h.add(box(b0, b1, 0, 1.3, N.og - 0.18, N.og, MAT.woodOld));
  h.add(box(b0, b1, 1.24, 1.3, N.og, N.og + 1.0, MAT.woodOld));
  h.add(box(b0, b1, 1.22, 1.3, N.og - 0.4, N.og - 0.18, MAT.woodOld, false));
  for (const a of [b0, b1 - 0.06]) h.add(box(a, a + 0.06, 0, 1.3, N.og, N.og + 1.0, MAT.woodOld));
  // PV-Module auf der Dachseite zum Hof (Foto)
  { const ang = Math.atan2(N.ridge - N.eave, N.dep / 2), L = (N.dep / 2) / Math.cos(ang) * 0.75, pv = new THREE.Mesh(new THREE.BoxGeometry(N.len * 0.8, 0.04, L), MAT.pv);
    pv.position.copy(W(N.len / 2, (N.eave + N.ridge) / 2 + 0.32, -N.dep / 4)); pv.rotation.x = -ang; h.add(pv); }
  // Bank und Grill am Sitzplatz (Fotos)
  h.add(box(2.4, 3.9, 0.35, 0.8, 0.42, 0.47, MAT.white)); h.add(box(2.4, 3.9, 0.35, 0.4, 0.47, 0.9, MAT.white));
  const gr = new THREE.Mesh(new THREE.SphereGeometry(0.28, 12, 8), MAT.grill); gr.position.copy(W(5.6, 0.85, 1.9)); gr.castShadow = true; h.add(gr);
  for (const a of [0, 2.1, 4.2]) h.add(cyl(5.6 + 0.2 * Math.cos(a), 1.9 + 0.2 * Math.sin(a), 0.015, 0, 0.7, MAT.grill, 4));
  const lb = label('Nachbar NW', { size: 0.75 }); lb.position.copy(W(N.len / 2, N.ridge + 1.0, -N.dep / 2)); h.add(lb);
  g.add(h);
  // Schuppen des Nachbarn an der Straße (Holz, rotes Ziegeldach)
  g.add(box(-26.5, -18.8, 23.0, 28.2, 0, 3.0, MAT.woodNb));
  g.add(prismU(-26.5, -18.8, 23.0, 28.2, 3.0, 3.0, 5.0, MAT.woodNb));
  g.add(roof('u', -26.5, -18.8, 23.0, 28.2, 3.0, 5.0, 0.7, 0.6, MAT.roofRed, 0.2));
}
function buildCar(g) {
  const C = VP.car, u0 = C.u - C.B / 2, u1 = C.u + C.B / 2, v0 = C.v - C.L / 2, v1 = C.v + C.L / 2;
  g.add(box(u0, u1, v0, v1, 0.22, 0.95, MAT.car)); g.add(box(u0 + 0.12, u1 - 0.12, C.v - 1.25, C.v + 1.45, 0.95, 1.55, MAT.carGlass));
  for (const [uu, vv] of [[u0 + 0.12, v0 + 0.8], [u1 - 0.12, v0 + 0.8], [u0 + 0.12, v1 - 0.85], [u1 - 0.12, v1 - 0.85]]) { const w = new THREE.Mesh(new THREE.CylinderGeometry(0.34, 0.34, 0.24, 14), MAT.tyre); w.rotation.z = Math.PI / 2; w.position.copy(W(uu, 0.34, vv)); g.add(w); }
}
// Autos auf den Stellplätzen 1–3: einfache Kästen, 4,5 × 1,8 × 1,5 m, Front Richtung Nebengebäude
const CAR_PAINT = [lam(0x2d4a6b), lam(0xb9bcbf), lam(0x8e2f2a)];
function spCars() { // Mitte und Lage je Stellplatz; e = Längsachse Richtung Straße, c = quer Richtung Hof
  const F = garFrame(); return stellplaetze().map(sp => ({ nr: sp.nr, u: sp.pts.reduce((a, q) => a + q[0] / 4, 0), v: sp.pts.reduce((a, q) => a + q[1] / 4, 0), e: F.e, c: F.c }));
}
// einfaches Auto nach Typ; lokal: x quer (+x = Beifahrerseite), v längs, Front Richtung +v. ang = Türwinkel [links vorn, links hinten, rechts vorn, rechts hinten]
function carMesh(paint, T, ang) {
  const g = new THREE.Group(), L2 = T.L / 2, B2 = T.B / 2, hb = T.H * 0.57, hinge = L2 - 1.62;
  g.add(box(-B2, B2, -L2, L2, 0.3, hb, paint));
  g.add(box(-B2 + 0.08, B2 - 0.08, -L2 * 0.5, L2 * 0.42, hb, T.H, paint));
  g.add(box(-B2 + 0.06, B2 - 0.06, -L2 * 0.5 + 0.08, L2 * 0.42 - 0.08, hb + 0.05, T.H - 0.07, MAT.glass, false));
  for (const a of [-1, 1]) g.add(box(a * B2 + (a > 0 ? 0 : -T.mir), a * B2 + (a > 0 ? T.mir : 0), hinge + 0.12, hinge + 0.3, hb, hb + 0.13, MAT.frame, false)); // Spiegel
  for (const a of [-B2 + 0.12, B2 - 0.32]) { g.add(box(a, a + 0.2, L2 - 0.02, L2 + 0.01, hb - 0.2, hb - 0.08, MAT.cream, false)); g.add(box(a, a + 0.2, -L2 - 0.01, -L2 + 0.02, hb - 0.16, hb - 0.06, MAT.box, false)); }
  const wg = new THREE.CylinderGeometry(0.33, 0.33, 0.23, 18); wg.rotateZ(Math.PI / 2);
  for (const su of [-1, 1]) for (const sv of [-(L2 - 0.85), L2 - 0.9]) { const w = new THREE.Mesh(wg, MAT.tyre); w.position.copy(W(su * (B2 - 0.1), 0.33, sv)); w.castShadow = true; g.add(w); }
  if (ang) { // geöffnete Türen: Drehpunkt an der Vorderkante, Tür schwenkt nach außen
    const doors = [[-1, hinge, T.df, ang[0]], [-1, hinge - T.df, T.dr, ang[1]], [1, hinge, T.df, ang[2]], [1, hinge - T.df, T.dr, ang[3]]];
    for (const [sd, hv, Ld, deg] of doors) {
      if (deg < 0.5) continue;
      const piv = new THREE.Group(); piv.position.copy(W(sd * B2, 0, hv)); piv.rotation.y = sd * deg * Math.PI / 180;
      // in der Drehgruppe: Tür liegt entlang +z (= nach hinten), Außenseite bei x = sd * 0.05
      const x0 = sd > 0 ? 0 : -0.05, x1 = sd > 0 ? 0.05 : 0;
      piv.add(box(x0, x1, -Ld, 0, 0.32, hb, paint)); piv.add(box(x0, x1, -Ld + 0.05, -0.05, hb, T.H - 0.1, MAT.glass, false));
      g.add(piv);
    }
  }
  return g;
}
function buildSpCars(g) {
  if (!CFG.vp.cars) return;
  const T = CAR_TYPES[CFG.vp.carType] || CAR_TYPES.kombi, R = parkCalc(), cars = spCars(), fmt2 = x => x.toFixed(2).replace('.', ',');
  cars.forEach((c, i) => {
    const r = R[i], D = CFG.vp.doors, L = D === 'fahrer' || D === 'alle', Rt = D === 'beifahrer' || D === 'alle', ang = D ? [L ? r.left.front : 0, L ? r.left.rear : 0, Rt ? r.right.front : 0, Rt ? r.right.rear : 0] : null;
    const m = carMesh(CAR_PAINT[i % 3], T, ang); m.position.copy(W(c.u, groundH(c.u, c.v), c.v)); m.rotation.y = Math.atan2(c.e[0], -c.e[1]); g.add(m);
  });
  // Maßband: Lücke zwischen den Karosserien (Klammer: zwischen den Spiegeln) und zur Grenze
  const z = 0.06, bar = (p, q, lab) => {
    const L = Math.hypot(q[0] - p[0], q[1] - p[1]); if (L < 0.02) return;
    const m = new THREE.Mesh(new THREE.BoxGeometry(L, 0.02, 0.05), MAT.gate); m.position.copy(W((p[0] + q[0]) / 2, z, (p[1] + q[1]) / 2)); m.rotation.y = Math.atan2(q[1] - p[1], q[0] - p[0]); g.add(m);
    for (const e of [p, q]) g.add(box(e[0] - 0.03, e[0] + 0.03, e[1] - 0.03, e[1] + 0.03, 0, 0.25, MAT.gate, false));
    const lb = label(lab, { size: 0.3, bg: 'rgba(28,36,29,0.88)' }); lb.position.copy(W((p[0] + q[0]) / 2, T.H + 0.45, (p[1] + q[1]) / 2)); g.add(lb);
  };
  const at = (c, d) => [c.u + c.c[0] * d, c.v + c.c[1] * d];
  for (let i = 0; i < cars.length - 1; i++) { const gp = R[i].right.g; bar(at(cars[i], T.B / 2), at(cars[i + 1], -T.B / 2), `${fmt2(gp)} m (Spiegel ${fmt2(gp - 2 * T.mir)})`); }
  { const c0 = cars[0], gp = R[0].left.g; bar(at(c0, -T.B / 2 - gp), at(c0, -T.B / 2), `${fmt2(gp)} m zur Grenze`); }
}
// ---------- Fahrweg in die Garage: Tesla Model Y Standard (Werte aus dem Gedächtnis, bitte prüfen) ----------
// Länge 4,79 m, Breite 1,98 m ohne / 2,13 m mit Spiegeln, Höhe 1,62 m, Radstand 2,89 m, Spur ca. 1,64 m, Wendekreis 12,1 m.
const MY = { L: 4.79, B: 1.92, Bm: 2.129, H: 1.624, wb: 2.89, ro: 0.97, fo: 0.93, track: 1.64, turn: 12.1 };
MY.Rmin = Math.sqrt((MY.turn / 2) ** 2 - MY.wb ** 2) - MY.track / 2;   // kleinster Radius der Hinterachsmitte (≈ 4,5 m)
const DRIVE = { mode: '', path: null, info: null, t: 0, play: false, last: 0, grp: new THREE.Group() };
vpGrp.parent.add(DRIVE.grp);
// Hindernisse in (u, v): tall = Wände, Autos, Zaun (Spiegelbreite zählt), low = Beete, Kanten, Stufen (Karosseriebreite)
function driveObstacles() {
  const F = garFrame(), G = F.G, P = F.P, t = 0.12, ob = [];
  const poly = (name, pts, tall) => ob.push({ name, pts, closed: true, tall });
  const line = (name, pts, tall) => ob.push({ name, pts, closed: false, tall });
  // Garage nach Plan: Außenwände, Technikraum, Kammerl, Torführungen, Werkbank und Ausguss
  { const gi = giGeo(), T = TORE[CFG.ga.tor], A = x => gi.a(x);
    line('Garagenwand', [P(G.W, gi.bG0), P(G.W, 0), P(0, 0), P(0, G.L), P(G.W, G.L), P(G.W, gi.bG1)], true);
    line('SO-Wand innen', [P(gi.aS, gi.b0), P(gi.aS, gi.bK0)], true);
    poly('Technikraum', [P(gi.aTw, 0), P(G.W, 0), P(G.W, gi.bG0), P(gi.aTw, gi.bG0)], true);
    poly('Kammerl', [P(0, gi.bG1), P(G.W, gi.bG1), P(G.W, G.L), P(0, G.L)], true);
    const gc = gateCalc(CFG.ga.tor), g0 = gc.behind ? gc.gb[0] + T.side : gc.gb[0], g1 = gc.behind ? gc.gb[1] - T.side : gc.gb[1];
    poly('Torpfosten', [P(gi.aH - 0.12, gi.bG0), P(G.W, gi.bG0), P(G.W, g0), P(gi.aH - 0.12, g0)], true);
    poly('Torpfosten', [P(gi.aH - 0.12, g1), P(G.W, g1), P(G.W, gi.bG1), P(gi.aH - 0.12, gi.bG1)], true);
    const B = benchRect(gi); if (B) for (const r of B.rects) poly('Werkbank', [P(A(r.x0), r.b0), P(A(r.x1), r.b0), P(A(r.x1), r.b1), P(A(r.x0), r.b1)], true);
    const sk = GI.sink, sx = CFG.ga.sinkX; poly('Ausgussbecken', [P(A(sx - sk.w / 2), gi.bG0), P(A(sx + sk.w / 2), gi.bG0), P(A(sx + sk.w / 2), gi.bG0 + sk.d), P(A(sx - sk.w / 2), gi.bG0 + sk.d)], true); }
  { const W0 = WP_LOC; poly('Wärmepumpe', [P(G.W + W0.a0, W0.b0), P(G.W + W0.a1, W0.b0), P(G.W + W0.a1, W0.b1), P(G.W + W0.a0, W0.b1)], true); }
  poly('Kiesbett Wärmepumpe', kiesWP(), false);
  const H = CFG.haus; poly('Haus', [[H.u0, 0], [H.u1, 0], [H.u1, H.v1], [H.u0, H.v1]], true);
  poly('Außentreppe und Podest', [[-14.84, 9.6], [-9.44, 9.6], [-9.44, 11.15], [-13.54, 11.15], [-13.54, 11.8], [-14.95, 11.8], [-14.95, 9.6]], true); // mit Stufen und Sichtschutz
  { const S = VP.stufe; poly('Stufe Haustür', [[S.u0, S.v0], [S.u1, S.v0], [S.u1, S.v1], [S.u0, S.v1]], false); }
  for (const b of VP.beete) poly(b.name, b.pts, false);
  { const Pv = CFG.vp.pav, n = 8; poly('Pavillon', Array.from({ length: n }, (_, i) => [Pv.u + Pv.r * Math.cos(i * 2 * Math.PI / n), Pv.v + Pv.r * Math.sin(i * 2 * Math.PI / n)]), true); }
  { const [vu, vv] = VP.verteiler; poly('Verteilerkasten', [[vu - 0.45, vv - 0.22], [vu + 0.45, vv - 0.22], [vu + 0.45, vv + 0.22], [vu - 0.45, vv + 0.22]], true); }
  { const Z = CFG.vp.zaun; for (let v = Math.max(Z.v0, 9); v < Z.v1 - 1e-6; v += 2) { const v1 = Math.min(Z.v1, v + 2); line('Zaun NW', [[nwU(v) + Z.off, v], [nwU((v + v1) / 2) + Z.off, (v + v1) / 2], [nwU(v1) + Z.off, v1]], true); } }
  line('Grenze SO', [[boundaryUAt(F.E[1]), F.E[1]], [0.71, 30.17]], true);
  { const A = altzaunGeo(), [mu, mv] = A.mast; line('Zaun der Schwiegereltern', [A.wall, A.post], true); poly('Mast', [[mu - 0.08, mv - 0.08], [mu + 0.08, mv - 0.08], [mu + 0.08, mv + 0.08], [mu - 0.08, mv + 0.08]], true); }
  if (CFG.vp.tonne.on) { const T = tonneGeo(); poly('Tonnenhaus', T.pts, true); if (T.wash && CFG.vp.tonne.kipp) poly('Waschplatz', T.wash, true); }
  if (CFG.vp.hz.on) { const H = hzGeo(), sq = (n, [u, v], r) => poly(n, [[u - r, v - r], [u + r, v - r], [u + r, v + r], [u - r, v + r]], true); // Tor offen
    for (const q of H.segs) line('Hofzaun', [q.a, q.b], true); sq('Torpfosten Hof', H.pL, HZ_P / 2); sq('Torpfosten Hof', H.pR, HZ_P / 2);
    if (H.ped) ob.push({ name: 'Gehtür', pts: [H.ped.a, H.ped.b], closed: false, tall: true, tuer: true });
    if (H.V.typ === 'dreh') for (const h of H.hinge) line('Torflügel offen', [h.p, [h.p[0] + h.o[0] * H.leaf, h.p[1] + h.o[1] * H.leaf]], true); }
  if (CFG.vp.cp.typ) for (const [a, b] of carportGeo().posts) { const c = F.P(a, b); poly('Carport-Pfosten', [[c[0] - 0.06, c[1] - 0.06], [c[0] + 0.06, c[1] - 0.06], [c[0] + 0.06, c[1] + 0.06], [c[0] - 0.06, c[1] + 0.06]], true); }
  if (CFG.vp.cars) { const T = CAR_TYPES[CFG.vp.carType] || CAR_TYPES.kombi; for (const c of spCars()) {
    const f = c.e, l = c.c, a = T.L / 2, b = T.B / 2 + T.mir;
    ob.push({ name: 'Auto auf Platz ' + c.nr, closed: true, tall: true, mg: DRIVE_MARGIN.car, pts: [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([x, y]) => [c.u + f[0] * a * x + l[0] * b * y, c.v + f[1] * a * x + l[1] * b * y]) }); } }
  return ob;
}
// Geometrie: Abstand zweier Polygone / Polylinien (0 bei Überschneidung)
function segDist(p, q, a, b) {
  const d = (x, s0, s1) => { const dx = s1[0] - s0[0], dy = s1[1] - s0[1], L2 = dx * dx + dy * dy; let t = L2 ? ((x[0] - s0[0]) * dx + (x[1] - s0[1]) * dy) / L2 : 0; t = Math.max(0, Math.min(1, t)); return Math.hypot(s0[0] + t * dx - x[0], s0[1] + t * dy - x[1]); };
  const cr = (o, a1, b1) => (a1[0] - o[0]) * (b1[1] - o[1]) - (a1[1] - o[1]) * (b1[0] - o[0]);
  const d1 = cr(a, b, p), d2 = cr(a, b, q), d3 = cr(p, q, a), d4 = cr(p, q, b);
  if (((d1 > 0) !== (d2 > 0)) && ((d3 > 0) !== (d4 > 0))) return 0;
  return Math.min(d(p, a, b), d(q, a, b), d(a, p, q), d(b, p, q));
}
function obDist(car, o) {
  if (o.closed) { if (inPoly(o.pts[0][0], o.pts[0][1], car)) return 0; for (const p of car) if (inPoly(p[0], p[1], o.pts)) return 0; }
  let m = Infinity; const n = o.pts.length, segs = o.closed ? n : n - 1;
  for (let i = 0; i < 4; i++) { const p = car[i], q = car[(i + 1) % 4]; for (let j = 0; j < segs; j++) { m = Math.min(m, segDist(p, q, o.pts[j], o.pts[(j + 1) % n])); if (m === 0) return 0; } }
  return m;
}
function carRect(x, y, th, hw) { const c = Math.cos(th), s = Math.sin(th), f = [c, s], l = [-s, c], b = -MY.ro, fr = MY.wb + MY.fo;
  return [[b, -hw], [fr, -hw], [fr, hw], [b, hw]].map(([a, w]) => [x + f[0] * a + l[0] * w, y + f[1] * a + l[1] * w]); }
const DRIVE_MARGIN = { tall: 0.10, low: 0.05, car: 0.50 }; // car: Abstand zu den Autos auf den Stellplätzen (Spiegel bis Spiegel)
function poseClear(x, y, th, ob) { // kleinster Abstand (über Sollabstand) und das nächste Hindernis
  const rt = carRect(x, y, th, MY.Bm / 2), rl = carRect(x, y, th, MY.B / 2);
  let m = Infinity, who = null;
  for (const o of ob) { const bb = o.bb; if (bb && (bb[0] > x + 4.3 || bb[2] < x - 4.3 || bb[1] > y + 4.3 || bb[3] < y - 4.3)) continue;
    const d = obDist(o.tall ? rt : rl, o) - (o.mg != null ? o.mg : o.tall ? DRIVE_MARGIN.tall : DRIVE_MARGIN.low); if (d < m) { m = d; who = o; } }
  return { m, who };
}
// Bogen-Schritt der Hinterachsmitte: s mit Vorzeichen (vorwärts > 0), k = Krümmung
function arcStep(x, y, th, s, k) { if (Math.abs(k) < 1e-9) return [x + s * Math.cos(th), y + s * Math.sin(th), th];
  const t1 = th + k * s; return [x + (Math.sin(t1) - Math.sin(th)) / k, y - (Math.cos(t1) - Math.cos(th)) / k, t1]; }
// Suche (Hybrid-A*) rückwärts von der Endstellung in der Garage bis auf die Straße. mode: 'vor' | 'rueck'
function planDrive(mode) { // 'vor' / 'rueck' = einparken; 'ausV' / 'ausR' = ausparken (stand vorwärts / rückwärts in der Garage)
  const exit = mode === 'ausV' || mode === 'ausR', noseIn = mode === 'vor' || mode === 'ausV';
  const F = garFrame(), G = F.G, ob = driveObstacles(), t = 0.12;
  for (const o of ob) { const us = o.pts.map(p => p[0]), vs = o.pts.map(p => p[1]); o.bb = [Math.min(...us), Math.min(...vs), Math.max(...us), Math.max(...vs)]; }
  const gi = giGeo(), bm = gi.bc + CFG.ga.carOff, gap = CFG.ga.carGap; // Lage im Tesla-Stellplatz der Garage (Tab Garage)
  const thIn = Math.atan2(-F.c[1], -F.c[0]);       // Blick in die Garage (Richtung SO-Wand)
  let x0, y0, th0;
  if (noseIn) { const a = gi.aS + gap + MY.wb + MY.fo; [x0, y0] = F.P(a, bm); th0 = thIn; }
  else { const a = gi.aS + gap + MY.ro; [x0, y0] = F.P(a, bm); th0 = thIn + Math.PI; }
  const kmax = 1 / MY.Rmin, KS = [-kmax, -kmax / 2, 0, kmax / 2, kmax], STEP = 0.5, RES = 0.2, NTH = 72;
  const norm = a => { a %= 2 * Math.PI; return a < 0 ? a + 2 * Math.PI : a; };
  const key = (x, y, th, d) => `${Math.round(x / RES)},${Math.round(y / RES)},${Math.round(norm(th) / (2 * Math.PI / NTH)) % NTH},${d}`;
  const vEnd = 31.6, inBox = (x, y) => x > -18 && x < 4 && y > 8.5 && y < 35.5;
  // Zustand: x, y, th; d = Fahrtrichtung der echten Fahrt im zuletzt gefahrenen Stück (+1 vor, −1 zurück)
  // Einparken: Suche rückwärts in der Zeit, dFirst = letzte echte Fahrtrichtung in die Garage. Ausparken: Suche vorwärts in der Zeit, dFirst = erste Fahrtrichtung aus der Garage.
  const dFirst = exit ? (noseIn ? -1 : 1) : (noseIn ? 1 : -1), sgn = exit ? 1 : -1;
  const start = { x: x0, y: y0, th: th0, d: dFirst, g: 0, par: null, sw: 0 };
  const open = [start], seen = new Map([[key(x0, y0, th0, dFirst), 0]]);
  const push = (n) => { open.push(n); let i = open.length - 1; while (i > 0) { const p = (i - 1) >> 1; if (open[p].f <= open[i].f) break; [open[p], open[i]] = [open[i], open[p]]; i = p; } };
  const pop = () => { const top = open[0], last = open.pop(); if (open.length) { open[0] = last; let i = 0; for (;;) { const l = 2 * i + 1, r = l + 1; let m = i; if (l < open.length && open[l].f < open[m].f) m = l; if (r < open.length && open[r].f < open[m].f) m = r; if (m === i) break; [open[m], open[i]] = [open[i], open[m]]; i = m; } } return top; };
  start.f = Math.max(0, vEnd - y0); open.length = 0; push(start);
  let goal = null, it = 0;
  while (open.length && it < 400000) {
    const n = pop(); it++;
    if (n.y >= vEnd && n.d === 1 && (exit ? Math.sin(n.th) > 0.6 : Math.sin(n.th) < -0.6)) { goal = n; break; }  // auf der Straße, vorwärts: Richtung Hof (einparken) bzw. aus dem Hof hinaus (ausparken)
    for (const d of [1, -1]) for (const k of KS) {
      // echte Fahrt mit Richtung d endet in n; in der Suche fahren wir sie rückwärts (−d)
      let x = n.x, y = n.y, th = n.th, ok = true, mn = Infinity;
      for (let s = 0; s < STEP - 1e-9; s += 0.25) { [x, y, th] = arcStep(x, y, th, sgn * d * 0.25, k); if (!inBox(x, y)) { ok = false; break; }
        const c = poseClear(x, y, th, ob); if (c.m < 0) { ok = false; break; } mn = Math.min(mn, c.m); }
      if (!ok) continue;
      const sw = d !== n.d, g = n.g + STEP * (d < 0 ? 1.4 : 1) + (sw ? 6 : 0) + (k ? 0.05 : 0) + (mn < 0.15 ? 0.3 : 0);
      if (n.par === null && d !== dFirst) continue;                  // letzte Bewegung in die Garage: vor- bzw. rückwärts
      const kk = key(x, y, th, d); if (seen.has(kk) && seen.get(kk) <= g) continue; seen.set(kk, g);
      push({ x, y, th, d, k, g, f: g + Math.max(0, vEnd - y) * 1.2, par: n, sw: n.sw + (sw ? 1 : 0) });
    }
  }
  if (!goal) return { ok: false, it };
  // Pfad in echter Fahrtrichtung: von der Straße zur Garage
  const nodes = []; for (let n = goal; n; n = n.par) nodes.push(n);
  if (exit) { // echte Fahrt von der Garage zur Straße: Stück von nodes[i] nach nodes[i+1] mit Richtung und Lenkung des Kindes
    nodes.reverse(); const pts = [];
    for (let i = 0; i < nodes.length - 1; i++) { const n = nodes[i], c = nodes[i + 1]; let x = n.x, y = n.y, th = n.th;
      for (let s = 0; s < STEP - 1e-9; s += 0.05) { pts.push({ x, y, th, d: c.d }); [x, y, th] = arcStep(x, y, th, c.d * 0.05, c.k || 0); } }
    const L = nodes.at(-1); pts.push({ x: L.x, y: L.y, th: L.th, d: L.d });
    return { ok: true, it, pts, ob, switches: goal.sw };
  }
  const pts = [];
  for (let i = 0; i < nodes.length; i++) { const n = nodes[i], nx = nodes[i + 1]; if (!nx) { pts.push({ x: n.x, y: n.y, th: n.th, d: n.d }); break; }
    // Stück von n nach nx wird in echter Richtung n.d?: Bewegung, die in nx endet, hatte Richtung nx.d... (Suchkante par→kind = echte Fahrt kind→par)
    let x = n.x, y = n.y, th = n.th; for (let s = 0; s < STEP - 1e-9; s += 0.05) { pts.push({ x, y, th, d: n.d }); [x, y, th] = arcStep(x, y, th, n.d * 0.05, n.k || 0); } }
  return { ok: true, it, pts, ob, switches: goal.sw };
}
// Anzeige: Spur (Umriss alle 0,5 m), Auto, Auswertung
const DRIVE_MAT = { f: new THREE.LineBasicMaterial({ color: 0x2e7d4f, transparent: true, opacity: 0.55 }), r: new THREE.LineBasicMaterial({ color: 0xc0602a, transparent: true, opacity: 0.6 }) };
const MY_T = { B: MY.B, mir: (MY.Bm - MY.B) / 2, L: MY.L, H: MY.H, df: 1.1, dr: 0.9 };
const DRIVE_CACHE = new Map();
function driveKey(mode) { return JSON.stringify([mode, CFG.vp.cp.typ, CFG.vp.spN, CFG.vp.spW, CFG.vp.carType, CFG.vp.cars, CFG.vp.garage, CFG.vp.zaun, CFG.vp.pav, CFG.ga, CFG.vp.altzaun, CFG.vp.hz.on && [CFG.vp.hz.v, CFG.vp.hz.ped, CFG.vp.hz.vars[CFG.vp.hz.v]], CFG.vp.tonne.on && tonneGeo().pts, CFG.vp.tonne.wash, CFG.vp.tonne.kipp]); }
function driveEval(pts, ob) { // kleinste echte Abstände je Hindernis (Wände/Autos/Zaun mit Spiegeln, Beete/Kanten mit Karosserie)
  const best = new Map();
  for (let i = 0; i < pts.length; i += 2) { const q = pts[i], rt = carRect(q.x, q.y, q.th, MY.Bm / 2), rl = carRect(q.x, q.y, q.th, MY.B / 2);
    for (const o of ob) { const bb = o.bb; if (bb[0] > q.x + 4.3 || bb[2] < q.x - 4.3 || bb[1] > q.y + 4.3 || bb[3] < q.y - 4.3) continue;
      const d = obDist(o.tall ? rt : rl, o), b = best.get(o.name); if (!b || d < b.d) best.set(o.name, { d, tall: o.tall }); } }
  return [...best.entries()].sort((a, b) => a[1].d - b[1].d);
}
function driveSegs(pts) { const s = []; for (let i = 1; i < pts.length; i++) { const q = pts[i - 1], L = Math.hypot(pts[i].x - q.x, pts[i].y - q.y);
  if (!s.length || s.at(-1).d !== q.d) s.push({ d: q.d, len: 0 }); s.at(-1).len += L; } return s; }
function drivePoseAt(t) { const P = DRIVE.path.pts, f = Math.max(0, Math.min(1, t)) * (P.length - 1), i = Math.min(P.length - 2, Math.floor(f)), k = f - i, a = P[i], b = P[i + 1];
  let dth = b.th - a.th; dth = Math.atan2(Math.sin(dth), Math.cos(dth)); return { x: a.x + (b.x - a.x) * k, y: a.y + (b.y - a.y) * k, th: a.th + dth * k, d: a.d }; }
function placeDriveCar() {
  if (!DRIVE.car || !DRIVE.path) return;
  const q = drivePoseAt(DRIVE.t), off = MY.L / 2 - MY.ro, cx = q.x + Math.cos(q.th) * off, cy = q.y + Math.sin(q.th) * off;
  DRIVE.car.position.copy(W(cx, groundH(cx, cy), cy)); DRIVE.car.rotation.y = Math.atan2(-Math.cos(q.th), Math.sin(q.th));
  const el = $('drT'); if (el && document.activeElement !== el) el.value = String(Math.round(DRIVE.t * 1000));
  req();
}
function renderDrive() { renderDrive0(); const e = $('hzDr'), i = $('drInfo'); if (e && i) e.innerHTML = i.innerHTML; panelEl.querySelectorAll('[data-hzdr]').forEach(b => b.setAttribute('aria-pressed', String(!!DRIVE.mode && b.dataset.hzdr === DRIVE.mode))); }
function renderDrive0() {
  clearGroup(DRIVE.grp); DRIVE.car = null;
  const info = $('drInfo'); if (!info) return;
  [['drV', 'vor'], ['drR', 'rueck'], ['drAV', 'ausV'], ['drAR', 'ausR']].forEach(([id, m]) => $(id).setAttribute('aria-pressed', String(m === DRIVE.mode)));
  if (!DRIVE.mode) { info.textContent = 'Kein Fahrweg gewählt. Das schwarze Auto steht im Hof.'; req(); return; }
  const R = DRIVE.path;
  if (!R) { info.textContent = 'Rechne Fahrweg …'; return; }
  if (!R.ok) { info.innerHTML = '<span class="pill bad">kein Weg gefunden</span> Mit diesen Annahmen passt das Auto nicht hinein, auch nicht mit Rangieren.'; req(); return; }
  const P = R.pts;
  for (let i = 0; i < P.length; i += 10) { const q = P[i], r = carRect(q.x, q.y, q.th, MY.B / 2), z = 0.04;
    const g = new THREE.BufferGeometry().setFromPoints(r.concat([r[0]]).map(([u, v]) => W(u, groundH(u, v) + z, v))); DRIVE.grp.add(new THREE.Line(g, q.d > 0 ? DRIVE_MAT.f : DRIVE_MAT.r)); }
  { const g = new THREE.BufferGeometry().setFromPoints(P.map(q => W(q.x, groundH(q.x, q.y) + 0.05, q.y))); DRIVE.grp.add(new THREE.Line(g, new THREE.LineBasicMaterial({ color: 0x1c1e21 }))); }
  DRIVE.car = carMesh(MAT.car, MY_T, null); DRIVE.grp.add(DRIVE.car); placeDriveCar();
  const segs = driveSegs(P), ev = driveEval(P, R.ob), f2 = x => x.toFixed(2).replace('.', ',');
  const segTxt = segs.map((s, i) => `${i + 1}. ${s.d > 0 ? 'vorwärts' : 'rückwärts'} ${f2(s.len)} m`).join(' · ');
  const tight = ev.slice(0, 4).map(([n, o]) => `<tr><td>${n}</td><td class="n">${f2(o.d)} m</td><td class="small muted">${o.tall ? 'mit Spiegeln' : 'Karosserie'}</td></tr>`).join('');
  const pc = ev.filter(([n]) => n.startsWith('Auto auf Platz')).sort((x, y) => x[1].d - y[1].d)[0];
  info.innerHTML = `<b>${segs.length} ${segs.length === 1 ? 'Zug' : 'Züge'}</b>, ${segs.length - 1} Richtungswechsel: ${segTxt}.${pc ? ` Nächstes geparktes Auto: ${pc[0].replace('Auto auf ', '')} mit ${f2(pc[1].d)} m (Spiegel bis Spiegel).` : ''}<div class="tablewrap" style="margin-top:6px"><table><tr><th>Engste Stellen</th><th>Abstand</th><th></th></tr>${tight}</table></div>`;
  req();
}
let driveTimer = 0;
function showDrive(mode) {
  DRIVE.mode = mode; DRIVE.play = false; DRIVE.t = 0;
  const key = driveKey(mode);
  DRIVE.path = mode ? (DRIVE_CACHE.get(key) || null) : null; DRIVE.key0 = key;
  buildVorplatz(); renderDrive();
  if (mode && !DRIVE.path) { clearTimeout(driveTimer); driveTimer = setTimeout(() => { if (DRIVE.mode !== mode) return; const r = planDrive(mode); DRIVE_CACHE.set(key, r); if (DRIVE.mode === mode && driveKey(mode) === key) { DRIVE.path = r; renderDrive(); } }, 60); }
}
function driveStep(now) {
  if (!DRIVE.play || !DRIVE.path || !DRIVE.path.ok) { DRIVE.last = 0; return false; }
  const dt = DRIVE.last ? Math.min(0.1, (now - DRIVE.last) / 1000) : 0; DRIVE.last = now;
  const len = DRIVE.path.pts.length * 0.05; DRIVE.t = Math.min(1, DRIVE.t + dt * 1.6 / len);
  placeDriveCar(); if (DRIVE.t >= 1) { DRIVE.play = false; DRIVE.last = 0; $('drPlay').textContent = '▶ Abspielen'; }
  return true;
}
// ---------- Rundgang draußen: begehbarer Boden und Hindernisse (Hauskoordinaten x = u + Hauslänge, y = v) ----------
let WALK_OB = null;
function walkObstacles() {
  if (WALK_OB) return WALK_OB;
  const ob = driveObstacles().filter(o => o.tall && o.name !== 'Haus' && o.name !== 'Außentreppe und Podest' && !o.tuer), T = CFG.terrasse, vT = -T.depth;
  const line = (name, pts) => ob.push({ name, pts, closed: false, tall: true }), poly = (name, pts) => ob.push({ name, pts, closed: true, tall: true });
  line('Grenze SO', CFG.boundary.slice().reverse());
  { const Q = VP.podest, sv1 = Q.v1 + Q.steps * Q.stepD, su = Q.u0 - 0.06, sv = Q.v0 - 0.06, H = CFG.haus;   // Sichtschutz am Podest, Wangen der Außentreppe
    line('Sichtschutz Podest', [[su, sv1], [su, sv], [Q.u1, sv]]);
    for (const y of [H.v1 + 0.53, H.v1 + 1.47]) line('Wange Außentreppe', [[H.u0 + 0.02, y], [-9.44, y]]); }
  line('Geländer Terrasse', [[T.uA, 0], [T.uA, vT], [T.over, vT], [T.over, vT + Math.min(T.sideRail, T.depth - 0.2)]]);
  if (CFG.sauna.on) saunaWalkOb(line, poly);
  if (CFG.vp.b1.zaun) poly('Beet 1 mit Zaun', VP.beete.find(b => b.id === 'B1').pts);
  if (CFG.vp.b3.on) { const R = trampRect(); poly('Trampolin', [[R.u0, R.v0], [R.u1, R.v0], [R.u1, R.v1], [R.u0, R.v1]]); }
  if (CFG.vp.car && !DRIVE.mode) { const C = VP.car; poly('Auto im Hof', [[C.u - C.B / 2, C.v - C.L / 2], [C.u + C.B / 2, C.v - C.L / 2], [C.u + C.B / 2, C.v + C.L / 2], [C.u - C.B / 2, C.v + C.L / 2]]); }
  for (const o of ob) { const us = o.pts.map(p => p[0]), vs = o.pts.map(p => p[1]); o.bb = [Math.min(...us), Math.min(...vs), Math.max(...us), Math.max(...vs)]; }
  return (WALK_OB = ob);
}
// Sauna im Rundgang: Wände als Linien mit Lücken an den Türen, Bänke und Ofen als Flächen (lokale Achsen der Sauna)
function saunaGeo() {
  const S = CFG.sauna, SP = SAUNA_P, w = SP.w, B = S.B, T = S.T, zS0 = S.vr ? 2 * w + SP.dv : w, sd = T - w - zS0, fw = SP.fw;
  const winZ0 = S.win === 'eck' ? T - w - fw : S.win === 'mitte' ? zS0 + sd / 2 - fw / 2 : T - w - 0.1 - fw;
  const oz = Math.max(zS0 + 0.25, Math.min(T - w - 0.25, S.ofen === 'tuer' ? zS0 + 0.45 : S.ofen === 'hinten' ? T - w - 0.26 : winZ0 - 0.35));
  return { w, B, T, zS0, sd, oz, winZ0, dO: S.vr ? [B / 2 - 0.45, B / 2 + 0.45] : [w + 0.1, w + 0.8], dS: [w + 0.1, w + 0.8], zt: w + SP.dv + w / 2, up: SP.Hc - 1.05 };
}
function saunaWalkOb(line, poly) {
  const S = CFG.sauna, F = saunaFrame(), G = saunaGeo(), e = SAUNA_P.e, { w, B, T, zS0, oz, dO, dS, zt } = G;
  const L = (a, b) => line('Sauna', [F.P(a[0], a[1]), F.P(b[0], b[1])]);
  const Q = (name, x0, x1, z0, z1) => poly(name, [[x0, z0], [x1, z0], [x1, z1], [x0, z1]].map(([x, z]) => F.P(x, z)));
  L([-e, w / 2], [dO[0], w / 2]); L([dO[1], w / 2], [B + e, w / 2]); L([-e, T - w / 2], [B + e, T - w / 2]);
  L([w / 2, -e], [w / 2, T + e]); L([B - w / 2, -e], [B - w / 2, T + e]);
  if (S.vr) { L([-e, zt], [dS[0], zt]); L([dS[1], zt], [B + e, zt]); Q('Bank im Vorraum', B - w - 0.4, B - w, w + 0.15, w + SAUNA_P.dv - 0.15); }
  Q('Saunabänke', B - w - 1.05, B - w, zS0, T - w);
  Q('Saunaofen', w + 0.06, w + 0.39, oz - 0.2, oz + 0.2);
}
// Begehbare Höhe in und vor der Sauna (Modellhöhe) oder null
function saunaWalkH(u, v) {
  if (!CFG.sauna.on) return null;
  const F = saunaFrame(), S = CFG.sauna, q = saunaFrame().local(u, v);
  if (q.x >= 0 && q.x <= S.B && q.z >= 0 && q.z <= S.T) return F.zF;
  if (Math.abs(q.x - F.doorX) > 0.5 || !F.nS) return null;
  const sh = F.rise / F.nS, z00 = F.rise < 0 ? -1.0 : 0;
  if (F.rise < 0 && q.z < 0 && q.z >= -1.0) return F.zF - 0.02;          // Podest vor der Tür
  if (q.z < z00 && q.z >= z00 - 0.28 * (F.nS - 1)) return F.zF - Math.ceil((z00 - q.z) / 0.28 - 1e-9) * sh;
  return null;
}
function walkBlocked(x, y, r = 0.22) {
  const u = x - OFF_X, v = y;
  for (const o of walkObstacles()) {
    const b = o.bb; if (u < b[0] - r || u > b[2] + r || v < b[1] - r || v > b[3] + r) continue;
    if (o.closed && inPoly(u, v, o.pts)) return true;
    const n = o.pts.length, segs = o.closed ? n : n - 1;
    for (let j = 0; j < segs; j++) if (segDist([u, v], [u, v], o.pts[j], o.pts[(j + 1) % n]) < r) return true;
  }
  return false;
}
// Boden draußen (Höhe ab FFB EG) oder null, wo man nicht hingehen kann: außerhalb des Grundstücks (außer der Straße) und im Bach
function walkGround(x, y) {
  const u = x - OFF_X, v = y;
  if (!(inPoly(u, v, CFG.parcel) || (v > 29.8 && v < 36.5 && u > -45 && u < 45))) return null;
  if (v < waterV(u) + 0.3) return null;
  const Q = VP.podest, f0 = CFG.haus.floor0;   // Betonpodest und Stufen zum Hof (gleiche Steigung wie die Außentreppe)
  if (u > Q.u0 && u < Q.u1 + 0.05 && v > Q.v0 && v < Q.v1 + Q.steps * Q.stepD) { const n = Q.steps + 1, i = v <= Q.v1 ? 0 : Math.ceil((v - Q.v1) / Q.stepD - 1e-9); return podestTop() * (n - i) / n - f0; }
  if (CFG.stair.on) { const P = stairPlan(), T = CFG.terrasse;   // Treppe zum Bach: Podest oben und Stufen
    if (u > T.over && u < kalkU0() && v > P.vTop && v < 0.02) return P.top - f0;
    if (u > P.bb[0] - 0.5 && u < P.bb[1] + 0.5 && v > P.bb[2] - 0.5 && v < P.bb[3] + 0.5) { const pr = stairProj(P, u, v); if (pr.d <= CFG.stair.w / 2 + 0.02 && pr.s > -0.02 && pr.s < P.L) return stairZ(P, pr.s) - f0; } }
  { const hs = saunaWalkH(u, v); if (hs !== null) return hs - f0; }
  return surfaceH(u, v) - f0;
}
// ---------- Carport über den Stellplätzen 1–3, vor dem Giebel des Nebengebäudes zur Straße ----------
// Lokal im Rahmen des Nebengebäudes: a = quer ab SO-Wand Richtung Hof, b = längs ab Giebel zum Haus.
// Pultdach: Hochseite am Giebel (hinter dem Dachüberstand), Gefälle zur Straße. Satteldach: First in Verlängerung
// und auf Höhe des Garagenfirsts, Traufhöhe an den Pfosten fest, Neigung ergibt sich aus der Breite.
function carportGeo() {
  const F = garFrame(), G = F.G, w = CFG.vp.spW, C = CFG.vp.cp, sEnd = 0.1 + CFG.vp.spN * w;
  const fit = sEnd + 0.1 <= G.W;                                     // Stellplätze nicht breiter als die Garage: Carport genau so breit wie die Garage
  const aL = fit ? 0.06 : -0.05, aR = fit ? G.W - 0.06 : Math.max(G.W, sEnd) + 0.15;   // Pfostenachsen SO und Hofseite
  const b0 = G.L + G.oh, bS = G.L + 0.7 + 5.0 + 0.2, bEnd = bS + 0.3;  // Anschluss hinter dem Garagenüberstand, Pfosten 20 cm hinter den Stellplätzen
  const posts = [[aL, bS], [aR, bS]]; if (aR > G.W + 0.2) posts.push([aR, G.L + 0.15]);
  const g = { F, G, C, aL, aR, b0, bS, bEnd, posts, fit, ov: fit ? G.oh + 0.06 : 0.3 };
  if (C.typ === 'pult') { g.hHigh = C.pultH; g.hLow = C.pultH - (bEnd - b0) * Math.tan(C.pultDeg * Math.PI / 180); }
  if (C.typ === 'sattel') { const half = (aR - aL) / 2; g.eave = fit ? G.eave + 0.06 * Math.tan(Math.atan2(G.ridge - G.eave, G.W / 2)) : C.sattelTr; g.ridge = G.ridge; g.deg = Math.atan2(G.ridge - g.eave, half) * 180 / Math.PI; g.edge = g.eave - g.ov * Math.tan(g.deg * Math.PI / 180); g.ridgeA = (aL + aR) / 2; }
  return g;
}
function buildCarport(g) {
  const C = CFG.vp.cp; if (!C.typ) return;
  const K = carportGeo(), F = K.F, P = 0.12;
  const h = new THREE.Group(); h.position.copy(W(F.O[0], 0, F.O[1])); h.rotation.y = F.phi; g.add(h);
  const A = a => -a;  // lokale u-Achse der Gruppe = −a
  const post = (a, b, top) => h.add(box(A(a) - P / 2, A(a) + P / 2, b - P / 2, b + P / 2, 0, top, MAT.larchDark));
  if (C.typ === 'pult') {
    const tan = Math.tan(C.pultDeg * Math.PI / 180), hAt = b => K.hHigh - (b - K.b0) * tan, th = 0.16;
    for (const [a, b] of K.posts) post(a, b, hAt(b) - th - 0.2);
    // Pfetten quer (Straßenseite auf den Pfosten, Garagenseite an der Giebelwand bzw. auf dem Pfosten)
    for (const b of [K.bS, K.b0 + 0.1]) h.add(box(A(K.aR + K.ov), A(K.aL - K.ov), b - 0.08, b + 0.08, hAt(b) - th - 0.2, hAt(b) - th, MAT.larch));
    if (K.posts.length > 2) h.add(box(A(K.aR) - 0.08, A(K.aR) + 0.08, K.posts[2][1], K.bS, hAt(K.bS) - th - 0.2, hAt(K.bS) - th, MAT.larch));
    // Sparren und Dachhaut (Blech, grau)
    const len = (K.bEnd - K.b0) / Math.cos(Math.atan(tan)), wA = K.aR - K.aL + 2 * K.ov, am = (K.aL + K.aR) / 2, bm = (K.b0 + K.bEnd) / 2;
    const skin = new THREE.Mesh(new THREE.BoxGeometry(wA, 0.04, len), MAT.shedRoof); skin.position.copy(W(A(am), hAt(bm) - 0.02, bm)); skin.rotation.x = -Math.atan(tan); skin.castShadow = true; skin.receiveShadow = true; h.add(skin);
    for (let a = K.aL - K.ov + 0.1; a <= K.aR + K.ov - 0.05; a += 0.8) { const r = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.14, len), MAT.larch); r.position.copy(W(A(a), hAt(bm) - 0.04 - 0.07, bm)); r.rotation.x = -Math.atan(tan); r.castShadow = true; h.add(r); }
    h.add(box(A(K.aR + K.ov), A(K.aL - K.ov), K.bEnd - 0.04, K.bEnd + 0.04, hAt(K.bEnd) - 0.2, hAt(K.bEnd) + 0.02, MAT.larch)); // Stirnbrett
    h.add(box(A(K.aR + K.ov), A(K.aL - K.ov), K.bEnd, K.bEnd + 0.12, hAt(K.bEnd) - 0.14, hAt(K.bEnd) - 0.04, MAT.gutter, false)); // Rinne
  } else {
    for (const [a, b] of K.posts) post(a, b, K.eave);
    for (const a of [K.aL, K.aR]) h.add(box(A(a) - 0.08, A(a) + 0.08, K.b0, K.bEnd, K.eave - 0.2, K.eave, MAT.larch));      // Fußpfetten
    h.add(box(A(K.ridgeA) - 0.08, A(K.ridgeA) + 0.08, K.b0, K.bEnd, K.ridge - 0.22, K.ridge, MAT.larch));                   // Firstpfette
    h.add(box(A(K.aR), A(K.aL), K.bS - 0.07, K.bS + 0.07, K.eave - 0.2, K.eave - 0.06, MAT.larch));                         // Zange
    h.add(roof('v', A(K.aR), A(K.aL), K.b0, K.bEnd, K.eave, K.ridge, K.ov, 0, MAT.roofRed, 0.18));
    // offenes Giebeldreieck zur Straße: Ortbretter
    const half = (K.aR - K.aL) / 2, ang = Math.atan2(K.ridge - K.eave, half), Lr = (half + K.ov) / Math.cos(ang);
    for (const s of [-1, 1]) { const m = new THREE.Mesh(new THREE.BoxGeometry(Lr, 0.2, 0.04), MAT.larch); m.position.copy(W(A(K.ridgeA + s * (half + K.ov) / 2), (K.ridge + K.edge) / 2 + 0.05, K.bEnd + 0.02)); m.rotation.z = s * ang * (1); h.add(m); }
  }
}
function carportInfo() {
  const C = CFG.vp.cp; if (!C.typ) return 'Kein Carport.';
  const K = carportGeo(), f2 = x => x.toFixed(2).replace('.', ','), wA = K.aR - K.aL + 2 * K.ov, lB = K.bEnd - K.b0;
  const base = `Überdacht ca. ${f2(wA)} × ${f2(lB)} m (${Math.round(wA * lB)} m²) für ${CFG.vp.spN} Stellplätze, ${K.posts.length === 2 ? 'zwei Pfosten 12 × 12 cm an der Straßenseite; an der Garagenseite trägt der Giebel' : 'drei Pfosten 12 × 12 cm: zwei an der Straßenseite, einer an der Hofseite beim Nebengebäude; an der SO-Seite trägt die Garagenwand'}. Quer frei gespannt ${f2(K.aR - K.aL)} m ohne Mittelpfosten, damit die Einfahrt frei bleibt (braucht eine kräftige Pfette, z. B. Brettschichtholz oder Stahl).`;
  if (C.typ === 'pult') return `Pultdach ${C.pultDeg}°, Blech. Hochseite ${f2(K.hHigh)} m direkt hinter dem Dachüberstand der Garage, Tiefseite an der Straße ${f2(K.hLow)} m (Unterkante ca. ${f2(K.hLow - 0.36)} m). Regenrinne an der Straßenseite. ` + base + ' Nicht in den Blickachsen gerechnet.';
  return `Satteldach mit Ziegeln wie die Garage, First parallel und auf gleicher Höhe wie der Garagenfirst (${f2(K.ridge)} m), Traufe an den Pfosten ${f2(K.eave)} m, Dachkante ${f2(K.edge)} m, Neigung ${K.deg.toFixed(1).replace('.', ',')}° (Garage ca. 30°). ${K.fit ? 'Genau so breit wie die Garage: Dachflächen, First und Traufe laufen ohne Versatz weiter, das Dach sieht aus wie eine verlängerte Garage.' : `Der First liegt ${f2(Math.abs(K.ridgeA - K.G.W / 2))} m neben dem Garagenfirst, weil die Stellplätze breiter als die Garage sind.`} ` + base + ' Nicht in den Blickachsen gerechnet.';
}
function buildStaketen(g) { // Kastanien-Staketenzaun rund um Beet 1, 10 cm innerhalb der Einfassung
  const B = CFG.vp.b1; if (!B.zaun) return;
  const P = VP.beete.find(b => b.id === 'B1').pts, n = P.length, cx = P.reduce((a, q) => a + q[0], 0) / n, cy = P.reduce((a, q) => a + q[1], 0) / n;
  const ins = P.map(([u, v]) => { const d = Math.hypot(u - cx, v - cy); return [u - (u - cx) / d * 0.12, v - (v - cy) / d * 0.12]; });
  const pick = [], posts = [];
  for (let i = 0; i < n; i++) {
    const a = ins[i], b = ins[(i + 1) % n], L = Math.hypot(b[0] - a[0], b[1] - a[1]), k = Math.floor(L / 0.08);
    for (let j = 0; j < k; j++) { const t = (j + 0.5) / k; if (i === n - 1 && Math.abs(t - 0.5) * L < 0.4) continue; pick.push([a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, (j * 7919) % 5]); }
    const np = Math.max(1, Math.round(L / 1.6)); for (let j = 0; j < np; j++) posts.push([a[0] + (b[0] - a[0]) * j / np, a[1] + (b[1] - a[1]) * j / np]);
    for (const hh of [0.2, B.h - 0.2]) { const m = new THREE.Mesh(new THREE.BoxGeometry(L, 0.01, 0.01), MAT.galv); m.position.copy(W((a[0] + b[0]) / 2, hh, (a[1] + b[1]) / 2)); m.rotation.y = Math.atan2(b[1] - a[1], b[0] - a[0]); g.add(m); }
  }
  const im = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.016, 0.02, 1, 5), MAT.staket, pick.length), M = new THREE.Matrix4(), q = new THREE.Quaternion(), sc = new THREE.Vector3();
  pick.forEach(([u, v, r], i) => { const hh = B.h - 0.04 * r; sc.set(1, hh, 1); M.compose(W(u, hh / 2, v), q, sc); im.setMatrixAt(i, M); });
  im.castShadow = true; g.add(im);
  for (const [u, v] of posts) g.add(cyl(u, v, 0.04, 0, B.h + 0.05, MAT.staket, 6));
}
function buildTrampolin(g) { // rechteckiges Trampolin mit Sicherheitsnetz und kleiner Treppe, teilweise in den Boden versenkt
  const T = CFG.vp.b3; if (!T.on) return;
  const R = trampRect(), h = R.top, pad = 0.28, mat = MAT.trMat, frame = MAT.trPad;
  // Grube: dunkler Rand, wo das Trampolin im Boden sitzt
  if (T.sink > 0.02) g.add(box(R.u0 - 0.05, R.u1 + 0.05, R.v0 - 0.05, R.v1 + 0.05, -0.02, 0.01, MAT.hpDark, false));
  g.add(box(R.u0 + pad, R.u1 - pad, R.v0 + pad, R.v1 - pad, h - 0.04, h - 0.02, mat));                         // Sprungtuch
  for (const [a, b, c, d] of [[R.u0, R.u1, R.v0, R.v0 + pad], [R.u0, R.u1, R.v1 - pad, R.v1], [R.u0, R.u0 + pad, R.v0 + pad, R.v1 - pad], [R.u1 - pad, R.u1, R.v0 + pad, R.v1 - pad]])
    g.add(box(a, b, c, d, h - 0.06, h + 0.02, frame));                                                          // Randabdeckung
  if (T.sink < T.matH - 0.05) for (const [u, v] of [[R.u0 + 0.1, R.v0 + 0.1], [R.u1 - 0.1, R.v0 + 0.1], [R.u0 + 0.1, R.v1 - 0.1], [R.u1 - 0.1, R.v1 - 0.1]]) g.add(cyl(u, v, 0.025, 0, h, MAT.galv, 6));
  // Netz: Stangen und Netz rundum, mit Einstieg an der NW-Stirnseite
  const top = h + T.net, ins = 0.05, cs = [[R.u0 + ins, R.v0 + ins], [R.u1 - ins, R.v0 + ins], [R.u1 - ins, R.v1 - ins], [R.u0 + ins, R.v1 - ins]];
  const poles = [...cs, [(R.u0 + R.u1) / 2, R.v0 + ins], [(R.u0 + R.u1) / 2, R.v1 - ins]];
  for (const [u, v] of poles) { g.add(cyl(u, v, 0.022, h, top, MAT.trPad, 6)); }
  const netM = MAT.trNet;
  const side = (a, b, gap) => { const L = Math.hypot(b[0] - a[0], b[1] - a[1]), m = new THREE.Mesh(new THREE.PlaneGeometry(L - (gap || 0), T.net - 0.05), netM); m.position.copy(W((a[0] + b[0]) / 2 + (gap ? 0 : 0), h + T.net / 2, (a[1] + b[1]) / 2)); m.rotation.y = -Math.atan2(b[1] - a[1], b[0] - a[0]); g.add(m); return m; };
  side(cs[0], cs[1]); side(cs[1], cs[2]); side(cs[2], cs[3]);
  const e0 = cs[3], e1 = cs[0], half = (e0[1] - e1[1]) / 2;                                                    // NW-Stirnseite: Netz mit 0,6-m-Einstieg (Reißverschluss)
  side(e0, [e0[0], e1[1] + half + 0.3]); side([e1[0], e1[1] + half - 0.3], e1);
  for (const d of [0.06, T.net]) g.add(box(R.u0, R.u1, R.v0 + ins - 0.01, R.v0 + ins + 0.01, h + d - 0.03, h + d, MAT.trPad, false));
  // kleine Treppe am Einstieg
  if (h > 0.18) { const n = Math.max(1, Math.round(h / 0.17)), sh = h / (n + 1), vm = (R.v0 + R.v1) / 2;
    for (let i = 1; i <= n; i++) { const u1 = R.u0 - 0.02 - (i - 1) * 0.25; g.add(box(u1 - 0.26, u1, vm - 0.3, vm + 0.3, sh * (n + 1 - i) - 0.04, sh * (n + 1 - i), MAT.larch)); }
    for (const vv of [vm - 0.31, vm + 0.31]) g.add(box(R.u0 - 0.02 - n * 0.25, R.u0 - 0.02, vv - 0.02, vv + 0.02, 0, h * 0.9, MAT.larchDark)); }
  const lb = label('Trampolin', { size: 0.3 }); lb.position.copy(W((R.u0 + R.u1) / 2, top + 0.35, (R.v0 + R.v1) / 2)); g.add(lb);
}
function buildVorplatz() {
  clearGroup(vpGrp); const g = vpGrp;
  buildGarage(g); buildPodest(g); buildPavillon(g); buildZaunNW(g); buildNbNW(g); buildStaketen(g); buildTrampolin(g);
  if (CFG.vp.car && !DRIVE.mode) buildCar(g);
  buildSpCars(g); buildCarport(g); WALK_OB = null; buildHofzaun();
  if (DRIVE.mode && DRIVE.path && driveKey(DRIVE.mode) !== DRIVE.key0) { clearTimeout(DRIVE.deb); DRIVE.deb = setTimeout(() => showDrive(DRIVE.mode), 400); }
  const [su, sv] = VP.schacht; g.add(cyl(su, sv, 0.36, 0, 0.02, MAT.frame, 20));
  { const S = VP.stufe; g.add(box(S.u0, S.u1, S.v0, S.v1, 0, S.h, MAT.granite)); }
  { const [vu, vv] = VP.verteiler; g.add(box(vu - 0.45, vu + 0.45, vv - 0.22, vv + 0.22, 0, 1.3, MAT.foot)); }
  req();
}
// ---------- Tonnenhaus und Bestand am Straßenende ----------
const toGrp = new THREE.Group(); root.add(toGrp);
let TO = null, toRun = false, toLast = 0; // TO = gebaute Box, toRun = Klappen oder Tonnen bewegen sich
const TO_LINE = new THREE.LineBasicMaterial({ color: 0x1f5a47 }), TO_DASH = new THREE.LineDashedMaterial({ color: 0x3d6d8c, dashSize: 0.3, gapSize: 0.18 });
const TO_LIMIT = new THREE.LineDashedMaterial({ color: 0xa03a26, dashSize: 0.14, gapSize: 0.08 });
const TO_ZONE = new THREE.MeshBasicMaterial({ color: 0x2d6a55, transparent: true, opacity: 0.16, depthWrite: false });
function buildAltzaun(g) { // Holzzaun zur Straße bis zum Mast, Stein daneben (Fotos)
  const A = altzaunGeo(), H = CFG.vp.altzaun.h, a = A.wall, b = A.post, du = b[0] - a[0], dv = b[1] - a[1], L = Math.hypot(du, dv), ang = Math.atan2(dv, du), at = (t) => [a[0] + du * t / L, a[1] + dv * t / L];
  const bar = (h, hh, d, mat) => { const m = new THREE.Mesh(new THREE.BoxGeometry(L, hh, d), mat), [u, v] = at(L / 2); m.position.copy(W(u, h, v)); m.rotation.y = ang; m.castShadow = true; g.add(m); };
  bar(H - 0.08, 0.14, 0.05, MAT.woodNb); bar(0.62 * H, 0.1, 0.04, MAT.woodNb); bar(0.25, 0.1, 0.04, MAT.woodNb);
  const n = Math.max(1, Math.round(L / 0.13)), im = new THREE.InstancedMesh(new THREE.BoxGeometry(0.045, 0.62 * H - 0.05, 0.03), MAT.woodNb, n), M = new THREE.Matrix4();
  for (let i = 0; i < n; i++) { const [u, v] = at((i + 0.5) * L / n); M.makeRotationY(ang); M.setPosition(W(u, 0.05 + (0.62 * H - 0.05) / 2, v)); im.setMatrixAt(i, M); }
  im.castShadow = true; im.frustumCulled = false; g.add(im);
  const np = Math.max(1, Math.round(L / 2)); for (let i = 0; i <= np; i++) { const [u, v] = at(L * i / np); g.add(box(u - 0.06, u + 0.06, v - 0.06, v + 0.06, 0, H + 0.08, MAT.woodNb)); }
  g.add(cyl(A.mast[0], A.mast[1], 0.07, 0, 6, MAT.galv, 12)); { const F = kerbB4(), m = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.22, 0.2), MAT.granite); m.position.copy(W(A.stein[0], 0.11, A.stein[1])); m.rotation.y = Math.atan2(F.e[1], F.e[0]); m.castShadow = true; g.add(m); }
  const l = new THREE.Line(new THREE.BufferGeometry().setFromPoints(A.line.map(([u, v]) => W(u, 0.05, v))), TO_DASH); l.computeLineDistances(); g.add(l);
  { const q = new THREE.Line(new THREE.BufferGeometry().setFromPoints(A.grenz.map(([u, v]) => W(u, 0.055, v))), TO_LIMIT); q.computeLineDistances(); g.add(q);
    const t = label(`Stein ${fmt(CFG.vp.altzaun.stein, 2)} m`, { size: 0.2, bg: 'rgba(160,58,38,0.92)' }); t.position.copy(W(A.stein[0], 0.42, A.stein[1])); g.add(t); }
  const m = label('heutige Zaunlinie', { size: 0.26, bg: 'rgba(61,109,140,0.92)' }), q = A.line; m.position.copy(W(q[0][0] * 0.55 + q[1][0] * 0.45, 0.3, q[0][1] * 0.55 + q[1][1] * 0.45)); g.add(m);
}
function buildTonne() {
  clearGroup(toGrp); buildAltzaun(toGrp); WALK_OB = null; buildHofzaun();
  const S = CFG.vp.tonne; if (!S.on) { TO = null; toRun = false; applyLabels(); req(); return; }
  const T = tonneGeo(), G = T.G; TO = TH.build(clone(S), TO); TO.root.position.copy(W(T.c[0], 0, T.c[1])); TO.root.rotation.y = T.th; toGrp.add(TO.root);
  toRun = true; toLast = 0;
  if (S.masse) {
    const line = (a, b, txt, h = 0.06) => { toGrp.add(new THREE.Line(new THREE.BufferGeometry().setFromPoints([W(a[0], h, a[1]), W(b[0], h, b[1])]), TO_LINE)); const l = label(txt, { size: 0.24, bg: 'rgba(31,90,71,0.92)' }); l.position.copy(W((a[0] + b[0]) / 2, h + 0.16, (a[1] + b[1]) / 2)); toGrp.add(l); };
    const m2 = (x) => fmt(x, 2) + ' m', near = (f) => T.pts.reduce((a, b) => f(b) < f(a) ? b : a), F = T.F;
    if (Math.abs(S.hof) > 0.04) { const p = near(q => F.dist(q[0], q[1])); line(p, [p[0] - F.b[0] * S.hof, p[1] - F.b[1] * S.hof], m2(S.hof)); }
    if (Math.abs(S.str) > 0.04) { const p = near(q => -q[1]); line(p, [p[0], ASPHALT_V], m2(S.str)); }
    const zone = new THREE.Mesh(new THREE.BoxGeometry(G.W, 0.004, 1.4), TO_ZONE); // Rangierfläche vor der Öffnung
    { const c = T.P(0, G.D / 2 + 0.7); zone.position.copy(W(c[0], 0.045, c[1])); zone.rotation.y = T.th; toGrp.add(zone); }
    const l = label(`Tonnenhaus ${fmt(G.W, 2)} × ${fmt(G.D, 2)} m, ${fmt(G.H, 2)} m hoch`, { size: 0.3, bg: 'rgba(31,90,71,0.92)' }); l.position.copy(W(T.c[0], G.H + 0.45, T.c[1])); toGrp.add(l);
  }
  applyLabels(); req();
}
function toStep(now) { // Klappen, Türen und Tonnen bewegen
  if (!toRun || !TO) return false;
  const dt = matchMedia('(prefers-reduced-motion: reduce)').matches ? 1 : toLast ? Math.min(0.05, (now - toLast) / 1000) : 0.016; toLast = now;
  toRun = TH.step(TO, dt); if (!toRun) toLast = 0; return true;
}
function toCmd(f) { if (!TO) return; f(TO); toRun = true; toLast = 0; req(); renderToBins(); }
// ---------- Hofzaun mit Tor ----------
const hzGrp = new THREE.Group(); root.add(hzGrp);
const HZ = { leaves: [], slide: null, t: 0, auf: false, last: 0, mid: null };
const HZ_ST = new THREE.MeshLambertMaterial({ color: 0x3a3f42 });
function staves(L, h, y0) { const n = Math.max(1, Math.round(L / 0.13)), im = new THREE.InstancedMesh(new THREE.BoxGeometry(0.04, h, 0.025), MAT.larch, n), M = new THREE.Matrix4(); // 4 cm breit, 9 cm Lücke
  for (let i = 0; i < n; i++) { M.makeTranslation((i + 0.5) * L / n, y0 + h / 2, 0); im.setMatrixAt(i, M); } im.castShadow = im.receiveShadow = true; im.frustumCulled = false; return im; }
function hzFrame(a, d) { const g = new THREE.Group(); g.position.copy(W(a[0], groundH(a[0], a[1]), a[1])); g.rotation.y = Math.atan2(d[1], d[0]); return g; } // lokal x entlang d
function hzBar(g, x0, x1, y0, y1, z, dz, mat) { const m = new THREE.Mesh(new THREE.BoxGeometry(x1 - x0, y1 - y0, dz), mat); m.position.set((x0 + x1) / 2, (y0 + y1) / 2, z); m.castShadow = m.receiveShadow = true; g.add(m); }
function hzPanel(L, h, strut) { // Torflügel oder Tür: Stahlrahmen mit Lärchenstaketen
  const g = new THREE.Group(), y0 = 0.06; hzBar(g, 0, L, y0, y0 + 0.05, 0, 0.05, HZ_ST); hzBar(g, 0, L, h - 0.05, h, 0, 0.05, HZ_ST); hzBar(g, 0, 0.05, y0, h, 0, 0.05, HZ_ST); hzBar(g, L - 0.05, L, y0, h, 0, 0.05, HZ_ST);
  if (strut) { const D = Math.hypot(L - 0.1, h - 0.16), m = new THREE.Mesh(new THREE.BoxGeometry(D, 0.04, 0.03), HZ_ST); m.position.set(L / 2, (h + y0) / 2, 0); m.rotation.z = -Math.atan2(h - 0.16, L - 0.1); g.add(m); }
  const s = staves(L - 0.1, h - y0 - 0.02, y0 + 0.01); s.position.set(0.05, 0, 0.035); g.add(s); return g;
}
function buildHofzaun() {
  clearGroup(hzGrp); HZ.leaves = []; HZ.slide = null; HZ.mid = null; HZ.lines = new THREE.Group(); hzGrp.add(HZ.lines); const S = CFG.vp.hz; if (!S.on) { req(); return; }
  const H = hzGeo(), h = S.h, len = (a, b) => Math.hypot(b[0] - a[0], b[1] - a[1]), dir = (a, b) => { const l = len(a, b); return [(b[0] - a[0]) / l, (b[1] - a[1]) / l]; };
  const post = ([u, v], r, hh, mat) => { const g = hzFrame([u, v], H.t); hzBar(g, -r, r, 0, hh, 0, 2 * r, mat); hzGrp.add(g); };
  for (const q of H.segs) { const L = len(q.a, q.b), g = hzFrame(q.a, dir(q.a, q.b)); if (L > 0.15) g.add(staves(L, h - 0.05, 0.05)); for (const y of [0.3, h - 0.3]) hzBar(g, 0, L, y - 0.035, y + 0.035, -0.03, 0.035, MAT.larchDark);
    const n = Math.max(1, Math.ceil(L / 1.9)); for (let i = 0; i <= n; i++) { const x = L * i / n; hzBar(g, x - 0.045, x + 0.045, 0, h + 0.04, -0.07, 0.09, MAT.larchDark); } hzGrp.add(g); }
  post(H.pL, HZ_P / 2, h + 0.15, HZ_ST); post(H.pR, HZ_P / 2, h + 0.15, HZ_ST);
  { const g = hzFrame(H.pR, H.t); const m = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 0.1, 12), new THREE.MeshBasicMaterial({ color: 0xf2a01e })); m.position.y = h + 0.2; g.add(m); hzGrp.add(g); } // Blinkleuchte
  if (H.ped) { const g = hzFrame(H.ped.a, dir(H.ped.a, H.ped.b)); g.add(hzPanel(len(H.ped.a, H.ped.b), h, true)); hzGrp.add(g); post(H.ped.a, 0.05, h + 0.08, HZ_ST); }
  if (H.V.typ === 'dreh') for (const q of H.hinge) { const g = hzFrame(q.p, q.d), a0 = g.rotation.y; let da = Math.atan2(q.o[1], q.o[0]) - a0; da = Math.atan2(Math.sin(da), Math.cos(da)); g.add(hzPanel(H.leaf, h, true)); // Antrieb am Pfosten
      hzBar(g, 0.1, 0.75, 0.42, 0.52, -0.09, 0.09, HZ_ST); hzGrp.add(g); HZ.leaves.push({ g, a0, da }); }
  else { const L = H.V.w + HZ_LAP, o = [H.L[0] - H.t[0] * HZ_LAP + H.inn[0] * 0.17, H.L[1] - H.t[1] * HZ_LAP + H.inn[1] * 0.17], g = hzFrame(o, H.t), p0 = g.position.clone(); // läuft hofseitig hinter dem Zaun
    g.add(hzPanel(L, h, false)); hzBar(g, L / 3, L / 3 + 0.05, 0.06, h, 0, 0.05, HZ_ST); hzBar(g, 2 * L / 3, 2 * L / 3 + 0.05, 0.06, h, 0, 0.05, HZ_ST); hzGrp.add(g);
    HZ.slide = { g, p0, d: new THREE.Vector3(-H.t[0], 0, H.t[1]).multiplyScalar(H.V.w) };
    const r = hzFrame([o[0] - H.t[0] * H.V.w, o[1] - H.t[1] * H.V.w], H.t); hzBar(r, 0, L + H.V.w, 0, 0.025, 0, 0.05, MAT.galv); hzBar(r, H.V.w + HZ_LAP - 0.45, H.V.w + HZ_LAP - 0.15, 0, 0.35, 0.2, 0.22, HZ_ST); hzGrp.add(r); }
  HZ.mid = W((H.L[0] + H.R[0]) / 2, 0.8, (H.L[1] + H.R[1]) / 2);
  { const l = label(`${H.id}: Tor ${fmt(H.V.w, 2)} m, Zaun ${fmt(H.fence, 1)} m`, { size: 0.32, bg: HZ_V[H.id].css }); l.position.copy(HZ.mid).setY(h + 0.6); hzGrp.add(l); }
  if (S.linien && ST.tab === 't-hz') for (const [k, x] of Object.entries(HZ_V)) { const G = hzGeo(k), mat = new THREE.MeshBasicMaterial({ color: x.col, transparent: true, opacity: 0.9, depthWrite: false }), y = 0.05 + 0.004 * 'ABCD'.indexOf(k);
    const all = G.segs.map(q => [q.a, q.b, 0.07]).concat([[G.L, G.R, 0.22]], G.ped ? [[G.ped.a, G.ped.b, 0.22]] : []); // breiter = Tor oder Gehtür
    for (const [a, b, w] of all) { const g = hzFrame(a, dir(a, b)); const m = new THREE.Mesh(new THREE.BoxGeometry(len(a, b), 0.004, w), mat); m.position.set(len(a, b) / 2, y, 0); g.add(m); HZ.lines.add(g); }
    if (k !== H.id) { const l = label(k, { size: 0.42, bg: x.css }); const q = { A: 0.5, B: 0.8, C: 0.5, D: 0.2 }[k]; l.position.copy(W(G.L[0] + (G.R[0] - G.L[0]) * q, 0.35, G.L[1] + (G.R[1] - G.L[1]) * q)); hzGrp.add(l); } }
  hzPose(); applyLabels(); req();
}
function hzPose() { const k = HZ.t * HZ.t * (3 - 2 * HZ.t); for (const l of HZ.leaves) l.g.rotation.y = l.a0 + l.da * k; if (HZ.slide) HZ.slide.g.position.copy(HZ.slide.p0).addScaledVector(HZ.slide.d, k); }
const HZ_WP = new THREE.Vector3();
function hzStep(now) { // Tor bewegen; im Rundgang öffnet es von selbst, wenn man davor steht
  if (!CFG.vp.hz.on || !HZ.mid) return false;
  let goal = HZ.auf || DRIVE.mode ? 1 : 0; if (!active()) { hzGrp.localToWorld(HZ_WP.copy(HZ.mid)); if (HZ_WP.distanceTo(camera.position) < 5) goal = 1; }
  if (goal === HZ.t) { HZ.last = 0; return false; }
  const dt = matchMedia('(prefers-reduced-motion: reduce)').matches ? 9 : HZ.last ? Math.min(0.05, (now - HZ.last) / 1000) : 0.016; HZ.last = now;
  HZ.t = goal > HZ.t ? Math.min(goal, HZ.t + dt / 2.5) : Math.max(goal, HZ.t - dt / 2.5); hzPose(); return true;
}
// ---------- Straßenseite: Bodentextur ----------
function drawVorplatz(c, X, Y, poly, winter) {
  const P = GA.px, H = CFG.haus, GF = garFrame(), R = rng(23);
  const path = (pts) => { c.beginPath(); pts.forEach(([u, v], i) => i ? c.lineTo(X(u), Y(v)) : c.moveTo(X(u), Y(v))); c.closePath(); };
  const speckle = (pts, base, cols, per) => { poly(pts, base); c.save(); path(pts); c.clip(); let u0 = Infinity, u1 = -Infinity, v0 = Infinity, v1 = -Infinity; for (const [u, v] of pts) { u0 = Math.min(u0, u); u1 = Math.max(u1, u); v0 = Math.min(v0, v); v1 = Math.max(v1, v); } const n = Math.round((u1 - u0) * (v1 - v0) * per); for (let i = 0; i < n; i++) { c.fillStyle = cols[i % cols.length]; c.fillRect(X(u0 + R() * (u1 - u0)), Y(v0 + R() * (v1 - v0)), 2, 2); } c.restore(); };
  const curb = (pts) => { c.strokeStyle = '#dcdbd5'; c.lineWidth = 0.1 * P; c.lineJoin = 'miter'; path(pts); c.stroke(); };
  // Straße, Bankett, Grünstreifen, Bahn
  poly([[GA.u0, 30.7], [GA.u1, 30.1], [GA.u1, 31.0], [GA.u0, 31.0]], '#a49e93');
  poly([[GA.u0, 31.0], [GA.u1, 31.0], [GA.u1, 36.0], [GA.u0, 36.0]], '#727270');
  poly([[GA.u0, 36.0], [GA.u1, 36.0], [GA.u1, 37.6], [GA.u0, 37.6]], winter ? '#8a917a' : '#7b955a');
  poly([[GA.u0, 37.6], [GA.u1, 37.6], [GA.u1, 40.6], [GA.u0, 40.6]], '#8d877d');
  c.fillStyle = '#5a4a3c'; for (let u = GA.u0; u < GA.u1; u += 0.6) c.fillRect(X(u), Y(40.0), 0.16 * P, 2.0 * P);
  poly([[-16.35, 32.53], [-11.71, 31.92], [-12.43, 30.64], [nwU(30.6), 30.6]], '#727270');            // Ecke der Parzelle an der Straße: von der Straße her asphaltiert
  // Hof: Betonpflaster in Reihen parallel zur Hausfront, gemischte Steine (Foto)
  const hof = hofPoly();
  poly(hof, '#6f685e'); c.save(); path(hof); c.clip();
  for (let v = H.v1; v < 30.8; v += 0.155) for (let u = -17 - R() * 0.2; u < 2;) {
    const L = [0.14, 0.17, 0.21][Math.floor(R() * 3)], white = R() < 0.14;
    c.fillStyle = white ? `hsl(40, 5%, ${68 + R() * 7}%)` : `hsl(${26 + R() * 14}, ${8 + R() * 6}%, ${47 + R() * 12}%)`;
    c.fillRect(X(u) + 0.6, Y(v + 0.155) + 0.6, L * P - 1.2, 0.155 * P - 1.2); u += L;
  }
  c.restore();
  // alter Plattenweg entlang der Grenze SO bis zur Straße, Kiesstreifen an der SO-Wand des Nebengebäudes (Fotos)
  const bS = [boundaryUAt(GF.S[1]), GF.S[1]], bE = [boundaryUAt(GF.E[1]), GF.E[1]], pl = [[0.55, H.v1], [2.2, H.v1], [2.2, 30.1], [0.71, 30.17], bS, [0.55, GF.S[1]]];
  poly(pl, '#a6a29a'); c.strokeStyle = 'rgba(60,56,50,0.35)'; c.lineWidth = 1; c.save(); path(pl); c.clip();
  for (let v = H.v1; v < 30.3; v += 0.5) { c.beginPath(); c.moveTo(X(0.5), Y(v)); c.lineTo(X(2.3), Y(v)); c.stroke(); }
  for (let u = 0.55; u < 2.3; u += 0.5) { c.beginPath(); c.moveTo(X(u), Y(H.v1)); c.lineTo(X(u), Y(30.3)); c.stroke(); }
  c.restore();
  speckle([GF.S, GF.E, bE, bS], '#b3aea5', ['#8f8a82', '#cfcbc4'], 400);
  curb([bS, [0.71, 30.17]]);
  curb([[0.55, H.v1], [0.55, GF.S[1]], bS]);
  // NW-Giebel: Kiesweg, daneben Wiese bis zur Grenze
  speckle(VP.wegNW, '#aaa397', ['#8f887c', '#c4beb3', '#7d776d'], 260);
  // Beete (Erde), Kiesbett unter der Wärmepumpe, Rinnen, Schacht
  for (const b of VP.beete) {
    if (b.id === 'B3') { speckle(b.pts, winter ? '#86876c' : '#6f9a4e', winter ? ['#7a7b62', '#93947a'] : ['#5f8a42', '#7eaa5a', '#689650'], 500); continue; } // Wiese
    if (b.id === 'B1' && CFG.vp.b1.mulch) speckle(b.pts, '#5a3b26', ['#7a4f30', '#3f2818', '#8a5a36', '#4a3020'], 900);    // Rindenmulch
    else speckle(b.pts, winter ? '#6a5a4a' : '#6e5c49', ['#5a4a3b', '#857260', '#4c3f33'], 160);
  }
  const kw = kiesWP(); speckle(kw, '#bdb9b1', ['#9c978e', '#d6d3cc', '#86817a'], 400);
  for (const b of VP.beete) curb(b.pts);
  curb(kw.slice(0, 5));
  poly([GF.P(0.3, 0), GF.P(GF.G.W - 0.4, 0), GF.P(GF.G.W - 0.4, -0.12), GF.P(0.3, -0.12)], '#26282a');   // Rinne vor dem Giebel zum Haus
  // Stellplätze 1–3 vor dem Giebel zur Straße (Aufteilungsplan)
  c.strokeStyle = 'rgba(255,255,255,0.55)'; c.lineWidth = 0.08 * P; c.setLineDash([]);   // leichte Markierung
  for (const sp of stellplaetze()) { path(sp.pts); c.stroke(); const m = sp.pts.reduce((a, q) => [a[0] + q[0] / 4, a[1] + q[1] / 4], [0, 0]);
    c.save(); c.fillStyle = 'rgba(255,255,255,0.5)'; c.font = `700 ${Math.round(0.7 * P)}px "Source Sans 3", sans-serif`; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(String(sp.nr), X(m[0]), Y(m[1])); c.restore(); }
  const [su, sv] = VP.schacht; c.fillStyle = '#6f6a62'; c.beginPath(); c.arc(X(su), Y(sv), 0.52 * P, 0, 7); c.fill();
  // Garten des Nachbarn NW: Plattenweg und Sitzplatz vor der Hofseite (Fotos)
  const F = nbFrame(), sitz = [F.P(0.4, 0.15), F.P(9.6, 0.15), F.P(9.6, 2.9), F.P(0.4, 2.9)];
  poly(sitz, '#b3aa98'); c.save(); path(sitz); c.clip(); c.strokeStyle = 'rgba(70,64,54,0.45)'; c.lineWidth = 1.2;
  for (let i = 0; i < 70; i++) { const [a, b] = F.P(0.4 + R() * 9.2, 0.15 + R() * 2.75); c.beginPath(); c.moveTo(X(a), Y(b)); c.lineTo(X(a + (R() - 0.5) * 0.9), Y(b + (R() - 0.5) * 0.9)); c.stroke(); }
  c.restore();
  // Beschriftung: Beete mit Fläche, Abstände an der Grenze NW
  c.fillStyle = 'rgba(255,255,255,0.92)'; c.font = `600 ${Math.round(0.3 * P)}px "Source Sans 3", sans-serif`; c.textAlign = 'center'; c.textBaseline = 'middle';
  for (const b of VP.beete) { let su2 = 0, sv2 = 0; b.pts.forEach(([u, v]) => { su2 += u; sv2 += v; }); const cu = su2 / b.pts.length, cv = sv2 / b.pts.length; c.fillText(`${b.id} · ${fmt(polyArea(b.pts), 0)} m²`, X(cu), Y(cv)); }
  c.fillStyle = 'rgba(28,36,29,0.85)'; c.font = `600 ${Math.round(0.3 * P)}px "IBM Plex Mono", monospace`; c.textAlign = 'left';
  for (let b = 2; b <= 20; b += 2) { const v = H.v1 + b; if (v < 11.3 || v > 29) continue; c.fillText(`${b} m`, X(nwU(v) + 0.25), Y(v)); c.fillRect(X(nwU(v)), Y(v) - 1, 0.2 * P, 2); }
}
// ---------- Pflanzen ----------
const plantGrp = new THREE.Group(); root.add(plantGrp);
const plantObjs = new Map();
const MAT_LEAF = lam(0xffffff, { flatShading: true });
function crownProfile(S, t) { // t 0..1 Höhe in der Krone, Rückgabe Radius-Faktor
  if (S.latin.startsWith('Fargesia')) return 0.45 + 0.55 * Math.sqrt(Math.sin(Math.min(1, t * 1.1) * Math.PI / 2)) * (t > 0.85 ? (1 - (t - 0.85) / 0.15 * 0.6) : 1);
  return Math.pow(Math.max(0, 1 - Math.pow(Math.abs(2 * t - 1), 3)), 1 / 3);
}
function buildPlant(p) {
  const S = SPECIES[p.sp], D = dims(p, ST.stage), cr = crown0(p, ST.stage), winter = ST.season === 'W';
  const R = rng(hashStr(p.id + p.sp));
  const g = new THREE.Group(); g.position.copy(W(p.u, groundH(p.u, p.v), p.v)); g.userData.pid = p.id;
  const pts = [];
  const leafVisible = !winter || S.ever ? 1 : (S.semi ? 0.85 : (S.marc ? 0.5 : 0));
  // Stämme / Halme
  const addTrunk = (x, z, h, r) => { const t = new THREE.Mesh(new THREE.CylinderGeometry(r * 0.7, r, h, 6), MAT.trunk); t.position.set(x, h / 2, z); t.castShadow = true; g.add(t); };
  if (S.shape === 'box' && !S.hedge) addTrunk(0, 0, D.stem + 0.4, 0.07);
  else if (S.multi) { for (let i = 0; i < 4; i++) { const a = i * 1.57 + 0.3, b = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.055, D.top * 0.75, 5), MAT.trunk); b.position.set(Math.cos(a) * 0.35, D.top * 0.36, Math.sin(a) * 0.35); b.rotation.set(Math.sin(a) * 0.22, 0, -Math.cos(a) * 0.22); b.castShadow = true; g.add(b); } }
  else if (S.latin.startsWith('Fargesia')) { const n = 26; const geo = new THREE.CylinderGeometry(0.012, 0.018, 1, 4); const im = new THREE.InstancedMesh(geo, MAT.culm, n); const M = new THREE.Matrix4(); for (let i = 0; i < n; i++) { const a = R() * 6.28, r = R() * D.w * 0.18, h = D.top * (0.75 + R() * 0.25), lean = 0.12 + R() * 0.12; M.compose(new THREE.Vector3(Math.cos(a) * (r + h * lean * 0.5), h / 2, Math.sin(a) * (r + h * lean * 0.5)), new THREE.Quaternion().setFromEuler(new THREE.Euler(Math.sin(a) * lean, 0, -Math.cos(a) * lean)), new THREE.Vector3(1, h, 1)); im.setMatrixAt(i, M); } g.add(im); }
  else if (!S.hedge) addTrunk(0, 0, Math.max(0.6, D.stem + 0.8), 0.08);
  // Laubwolken
  const clump = S.hedge ? 0.2 : (S.latin.startsWith('Fargesia') ? 0.17 : 0.23);
  const sp = clump * 1.18;
  if (cr.shape === 'box') {
    const lu = cr.max[0] - cr.min[0], lv = cr.max[1] - cr.min[1];
    const steps = (a, b) => { const n = Math.max(1, Math.round((b - a) / sp)); return Array.from({ length: n }, (_, i) => a + (i + 0.5) * (b - a) / n); };
    for (const x of steps(-lu / 2, lu / 2)) for (const z of steps(-lv / 2, lv / 2)) for (const y of steps(cr.min[2], cr.max[2]))
      pts.push([x + (R() - 0.5) * 0.12, y + (R() - 0.5) * 0.12, -(z + (R() - 0.5) * 0.12)]);
  } else {
    const h0 = cr.shape === 'cyl' ? cr.h0 : cr.c[2] - cr.rh, h1 = cr.shape === 'cyl' ? D.top : cr.c[2] + cr.rh, r = cr.r;
    const nz = Math.max(3, Math.round((h1 - h0) / (sp * 0.9)));
    for (let k = 0; k < nz; k++) {
      const t = (k + 0.5) / nz, y = h0 + t * (h1 - h0);
      const rf = cr.shape === 'ell' ? Math.sqrt(Math.max(0, 1 - Math.pow(2 * t - 1, 2))) : crownProfile(S, t);
      const rr = Math.max(0.12, r * rf - clump * 0.55);
      const ring = Math.max(3, Math.round(2 * Math.PI * rr / sp));
      for (let i = 0; i < ring; i++) { const a = i / ring * 6.283 + R() * 0.5; pts.push([Math.cos(a) * rr, y + (R() - 0.5) * 0.15, -Math.sin(a) * rr]); }
      if (rr > sp * 1.2) { const inner = Math.round(ring / 2.5); for (let i = 0; i < inner; i++) { const a = R() * 6.283, q = rr * 0.45; pts.push([Math.cos(a) * q, y, -Math.sin(a) * q]); } }
    }
  }
  const keep = pts.filter(() => R() < leafVisible);
  const im = new THREE.InstancedMesh(ICO, MAT_LEAF, Math.max(1, keep.length)); im.count = keep.length;
  const M = new THREE.Matrix4(), col = new THREE.Color(S.color), hsl = {}; col.getHSL(hsl);
  const brown = new THREE.Color(S.semi ? S.winterColor : 0xa7804c), bh = {}; brown.getHSL(bh);
  keep.forEach((q, i) => {
    const s = clump * (0.85 + R() * 0.4);
    M.compose(new THREE.Vector3(q[0], q[1], q[2]), new THREE.Quaternion().setFromEuler(new THREE.Euler(R() * 3, R() * 3, R() * 3)), new THREE.Vector3(s, s * 0.92, s));
    im.setMatrixAt(i, M);
    const c = new THREE.Color();
    if (winter && !S.ever) c.setHSL(bh.h + (R() - 0.5) * 0.03, bh.s * (0.8 + R() * 0.3), bh.l * (0.85 + R() * 0.3));
    else c.setHSL(hsl.h + (R() - 0.5) * 0.04, hsl.s * (0.85 + R() * 0.3), hsl.l * (0.82 + R() * 0.4));
    im.setColorAt(i, c);
  });
  im.castShadow = true; im.receiveShadow = true; im.userData.pid = p.id; g.add(im);
  // Astgerüst im Winter
  if (winter && !S.ever && !S.semi) {
    const add = (x0, y0, z0, x1, y1, z1, r) => { const a = new THREE.Vector3(x0, y0, z0), b = new THREE.Vector3(x1, y1, z1), L = a.distanceTo(b); const m = new THREE.Mesh(new THREE.CylinderGeometry(r * 0.7, r, L, 4), MAT.branch); m.position.copy(a).add(b).multiplyScalar(0.5); m.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), b.clone().sub(a).normalize()); m.castShadow = true; g.add(m); };
    if (cr.shape === 'box' && !S.hedge) {
      const along = p.rot === 90 ? 'x' : 'z', half = D.w / 2;
      for (let y = D.stem + 0.25; y < D.top; y += 0.55) along === 'x' ? add(-half, y, 0, half, y, 0, 0.025) : add(0, y, -half, 0, y, half, 0.025);
      add(0, D.stem, 0, 0, D.top, 0, 0.05);
    } else if (cr.shape === 'cyl') {
      for (let i = 0; i < 7; i++) { const a = i / 7 * 6.28; add(0, cr.h0 + 0.3, 0, Math.cos(a) * cr.r * 0.6, D.top - 0.3, Math.sin(a) * cr.r * 0.6, 0.03); }
    } else if (cr.shape === 'ell') {
      for (let i = 0; i < 9; i++) { const a = i / 9 * 6.28; add(Math.cos(a) * 0.3, D.top * 0.45, Math.sin(a) * 0.3, Math.cos(a) * cr.r * 0.85, D.top * (0.75 + (i % 3) * 0.08), Math.sin(a) * cr.r * 0.85, 0.03); }
    }
  }
  // Nummer
  const n = ST.plants.indexOf(p) + 1;
  const chk = plantChecks(p);
  const lb = label(String(n), { size: 0.42, bg: chk.ok ? 'rgba(28,36,29,0.88)' : 'rgba(176,112,22,0.95)', depthTest: false });
  lb.position.set(0, D.top + 0.45, 0); lb.userData.plantLabel = true; lb.visible = active() && (!firstPerson() || ST.view === 'plan'); g.add(lb);
  // Auswahlrahmen
  if (ST.sel === p.id) {
    const ring = new THREE.Mesh(new THREE.RingGeometry(0.32, 0.42, 28), new THREE.MeshBasicMaterial({ color: 0xd9822b, side: THREE.DoubleSide }));
    ring.rotation.x = -Math.PI / 2; ring.position.y = 0.03; g.add(ring);
    const bb = new THREE.Box3();
    if (cr.shape === 'box') bb.set(new THREE.Vector3(cr.min[0] - p.u, cr.min[2], -(cr.max[1] - p.v)), new THREE.Vector3(cr.max[0] - p.u, cr.max[2], -(cr.min[1] - p.v)));
    else { const h0 = cr.shape === 'cyl' ? cr.h0 : cr.c[2] - cr.rh, h1 = cr.shape === 'cyl' ? D.top : cr.c[2] + cr.rh; bb.set(new THREE.Vector3(-cr.r, h0, -cr.r), new THREE.Vector3(cr.r, h1, cr.r)); }
    const helper = new THREE.Box3Helper(bb, 0xd9822b); g.add(helper);
    // Endgröße ohne Schnitt als durchscheinende Hülle
    const gm = new THREE.MeshBasicMaterial({ color: 0xd9822b, transparent: true, opacity: 0.16, depthWrite: false, side: THREE.DoubleSide });
    let ghost = null;
    if (S.max && !S.cut && ST.stage !== 3) {
      const c3 = crown0(p, 3), D3 = dims(p, 3);
      if (c3.shape === 'ell') { ghost = new THREE.Mesh(new THREE.SphereGeometry(1, 24, 14), gm); ghost.scale.set(c3.r, c3.rh, c3.r); ghost.position.y = c3.c[2]; }
      else if (c3.shape === 'cyl') { ghost = new THREE.Mesh(new THREE.CylinderGeometry(c3.r, c3.r, D3.top - c3.h0, 24), gm); ghost.position.y = (D3.top + c3.h0) / 2; }
    } else if (S.cut && S.max && S.shape === 'box') {
      const along = p.rot === 90, w = p.w, d = S.max[1];
      ghost = new THREE.Mesh(new THREE.BoxGeometry(along ? w : d, S.max[0], along ? d : w), gm); ghost.position.y = S.max[0] / 2;
    }
    if (ghost) {
      ghost.renderOrder = 3; ghost.raycast = () => {}; g.add(ghost);
      const wire = new THREE.Mesh(ghost.geometry, new THREE.MeshBasicMaterial({ color: 0xd9822b, wireframe: true, transparent: true, opacity: 0.35, depthWrite: false }));
      wire.position.copy(ghost.position); wire.scale.copy(ghost.scale); wire.raycast = () => {}; g.add(wire);
    }
  }
  return g;
}
function rebuildPlants() {
  plantGrp.clear(); plantObjs.clear();
  for (const p of ST.plants) { const g = buildPlant(p); plantGrp.add(g); plantObjs.set(p.id, g); }
  req();
}

// ---------- Sichtlinien ----------
const sightGrp = new THREE.Group(); root.add(sightGrp);
function allWins() { return [[CFG.winEG[0], 'EG']].concat(CFG.winOG.map(w => [w, 'OG']), CFG.winDG.map(w => [w, 'DG'])); }
function targetsNow() { return ST.target === 'terrace' ? terraceTargets() : balconyTargets(); }
function rebuildSight() {
  sightGrp.clear();
  if (ST.tab === 't-vp') { rebuildSightVP(); return; }
  const found = allWins().find(([w]) => w.id === ST.showWin);
  if (!found) { req(); return; }
  const [w, lvl] = found;
  const crowns = prepCrowns(ST.plants, ST.season, ST.stage), T = targetsNow(), srcs = windowSources(w, lvl);
  const eye = srcs[3];
  const pos = [], cols = [], cc = new THREE.Color();
  const colorFor = (t) => t > 0.66 ? cc.set(0xd8432f) : (t > 0.33 ? cc.set(0xe3a21a) : cc.set(0x2e9a52));
  for (const t of T) {
    const tr = rayT(eye, t, crowns); colorFor(tr);
    const a = W(eye[0], eye[2], eye[1]), b = W(t[0], t[2], t[1]);
    pos.push(a.x, a.y, a.z, b.x, b.y, b.z); cols.push(cc.r, cc.g, cc.b, cc.r, cc.g, cc.b);
  }
  const inWin = WIN.includes(ST.view);
  sightGrp.visible = active() && ST.view !== 'nbBalk' && ST.view !== 'nbTerr';
  const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); geo.setAttribute('color', new THREE.Float32BufferAttribute(cols, 3));
  const lines = new THREE.LineSegments(geo, new THREE.LineBasicMaterial({ vertexColors: true, transparent: true, opacity: 0.85 }));
  lines.renderOrder = 5; lines.visible = !inWin; sightGrp.add(lines);
  const dotGeo = new THREE.SphereGeometry(0.07, 8, 6);
  for (const t of T) {
    let s = 0; for (const o of srcs) s += rayT(o, t, crowns); s /= srcs.length;
    const m = new THREE.Mesh(dotGeo, new THREE.MeshBasicMaterial({ color: colorFor(s).getHex() })); m.position.copy(W(t[0], t[2], t[1])); sightGrp.add(m);
  }
  const e = new THREE.Mesh(new THREE.SphereGeometry(0.12, 12, 8), new THREE.MeshBasicMaterial({ color: 0x9c5a22 })); e.position.copy(W(eye[0], eye[2], eye[1])); sightGrp.add(e);
  req();
}

function rebuildSightVP() {
  const g = vpGroups().find(x => x.id === ST.vpShow);
  if (!g) { req(); return; }
  const crowns = prepCrowns(ST.plants, ST.season, ST.stage, vpCrowns()), T = vpTargets(ST.vpTgt);
  const eyes = g.wins.flatMap(w => w.line || [w.pts[3] || w.pts[w.pts.length - 1]]);
  const pos = [], cols = [], cc = new THREE.Color();
  const colorFor = (t) => t > 0.66 ? cc.set(0xd8432f) : (t > 0.33 ? cc.set(0xe3a21a) : cc.set(0x2e9a52));
  for (const e of eyes) for (const t of T) {
    colorFor(rayT(e, t, crowns)); const a = W(e[0], e[2], e[1]), b = W(t[0], t[2], t[1]);
    pos.push(a.x, a.y, a.z, b.x, b.y, b.z); cols.push(cc.r, cc.g, cc.b, cc.r, cc.g, cc.b);
  }
  const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); geo.setAttribute('color', new THREE.Float32BufferAttribute(cols, 3));
  const lines = new THREE.LineSegments(geo, new THREE.LineBasicMaterial({ vertexColors: true, transparent: true, opacity: eyes.length > 6 ? 0.5 : 0.8 }));
  lines.renderOrder = 5; lines.visible = !firstPerson(); sightGrp.add(lines);
  const dotGeo = new THREE.SphereGeometry(0.07, 8, 6), eGeo = new THREE.SphereGeometry(0.1, 10, 8), eMat = new THREE.MeshBasicMaterial({ color: 0x9c5a22 });
  for (const t of T) { let s = 0; for (const e of eyes) s += rayT(e, t, crowns); s /= eyes.length; const m = new THREE.Mesh(dotGeo, new THREE.MeshBasicMaterial({ color: colorFor(s).getHex() })); m.position.copy(W(t[0], t[2], t[1])); sightGrp.add(m); }
  for (const e of eyes) { const m = new THREE.Mesh(eGeo, eMat); m.position.copy(W(e[0], e[2], e[1])); sightGrp.add(m); }
  req();
}

// ---------- Sonne ----------
// Tag im Jahr (1–365, ohne Schaltjahr) → „21. Jun“
const MON = ['Jan', 'Feb', 'Mär', 'Apr', 'Mai', 'Jun', 'Jul', 'Aug', 'Sep', 'Okt', 'Nov', 'Dez'], MLEN = [31, 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31];
function dayText(n) { let m = 0; while (n > MLEN[m]) { n -= MLEN[m]; m++; } return `${n}. ${MON[m]}`; }
// Sonnenstand für Tag im Jahr und Uhrzeit (MEZ, im Sommer MESZ): Deklination und Zeitgleichung nach den üblichen Näherungen (±0,5°)
function sunDir(day, clock) {
  const lat = 47.75 * Math.PI / 180, lon = 11.82; // Lage auf ca. 1 km gerundet (keine genaue Adresse im Repo); für den Sonnenstand ohne Einfluss
  const dec = 23.44 * Math.sin(2 * Math.PI * (284 + day) / 365) * Math.PI / 180;
  const dst = day >= 87 && day <= 300 ? 1 : 0;                 // Sommerzeit etwa Ende März bis Ende Oktober
  const Bq = 2 * Math.PI * (day - 81) / 364, eot = 9.87 * Math.sin(2 * Bq) - 7.53 * Math.cos(Bq) - 1.5 * Math.sin(Bq); // Zeitgleichung in Minuten
  const solar = clock - dst - (15 - lon) / 15 + eot / 60;
  const H = (solar - 12) * 15 * Math.PI / 180;
  const alt = Math.asin(Math.sin(lat) * Math.sin(dec) + Math.cos(lat) * Math.cos(dec) * Math.cos(H));
  const az = Math.atan2(Math.sin(H), Math.cos(H) * Math.sin(lat) - Math.tan(dec) * Math.cos(lat)) + Math.PI;
  const b = az - CFG.bearingV * Math.PI / 180;
  return { u: Math.cos(alt) * Math.sin(b), v: Math.cos(alt) * Math.cos(b), h: Math.sin(alt), alt: alt * 180 / Math.PI, az: az * 180 / Math.PI };
}
function updateSun() {
  const s = sunDir(ST.sunDay, ST.sunT);
  const c = W(-3, 0, 3);
  sun.position.copy(toWorld(W(-3 + s.u * 80, Math.max(s.h, 0.02) * 80, 3 + s.v * 80)));
  sun.target.position.copy(toWorld(c)); sun.target.updateMatrixWorld();
  const up = Math.max(0, Math.min(1, s.alt / 8));
  sun.intensity = 0.95 * up; hemi.intensity = 0.6 + 0.25 * up;
  const hh = Math.floor(ST.sunT), mm = Math.round((ST.sunT - hh) * 60);
  $('sunLbl').textContent = `${String(hh).padStart(2, '0')}:${String(mm).padStart(2, '0')}` + (s.alt < 0 ? ' · Nacht' : '');
  $('sunT').setAttribute('aria-valuetext', `${hh} Uhr ${mm}, Sonnenhöhe ${Math.round(s.alt)} Grad`);
  $('sunD').value = String(ST.sunDay); $('sunDLbl').textContent = dayText(ST.sunDay); $('sunD').setAttribute('aria-valuetext', dayText(ST.sunDay));
  req();
}

// ---------- Kamera-Ansichten ----------
const VIEWS = [
  { id: 'overview', name: 'Übersicht' },
  { id: 'plan', name: 'Draufsicht' },
  { id: 'garden', name: 'Garten' },
  { id: 'OG1', name: 'Blick OG 1' },
  { id: 'OG2', name: 'Blick OG 2' },
  { id: 'OG3', name: 'Blick OG 3' },
  { id: 'EG1', name: 'Blick EG 1' },
  { id: 'nbBalk', name: 'Vom Nachbarbalkon' },
  { id: 'nbTerr', name: 'Von der Nachbarterrasse' },
  { id: 'side', name: 'Vom Nachbargrund' },
  { id: 'terrasse', name: 'Terrasse' },
  { id: 'bach', name: 'Bachseite' },
  { id: 'hang', name: 'Vom Hang' },
  { id: 'treppe', name: 'Treppe' },
  { id: 'sauna', name: 'Sauna' },
  { id: 'saTuer', name: 'Sauna: vor der Tür' },
  { id: 'saVr', name: 'Sauna: Vorraum' },
  { id: 'saIn', name: 'Sauna: innen' },
  { id: 'saBank', name: 'Sauna: von der Oberbank' },
  { id: 'vp', name: 'Straßenseite' },
  { id: 'vpPlan', name: 'Draufsicht Hof' },
  { id: 'park', name: 'Stellplätze' },
  { id: 'garage', name: 'Fahrweg Garage' },
  { id: 'laub', name: 'Vom Laubengang' },
  { id: 'nwOG', name: 'Blick NW-Giebel OG' },
  { id: 'nwEG', name: 'Blick Kinderzimmer EG' },
  { id: 'nbNW', name: 'Vom Garten NW' },
  { id: 'hof', name: 'Von der Einfahrt' },
  { id: 'bad', name: 'Blick aus dem Bad' },
  { id: 'tonne', name: 'Tonnenhaus' },
  { id: 'tonneStr', name: 'Tonnenhaus von der Straße' },
  { id: 'tonneTop', name: 'Tonnenhaus von oben' },
  { id: 'hz', name: 'Hofzaun' },
  { id: 'hzStr', name: 'Hofzaun von der Straße' },
  { id: 'hzTop', name: 'Hofzaun von oben' },
  { id: 'beet1', name: 'Beet 1' },
  { id: 'beet3', name: 'Trampolin' },
];
let tween = null;
function viewPose(id) {
  const H = CFG.haus, B = CFG.balcony, fo = H.floor0 + H.og;
  const bc = W((B.u0 + B.u1) / 2, B.floor + 1.1, B.wallV - B.depth / 2);
  if (id === 'overview') return { pos: W(17, 14, -14), tgt: W(1.5, 2.8, 4.0), fov: 45 };
  const T7 = CFG.terrasse;
  if (id === 'garden') return { pos: W(T7.over - 0.6, T7.top + 1.6, -T7.depth + 0.7), tgt: W(4.8, 3.2, 8.5), fov: 60 }; // von der Terrassenecke Süd
  if (id === 'terrasse') return { pos: W(-4.2, T7.top + 1.6, -1.3), tgt: W(4.5, 0.8, -1.2), fov: 64 };
  if (id === 'bach') return { pos: W(8.5, bachLevel() + 5.2, waterV(8.5) - CFG.bach.width - 3.0), tgt: W(-3.5, -2.2, -4.0), fov: 56 }; // vom Gegenufer
  if (id === 'treppe') { const P = stairPlan(); return { pos: W(3.4, P.bot + 9.3, waterV(3.4) + 1.0), tgt: W(-1.7, (P.top + P.bot) / 2 - 0.9, -5.5), fov: 60 }; }
  if (id === 'sauna') { const F = saunaFrame(), S = CFG.sauna, c = F.P(S.B / 2, S.T / 2), p = F.P(-4.2, -4.4); return { pos: W(p[0], F.zF + 3.2, p[1]), tgt: W(c[0], F.zF + 1.0, c[1]), fov: 55 }; } // vom Ufer, Nordwest
  if (SA_IN.includes(id)) {
    const F = saunaFrame(), G = saunaGeo(), z = F.zF, P2 = (x, zz, h) => { const q = F.P(x, zz); return W(q[0], h, q[1]); }, gx = (G.w + 0.39 + G.B - G.w - 1.05) / 2;
    if (id === 'saTuer') { const zo = (F.rise < 0 ? -1.0 : 0) - 0.28 * Math.max(0, F.nS - 1) - 1.6, q = F.P(F.doorX + 0.2, zo); return { pos: W(q[0], Math.max(groundH(q[0], q[1]), z) + 1.65, q[1]), tgt: P2(G.dS[0] + 0.35, G.T - 0.3, z + 1.0), fov: 60 }; }
    if (id === 'saVr' && CFG.sauna.vr) return { pos: P2(F.doorX + 0.15, G.w + 0.2, z + 1.65), tgt: P2(G.dS[0] + 0.35, G.T, z + 0.9), fov: 78 };
    if (id === 'saBank') return { pos: P2(G.B - G.w - 0.3, G.zS0 + G.sd * 0.3, z + G.up + 0.78), tgt: P2(-1.5, G.winZ0 + SAUNA_P.fw / 2, z + 0.9), fov: 72 };
    return { pos: P2(gx, G.zS0 + 0.15, z + 1.62), tgt: P2(G.B - G.w - 0.45, G.T - G.w, z + 0.85), fov: 80 };
  }
  if (id === 'hang') { const J = juraWalls(), pu = 3.6, pv = (kalkV() + J.m2.pts[0][1] + J.m2.d) / 2; return { pos: W(pu + 0.8, groundH(pu, pv) + 2.6, pv - 0.5), tgt: W(-0.8, -0.2, -1.8), fov: 60 }; } // vom Beet zwischen Mauer 1 und 2
  if (id === 'vp') return { pos: W(5, 13, 41), tgt: W(-9, 0.8, 15.5), fov: 50 };
  if (id === 'carport') { const cs = spCars(), m = cs[1], e = m.e, c = m.c; return { pos: W(m.u + e[0] * 11 + c[0] * 7, 5.5, m.v + e[1] * 11 + c[1] * 7), tgt: W(m.u - e[0] * 1.5, 1.8, m.v - e[1] * 1.5), fov: 50 }; }
  if (id === 'garage') return { pos: W(-14.5, 13, 31), tgt: W(-6.5, 0, 20.5), fov: 50 };
  if (GA_VIEWS.includes(id)) { const F = garFrame(), gi = giGeo(), Q = (x, b) => F.P(gi.a(x), b);
    if (id === 'gaIn') { const p = Q(-0.35, (gi.bG0 + gi.bG1) / 2), t = Q(gi.Win, (gi.bG0 + gi.bG1) / 2); return { pos: W(p[0], 2.2, p[1]), tgt: W(t[0], 0.7, t[1]), fov: 80 }; }
    if (id === 'gaPlan') { const c = F.P(F.G.W / 2, F.G.L / 2); return { pos: W(c[0], 26, c[1] - 0.05), tgt: W(c[0], 0, c[1]), fov: 22 }; }
    const p = Q(gi.Win / 2, F.G.L + 3.2), t = Q(gi.Win / 2, gi.bG0); return { pos: W(p[0], 1.9, p[1]), tgt: W(t[0], 1.7, t[1]), fov: 62 }; }
  if (id === 'park') { const cs = spCars(), m = cs[1], e = m.e, c = m.c; return { pos: W(m.u + e[0] * 7.5 + c[0] * 2.5, 6.5, m.v + e[1] * 7.5 + c[1] * 2.5), tgt: W(m.u - c[0] * 0.3, 0.6, m.v - e[1] * 0.3), fov: 50 }; }
  if (id === 'laub') return { pos: W(-6.0, H.floor0 + 2.74 + CFG.eyeStand, 10.95), tgt: W(-15.5, 1.6, 17.5), fov: 66 };
  if (id === 'bad') return { pos: W(-8.84, H.floor0 + CFG.eyeStand, H.v1 - 0.6), tgt: W(-8.84, 1.5, 16), fov: 70 };
  if (id === 'tonne') return { pos: W(-5.2, 3.6, 25.6), tgt: W(-12.0, 0.6, 28.4), fov: 48 };
  if (id === 'tonneStr') return { pos: W(-10.6, 1.7, 35.2), tgt: W(-12.2, 0.9, 27.5), fov: 62 };
  if (id === 'tonneTop') return { pos: W(-12.2, 24, 26.95), tgt: W(-12.2, 0, 27), fov: 28 };
  if (id === 'hz') return { pos: W(-10.6, 12.5, 12.4), tgt: W(-10.2, 0, 26.0), fov: 50 };
  if (id === 'hzStr') return { pos: W(-9.6, 2.6, 38.5), tgt: W(-9.8, 0.7, 26.0), fov: 50 };
  if (id === 'hzTop') return { pos: W(-10.2, 32, 24.95), tgt: W(-10.2, 0, 25), fov: 32 };
  if (id === 'beet3') return { pos: W(-4.6, 7.5, 13.0), tgt: W(-1.4, 0.2, 12.4), fov: 50 };
  if (id === 'beet1') return { pos: W(-12.5, 3.4, 18.5), tgt: W(-9.0, 0.9, 12.0), fov: 55 };
  if (id === 'hof') return { pos: W(-6.5, 1.65, 29.2), tgt: W(-10, 1.6, 12), fov: 62 };
  { const F = nbFrame(), N = CFG.vp.nb;
    if (id === 'nwOG') { const t = F.P(5, 1); return { pos: W(H.u0 - 0.2, fo + CFG.eyeStand, 4.8), tgt: W(t[0], N.og + 1.2, t[1]), fov: 72 }; }
    if (id === 'nwEG') { const t = F.P(4, 1.5); return { pos: W(H.u0 - 0.2, H.floor0 + CFG.eyeStand, 7.3), tgt: W(t[0], 1.4, t[1]), fov: 72 }; }
    if (id === 'nbNW') { const e = F.P(5.0, 1.9); return { pos: W(e[0], 1.65, e[1]), tgt: W(-12, 3.4, 7.5), fov: 64 }; } }
  if (id === 'nbBalk') return { pos: W((B.u0 + B.u1) / 2, B.floor + 1.3, B.wallV - 0.55), tgt: W(0, fo + 1.5, 4.6), fov: 60 };
  if (id === 'side') return { pos: W(13.5, 1.65, -3.5), tgt: W(1.5, 3.4, 5.0), fov: 58 };
  const T = CFG.terrace, tc = [(T.u0 + T.u1) / 2, Math.max(T.v0 + 0.6, Math.min(T.v1 - 0.6, B.wallV - B.depth - 0.6))];
  if (id === 'nbTerr') return { pos: W(tc[0], 1.3, tc[1]), tgt: W(0, fo + 1.2, 4.0), fov: 62 };
  if (id === 'EG1') { const w = CFG.winEG[0]; return { pos: W(0.2, H.floor0 + CFG.eyeStand - 0.1, (w.v0 + w.v1) / 2), tgt: W(tc[0], 1.3, tc[1]), fov: 72 }; }
  const w = CFG.winOG.find(x => x.id === id);
  if (w) { const vc = (w.v0 + w.v1) / 2; return { pos: W(0.2, fo + CFG.eyeStand, vc), tgt: bc, fov: 72 }; }
  return null;
}
function setView(id) {
  ST.view = id; applyGaCut();
  ovEl.querySelectorAll('#views .chip[data-v]').forEach(b => b.setAttribute('aria-pressed', String(b.dataset.v === id)));
  let P;
  if (id === 'plan') P = { pos: W(2.2, 80, 2.95), tgt: W(2.2, 0, 3), fov: 22 };   // Draufsicht: steil von oben, enger Blickwinkel
  else if (id === 'vpPlan') P = { pos: W(-7.0, 80, 17.95), tgt: W(-7.0, 0, 18), fov: 27 };
  else P = viewPose(id);
  if (!P) return;
  if (id === 'EG1' && ST.target !== 'terrace') setTarget('terrace', true);
  if (WIN.includes(id) && ST.showWin !== id) { ST.showWin = id; renderCoverage(); }
  rebuildSight();
  applyLabels();
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  tween = { t0: performance.now(), dur: reduce ? 0 : 750, p0: camera.position.clone(), p1: toWorld(P.pos), q0: controls.target.clone(), q1: toWorld(P.tgt), f0: camera.fov, f1: P.fov };
  req();
}
const WIN = ['OG1', 'OG2', 'OG3', 'EG1'];
const SA_IN = ['saTuer', 'saVr', 'saIn', 'saBank'];
function firstPerson() { return WIN.includes(ST.view) || ['nbBalk', 'nbTerr', 'nwOG', 'nwEG', 'nbNW', 'laub', 'hof', 'bad'].includes(ST.view); }
// Beschriftungen und Sichtlinien gehören zur Gartenplanung: außerhalb des Gartens ausblenden
function applyLabels() {
  const on = active();
  const inS = SA_IN.includes(ST.view); // in den Sauna-Ansichten keine Beschriftungen und Sichtlinien
  root.traverse(o => { if (o.isSprite) o.visible = on && !inS && !(o.userData.plantLabel && firstPerson() && ST.view !== 'plan'); });
  sightGrp.visible = on && !inS && ST.view !== 'nbBalk' && ST.view !== 'nbTerr';
  if (HZ.lines) HZ.lines.visible = on;
  ovEl.hidden = !on;
}

// ---------- Auswahl & Ziehen ----------
const ray = new THREE.Raycaster(), ndc = new THREE.Vector2(), gPlane = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0);
let drag = null, down = null, lastCov = 0;
function pick(e) {
  const r = canvas.getBoundingClientRect(); ndc.set(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1);
  ray.setFromCamera(ndc, camera);
}
// Gartenpunkt (aus groundAt) → Garage innen: x ab Innenkante Hofwand, b ab Außenkante Hausgiebel
function gaLocal(gp) { const F = garFrame(), g = giGeo(), du = gp.x - F.O[0], dv = -gp.z - F.O[1]; return [g.aH - (du * F.c[0] + dv * F.c[1]), du * F.e[0] + dv * F.e[1]]; }
function groundAt() { // Treffer auf dem Gelände, sonst auf der Ebene h = 0; Ergebnis in Gartenkoordinaten
  const hit = ground ? ray.intersectObject(ground, false)[0] : null; if (hit) return toLocal(hit.point);
  gPlane.constant = -root.position.y;
  const p = new THREE.Vector3(); return ray.ray.intersectPlane(gPlane, p) ? toLocal(p) : null;
}
canvas.addEventListener('pointerdown', (e) => {
  if (!active()) return;
  down = { x: e.clientX, y: e.clientY };
  pick(e);
  if (GA_BENCH && ST.view.startsWith('ga') && ray.intersectObject(GA_BENCH, true).length) {
    const g = giGeo(), B = benchRect(g), gp = groundAt(); if (!B || !gp) return;
    e.stopImmediatePropagation(); e.preventDefault();
    if (CFG.ga.wb !== 'frei') { const c = [(B.x0 + B.x1) / 2, (B.b0 + B.b1) / 2], deg = { kammer: '0', technik: '180', rueck: '270' }[CFG.ga.wb];
      const d0 = benchDims(); Object.assign(CFG.ga, { wb: 'frei', wbRot: deg, wbX: c[0], wbB: c[1] }); renderGaFields(); }
    const q = gaLocal(gp); drag = { bench: true, off: [CFG.ga.wbX - q[0], CFG.ga.wbB - q[1]], moved: false, t: 0 };
    canvas.setPointerCapture(e.pointerId); return;
  }
  if (ST.tab === 't-to' && TO) {
    const hit = ray.intersectObject(TO.root, true).find(h => h.object.type !== 'Sprite'), gp = hit && groundAt();
    if (gp) {
      e.stopImmediatePropagation(); e.preventDefault(); const T = tonneGeo();
      drag = { tonne: true, off: [T.c[0] - gp.x, T.c[1] + gp.z], ci: hit.object.userData.ci, moved: false, t: 0 }; canvas.setPointerCapture(e.pointerId); return;
    }
  }
  const hits = ray.intersectObjects(plantGrp.children, true).filter(h => h.object.type !== 'Sprite');
  if (!hits.length) return;
  let o = hits[0].object; while (o && !o.userData.pid) o = o.parent;
  if (!o) return;
  const p = ST.plants.find(x => x.id === o.userData.pid); if (!p) return;
  e.stopImmediatePropagation(); e.preventDefault();
  const gp = groundAt();
  drag = { p, off: gp ? [p.u - gp.x, p.v + gp.z] : [0, 0], moved: false };
  canvas.setPointerCapture(e.pointerId);
  if (ST.sel !== p.id) { ST.sel = p.id; rebuildPlants(); renderPlants(); }
}, { capture: true });
canvas.addEventListener('pointermove', (e) => {
  if (!drag) return;
  pick(e); const gp = groundAt(); if (!gp) return;
  if (drag.tonne) {
    if (!drag.moved && down && Math.hypot(e.clientX - down.x, e.clientY - down.y) < 6) return; // noch ein Antippen
    drag.moved = true; tonneMove(gp.x + drag.off[0], -gp.z + drag.off[1]);
    const now = performance.now(); if (now - drag.t > 60) { drag.t = now; buildTonne(); renderToPos(); } return;
  }
  if (drag.bench) { const q = gaLocal(gp), C = CFG.ga, nx = Math.round((q[0] + drag.off[0]) * 20) / 20, nb = Math.round((q[1] + drag.off[1]) * 20) / 20;
    if (Math.abs(nx - C.wbX) < 1e-6 && Math.abs(nb - C.wbB) < 1e-6) return;
    C.wbX = Math.max(0.3, Math.min(5.4, nx)); C.wbB = Math.max(0.3, Math.min(6.0, nb)); drag.moved = true;
    const now = performance.now(); if (now - drag.t > 90) { drag.t = now; buildVorplatz(); req(); } return; }
  const nu = Math.round((gp.x + drag.off[0]) * 20) / 20, nv = Math.round((-gp.z + drag.off[1]) * 20) / 20;
  if (Math.abs(nu - drag.p.u) < 1e-6 && Math.abs(nv - drag.p.v) < 1e-6) return;
  drag.p.u = Math.max(-19, Math.min(14, nu)); drag.p.v = Math.max(-11, Math.min(30, nv)); drag.moved = true;
  const g = plantObjs.get(drag.p.id); if (g) g.position.copy(W(drag.p.u, groundH(drag.p.u, drag.p.v), drag.p.v));
  const now = performance.now(); if (now - lastCov > 120) { lastCov = now; rebuildSight(); renderCoverage(); updateEditorPos(); }
  req();
});
const endDrag = (e) => {
  if (!active()) { drag = null; down = null; return; }
  if (drag && drag.tonne) { const d = drag; drag = null; down = null; if (d.moved) { toChanged(); renderToPos(); } else if (d.ci !== undefined) toCmd(T => TH.cycle(T, d.ci)); return; }
  if (drag && drag.bench) { const moved = drag.moved; drag = null; if (moved) { renderGaFields(); gaChanged(); } return; }
  if (drag) {
    const moved = drag.moved; drag = null;
    if (moved) { rebuildPlants(); afterEdit(true); updateEditorPos(); renderVPList(); }
    return;
  }
  if (down && Math.hypot(e.clientX - down.x, e.clientY - down.y) < 4 && ST.sel) { ST.sel = null; rebuildPlants(); renderPlants(); }
  down = null;
};
canvas.addEventListener('pointerup', endDrag); canvas.addEventListener('pointercancel', () => { drag = null; });

// ---------- Panel ----------
function renderVariantSelect() {
  const s = $('variant'); s.innerHTML = '';
  const groups = [['', VARIANTS.filter(v => v.id === 'ist')], ['Mit 2 m Grenzabstand', VARIANTS.filter(v => ['A', 'B', 'D'].includes(v.id))], ['Unter 2 m: nur mit Zustimmung des Nachbarn', VARIANTS.filter(v => ['C', 'E', 'F', 'G', 'H'].includes(v.id))]];
  for (const [gl, vs] of groups) {
    const parent = gl ? document.createElement('optgroup') : s; if (gl) { parent.label = gl; s.appendChild(parent); }
    for (const v of vs) { const o = document.createElement('option'); o.value = v.id; o.textContent = v.name + (v.rec ? ' (Empfehlung)' : ''); parent.appendChild(o); }
  }
  const o = document.createElement('option'); o.value = 'eigen'; o.textContent = 'Eigene Anordnung'; s.appendChild(o);
  s.value = ST.variant;
}
function consentState() {
  const ps = ST.plants.filter(p => !isVP(p));
  if (!ps.length) return null;
  const bad = ps.filter(p => !plantChecks(p).ok);
  return bad;
}
function renderVariantDesc() {
  const v = VARIANTS.find(x => x.id === ST.variant);
  const bad = consentState();
  const pill = bad === null ? '' : (bad.length ? `<span class="pill warn">Zustimmung des Nachbarn nötig (${bad.map(p => 'Nr. ' + (ST.plants.indexOf(p) + 1)).join(', ')})</span>` : '<span class="pill ok">Grenzabstand eingehalten</span>');
  $('vdesc').innerHTML = `<h2>${v ? v.name : 'Eigene Anordnung'}</h2><p class="small">${v ? v.desc : 'Von einer Variante ausgehend verändert. Werte unten gelten für diese Anordnung.'}</p><div class="row">${pill}</div>`;
}
function bar(label, val, color) {
  return `<span class="muted">${label}</span><span class="track"><span class="fill" style="display:block;width:${Math.round(val * 100)}%;background:${color}"></span></span><span class="num">${Math.round(val * 100)} %</span>`;
}
function covColor(c) { return c >= 0.75 ? 'var(--ok)' : (c >= 0.45 ? 'var(--warn)' : 'var(--bad)'); }
function setTarget(t, quiet) {
  ST.target = t; $('tgB').setAttribute('aria-pressed', String(t === 'balcony')); $('tgT').setAttribute('aria-pressed', String(t === 'terrace'));
  if (!quiet) { rebuildSight(); renderCoverage(); }
}
function renderCoverage() {
  const tg = ST.target === 'terrace' ? 'terrace' : undefined, tName = tg ? 'Terrasse' : 'Balkon';
  $('covTitle').textContent = `Verdeckte Blickachsen → ${tName} des Nachbarn`;
  $('covExplain').textContent = tg
    ? 'Anteil der Sichtlinien von jedem Fenster (sitzend und stehend, über die Fensterbreite) zur Terrasse des Nachbarn (Tisch-, Sitz- und Stehhöhe), die verdeckt sind: durch Pflanzen, Zaun, Schuppen oder die Balkonplatte. Karte antippen zeigt die Linien.'
    : 'Anteil der Sichtlinien von jedem Fenster (sitzend und stehend, über die Fensterbreite) zum Balkon des Nachbarn (Tisch-, Sitz- und Stehhöhe), die verdeckt sind. Karte antippen zeigt die Linien.';
  const rows = [[CFG.winEG[0], 'EG', 'EG 1']].concat(CFG.winOG.map((w, i) => [w, 'OG', 'OG ' + (i + 1)]));
  const cs = rows.map(([w, l]) => coverage(ST.plants, 'S', ST.stage, [w], l, tg)[0]), cw = rows.map(([w, l]) => coverage(ST.plants, 'W', ST.stage, [w], l, tg)[0]);
  $('wins').innerHTML = rows.map(([w, , nm], i) => `<button class="win" data-w="${w.id}" aria-pressed="${ST.showWin === w.id}">
      <span><span class="t">${nm}</span> <span class="r">· ${w.room}</span></span><span class="r">${ST.showWin === w.id ? 'Linien an' : 'Linien zeigen'}</span>
      <span class="bars">${bar('Sommer', cs[i].cov, covColor(cs[i].cov))}${bar('Winter', cw[i].cov, covColor(cw[i].cov))}</span></button>`).join('');
  $('wins').querySelectorAll('.win').forEach(b => b.addEventListener('click', () => { ST.showWin = ST.showWin === b.dataset.w ? '' : b.dataset.w; rebuildSight(); renderCoverage(); }));
  const ds = coverage(ST.plants, 'S', ST.stage, CFG.winDG, 'DG', tg), dw = coverage(ST.plants, 'W', ST.stage, CFG.winDG, 'DG', tg);
  $('dgrows').innerHTML = CFG.winDG.map((w, i) => `<div class="dgrow"><button class="btn" style="min-height:28px;padding:2px 8px" data-w="${w.id}" aria-pressed="${ST.showWin === w.id}">DG ${i + 1}</button><span class="num">Sommer ${Math.round(ds[i].cov * 100)} %</span><span class="num">Winter ${Math.round(dw[i].cov * 100)} %</span></div>`).join('');
  $('dgrows').querySelectorAll('button').forEach(b => b.addEventListener('click', () => { ST.showWin = ST.showWin === b.dataset.w ? '' : b.dataset.w; rebuildSight(); renderCoverage(); }));
  renderVPCov();
  $('covNote').textContent = `Wuchs: ${STAGES[ST.stage]}. Sommer = belaubt, Winter = Laubfall (Hainbuche hält teils braunes Laub). Das Balkongeländer ist nicht als Sichtschutz gerechnet${CFG.lattice ? ', das vorhandene Rankgitter am Balkon schon' : ''}.`;
}
function posText(p) {
  const H = CFG.haus;
  if (!isVP(p)) return `${fmt(p.u)} m vor Giebel · ${fmt(p.v)} m ab Gartenecke`;
  return `${fmt(p.u - H.u0)} m ab Nordecke · ${p.v >= H.v1 ? fmt(p.v - H.v1) + ' m vor Hausfront' : fmt(p.v) + ' m ab Gartenecke'}`;
}
function renderPlants(keepEditor) {
  const el = $('plist');
  if (!ST.plants.length) { el.innerHTML = '<p class="small muted">Noch keine Pflanzen. Wähle oben eine Art und tippe auf „Pflanze hinzufügen“, oder wähle eine Variante.</p>'; }
  else el.innerHTML = ST.plants.map((p, i) => {
    const S = SPECIES[p.sp], c = plantChecks(p);
    const pill = !c.own ? '<span class="pill bad">Nachbargrund</span>' : (c.ok ? '<span class="pill ok">Abstand ok</span>' : '<span class="pill warn">Zustimmung</span>');
    return `<button class="prow" data-id="${p.id}" aria-pressed="${ST.sel === p.id}"><span class="badge">${i + 1}</span><span style="min-width:0"><b>${S.name}</b><br><span class="meta">${posText(p)} · ${fmt(p.top)} m hoch${S.max && !S.cut ? ` (ohne Schnitt bis ${fmt(S.max[0])} m)` : ''}</span></span>${pill}</button>`;
  }).join('');
  el.querySelectorAll('.prow').forEach(b => b.addEventListener('click', () => { ST.sel = ST.sel === b.dataset.id ? null : b.dataset.id; rebuildPlants(); renderPlants(); }));
  if (keepEditor) { const p = ST.plants.find(x => x.id === ST.sel); if (p) renderChecks(p, plantChecks(p)); } else renderEditor();
  renderShop(); renderVariantDesc();
}
function slider(id, label, min, max, step, val, unit = ' m') {
  return `<div class="field"><label for="${id}" class="glbl">${label}</label><input type="range" id="${id}" min="${min}" max="${max}" step="${step}" value="${val}"><span class="val" id="${id}-v">${fmt(+val, step < 0.1 ? 2 : 1)}${unit}</span></div>`;
}
function renderEditor() {
  const wrap = $('editorWrap'), p = ST.plants.find(x => x.id === ST.sel);
  if (!p) { wrap.innerHTML = ''; return; }
  const S = SPECIES[p.sp], c = plantChecks(p), n = ST.plants.indexOf(p) + 1;
  const opts = Object.entries(SPECIES).map(([k, s]) => `<option value="${k}" ${k === p.sp ? 'selected' : ''}>${s.name}</option>`).join('');
  const isBox = S.shape === 'box', vp = isVP(p), ou = vp ? CFG.haus.u0 : 0, ov = vp ? CFG.haus.v1 : 0;
  wrap.innerHTML = `<div class="editor">
    <div class="full row" style="justify-content:space-between"><h3>Pflanze ${n} bearbeiten</h3></div>
    <div class="field full"><label class="glbl" for="e-sp">Art</label><select id="e-sp">${opts}</select><span class="small muted">${S.latin}. ${S.info}</span><span class="small"><b>Endgröße:</b> ${S.max ? `${fmt(S.max[0])} m hoch, ${fmt(S.max[1])} m breit${S.cut ? ' ohne Schnitt' : ''}. Die orange Hülle im Modell zeigt sie.` : (S.maxNote || '')}</span></div>
    <div class="field"><label class="glbl" for="e-u">${vp ? 'Ab Nordecke (m)' : 'Vor Giebel (m)'}</label><input type="number" id="e-u" step="0.1" value="${(p.u - ou).toFixed(2)}"></div>
    <div class="field"><label class="glbl" for="e-v">${vp ? 'Vor Hausfront (m)' : 'Ab Gartenecke (m)'}</label><input type="number" id="e-v" step="0.1" value="${(p.v - ov).toFixed(2)}"></div>
    ${slider('e-top', 'Höhe (Ziel)', S.hedge ? 0.8 : 1.5, S.hedge ? (S.max ? S.max[0] + 0.5 : 3) : 10, 0.1, p.top)}
    ${slider('e-w', isBox ? 'Länge' : 'Kronenbreite', 0.6, S.hedge ? 12 : 5, 0.1, p.w)}
    ${S.stem > 0.05 ? slider('e-stem', 'Stammhöhe', 0.2, 3.2, 0.1, p.stem) : ''}
    ${isBox ? `<div class="field"><span class="glbl">Ausrichtung</span><div class="seg" role="group" aria-label="Ausrichtung"><button id="e-r0" aria-pressed="${p.rot !== 90}">parallel Giebel</button><button id="e-r9" aria-pressed="${p.rot === 90}">quer</button></div></div>` : ''}
    <div class="checks full" id="e-checks"></div>
    <div class="full row"><button class="btn" id="e-dup">Duplizieren</button><button class="btn danger" id="e-del">Entfernen</button></div>
  </div>`;
  const upd = () => { rebuildPlants(); afterEdit(true); };
  $('e-sp').onchange = (e) => { const s2 = SPECIES[e.target.value]; Object.assign(p, { sp: e.target.value, stem: s2.stem, top: s2.top, w: s2.w, d: s2.d || s2.w }); rebuildPlants(); afterEdit(); };
  $('e-u').onchange = (e) => { p.u = (+e.target.value || 0) + ou; upd(); };
  $('e-v').onchange = (e) => { p.v = (+e.target.value || 0) + ov; upd(); };
  for (const k of ['top', 'w', 'stem']) { const el = $('e-' + k); if (!el) continue; el.oninput = (e) => { p[k] = +e.target.value; if (k === 'stem' && p.top < p.stem + 0.5) p.top = p.stem + 0.5; $('e-' + k + '-v').textContent = fmt(p[k], 1) + ' m'; upd(); }; }
  if (isBox) { $('e-r0').onclick = () => { p.rot = 0; rebuildPlants(); afterEdit(); }; $('e-r9').onclick = () => { p.rot = 90; rebuildPlants(); afterEdit(); }; }
  $('e-dup').onclick = () => { const q = Object.assign(clone(p), { id: 'p' + (pid++), v: p.v + (p.rot === 90 ? 0 : p.w + 0.1), u: p.u + (p.rot === 90 ? p.w + 0.1 : 0) }); ST.plants.push(q); ST.sel = q.id; markCustom(); rebuildPlants(); afterEdit(); };
  $('e-del').onclick = () => { ST.plants = ST.plants.filter(x => x !== p); ST.sel = null; markCustom(); rebuildPlants(); afterEdit(); };
  renderChecks(p, c);
}
function renderChecks(p, c) {
  const el = $('e-checks'); if (!el) return;
  const lines = [];
  if (!c.own) lines.push('<span class="bad">Steht auf dem Grundstück des Nachbarn.</span>');
  const S = SPECIES[p.sp];
  const hTxt = c.hLegal > p.top ? `wächst ohne Schnitt auf ${fmt(c.hLegal)} m` : `${c.hLegal > 2 ? 'über' : 'bis'} 2 m Höhe`;
  lines.push(c.dB >= c.need ? `<span class="ok">Grenzabstand ${fmt(c.dB, 2)} m (nötig ${fmt(c.need)} m, ${hTxt}).</span>` : `<span class="warn">Grenzabstand ${fmt(c.dB, 2)} m, nötig ${fmt(c.need)} m (${hTxt}): nur mit Zustimmung des Nachbarn.</span>`);
  if (c.overhang > 0.05) lines.push(`<span class="warn">${S.cut ? 'Ohne Rückschnitt' : 'Bei Endgröße'} ragt die Krone ca. ${fmt(c.overhang)} m zum Nachbarn hinüber. Überhang darf der Nachbar nach Fristsetzung abschneiden (§ 910 BGB).</span>`);
  if (c.facade > 0.05) lines.push(`<span class="warn">Bei Endgröße stößt die Krone an die Hauswand (${fmt(c.facade)} m zu breit): regelmäßig zurückschneiden oder weiter weg pflanzen.</span>`);
  else if (c.dHouse < 1.2) lines.push(`<span class="warn">Nur ${fmt(c.dHouse)} m bis zur Hauswand: Krone und Wurzeln brauchen Platz.</span>`);
  el.innerHTML = lines.join('');
}
function updateEditorPos() {
  const p = ST.plants.find(x => x.id === ST.sel); if (!p) return;
  const vp = isVP(p), eu = $('e-u'), ev = $('e-v'); if (eu) eu.value = (p.u - (vp ? CFG.haus.u0 : 0)).toFixed(2); if (ev) ev.value = (p.v - (vp ? CFG.haus.v1 : 0)).toFixed(2);
  renderChecks(p, plantChecks(p));
}
function renderShop() {
  const counts = {};
  for (const p of ST.plants) { const k = p.sp; counts[k] = counts[k] || { n: 0, len: 0 }; counts[k].n++; counts[k].len += p.w; }
  const sizes = { spalier: 'Spalierbaum, Stamm 220 cm, Gerüst ca. 150 × 180 cm', saeule: 'Solitär 300–350 cm, mehrfach verpflanzt', eibe: 'Solitär 175–200 cm, mit Ballen', bambus: 'Container 150–200 cm', felsenbirne: 'Solitär mehrstämmig 250–300 cm', hecke: 'Heckenpflanzen 125–150 cm, 3 St. je m', eibenhecke: 'Heckenpflanzen 80–100 cm, 3 St. je m', liguster: 'Heckenpflanzen 125–150 cm, 3 St. je m', ligusterfrei: 'Solitär 150–175 cm', oelweide: 'Hochstamm oder Solitär 250–300 cm', oelweideW: 'Container 100–125 cm' };
  const rows = Object.entries(counts).map(([k, c]) => { const S = SPECIES[k]; const qty = S.hedge ? `${fmt(c.len)} m ≈ ${Math.ceil(c.len * 3)} St.` : `${c.n} St.`; return `<tr><td>${S.name}</td><td class="n">${qty}</td><td>${sizes[k] || ''}</td></tr>`; });
  $('shop').innerHTML = rows.length ? `<tr><th>Art</th><th>Menge</th><th>Pflanzgröße</th></tr>${rows.join('')}` : '<tr><td class="muted">Keine Pflanzen.</td></tr>';
}
function renderSpecies() {
  $('species').innerHTML = '<tr><th>Art</th><th>Modell</th><th>Endgröße</th><th>Winter</th></tr>' + Object.values(SPECIES).map(S => `<tr><td><b>${S.name}</b><br><span class="muted small">${S.latin}. ${S.info}</span></td><td class="n">${fmt(S.top)} m</td><td class="n">${S.max ? `${fmt(S.max[0])} × ${fmt(S.max[1])} m${S.cut ? '<br><span class="muted">ohne Schnitt</span>' : ''}` : '<span class="muted">Schnittform</span>'}</td><td>${S.ever ? 'immergrün' : (S.semi ? 'wintergrün' : (S.marc ? 'teils Laub' : 'kahl'))}</td></tr>`).join('');
}
function renderInsights() {
  const H = CFG.haus, B = CFG.balcony, fo = H.floor0 + H.og;
  const pct = (x) => Math.round(x * 100) + ' %';
  const egT = coverage([], 'S', 2, [CFG.winEG[0]], 'EG', 'terrace')[0].cov;
  const ogT = coverage([], 'S', 2, CFG.winOG.slice(0, 2), 'OG', 'terrace').reduce((a, x) => a + x.cov, 0) / 2;
  const lo = Math.min(B.floor + 0.9, fo + CFG.eyeSit), hi = fo + CFG.eyeStand;
  $('insights').innerHTML = [
    `Die Blicke zwischen OG und Balkon verlaufen in ${fmt(lo)} bis ${fmt(hi)} m Höhe. Eine 1,8-m-Hecke oder der Zaun ändern daran nichts. Wirksam ist Laub zwischen etwa 2,5 und 5 m.`,
    'Je näher die Pflanze am Fenster steht, desto mehr Blickwinkel deckt sie. Deshalb wirkt eine Reihe 2,4 m vor dem Giebel besser als eine Reihe direkt an der Grenze, und sie hält gleichzeitig die 2 m Grenzabstand ein.',
    'OG 3 (laut Plan das Bad) blickt fast gerade auf den Balkon. Von deinem Grundstück aus lässt sich das nur mit einer Pflanze in der Ecke am Grenzversatz abdecken, und die braucht die Zustimmung des Nachbarn. Alternative: Milchglas oder Folie.',
    'Spalier-Hainbuchen kommen fertig gezogen. Bei Pflanzung reicht die Krone meist bis ca. 4 m; die volle Wirkung kommt nach 1–2 Jahren. Wer sofort Schutz will, kauft ein höheres Gerüst.',
    'Im Winter schützt Hainbuche noch etwa zur Hälfte, weil sie braunes Laub lange hält. Felsenbirne ist dann fast durchsichtig.',
    'Die Bäume stehen südöstlich vom Giebel. Am Vormittag beschatten sie die Fenster. Mit dem Sonnen-Regler im Modell siehst du die Schatten.',
    `Terrasse des Nachbarn: Vom EG-Fenster 1 aus verdecken Zaun und Schuppen heute schon ${pct(egT)} der Blickachsen. Vom OG aus sind es ohne Pflanzen nur ${pct(ogT)}, weil man über den Zaun hinweg nach unten schaut. Dieselben Pflanzen, die den Balkon abdecken, decken auch die Terrasse.`,
    'Liguster ‚Atrovirens‘ ist wintergrün und die dichteste Option im Winter. Er wird ohne Schnitt aber nur 3–5 m hoch. Direkt an der Grenze muss er auf etwa 4,5 m stehen, um das Sichtband zu treffen: das ist fast seine Endhöhe und viel Schnittarbeit.',
    'Die Schmalblättrige Ölweide wird 5–7 m hoch und 4–6 m breit. Der Streifen zwischen Giebel und Grenze ist nur 4,9 m breit. Sie ragt also entweder zum Nachbarn hinüber oder bis an die Hauswand, auch mit Grenzabstand. Wählst du in Wuchs „Endgröße“, zeigt das Modell das.',
    'Die Wintergrüne Ölweide (Elaeagnus × ebbingei) bleibt mit 2–4 m kleiner, ist auf etwa 750 m Höhe aber nur bedingt winterhart.',
    `Der Giebelgarten endet zum Bach hin an der Kalksteinmauer, ${fmt(CFG.kalk.h)} m über dem Hang. Pflanzen unterhalb der Mauer stehen entsprechend tiefer und brauchen so viel mehr Höhe, um das Sichtband zu erreichen. Das Modell rechnet die Geländehöhe am Standort mit.`,
  ].map(t => `<li>${t}</li>`).join('');
}
const AS_FIELDS = [
  ['b-u0', 'Balkon beginnt (m vor Giebel)', () => CFG.balcony.u0, (x) => CFG.balcony.u0 = x, 0.1],
  ['b-u1', 'Balkon endet (m vor Giebel)', () => CFG.balcony.u1, (x) => CFG.balcony.u1 = x, 0.1],
  ['b-d', 'Balkontiefe (m)', () => CFG.balcony.depth, (x) => CFG.balcony.depth = x, 0.1],
  ['b-f', 'Balkonboden über Gelände (m)', () => CFG.balcony.floor, (x) => CFG.balcony.floor = x, 0.05],
  ['b-w', 'Hauswand Nachbarhaus (m ab Gartenecke)', () => CFG.balcony.wallV, (x) => CFG.balcony.wallV = x, 0.1],
  ['t-u0', 'Terrasse beginnt (m vor Giebel)', () => CFG.terrace.u0, (x) => CFG.terrace.u0 = x, 0.1],
  ['t-u1', 'Terrasse endet (m vor Giebel)', () => CFG.terrace.u1, (x) => CFG.terrace.u1 = x, 0.1],
  ['t-v0', 'Terrasse vorderer Rand (m ab Gartenecke)', () => CFG.terrace.v0, (x) => CFG.terrace.v0 = x, 0.1],
  ['t-v1', 'Terrasse hinterer Rand (m ab Gartenecke)', () => CFG.terrace.v1, (x) => CFG.terrace.v1 = x, 0.1],
  ['h-f', 'EG-Fußboden = Alu-Leiste an der Schiebetür, über dem Boden am Südost-Giebel (m)', () => CFG.haus.floor0, (x) => CFG.haus.floor0 = x, 0.05],
];
// [id, Text, Quelle (m = Meterstab, g = geschätzt, p = Plan), lesen, schreiben, Schritt, min, max]
const AS_SITE = [
  ['s-abs', 'OK Betonbalken der Terrasse (m ü. NHN)', 'g', () => CFG.survey.beam, (x) => CFG.survey.beam = x, 0.01, 745, 748],
  ['s-top', 'OK Betonbalken über dem Boden am Südost-Giebel (m)', 'm', () => CFG.terrasse.top, (x) => CFG.terrasse.top = x, 0.01, -0.3, 0.6],
  ['s-rl', 'Geländer: OK Handlauf über OK Betonbalken (m)', 'm', () => CFG.terrasse.rail, (x) => CFG.terrasse.rail = x, 0.01, 0.6, 1.3],
  ['s-fall', 'Gefälle des Terrassenbelags zum Hang (0,02 = 2 %)', 'g', () => CFG.terrasse.fall, (x) => CFG.terrasse.fall = x, 0.005, 0, 0.05],
  ['s-kg', 'Lücke Terrassenmauer ↔ Mauer 1 (m)', 'm', () => CFG.kalk.gap, (x) => CFG.kalk.gap = x, 0.05, 0.3, 3],
  ['s-kh', 'Mauer 1: Höhe (m)', 'g', () => CFG.kalk.h, (x) => CFG.kalk.h = x, 0.05, 0.3, 2.5],
  ['s-kv', 'Mauer 1: Vorderkante (m ab Gartenfassade, negativ = Richtung Bach)', 'g', () => CFG.kalk.v, (x) => CFG.kalk.v = x, 0.05, -5, -0.8],
  ['s-2a', 'Mauer 2: Vorderkante an der Treppe (m ab Gartenfassade)', 'g', () => CFG.jura.v2a, (x) => CFG.jura.v2a = x, 0.05, -6.5, -2.5],
  ['s-2b', 'Mauer 2: Vorderkante am Zaun (m ab Gartenfassade)', 'g', () => CFG.jura.v2b, (x) => CFG.jura.v2b = x, 0.05, -6.5, -2.5],
  ['s-2t', 'Mauer 2: OK Mauer (m ü. NHN)', 'g', () => CFG.jura.t2, (x) => CFG.jura.t2 = x, 0.05, 743, 746.5],
  ['s-2h', 'Mauer 2: sichtbare Höhe (m)', 'g', () => CFG.jura.h2, (x) => CFG.jura.h2 = x, 0.05, 0.3, 2.5],
  ['s-3a', 'Mauer 3: Vorderkante an der alten Betonmauer (m ab Gartenfassade)', 'g', () => CFG.jura.v3a, (x) => CFG.jura.v3a = x, 0.05, -9, -5.5],
  ['s-3b', 'Mauer 3: Vorderkante am Zaun (m ab Gartenfassade)', 'g', () => CFG.jura.v3b, (x) => CFG.jura.v3b = x, 0.05, -9.5, -5.5],
  ['s-3t', 'Mauer 3: OK Mauer (m ü. NHN)', 'g', () => CFG.jura.t3, (x) => CFG.jura.t3 = x, 0.05, 741.8, 745],
  ['s-4a', 'Mauer 4: Vorderkante an der Treppe (m ab Gartenfassade)', 'g', () => CFG.jura.v4a, (x) => CFG.jura.v4a = x, 0.05, -8, -4],
  ['s-4t', 'Mauer 4: OK an der Treppe (m ü. NHN)', 'g', () => CFG.jura.t4a, (x) => CFG.jura.t4a = x, 0.05, 742, 745],
  ['s-4u', 'Mauer 4: Ende am Steinhaufen (m ab Giebelflucht, negativ = Richtung Nordwest)', 'g', () => CFG.jura.u4b, (x) => CFG.jura.u4b = x, 0.1, -16, -4],
  ['s-4b', 'Mauer 4: Vorderkante am Steinhaufen (m ab Gartenfassade)', 'g', () => CFG.jura.v4b, (x) => CFG.jura.v4b = x, 0.05, -8, -4],
  ['s-4s', 'Mauer 4: OK am Steinhaufen (m ü. NHN)', 'g', () => CFG.jura.t4b, (x) => CFG.jura.t4b = x, 0.05, 742, 745],
  ['s-wh', 'Bach: Wasserspiegel (m ü. NHN)', 'v', () => CFG.bach.H, (x) => CFG.bach.H = x, 0.05, 739, 742],
  ['s-f1', 'Neue Sichtschutzelemente des Nachbarn beginnen (m ab Gartenecke)', 'g', () => CFG.zaunNb.newV1, (x) => CFG.zaunNb.newV1 = x, 0.1, -6, 7],
  ['s-f0', 'Neue Sichtschutzelemente des Nachbarn enden (m ab Gartenecke, negativ = Richtung Bach)', 'g', () => CFG.zaunNb.newV0, (x) => CFG.zaunNb.newV0 = x, 0.1, -7, 6],
];
const SRC = { m: 'Meterstab', g: 'geschätzt', p: 'Plan', v: 'Aufmaß' };
function rebuildSite() { WALK_OB = null; buildTerrain(); buildSite(); buildCtxTrees(); drawGround(); rebuildPlants(); rebuildSight(); renderCoverage(); renderPlants(true); renderStair(); renderSauna(); }
// ---------- Treppe: Maße, Prüfung, Längsschnitt ----------
const ST_FIELDS = [
  ['st-w', 'Laufbreite (m)', () => CFG.stair.w, (x) => CFG.stair.w = x, 0.05, 0.5, 1.5],
  ['st-s', 'Ziel-Steigung (m), legt die Zahl der Stufen fest', () => CFG.stair.s, (x) => CFG.stair.s = x, 0.005, 0.12, 0.22],
  ['st-r', 'Bogenradius der Lauflinie (m)', () => CFG.stair.r, (x) => CFG.stair.r = x, 0.1, 0.5, 3],
  ['st-sd', 'Abstand zur Terrassenmauer (m)', () => CFG.stair.side, (x) => CFG.stair.side = x, 0.01, 0, 0.5],
  ['st-pod', 'Oberes Podest: Tiefe ab Hauswand (m)', () => CFG.stair.pod, (x) => CFG.stair.pod = x, 0.05, 0.8, 2.4],
  ['st-pz', 'Oberes Podest: Kante zur Treppe über OK Betonbalken (m, negativ = darunter)', () => CFG.stair.pz, (x) => CFG.stair.pz = x, 0.01, -0.5, 0.4],
];
function renderStairFields() {
  const dec = (st) => st >= 1 ? 0 : 2;
  $('stFields').innerHTML = ST_FIELDS.map(([id, l, g, , st, mn, mx]) => `<label for="${id}">${l}</label><input type="number" id="${id}" step="${st}" min="${mn}" max="${mx}" value="${g().toFixed(dec(st))}">`).join('');
  for (const [id, , g, set, st, mn, mx] of ST_FIELDS) $(id).onchange = (e) => {
    const x = parseFloat(e.target.value); if (isFinite(x)) set(Math.max(mn, Math.min(mx, x)));
    e.target.value = g().toFixed(dec(st)); rebuildSite(); save();
  };
  $('st-on').checked = CFG.stair.on;
  $('st-on').onchange = (e) => { CFG.stair.on = e.target.checked; rebuildSite(); save(); };
  $('st-old').checked = CFG.stair.showOld;
  $('st-old').onchange = (e) => { CFG.stair.showOld = e.target.checked; buildSite(); save(); };
  $('stView').onclick = () => setView('treppe');
}
function renderStair() {
  const S = CFG.stair, T = CFG.terrasse, P = stairPlan(), C = stairChecks(), H0 = h0(), cm = (x, d = 1) => fmt(x * 100, d), nhn = (h) => fmt(h + H0, 2);
  const sg = (x, d = 0) => (x >= 0 ? '+' : '−') + fmt(Math.abs(x) * 100, d), pd = podDepth();
  const TXT = { ok: 'passt', warn: 'grenzwertig', bad: 'passt nicht' }, pill = (l) => `<span class="pill ${l}">${TXT[l]}</span>`;
  const row = (a, b, l) => `<tr><td>${a}</td><td class="n">${b}</td><td>${l ? pill(l) : ''}</td></tr>`;
  const stepTxt = (d) => Math.abs(d) <= 0.015 ? 'bündig' : `${cm(Math.abs(d), 0)} cm ${d > 0 ? 'hinunter' : 'hinauf'}`;
  const paveTxt = (d) => Math.abs(d) <= 0.015 ? 'bündig mit dem heutigen Boden' : `Pflaster ${cm(Math.abs(d), 0)} cm ${d > 0 ? 'über' : 'unter'} dem heutigen Boden`;
  const devL = C.wayDev <= 0.05 ? 'ok' : (C.wayDev <= 0.12 ? 'warn' : 'bad');
  $('stRes').innerHTML = '<tr><th>Wert</th><th>Ergebnis</th><th></th></tr>' + [
    row('Terrasse an der Schiebetür (Alu-Leiste = EG-Fußboden)', `${nhn(C.door)}<br><span class="muted">OK Balken ${sg(CFG.haus.floor0 - T.top)} cm</span>`),
    row('Oberes Podest an der Treppenkante (2 % Gefälle wie die Terrasse)', `${nhn(P.top)}<br><span class="muted">OK Balken ${sg(S.pz)} cm</span>`),
    row('Von der Terrasse aufs Podest', stepTxt(C.dTer), C.dTerL),
    row('Vom Giebelgarten aufs Podest (Boden wird gepflastert)', paveTxt(C.gStep), C.gL),
    row('Durchgang Terrasse → Podest (Geländerende bis Hauswand)', `${cm(C.pass, 0)} cm`, C.passL),
    row('Austritt unten auf der Ebene am Bach (Aufmaß)', nhn(P.bot)),
    row('Höhe Podest bis Austritt', `${fmt(P.H, 2)} m`),
    row('Steigungen', `${P.n} × ${cm(P.s)} cm`, C.sL),
    row('Auftritt in der Lauflinie, aus der Länge des alten Verlaufs (Platte 3 cm tiefer)', `${cm(P.a)} cm`, C.aL),
    row('Schrittmaß 2 × Steigung + Auftritt (Ziel 61–65 cm)', `${cm(C.sm)} cm`, C.smL),
    row('Wendelstufen im ersten Bogen: Auftritt innen / außen', `${C.wind1} Stufen, ${isFinite(C.inner) ? cm(C.inner, 0) : '–'} / ${cm(C.outer, 0)} cm`, C.innerL),
    row('Längster Lauf ohne Podest (in Gebäuden höchstens 18)', `${C.flight} Steigungen`, C.flightL),
    row('Platz nach der letzten Stufe bis zum Ufer', `${fmt(C.free, 1)} m`, C.freeL),
    row('Breite in der Lücke, Rest zu Mauer 1', `${cm(C.clear, 0)} cm`, C.wL),
  ].concat(C.way.map(w => row(`${w.name} (nach Steigung ${w.i})`, `${fmt(w.plan, 2)}<br><span class="muted">heute ${fmt(w.ist, 2)}</span>`, Math.abs(w.plan - w.ist) <= 0.05 ? 'ok' : (Math.abs(w.plan - w.ist) <= 0.12 ? 'warn' : 'bad')))).join('');
  // Vergleich: Zahl der Steigungen, Auftritt aus dem Verlauf
  const O = stairOptions();
  $('stOpt').innerHTML = `<tr><th>Steigungen</th><th>Auftritt</th><th>Schrittmaß</th><th>Weg an Mauer 4</th><th>Lauf bis zum Weg</th><th></th></tr>` + O.map((o, i) =>
    `<tr${o.cur ? ' style="font-weight:600"' : ''}><td class="n">${o.n} × ${cm(o.s)} cm</td><td class="n">${cm(o.a)} cm</td><td>${cm(o.sm)} cm ${pill(o.smL)}</td><td>± ${cm(o.dev, 0)} cm ${pill(o.devL)}</td><td>${o.kA} ${pill(o.flightL)}</td><td>${o.cur ? '<span class="small muted">gewählt</span>' : `<button class="btn" data-opt="${i}">übernehmen</button>`}</td></tr>`).join('');
  $('stOpt').querySelectorAll('button[data-opt]').forEach(b => b.onclick = () => { const o = O[+b.dataset.opt]; S.s = Math.round(P.H / o.n * 1000) / 1000; renderStairFields(); rebuildSite(); save(); });
  $('stOptNote').textContent = `Gleiche Podesthöhe, gleicher Austritt unten. Der Auftritt ergibt sich aus dem alten Verlauf: vom Podest bis zum Weg an Mauer 4 sind es ${fmt(P.sL, 2)} m in der Lauflinie (Mitte der Treppe) bei ${fmt(P.top - P.hp[1], 2)} m Höhe. Bequem ist ein Schrittmaß von 61–65 cm. „Weg an Mauer 4“ ist die größte Abweichung von der heutigen Weghöhe.`;
  // Längsschnitt: abgewickelt entlang der Lauflinie, links das Podest
  const pre = 1.6, x0 = pre, xMax = pre + P.L + 1.2, hs = [P.top, 0, P.bot], gPt = [];
  for (let sx = -pre; sx <= P.L + 1.2 + 1e-6; sx += 0.1) { const q = sx < 0 ? { u: P.uc, v: P.vTop - sx } : stairAt(P, sx), gh = groundNat(q.u, q.v); hs.push(gh); gPt.push([x0 + sx, gh]); }
  const yTop = Math.max(...hs) + 0.75, yBot = Math.min(...hs) - 0.5, Y = (h) => (yTop - h).toFixed(2), X = (sx) => (x0 + sx).toFixed(2);
  let st = `M0,${Y(0)} L${X(P.vTop)},${Y(0)} L${X(P.vTop)},${Y(P.top)} L${X(0)},${Y(P.top)}`;
  for (const t of P.steps) st += ` L${X(t.s0)},${Y(t.z)} L${X(t.s1)},${Y(t.z)}`;
  st += ` L${X(P.sEnd)},${Y(P.bot)} L${X(P.sEnd + 1.0)},${Y(P.bot)}`;
  const tx = (x, h, s, anchor = 'start') => `<text x="${x}" y="${(yTop - h - 0.15).toFixed(2)}" text-anchor="${anchor}">${s}</text>`;
  $('stSec').innerHTML = S.on ? `<svg viewBox="0 0 ${xMax.toFixed(2)} ${(yTop - yBot).toFixed(2)}" role="img" aria-label="Längsschnitt der Treppe entlang der Lauflinie mit dem Gelände aus dem Aufmaß">
    ${P.arcs.map(a => `<rect x="${X(a.s0)}" y="0" width="${(a.s1 - a.s0).toFixed(2)}" height="${(yTop - yBot).toFixed(2)}" fill="currentColor" opacity="0.08"/>`).join('')}
    <polygon points="0,${(yTop - yBot).toFixed(2)} ${gPt.map(([x, h]) => x.toFixed(2) + ',' + Y(h)).join(' ')} ${xMax.toFixed(2)},${(yTop - yBot).toFixed(2)}" fill="#a58a63" opacity="0.55"/>
    <path d="${st}" fill="none" stroke="currentColor" stroke-width="0.05" stroke-linejoin="miter"/>
    ${tx('0.15', P.top, 'Podest ' + nhn(P.top))}
    ${P.steps.filter(t => t.land).map(t => tx(X(t.s0 + 0.05), t.z, nhn(t.z))).join('')}
    ${tx((xMax - 0.1).toFixed(2), P.bot + 0.5, 'Ebene am Bach ' + nhn(P.bot), 'end')}
  </svg>` : '<p class="small muted">Treppe ist ausgeblendet.</p>';
  $('stSecNote').textContent = 'Abgewickelt entlang der Lauflinie. Braun: bestehender Weg laut Aufmaß vom 16.01.2024; seine Höhen gelten weiter. Linie: neue Treppe. Grau hinterlegt: Bögen. Höhen in m ü. NHN.';
  const notes = [
    `<b>Verlauf:</b> wie die alte Treppe. ${P.kA} Steigungen in einem Lauf vom Podest bis zum Weg am Fuß von Mauer 4, davon ${C.wind1} Wendelstufen im Bogen nach Westen (${Math.round(P.arcs[0].th * 180 / Math.PI)}°). Am Fuß von Mauer 4 ${P.kB} Stufen im Weg, je rund ${fmt(C.pathLen / (P.kB + 1), 1)} m auseinander; das Stück im Bogen am Wegende ist keilförmig. Zuletzt ${P.kC} Steigungen hinunter auf die Ebene am Bach. Auf Mauer 4 und dem Beet dahinter läuft man nicht.`,
    `<b>Oben:</b> Das Podest liegt ${cm(Math.abs(S.pz), 0)} cm ${S.pz < 0 ? 'unter' : 'über'} OK Betonbalken (${nhn(P.top)} an der Treppenkante) und fällt wie die Terrasse mit ${fmt(T.fall * 100, 0)} % zur Treppe. Von der Terrasse geht es ${stepTxt(C.dTer)}${Math.abs(C.dTer) > 0.015 ? ' (eine Stufe am Balkenende)' : ''}, vom Giebelgarten ${Math.abs(C.gStep) <= 0.05 ? 'eben aufs Podest, wenn das Pflaster dort auf Podesthöhe kommt' : stepTxt(-C.gStep)}. Dann folgen ${P.n} Steigungen von ${cm(P.s)} cm bis auf die heutige Höhe der Ebene am Bach.`,
    `<b>Material:</b> ${C.treads} Stufen aus Leisten- oder Kantensteinen als Stirn und Terrassenplatten, ${cm(S.w, 0)} cm breit, in der Lauflinie ${cm(P.a + 0.03, 0)} cm tief (${cm(P.a, 0)} cm Auftritt plus 3 cm Überstand). Stein und Platte zusammen ergeben ${cm(P.s)} cm Steigung. Die ${C.wind1} Wendelstufen sind keilförmig, innen ${cm(C.inner, 0)} cm und außen ${cm(C.outer, 0)} cm Auftritt: Platten dafür zuschneiden. Dazu ${P.kB + 1} Wegstücke an Mauer 4 und das obere Podest mit ${fmt(kalkU0() - T.over, 2)} × ${fmt(pd, 2)} m.`,
    C.flight > 18 ? `Der Lauf vom Podest bis zum Weg hat ${C.flight} Steigungen ohne Podest. In Gebäuden verlangt die Norm spätestens nach 18 Steigungen ein Podest, für eine Gartentreppe ist das keine Pflicht. Ein Handlauf ist hier umso wichtiger.` : '',
    `<b>Unterbau:</b> Das obere Podest liegt rund ${fmt(Math.max(0, C.podFill), 2)} m über dem heutigen Boden bei den Paletten.${C.maxFill > 0.05 ? ` Die ersten Stufen liegen bis zu ${fmt(C.maxFill, 2)} m über dem bestehenden Weg (Stufe ${C.iFill}): dort auffüllen und verdichten.` : ''}${C.maxCut > 0.05 ? ` Größter Abtrag: ${fmt(C.maxCut, 2)} m bei Stufe ${C.iCut}.` : ''}`,
    C.passL !== 'ok' ? `Der Durchgang von der Terrasse aufs Podest ist zwischen dem Ende des seitlichen Geländers und der Hauswand nur ${cm(C.pass, 0)} cm breit. Wird das Geländer um ${cm(Math.max(0, 0.9 - C.pass) + 0.0, 0)} cm gekürzt, sind es 90 cm.` : '',
    C.fitL !== 'ok' ? '<span style="color:var(--bad)">Die Stufen reichen über das Wegende hinaus. Weniger Stufen wählen oder den Auftritt kürzen.</span>' : '',
    'Die letzten Steigungen vom Wegende auf die Ebene am Bach stehen so nicht im Aufmaß: dort ist heute ein Absatz von rund 0,45 m. Bis ans Wasser wären es von der Ebene noch einmal 1,0 m.',
    `Alle Höhen hängen an OK Betonbalken = ${fmt(CFG.survey.beam, 2)} m ü. NHN (aus Aufmaß und Meterstab hergeleitet). Miss vor dem Bauen einmal die Gesamthöhe vom Betonbalken bis zur Ebene am Bach am Treppenende (heute ${fmt(P.H - S.pz, 2)} m). Jeder Zentimeter Abweichung verteilt sich auf ${P.n} Stufen.`,
    'Stufen an der Uferböschung können genehmigungspflichtig sein (Art. 20 BayWG). Vorher bei der Gemeinde oder beim Landratsamt nachfragen. Keine Rechtsberatung.',
    'Bei dieser Höhe ist ein Handlauf sinnvoll. Er ist im Modell noch nicht dargestellt.',
  ];
  $('stNotes').innerHTML = S.on ? notes.filter(Boolean).map(t => `<li>${t}</li>`).join('') : '';
  $('stRes').style.display = S.on ? '' : 'none';
  $('stOpen').innerHTML = [
    '<b>Mauer 1–4</b> (du wolltest daran erinnert werden): je Ende der Abstand rechtwinklig zur bachseitigen Außenkante des Betonbalkens und der Abstand entlang dieser Kante ab der Ecke Süd (+ Richtung Nachbar, − Richtung Nordwest). Dazu die Oberkante unter OK Balken, ersatzweise sichtbare Höhe und Zahl der Lagen. Bis dahin sind Lage und Höhe von Mauer 2–4 geschätzt (Tab „Annahmen“).',
    `<b>Gesamthöhe</b> OK Betonbalken bis Ebene am Bach am Treppenende. Heute aus Aufmaß und Meterstab hergeleitet: ${fmt(P.H - S.pz, 2)} m.`,
  ].map(t => `<li>${t}</li>`).join('');
}
// ---------- Tab Sauna ----------
const SA_FIELDS = [
  ['sa-B', 'Breite außen, Türseite (m)', 'B', 0.05, 1.8, 3.2],
  ['sa-T', 'Länge außen (m)', 'T', 0.05, 2.4, 4.6],
  ['sa-gap', 'Abstand zum Mauerfuß (m)', 'gap', 0.05, 0, 1.5],
  ['sa-zaun', 'Abstand zur Grenze (m)', 'zaun', 0.05, 0, 3],
  ['sa-rot', 'Drehung gegen die Gartenfassade (Grad, − = parallel zum Bach)', 'rot', 1, -20, 20],
  ['sa-fb', 'OK Fußboden (m ü. NHN)', 'fb', 0.05, 740.8, 743.2],
];
const SA_SEL = [
  ['sa-dach', 'Dachform', 'dach', [['sattel', 'Satteldach'], ['pult', 'Pultdach']]],
  ['sa-win', 'Fenster Saunaraum', 'win', [['rechts', 'Bachseite, bodentief'], ['mitte', 'Bachseite, klein mittig'], ['eck', 'Eckfenster Bach + Südost']]],
  ['sa-ofen', 'Ofen', 'ofen', [['tuer', 'neben der Saunatür'], ['fenster', 'vor dem Fenster'], ['hinten', 'hinten in der Ecke']]],
];
function saChanged() { WALK_OB = null; rebuildSite(); renderSaunaFields(); save(); }
function renderSaunaFields() {
  const S = CFG.sauna, F = saunaFrame(), dec = (st) => st >= 1 ? 0 : 2;
  const fbRow = `<label for="sa-fbR">Höhe OK Fußboden: <b id="sa-fbO">${fmt(F.fb, 2)}</b> m ü. NHN (ohne Aushub ${fmt(F.fbNoCut, 2)})</label><span></span><input type="range" id="sa-fbR" min="740.8" max="743.2" step="0.05" value="${F.fb.toFixed(2)}" style="grid-column:1/-1;accent-color:var(--accent)" aria-label="Höhe OK Fußboden">`;
  $('saFields').innerHTML = fbRow + SA_FIELDS.map(([id, l, k, st, mn, mx]) => `<label for="${id}">${l}</label><input type="number" id="${id}" step="${st}" min="${mn}" max="${mx}" value="${(k === 'fb' ? F.fb : S[k]).toFixed(dec(st))}"${k === 'fb' && S.fbAuto ? ' disabled' : ''}>`).join('')
    + `<label for="sa-fbA">Fußboden ohne Aushub (30 cm über dem höchsten Gelände)</label><input type="checkbox" id="sa-fbA" style="width:auto;justify-self:end;accent-color:var(--accent)"${S.fbAuto ? ' checked' : ''}>`
    + `<label for="sa-vr">Vorraum zum Umziehen</label><input type="checkbox" id="sa-vr" style="width:auto;justify-self:end;accent-color:var(--accent)"${S.vr ? ' checked' : ''}>`
    + SA_SEL.map(([id, l, k, opts]) => `<label for="${id}">${l}</label><select id="${id}">${opts.map(([v, t]) => `<option value="${v}"${S[k] === v ? ' selected' : ''}>${t}</option>`).join('')}</select>`).join('');
  for (const [id, , k, st, mn, mx] of SA_FIELDS) $(id).onchange = (e) => { const x = parseFloat(e.target.value); if (isFinite(x)) S[k] = Math.max(mn, Math.min(mx, Math.round(x / st) * st)); saChanged(); };
  for (const [id, , k] of SA_SEL) $(id).onchange = (e) => { S[k] = e.target.value; saChanged(); };
  $('sa-fbR').oninput = (e) => { $('sa-fbO').textContent = fmt(+e.target.value, 2); };
  $('sa-fbR').onchange = (e) => { S.fbAuto = false; S.fb = Math.round(+e.target.value * 20) / 20; saChanged(); };
  $('sa-fbA').onchange = (e) => { if (!e.target.checked) S.fb = F.fb; S.fbAuto = e.target.checked; saChanged(); };
  $('sa-vr').onchange = (e) => { S.vr = e.target.checked; saChanged(); };
  $('sa-on').checked = S.on; $('sa-on').onchange = (e) => { S.on = e.target.checked; saChanged(); };
  $('sa-roof').checked = S.roof; $('sa-roof').onchange = (e) => { S.roof = e.target.checked; buildSite(); save(); };
  $('saView').onclick = () => setView('sauna');
  $('sa-open').checked = S.open; $('sa-open').onchange = (e) => { S.open = e.target.checked; buildSite(); save(); };
  panelEl.querySelectorAll('[data-sav]').forEach(b => { b.hidden = b.dataset.sav === 'saVr' && !S.vr; b.onclick = () => setView(b.dataset.sav); });
  $('saWalk').onclick = () => { if (!S.on) return; ST.walkAt = 'sauna'; const c = document.querySelector('.chip[data-k="view"][data-v="walk"]'); if (c) c.click(); };
}
function renderSauna() {
  const S = CFG.sauna, SP = SAUNA_P;
  $('saRes').style.display = S.on ? '' : 'none'; $('saNotes').style.display = S.on ? '' : 'none';
  if (!S.on) return;
  const F = saunaFrame(), H0 = h0(), C = F.clear, w = SP.w, e = SP.e, cm = (x) => fmt(x * 100, 0), nhn = (h) => fmt(h, 2);
  const TXT = { ok: 'passt', warn: 'knapp', bad: 'passt nicht' }, pill = (l) => `<span class="pill ${l}">${TXT[l]}</span>`;
  const row = (a, b, l) => `<tr><td>${a}</td><td class="n">${b}</td><td>${l ? pill(l) : ''}</td></tr>`;
  const iw = S.B - 2 * w, zS0 = S.vr ? 2 * w + SP.dv : w, sd = S.T - w - zS0, V = iw * sd * SP.Hc;
  const glass = S.win === 'eck' ? 2 * SP.fw * SP.Hc : S.win === 'mitte' ? SP.fw * (Math.min(SP.Hc - 0.05, SP.wy + SP.fh) - SP.wy) : SP.fw * SP.Hc, kw = Math.round((V + 1.2 * glass) * 2) / 2;
  const sat = S.dach === 'sattel', ta = Math.tan(SP.dn * Math.PI / 180), ridge = sat ? SP.Ht + ta * S.B / 2 + 0.32 : Math.max(SP.Hl, SP.Hr) + 0.19;
  const bri = S.B * S.T * (sat ? SP.Ht + ta * S.B / 4 : (SP.Hl + SP.Hr) / 2 + 0.19) + S.B * S.T * 0.13;
  const nS = F.nS, beam = CFG.survey.beam, mauerT = CFG.jura.t3, cutLow = F.zF - SP.dry;
  let vol = 0; { const b = F.bb, st = 0.1; for (let u = b[0] - 2.5; u <= b[2] + 2.5; u += st) for (let v = b[1] - 2.5; v <= b[3] + 2.5; v += st) vol += Math.max(0, groundNat(u, v, true) - groundNat(u, v)) * st * st; }
  const lv = (x, ok, warn) => x >= ok ? 'ok' : x >= warn ? 'warn' : 'bad';
  let gSE = 0; for (let i = 0; i <= 8; i++) { const q = F.P(-e + (S.B + 2 * e) * i / 8, S.T + e + 0.05); gSE += groundNat(q[0], q[1], true) / 9; } // Gelände an der Südostwand (zur Grenze)
  const eaveSE = F.zF + (sat ? SP.Ht : Math.min(SP.Hl, SP.Hr)) - gSE, gableSE = eaveSE + (sat ? ta * S.B / 2 : Math.abs(SP.Hl - SP.Hr));
  $('saRes').innerHTML = '<tr><th>Wert</th><th>Ergebnis</th><th></th></tr>' + [
    row('Grundfläche außen, mit Eckvorstand', `${fmt(S.B + 2 * e, 2)} × ${fmt(S.T + 2 * e, 2)} m`),
    S.vr ? row('Vorraum innen', `${fmt(iw, 2)} × ${fmt(SP.dv, 2)} m`) : '',
    row('Saunaraum innen / Volumen', `${fmt(iw, 2)} × ${fmt(sd, 2)} m / ${fmt(V, 1)} m³`),
    row('Liegelänge oben', `${fmt(sd, 2)} m`, lv(sd, 1.8, 1.6)),
    row('Ofen (1 kW je m³ + 1,2 m³ je m² Glas)', `ca. ${fmt(kw, 1)} kW`),
    row('Mauerfuß ↔ Rückwand (mit Vorstand)', `${cm(C.wall)} cm`, lv(C.wall, 0.3, 0.1)),
    row('Grenze ↔ Ecke Südost', `${cm(C.zaun)} cm`, lv(C.zaun, 0.5, 0.2)),
    row('Bachseite ↔ Böschungskante (Aufmaß)', `${C.bank >= 0 ? '' : '−'}${cm(Math.abs(C.bank))} cm`, lv(C.bank, 0.5, 0)),
    row('Bachseite ↔ Wasserlinie (Aufmaß)', `${fmt(C.water, 2)} m`),
    row('Gelände unter der Sauna (heute)', `${nhn(F.gMin + H0)} – ${nhn(F.gMax + H0)}`),
    row('OK Fußboden', `${nhn(F.fb)}<br><span class="muted">${fmt(F.fb - CFG.bach.H, 2)} m über dem Wasser (Aufmaß), ${cm(F.fbNoCut - F.fb)} cm tiefer als ohne Aushub</span>`, F.fb - CFG.bach.H >= 1.5 ? '' : 'warn'),
    row('Aushub (bis 30 cm unter Fußboden, Böschung 1:1)', F.cut > 0.02 ? `bis ${cm(F.cut)} cm tief, ca. ${fmt(vol, 0)} m³ fest` : 'keiner', F.cutWall > 0.05 ? 'bad' : F.cut > 0.02 ? 'warn' : 'ok'),
    F.cutWall > 0.05 ? row('Davon vor Mauer 3 (Mauerfuß frei)', `bis ${cm(F.cutWall)} cm`, 'bad') : '',
    row(F.rise < 0 ? 'Stufen von der Ebene hinunter zur Tür' : 'Stufen zur Tür', nS ? `${nS} × ${cm(Math.abs(F.rise) / nS)} cm (${fmt(Math.abs(F.rise), 2)} m)` : 'ebenerdig', nS > 4 ? 'warn' : 'ok'),
    row(sat ? 'First' : 'Dach, hohe Seite', `${nhn(F.fb + ridge)}<br><span class="muted">${F.fb + ridge < beam ? fmt(beam - F.fb - ridge, 2) + ' m unter' : fmt(F.fb + ridge - beam, 2) + ' m über'} OK Betonbalken</span>`),
    row('Südostwand (zur Grenze) über Gelände', `Traufe ${fmt(eaveSE, 2)} m, ${sat ? 'Giebel' : 'hohe Seite'} ${fmt(gableSE, 2)} m`, (eaveSE + gableSE) / 2 <= 3 ? 'ok' : 'warn'),
    row('Brutto-Rauminhalt (grob)', `ca. ${fmt(bri, 0)} m³`, bri <= 75 ? 'ok' : 'warn'),
  ].join('');
  $('saNotes').innerHTML = [
    `<b>Platz:</b> Zwischen dem Fuß von Mauer 3 und der Böschungskante sind es ${fmt(C.wall + S.B + 2 * e + C.bank, 2)} m. Die Sauna braucht mit Eckvorstand ${fmt(S.B + 2 * e, 2)} m. ${C.bank < 0.3 ? 'Sie steht damit fast an der Böschung. Schmaler (Breite 2,0 m: der Gang am Ofen bleibt gerade 40 cm) oder Mauerabstand prüfen.' : ''}`,
    `<b>Länge:</b> Mauer 3 ist ${fmt(Math.hypot(juraWalls().m3.pts[1][0] - juraWalls().m3.pts[0][0], juraWalls().m3.pts[1][1] - juraWalls().m3.pts[0][1]), 2)} m lang. Mit ${fmt(S.T + 2 * e, 2)} m reicht die Sauna nach Nordwest vor die alte Betonmauer.`,
    `<b>Höhe:</b> ${S.fbAuto ? 'Der Fußboden liegt 30 cm über dem höchsten Gelände unter der Sauna, so muss nicht gegraben werden.' : `Fußboden auf ${nhn(F.fb)}, ${cm(F.fbNoCut - F.fb)} cm tiefer als ohne Aushub (${nhn(F.fbNoCut)}).`} Das Gelände steigt hier von Nordwest nach Südost um ${cm(F.gMax - F.gMin)} cm. Im Modell wird bis 30 cm unter den Fußboden abgegraben (Holz über Spritzwasser), rundum mit Böschung 1:1. ${F.rise < 0 ? `Vor der Tür ein Podest in der Grube, ${nS === 1 ? 'eine Stufe' : nS + ' Stufen'} hinauf auf die Ebene.` : nS ? (nS === 1 ? 'Eine Stufe' : nS + ' Stufen') + ' an der Tür.' : ''}`,
    F.cutWall > 0.05 ? `<span style="color:var(--bad)"><b>Mauer 3:</b> Vor der Mauer wird bis ${cm(F.cutWall)} cm tief abgegraben, der Fuß der Trockenmauer liegt dann frei. Vorher klären, wie die Mauer gesichert wird (tiefer gründen, Stützmauer oder Winkelstützwand am Fuß, mit Statiker). Ohne Sicherung: Fußboden höher oder mehr Abstand.</span>` : '',
    `<b>Wasser:</b> Der Fußboden liegt ${fmt(F.fb - CFG.bach.H, 2)} m über dem Wasserspiegel vom Aufmaß (Januar), die Grubensohle ${fmt(cutLow + h0() - CFG.bach.H, 2)} m.${F.fb - CFG.bach.H < 1.5 ? ' So nah am Bach steht Grund- und Hangwasser schnell in der Grube: Drainage mit Ablauf zum Bach (oder Pumpe), Kiesbett, Fundament gegen Auftrieb und Unterspülung. Bei Hochwasser läuft die Grube zuerst voll.' : ''} Wie hoch der Bach bei Hochwasser steigt, weiß das Modell nicht.`,
    `<b>Mauerseite:</b> Hinter der Sauna kommt Hangwasser durch die Mauer. Kies und Drainage am Mauerfuß, Bohlen dort nicht im Nassen. Der Dachüberstand (30 cm) reicht über den Spalt, die Traufe liegt ${F.fb + (sat ? SP.Ht : Math.min(SP.Hl, SP.Hr)) >= mauerT ? 'über' : 'unter'} der Mauerkrone (${nhn(mauerT)}).`,
    `<b>Strom:</b> Ein Elektroofen mit ${fmt(kw, 1)} kW braucht in der Regel 400 V. Erdkabel vom Haus, Luftlinie ca. ${fmt(Math.hypot(F.O[0], F.O[1]), 0)} m.`,
    `<b>Recht (nicht geprüft, keine Rechtsberatung):</b> Mit Elektroofen hat die Sauna keine Feuerstätte. Nach BayBO sind dann kleine Gebäude bis 75 m³ in der Regel verfahrensfrei (Art. 57) und mit höchstens 3 m mittlerer Wandhöhe an der Grenze zulässig (Art. 6 Abs. 7). Gemessen wird ab Gelände, der Sockel zählt mit: an der Südostwand Traufe ${fmt(eaveSE, 2)} m, Giebel ${fmt(gableSE, 2)} m, wie der Giebel angerechnet wird, bitte klären. Ein Holzofen ändert das. Am Bach zusätzlich klären: Anlage am Gewässer (Art. 20 BayWG) und ob die Ebene im Überschwemmungsgebiet liegt. Bei Gemeinde oder Landratsamt nachfragen.`,
  ].filter(Boolean).map(t => `<li>${t}</li>`).join('');
  $('saOpen').innerHTML = [
    '<b>Mauer 3:</b> Lage der Vorderkante am Fuß und an der Krone, an beiden Enden (heute aus Fotos geschätzt). Davon hängt ab, wie breit die Sauna sein darf.',
    '<b>Böschungskante:</b> Abstand vom Mauerfuß bis zur Oberkante der Böschung, an zwei Stellen.',
    '<b>Hochwasser:</b> höchster bekannter Wasserstand am Grundstück (Nachbarn, Gemeinde, Hochwasserkarte).',
    '<b>Ofen:</b> Elektro oder Holz, Leistung und Stromanschluss.',
  ].map(t => `<li>${t}</li>`).join('');
}
function renderAssume() {
  $('assume2').innerHTML = AS_SITE.map(([id, l, src, g, , st, mn, mx]) => `<label for="${id}">${l} <span class="src ${src}">${SRC[src]}</span></label><input type="number" id="${id}" step="${st}" min="${mn}" max="${mx}" value="${g().toFixed(2)}">`).join('');
  for (const [id, , , g, set, , mn, mx] of AS_SITE) $(id).onchange = (e) => {
    const x = parseFloat(e.target.value); if (!isFinite(x)) { e.target.value = g().toFixed(2); return; }
    set(Math.max(mn, Math.min(mx, x))); e.target.value = g().toFixed(2); rebuildSite(); renderInsights(); save();
  };
  $('assume').innerHTML = AS_FIELDS.map(([id, l, g, , st]) => `<label for="${id}">${l}</label><input type="number" id="${id}" step="${st}" value="${g().toFixed(2)}">`).join('')
    + `<label for="b-lat">Vorhandenes Rankgitter am Balkon mitrechnen (ca. 1,4 × 1,25 m, halb blickdicht)</label><input type="checkbox" id="b-lat" ${CFG.lattice ? 'checked' : ''} style="justify-self:start;width:20px;height:20px;accent-color:var(--accent)">`;
  $('b-lat').onchange = (e) => { CFG.lattice = e.target.checked; buildHouseNb(); rebuildSight(); renderCoverage(); save(); };
  for (const [id, , , s] of AS_FIELDS) $(id).onchange = (e) => { const x = parseFloat(e.target.value); if (!isFinite(x)) return; s(x); placeRoot(); buildWinLabels(); buildHouseNb(); buildSite(); updateSun(); applyLabels(); drawGround(); rebuildSight(); renderCoverage(); renderInsights(); renderStair(); save(); };
}
// ---------- Straßenseite: Bedienfeld ----------
function rebuildVP() { buildVorplatz(); drawGround(); rebuildSight(); renderVP(); }
const VZ_FIELDS = [
  ['vz-h', 'Höhe', 0.6, 2.0, 0.05, () => CFG.vp.zaun.h, (x) => CFG.vp.zaun.h = x],
  ['vz-v0', 'Beginn (m vor Hausfront, negativ = am Giebel Richtung Bach)', -12.5, 18, 0.1, () => CFG.vp.zaun.v0 - CFG.haus.v1, (x) => CFG.vp.zaun.v0 = Math.min(x + CFG.haus.v1, CFG.vp.zaun.v1 - 1)],
  ['vz-v1', 'Ende (m vor Hausfront)', -10, 21, 0.1, () => CFG.vp.zaun.v1 - CFG.haus.v1, (x) => CFG.vp.zaun.v1 = Math.max(x + CFG.haus.v1, CFG.vp.zaun.v0 + 1)],
  ['vz-off', 'Abstand zur Grenze (auf deiner Seite)', 0, 0.6, 0.05, () => CFG.vp.zaun.off, (x) => CFG.vp.zaun.off = x],
];
function renderVPFields() {
  const Z = CFG.vp.zaun;
  $('vz-typ').innerHTML = Object.entries(ZAUN).map(([k, z]) => `<option value="${k}">${z.name}</option>`).join('');
  $('vz-typ').value = Z.typ;
  $('vzFields').innerHTML = VZ_FIELDS.map(([id, l, mn, mx, st, g]) => `<div class="field${id === 'vz-v0' ? ' full' : ''}"><label for="${id}" class="glbl">${l}</label><input type="range" id="${id}" min="${mn}" max="${mx}" step="${st}" value="${g()}"><span class="val" id="${id}-v">${fmt(g(), 2)} m</span></div>`).join('');
  for (const [id, , , , , g, set] of VZ_FIELDS) $(id).oninput = (e) => { set(+e.target.value); $(id + '-v').textContent = fmt(g(), 2) + ' m'; buildVorplatz(); rebuildSight(); renderVPInfo(); renderVPCov(); };
  for (const [id] of VZ_FIELDS) $(id).onchange = () => { renderVPFields(); save(); };
  $('vzFields').querySelectorAll('input').forEach(el => { el.disabled = Z.typ === 'kein' || (Z.typ === 'bau' && el.id === 'vz-h'); });
  renderVPInfo();
}
function renderVPInfo() {
  const Z = CFG.vp.zaun, T = ZAUN[Z.typ], L = Z.v1 - Z.v0, H = CFG.haus;
  if (Z.typ === 'kein') { $('vzInfo').innerHTML = 'Kein Zaun an der Grenze NW. Sichtschutz nur durch Pflanzen.'; return; }
  const h = T.h || Z.h, posts = Math.round(L / 1.9) + 1;
  const lines = [`<b>${fmt(L)} m</b> lang, ${fmt(h, 2)} m hoch, von ${fmt(Z.v0 - H.v1)} bis ${fmt(Z.v1 - H.v1)} m vor der Hausfront${Z.typ === 'bau' ? '' : ` · ca. ${posts} Pfosten im Abstand von 1,9 m`}.`, T.note || ''];
  if (Z.typ !== 'bau' && h > 2.0 + 1e-6) lines.push('<span style="color:var(--warn)">Über 2 m Höhe ist eine Einfriedung in Bayern nicht mehr verfahrensfrei.</span>');
  $('vzInfo').innerHTML = lines.filter(Boolean).join(' ');
}
function renderPark() {
  if (!$('pkTab')) return;
  $('cpInfo').textContent = carportInfo();
  const T = CAR_TYPES[CFG.vp.carType] || CAR_TYPES.kombi, R = parkCalc(), f2 = x => x.toFixed(2).replace('.', ',');
  const row = (nr, nm, sd) => `<tr><td><b>${nr}</b> · ${nm}<br><span class="small muted">zu: ${sd.what}</span></td><td class="n">${sd.free ? 'frei' : f2(sd.g) + ' m'}<br><span class="small muted">vorn ${Math.round(sd.front)}° · hinten ${Math.round(sd.rear)}°</span></td><td><span class="pill ${sd.rate[1]}">${sd.rate[0]}</span></td></tr>`;
  $('pkTab').innerHTML = '<tr><th>Platz · Seite</th><th>Freiraum · Türwinkel</th><th></th></tr>'
    + R.slice().reverse().map(r => row(r.nr, 'Fahrer', r.left) + row(r.nr, 'Beifahrer', r.right)).join('');
  $('pkNote').textContent = `Freiraum = Karosserie bis zum Nachbarauto, zur Grenze oder in den Hof. Zwischen den Spiegeln bleiben je ${f2(2 * T.mir)} m weniger. `
    + `Türwinkel: so weit, bis die Türkante das Hindernis berührt (3 cm Luft), höchstens ${DOOR_MAX}°; gerechnet mit Türlänge vorn ${f2(T.df)} m, hinten ${f2(T.dr)} m und geschlossenen Türen beim Nachbarn. `
    + `Faustwerte: ab 0,80 m bequem, 0,60–0,80 m eng, 0,45–0,60 m sehr eng, darunter kaum aussteigen. Die Autos stehen vorwärts, Fahrertür zur Grenze. An der Grenze ist ein Zaun angenommen, die Tür geht nicht darüber hinaus. `
    + (CFG.vp.spW > 2.3 ? `Achtung: ${f2(CFG.vp.spW)} m ist nur ein Vergleich und weicht vom Aufteilungsplan ab; Platz 1 rückt dabei ${f2(CFG.vp.spN * (CFG.vp.spW - 2.3))} m weiter in den Hof.` : 'Breite und Länge wie im Aufteilungsplan.') + (CFG.vp.spN === 2 ? ' Variante mit 2 Stellplätzen: weicht vom Aufteilungsplan ab (dort 3 Plätze, je einer pro Einheit); die Plätze liegen an der Grenze SO, nummeriert 1 und 2 von der Hofseite.' : '');
}
function renderVPCov() {
  renderPark();
  if (ST.tab !== 't-vp') return;
  const T = VP_TGT[ST.vpTgt];
  $('vpTgt').innerHTML = Object.entries(VP_TGT).map(([k, t]) => `<button data-t="${k}" aria-pressed="${ST.vpTgt === k}">${t.name}</button>`).join('');
  $('vpTgt').querySelectorAll('button').forEach(b => b.onclick = () => { ST.vpTgt = b.dataset.t; rebuildSight(); renderVPCov(); });
  $('vpCovTitle').textContent = `Verdeckte Blickachsen → ${T.long}`;
  $('vpExplain').textContent = `Anteil der Sichtlinien von den Fenstern (sitzend und stehend, über die Fensterbreite) bzw. vom Laubengang ${T.expl}, die verdeckt sind: durch Pflanzen, Zaun, Nebengebäude oder Pavillon. Karte antippen zeigt die Linien.`;
  const G = vpGroups();
  $('vpWins').innerHTML = G.map(g => {
    const cs = vpCoverage(ST.plants, 'S', ST.stage, g, ST.vpTgt), cw = vpCoverage(ST.plants, 'W', ST.stage, g, ST.vpTgt);
    return `<button class="win" data-g="${g.id}" aria-pressed="${ST.vpShow === g.id}"><span><span class="t">${g.name}</span> <span class="r">· ${g.room}</span></span><span class="r">${ST.vpShow === g.id ? 'Linien an' : 'Linien zeigen'}</span>
      <span class="bars">${bar('Sommer', cs, covColor(cs))}${bar('Winter', cw, covColor(cw))}</span></button>`;
  }).join('');
  $('vpWins').querySelectorAll('.win').forEach(b => b.addEventListener('click', () => { ST.vpShow = ST.vpShow === b.dataset.g ? '' : b.dataset.g; rebuildSight(); renderVPCov(); }));
  $('vpNote').textContent = `Wuchs: ${STAGES[ST.stage]}. Zaun: ${ZAUN[CFG.vp.zaun.typ].name}. Nicht gerechnet: Bäume und Sträucher des Nachbarn, Geländer von Laubengang und Treppe${CFG.vp.car ? '' : ', das Auto (ausgeblendet)'}.`;
}
function renderVPList() {
  const el = $('vpList'); if (!el) return;
  const ps = ST.plants.filter(isVP);
  el.innerHTML = ps.length ? ps.map(p => {
    const S = SPECIES[p.sp], c = plantChecks(p), i = ST.plants.indexOf(p);
    const pill = !c.own ? '<span class="pill bad">Nachbargrund</span>' : (c.ok ? '<span class="pill ok">Abstand ok</span>' : '<span class="pill warn">Zustimmung</span>');
    return `<button class="prow" data-id="${p.id}" aria-pressed="${ST.sel === p.id}"><span class="badge">${i + 1}</span><span style="min-width:0"><b>${S.name}</b><br><span class="meta">${posText(p)} · ${fmt(p.top)} m hoch</span></span>${pill}</button>`;
  }).join('') : '<p class="small muted">Noch keine Pflanzen auf der Straßenseite.</p>';
  el.querySelectorAll('.prow').forEach(b => b.addEventListener('click', () => { ST.sel = ST.sel === b.dataset.id ? null : b.dataset.id; rebuildPlants(); renderPlants(); renderVPList(); }));
}
function renderVPAreas() {
  const H = CFG.haus, G = CFG.vp.garage, kw = kiesWP(), Pd = VP.podest, row = (a, b) => `<tr><td>${a}</td><td class="n">${b}</td></tr>`;
  const hof = hofPoly();
  const inHof = VP.beete.filter(b => b.id === 'B1' || b.id === 'B3').reduce((a, b) => a + polyArea(b.pts), 0);
  const other = VP.beete.filter(b => b.id === 'B2' || b.id === 'B4').reduce((a, b) => a + polyArea(b.pts), 0);
  const pflaster = polyArea(hof) - inHof - other - G.W * G.L - polyArea(kw);
  $('vpAreas').innerHTML = '<tr><th>Fläche</th><th>ca.</th></tr>' + VP.beete.map(b => row(`${b.id} · ${b.name}`, `${fmt(polyArea(b.pts))} m²`)).join('')
    + row('Kiesbett Wärmepumpe', `${fmt(polyArea(kw))} m²`)
    + row('Stellplätze 1–3 vor dem Nebengebäude', 'je 2,3 × 5,0 m')
    + row('Pflaster im Hof (ohne Beete, Nebengebäude, Kies)', `${fmt(pflaster, 0)} m²`)
    + row('Nebengebäude (Abstand zur Grenze SO, Dachüberstand)', `${fmt(G.W, 2)} × ${fmt(G.L, 2)} m (${fmt(G.gap, 2)} m, ${fmt(G.oh, 2)} m)`)
    + row('Grenze NW von der Terrasse bis zur Straße', `${fmt(Math.hypot(NWB[3][0] - NWB[0][0], 30.6 - (-2.9)))} m`)
    + row('NW-Giebel bis Grenze NW (Kataster-Aufmaß; Karte misst 2,9 m)', `${fmt(H.u0 - nwU(0), 2)} m (Gartenseite) · ${fmt(H.u0 - nwU(H.v1), 2)} m (Hausfront)`);
}
function renderVPNotes() {
  const H = CFG.haus, dG = H.u0 - nwU(5), save0 = clone(CFG.vp.zaun), pct = (x) => Math.round(x * 100) + ' %';
  const G = vpGroups(), gi = (id) => G.find(g => g.id === id);
  const covWith = (z, id) => { Object.assign(CFG.vp.zaun, z); const c = vpCoverage([], 'S', 2, gi(id), 'haus'); Object.assign(CFG.vp.zaun, save0); return c; };
  const z18 = { typ: 'dicht', h: 1.8, v0: -2.6, v1: 28.4, off: 0.1 }, z20 = Object.assign({}, z18, { h: 2.0 });
  const eg18 = covWith(z18, 'gEG'), eg20 = covWith(z20, 'gEG'), og20 = covWith(z20, 'gOG'), dg20 = covWith(z20, 'gDG');
  $('vpNotes').innerHTML = [
    `Zwischen NW-Giebel und Grenze liegen nur rund ${fmt(dG)} m. Die Fenster am NW-Giebel blicken direkt auf Haus und Sitzplatz des Nachbarn NW.`,
    `Ein blickdichter Zaun ohne Pflanzen verdeckt die Blickachsen vom EG-Giebel zum Nachbarhaus mit 1,8 m zu ${pct(eg18)}, mit 2,0 m zu ${pct(eg20)}. Vom OG sind es mit 2,0 m nur ${pct(og20)}, vom DG ${pct(dg20)}: man schaut über den Zaun hinweg.`,
    'Für OG und DG braucht es Laub zwischen etwa 2,5 und 6 m. Bäume über 2 m müssen 2 m von der Grenze weg (Art. 47 AGBGB). Am Giebel bleibt dann rund 1 m bis zur Hauswand: dort passen nur schmale Säulen oder Spaliere, oder es geht mit Zustimmung des Nachbarn näher an die Grenze.',
    'Hecken bis 2 m Höhe brauchen 0,5 m Grenzabstand und passen in den Streifen neben dem Kiesweg und ins Beet B2.',
    'Einfriedungen bis 2 m Höhe sind in Bayern verfahrensfrei (Art. 57 Abs. 1 Nr. 7a BayBO), wenn kein Bebauungsplan und keine Ortssatzung etwas anderes regeln. Ein Zaun direkt auf der Grenze braucht die Zustimmung des Nachbarn. Keine Rechtsberatung.',
    'Vor dem Pavillon führt ein Weg zum Nachbarn NW. Im Zaun ist dort ein Tor mit 1,1 m Breite vorgesehen.',
    'Am Podest der Außentreppe steht über Eck ein blickdichter Sichtschutz aus Lärche, 2,5 m über dem Podest (ca. 3,0 m ab Gelände): zur Grenze NW 1,9 m lang (Podest und Stufen), an der Rückseite 1,4 m bis an die Treppe. Er steht ca. 1,7 m von der Grenze. Über 2 m Höhe ist er nicht mehr verfahrensfrei als Einfriedung; ob er als Teil der Treppe gilt, bitte mit dem Bauamt klären. Die Stufen zum Hof sind auf ganzer Breite frei.',
  ].map(t => `<li>${t}</li>`).join('');
}
const B1_LIST = [ // [Pflanze, botanisch, Höhe, Blüte, Menge, Platz im Beet]
  ['Vor dem Badfenster (Auswahl oben)', "Acer palmatum 'Fireglow' · 'Bloodgood' · Miscanthus sinensis", 'ca. 2,4 · 3,5–5 · 1,9 m', 'Laub rot / Gras, im Winter strohgelb', '1 · 1 · 2', 'mittig vor dem Fenster'],
  ["Schneeball-Hortensie 'Annabelle'", 'Hydrangea arborescens', '1,0–1,5 m', 'Juni–Sept., weiß', '2', 'NW-Ende und vor dem WC-Fenster'],
  ['Herbstanemone', "Anemone × hybrida 'Honorine Jobert' (weiß), 'Pamina' (rosa)", '0,8–1,2 m', 'Aug.–Okt.', '6', 'zwei Gruppen neben dem Ahorn'],
  ['Staudenphlox', "Phlox paniculata, z. B. 'David' (weiß), 'Bright Eyes'", '0,8–1,2 m', 'Juli–Aug., duftet', '3', 'vorne zum Hof (mehr Licht)'],
  ['Silberkerze', "Actaea simplex 'Brunette'", '1,2–1,5 m', 'Sept.–Okt.', '2', 'hinten am NW-Ende (schattig)'],
  ['Pfingstrose', 'Paeonia lactiflora', '0,8–1,0 m', 'Mai–Juni', '1', 'vorne an der Schräge'],
  ['Akelei', 'Aquilegia vulgaris', '0,6–0,8 m', 'Mai–Juni, sät sich aus', '5', 'locker verteilt'],
  ['Storchschnabel', "Geranium 'Rozanne'", '0,4–0,5 m', 'Juni–Okt.', '3', 'Lücken am Rand füllen'],
  ['Frauenmantel', 'Alchemilla mollis', '0,3–0,4 m', 'Juni–Juli, gelbgrün', '5', 'Kante zum Pflaster'],
  ['Japanwaldgras', 'Hakonechloa macra', '0,3–0,4 m', 'Gras, Herbst goldgelb', '3', 'unter dem Ahorn'],
  ['Zwiebeln', 'Narzissen, Allium, Wildtulpen', '0,3–0,8 m', 'März–Juni', 'ca. 40', 'zwischen den Stauden'],
];
function renderB1() {
  const B = CFG.vp.b1, bed = VP.beete.find(b => b.id === 'B1'), A = polyArea(bed.pts);
  $('b1-zaun').checked = B.zaun; $('b1-mulch').checked = B.mulch;
  $('b1-tree').innerHTML = Object.entries(B1_TREES).map(([k, t]) => `<option value="${k}">${t.name}</option>`).join(''); $('b1-tree').value = B.tree;
  { // Vergleich der drei Möglichkeiten: verdeckte Blickachsen aufs Badfenster
    const bed = VP.beete.find(b => b.id === 'B1').pts, G0 = vpGroups().find(g => g.id === 'sBad');
    const rest = ST.plants.filter(p => !(B1_TREE_SP.includes(p.sp) && inPoly(p.u, p.v, bed)));
    const c = (pl, t, se) => Math.round(vpCoverage(pl, se, ST.stage, G0, t) * 100) + ' %';
    const rows = [['Ohne', rest]].concat(Object.entries(B1_TREES).map(([k, t]) => [t.name, rest.concat(t.plants())]));
    $('b1Cmp').innerHTML = '<tr><th>Vor dem Bad</th><th>aus dem Hof S / W</th><th>von der Straße S / W</th></tr>' + rows.map(([n, pl]) => `<tr><td>${n}</td><td class="n">${c(pl, 'hof', 'S')} / ${c(pl, 'hof', 'W')}</td><td class="n">${c(pl, 'strasse', 'S')} / ${c(pl, 'strasse', 'W')}</td></tr>`).join('');
  }
  let L = 0; for (let i = 0; i < bed.pts.length; i++) { const a = bed.pts[i], b = bed.pts[(i + 1) % bed.pts.length]; L += Math.hypot(b[0] - a[0], b[1] - a[1]); }
  $('b1Tab').innerHTML = '<tr><th>Pflanze</th><th>Höhe · Blüte</th><th>Menge · Platz</th></tr>' + B1_LIST.map(([n, l, h, f, m, w]) => `<tr><td><b>${n}</b><br><span class="muted small">${l}</span></td><td>${h}<br><span class="muted small">${f}</span></td><td>${m}<br><span class="muted small">${w}</span></td></tr>`).join('');
  const G = vpGroups().find(g => g.id === 'sBad'), cov = (pl, t, se) => Math.round(vpCoverage(pl, se, ST.stage, G, t) * 100);
  const mine = ST.plants.filter(isVP), none = ST.plants.filter(p => !isVP(p));
  $('b1Notes').innerHTML = [
    `Beet ca. ${fmt(A)} m², Einfassung ca. ${fmt(L)} m; Staketenzaun ca. ${fmt(L - 0.9)} m (Kastanie, 0,9 m hoch, mit 0,8 m Durchgang an der Stirnseite zum Podest).`,
    `Badfenster, verdeckte Blickachsen aus dem Hof (Wuchs: ${STAGES[ST.stage]}): mit Bepflanzung Sommer ${cov(ST.plants, 'hof', 'S')} %, Winter ${cov(ST.plants, 'hof', 'W')} %; ohne Pflanzen ${cov(none, 'hof', 'S')} %. Von der Straße aus: Sommer ${cov(ST.plants, 'strasse', 'S')} %, Winter ${cov(ST.plants, 'strasse', 'W')} %.`,
    'Wer auf dem Pflasterstreifen zwischen Haus und Beet zur Außentreppe läuft, geht direkt am Fenster vorbei. Das deckt kein Beet ab; dort helfen nur Glas, Plissee oder Folie im unteren Drittel.',
    'Lage: Die Hausfront schaut nach Nordost. Das Beet hat Morgensonne bis etwa Mittag, danach Schatten vom Haus. Das passt gut zu Fächerahorn, Hortensie, Herbstanemone und Silberkerze. Phlox und Pfingstrose gehören nach vorne, wo es am hellsten ist.',
    '„Blutahorn“ heißt im Handel oft auch der Spitzahorn \'Crimson King\' (15–20 m) und „Rotahorn“ der amerikanische Acer rubrum (15–20 m). Beide sind viel zu groß. Gemeint ist hier der Japanische Fächerahorn mit rotem Laub.',
    'Rindenmulch 5–7 cm, vorher Hornspäne streuen (Mulch bindet Stickstoff). Um die Stauden etwas weniger, damit Akelei und Phlox sich aussäen und ausbreiten können; mit den Jahren schließen Storchschnabel und Frauenmantel die Fläche.',
    'Mit Kleinkind: Hortensie und Herbstanemone sind leicht giftig, der Ahorn nicht. Fingerhut, Eisenhut und Goldregen habe ich bewusst weggelassen.',
    'Welche Blickachsen zählen: Das Badfenster reicht von 1,1 bis 2,4 m über dem Pflaster. Wer im Hof steht, schaut in 1,65 m Höhe hinein. Abdecken muss die Pflanze also das Band von etwa 1,2 bis 2,4 m direkt vor dem Fenster. Was höher wächst, verdeckt nur Dach und Laubengang. Deshalb reicht ein kleiner Ahorn fast genauso gut wie der große.',
    'Stauden bis 1,3 m (Hortensie, Anemone, Phlox) liegen unter diesem Band und verdecken das Fenster nicht. Sie gehören fürs Bild dazu, nicht für den Sichtschutz.',
  ].map(t => `<li>${t}</li>`).join('');
}
const B3_FIELDS = [
  ['b3-sink', 'In den Boden versenkt', 0, 0.7, 0.05, () => CFG.vp.b3.sink, (x) => { CFG.vp.b3.sink = x; }],
  ['b3-du', 'Abstand zur SO-Kante des Beets', 0.2, 1.5, 0.05, () => CFG.vp.b3.du, (x) => { CFG.vp.b3.du = x; }],
];
function renderB3() {
  const T = CFG.vp.b3, R = trampRect(), P = VP.beete.find(b => b.id === 'B3').pts;
  $('b3-on').checked = T.on;
  $('b3-size').innerHTML = Object.entries(TRAMP).map(([k, t]) => `<option value="${k}">${t.name}</option>`).join(''); $('b3-size').value = T.size;
  $('b3Fields').innerHTML = B3_FIELDS.map(([id, l, mn, mx, st, g]) => `<div class="field"><label for="${id}" class="glbl">${l}</label><input type="range" id="${id}" min="${mn}" max="${mx}" step="${st}" value="${g()}"><span class="val" id="${id}-v">${fmt(g(), 2)} m</span></div>`).join('');
  for (const [id, , , , , g, set] of B3_FIELDS) { $(id).oninput = (e) => { set(+e.target.value); $(id + '-v').textContent = fmt(g(), 2) + ' m'; buildVorplatz(); renderB3Notes(); }; $(id).onchange = () => save(); }
  renderB3Notes();
}
function renderB3Notes() {
  const T = CFG.vp.b3, R = trampRect(), P = VP.beete.find(b => b.id === 'B3').pts, free = R.u0 - P[0][0], side = R.v0 - P[0][1], n = Math.max(1, Math.round(R.top / 0.17));
  $('b3Notes').innerHTML = [
    `Beet 3: ${fmt(P[1][0] - P[0][0], 2)} × ${fmt(P[2][1] - P[0][1], 2)} m Wiese. Trampolin ${R.S.name}, Längsseite parallel zur Hausfront. Seitlich bleiben je ${fmt(side, 2)} m Rasen, am NW-Ende ${fmt(free, 2)} m für Einstieg und Spielfläche.`,
    `Sprungtuch ${fmt(R.top, 2)} m über dem Rasen (Rahmen ${fmt(T.matH, 2)} m, ${fmt(T.sink, 2)} m versenkt). ${R.top > 0.18 ? `Treppe mit ${n} Stufe${n > 1 ? 'n' : ''} am Netz-Einstieg an der NW-Stirnseite, zur Wiese hin.` : 'So tief versenkt braucht es keine Treppe mehr.'}`,
    'Netz rundum, 1,8 m hoch, mit Reißverschluss am Einstieg. Das Netz bleibt auch beim versenkten Trampolin wichtig, weil das Beet von Granit-Randsteinen und Pflaster umgeben ist.',
    'Versenken: Grube etwas größer als der Rahmen ausheben, 10–15 cm Kies als Drainage, Erdreich mit einer Randbefestigung (Holz oder Stahlblech) abfangen. Unter dem Tuch muss Luft entweichen können: bei einem Spalt zwischen Rahmen und Rasen oder mit Lüftungsöffnungen in der Randbefestigung. Rahmen und Federn bleiben zugänglich.',
    'Für ganz ebenerdige Trampoline gibt es eigene „In-Ground“-Modelle mit Luftdurchlass; die haben meist kein Netz. Halb versenkt mit Netz passt besser zu 4 Jahren.',
    'Tragfähigkeit: kleine Rechteck-Trampoline sind oft nur für ein Kind auf einmal ausgelegt. Beim Kauf auf Norm EN 71-14 und die maximale Nutzerlast achten.',
    'Die Lage im Beet ist mit dem Regler verschiebbar; Bürofenster und Garagentüren im Giebel bleiben frei.',
  ].map(t => `<li>${t}</li>`).join('');
}
function renderVP() {
  $('vp-car').checked = CFG.vp.car;
  renderDrive();
  $('cpT').value = CFG.vp.cp.typ;
  $('vp-cars').checked = CFG.vp.cars; $('vp-doors').value = CFG.vp.doors;
  $('pkT').innerHTML = Object.entries(CAR_TYPES).map(([k, t]) => `<option value="${k}">${t.name}</option>`).join(''); $('pkT').value = CFG.vp.carType; $('pkW').value = String(CFG.vp.spW); $('pkN').value = String(CFG.vp.spN);
  renderVPFields(); renderVPCov(); renderVPList(); renderVPAreas(); renderVPNotes(); renderB1(); renderB3();
}
// Annahmen der Straßenseite: [id, Text, Quelle, lesen, schreiben, Schritt, min, max]
const AS_VP = (() => {
  const H = CFG.haus, G = () => CFG.vp.garage, P = () => CFG.vp.pav, N = () => CFG.vp.nb;
  return [
    ['v-gv0', 'Garage: Hausfront bis Giebel (m, Plan 5,2)', 'p', () => G().v0 - H.v1, (x) => { G().v0 = H.v1 + x; }, 0.05, 2, 12],
    ['v-gL', 'Garage: Länge außen (m, Plan 8,33)', 'p', () => G().L, (x) => { G().L = x; }, 0.05, 3, 14],
    ['v-gg', 'Garage: Abstand zur Grenze SO (m, Plan 0,5)', 'p', () => G().gap, (x) => { G().gap = x; }, 0.05, 0, 3],
    ['v-gB', 'Garage: Breite außen (m, Plan 6,00)', 'p', () => G().W, (x) => { G().W = x; }, 0.05, 3, 9],
    ['v-ge', 'Garage: Unterkante Dachschalung an der Außenwand (m, aus Aufmaß: Sparren innen 2,74)', 'p', () => G().eave, (x) => { G().eave = Math.min(x, G().ridge - 0.3); }, 0.05, 2, 4],
    ['v-gr', 'Garage: Unterkante Dachschalung am First (m, DN 26°)', 'p', () => G().ridge, (x) => { G().ridge = Math.max(x, G().eave + 0.3); }, 0.05, 3, 7],
    ['v-pa', 'Pavillon: Mitte ab Hausecke Nord (m, negativ = Richtung Nachbar NW)', 'g', () => P().u - H.u0, (x) => { P().u = H.u0 + x; }, 0.05, -4, 2],
    ['v-pb', 'Pavillon: Mitte vor Hausfront (m)', 'g', () => P().v - H.v1, (x) => { P().v = H.v1 + x; }, 0.05, 2, 20],
    ['v-pd', 'Pavillon: Durchmesser (m)', 'g', () => 2 * P().r, (x) => { P().r = x / 2; }, 0.05, 1, 3.5],
    ['v-na', 'Nachbarhaus NW: Ostecke bis Grenze (m)', 'g', () => nwU(N().v) - N().u, (x) => { N().u = nwU(N().v) - x; }, 0.1, 0.5, 10],
    ['v-nb', 'Nachbarhaus NW: Ostecke vor Hausfront (m)', 'g', () => N().v - H.v1, (x) => { N().v = H.v1 + x; }, 0.1, -5, 20],
    ['v-nf', 'Nachbarhaus NW: Balkonboden über Gelände (m)', 'g', () => N().og, (x) => { N().og = x; }, 0.05, 2, 4.5],
  ];
})();
function renderAssumeVP() {
  $('assume3').innerHTML = AS_VP.map(([id, l, src, g, , st, mn, mx]) => `<label for="${id}">${l} <span class="src ${src}">${SRC[src]}</span></label><input type="number" id="${id}" step="${st}" min="${mn}" max="${mx}" value="${g().toFixed(2)}">`).join('');
  for (const [id, , , g, set, , mn, mx] of AS_VP) $(id).onchange = (e) => {
    const x = parseFloat(e.target.value); if (!isFinite(x)) { e.target.value = g().toFixed(2); return; }
    set(Math.max(mn, Math.min(mx, x))); e.target.value = g().toFixed(2); rebuildVP(); save();
  };
}
// ---------- Tab Tonnenhaus ----------
const f2 = (x) => fmt(x, 2), TO_CHK = [['lidOpen', 'Tonnendeckel in der Box offen'], ['kipp', 'Kippbock am Waschplatz'], ['green', 'Gründach'], ['xray', 'Blick ins Häuschen'], ['masse', 'Maße im Modell']];
const TO_POS = [['to-hof', 'Box bis Pflasterkante', -1, 3, 0.05, 'hof', ' m'], ['to-str', 'Box bis Asphalt', 0, 11, 0.05, 'str', ' m'], ['to-rot', 'Drehung (0° = Öffnung zum Hof)', -180, 180, 1, 'rot', '°']];
const TO_ZAUN = [['tz-hof', 'Zaunpfosten und Laterne bis Pflasterkante', 0.5, 5.5, 0.05, 'hof'], ['tz-str', 'Zaunpfosten bis Asphalt', 0, 4, 0.05, 'str'], ['tz-stein', 'Alter Grenzstein bis Pflasterkante', 0.5, 3, 0.05, 'stein'], ['tz-h', 'Höhe', 0.6, 2, 0.05, 'h']];
let toDeb = 0;
function toChanged() { // nach jeder Änderung: neu bauen, prüfen, speichern; Fahrweg und Blickachsen verzögert
  buildTonne(); renderToInfo(); save(); clearTimeout(toDeb);
  if ($('p-hz') && ST.tab === 't-hz') renderHz();
  toDeb = setTimeout(() => { if (DRIVE.mode) buildVorplatz(); rebuildSight(); applyLabels(); }, 300);
}
function renderToPos() { // Regler an die aktuelle Lage anpassen, ohne sie neu zu erzeugen
  const S = CFG.vp.tonne; for (const [id, , , , st, f, un] of TO_POS) { $(id).value = String(S[f]); $(id + '-v').textContent = (st < 1 ? f2(S[f]) : S[f]) + un; }
  $('toDir').querySelectorAll('button').forEach(b => b.setAttribute('aria-pressed', String((+b.dataset.r - S.rot) % 360 === 0)));
  renderToInfo();
}
function polyGap(A, B, closedB = true) { // Abstand zweier Umrisse, 0 bei Überschneidung
  if (A.some(p => closedB && inPoly(p[0], p[1], B)) || B.some(p => inPoly(p[0], p[1], A))) return 0;
  let m = Infinity; for (let i = 0; i < A.length; i++) for (let j = 0; j < B.length - (closedB ? 0 : 1); j++) m = Math.min(m, segDist(A[i], A[(i + 1) % A.length], B[j], B[(j + 1) % B.length])); return m;
}
function tonneChecks() {
  const T = tonneGeo(), { S, G, F } = T, A = altzaunGeo(), out = [], add = (l, t) => out.push([l, t]), all = T.wash ? T.pts.concat(T.wash) : T.pts, parts = T.wash ? [T.pts, T.wash] : [T.pts];
  const gap = (B, c) => Math.min(...parts.map(p => polyGap(p, B, c))), sq = ([u, v], r) => [[u - r, v - r], [u + r, v - r], [u + r, v + r], [u - r, v + r]];
  // Beet: Pflasterkante, Asphalt
  const dK = Math.min(...T.pts.map(p => F.dist(p[0], p[1]))), dA = Math.min(...all.map(p => ASPHALT_V - p[1]));
  if (dK < -0.005) add('warn', `Die Box steht ${f2(-dK)} m auf dem Hofpflaster statt im Beet.`); else add('ok', `Steht ganz im Beet, ${f2(dK)} m hinter der Pflasterkante.`);
  if (dA < -0.005) add('bad', `Ragt ${f2(-dA)} m auf den Asphalt der Straße.`);
  // heutige Zaunlinie, Zaun, Mast, Stein, Pavillon
  const [q, z] = A.line, L = Math.hypot(z[0] - q[0], z[1] - q[1]), side = (p) => ((p[0] - q[0]) * (z[1] - q[1]) - (p[1] - q[1]) * (z[0] - q[0])) / L, dZ = Math.min(...all.map(side));
  if (dZ < -0.005) add('bad', `Steht ${f2(-dZ)} m über der heutigen Zaunlinie zu den Schwiegereltern.`); else add('ok', `${f2(dZ)} m Platz bis zur heutigen Zaunlinie.`);
  { const Z = CFG.vp.altzaun, dS = Math.max(-Infinity, ...parts.flatMap(P => clipV(P, A.vS)).map(p => F.dist(p[0], p[1]))), back = Math.max(...all.map(p => p[1])) - A.vS; // alter Grenzstein
    if (dS === -Infinity) add('ok', 'Steht ganz hinter dem alten Grenzstein.');
    else if (dS <= Z.stein + 0.005) add('ok', `Neben dem Stein höchstens ${f2(dS)} m tief (erlaubt ${f2(Z.stein)} m), ${f2(Math.max(0, Z.stein - dS))} m Reserve.`);
    else add('bad', `Überschreitet am alten Grenzstein die ${f2(Z.stein)} m um ${f2(dS - Z.stein)} m. Entweder so weit zum Hof rücken oder ${f2(back)} m weiter weg von der Straße.`); }
  for (const [n, g] of [['Zaun der Schwiegereltern', gap([A.wall, A.post], false)], ['Mast', gap(sq(A.mast, 0.07))], ['alter Grenzstein', gap(A.eck)], ['Pavillon', gap(Array.from({ length: 8 }, (_, i) => [CFG.vp.pav.u + CFG.vp.pav.r * Math.cos(i * Math.PI / 4), CFG.vp.pav.v + CFG.vp.pav.r * Math.sin(i * Math.PI / 4)]))]])
    if (g < 0.005) add('bad', `Kollidiert: ${n}.`); else if (g < 0.1) add('warn', `Nur ${Math.round(g * 100)} cm bis: ${n}.`);
  // Platz vor der Öffnung
  const zone = T.rect([-G.W / 2, G.W / 2, G.D / 2, G.D / 2 + 1.4]), zg = (B, c) => polyGap(zone, B, c), blocked = [];
  if (zg([A.wall, A.post], false) < 0.005 || zone.some(p => side(p) < 0)) blocked.push('Zaun der Schwiegereltern'); if (zg(sq(A.mast, 0.07)) < 0.005) blocked.push('Mast');
  if (Math.max(...zone.map(p => p[1])) > ASPHALT_V + 0.05) blocked.push('Straße');
  if (blocked.length) add('warn', `Die 1,40 m Rangierfläche vor der Öffnung stößt an: ${blocked.join(', ')}.`); else add('ok', 'Vor der Öffnung sind 1,40 m zum Rangieren frei.');
  const inHof = Math.max(0, ...[-1, 1].map(s => -F.dist(...T.P(s * G.W / 2, G.D / 2 + G.reach)))); if (inHof > 0.02) add('ok', `Geöffnet ragt sie bis zu ${f2(inHof)} m in den Hof.`);
  // Durchfahrt
  const lane = Math.min(...stellplaetze().map(sp => gap(sp.pts))); add(lane >= 3 ? 'ok' : 'warn', `Durchfahrt zwischen Box und Stellplätzen: ${f2(lane)} m.`);
  if (dA < 3 && G.H > 0.8) add('warn', `${f2(G.H)} m hoch und ${f2(Math.max(0, dA))} m von der Straße: Beim Ausfahren den Blick nach links prüfen (Ansicht „Von der Einfahrt“).`);
  const pl = ST.plants.filter(p => parts.some(P => inPoly(p.u, p.v, P))).map(p => SPECIES[p.sp].name); if (pl.length) add('warn', `Pflanzen im Weg: ${pl.join(', ')}.`);
  return { T, out, lane, dK, dA, dZ };
}
function renderToInfo() {
  const { T, out, dK } = tonneChecks(), { S, G } = T, row = (a, b) => `<tr><td>${a}</td><td class="n">${b}</td></tr>`, ic = { ok: '✓', warn: '!', bad: '✕' };
  $('toChecks').innerHTML = S.on ? out.map(([l, t]) => `<li class="${l}">${ic[l]} <span style="color:var(--text)">${t}</span></li>`).join('') : '<li>Ausgeblendet.</li>';
  const bw = altzaunGeo(), F = T.F, K = F.K, bed = [K, VP.beete.find(b => b.id === 'B4').pts[3], bw.end, bw.line[0]], depth = Math.max(...T.pts.map(p => F.dist(p[0], p[1])));
  $('toTab').innerHTML = row('Grundfläche Box (B × T)', `${f2(G.W)} × ${f2(G.D)} m`) + row('Höhe', f2(G.H) + ' m') + row(S.design === 'E' ? 'Einwurf (Mitte, gekippt)' : 'Einwurfhöhe', f2(G.throwH) + ' m')
    + (G.ws ? row('Breite mit Waschplatz', f2(G.W + TH.WASH_W + 0.02) + ' m') : '') + row('Offen vor der Front', f2(G.reach) + ' m') + row('Hinterkante ab Pflasterkante', f2(depth) + ' m')
    + row('Beet von der Pflasterkante bis zur heutigen Zaunlinie', `${f2(CFG.vp.altzaun.hof)} m tief am Zaunende, ca. ${fmt(polyArea(bed), 0)} m²`)
    + row('Fachbreiten', G.cws.map(c => Math.round(c * 100)).join(' · ') + ' cm');
}
function renderToBins() {
  const S = CFG.vp.tonne, G = TH.geo(S), hex = (c) => '#' + c.toString(16).padStart(6, '0'), c = (i) => TO && TO.comps[i], st = (i) => !c(i) ? '' : c(i).tOut || (S.design === 'F' && c(i).tOpen) ? ' · draußen' : c(i).tOpen ? ' · offen' : '';
  $('toBinsH').textContent = G.isD ? 'Tonnen reihum auf dem Drehteller' : 'Tonnen von links nach rechts';
  $('toBins').innerHTML = S.order.map((k, i) => { const b = TH.BINS[k]; return `<div class="row" style="flex-wrap:nowrap"><span style="flex:none;width:14px;height:14px;border-radius:3px;background:${hex(b.body)}"></span><span style="flex:1;min-width:0"><b>${b.name}</b> ${b.vol} L<span class="small muted">${st(i)}</span></span>`
    + `<button class="btn" data-mv="${i}" data-d="-1" aria-label="${b.name} nach links" ${i ? '' : 'disabled'}>←</button><button class="btn" data-mv="${i}" data-d="1" aria-label="${b.name} nach rechts" ${i < S.order.length - 1 ? '' : 'disabled'}>→</button><button class="btn" data-rm="${i}" aria-label="${b.name} entfernen" ${S.order.length > 1 ? '' : 'disabled'}>×</button></div>`; }).join('');
  const done = () => { TO = null; toChanged(); renderToBins(); };
  $('toBins').querySelectorAll('[data-mv]').forEach(b => b.onclick = () => { const i = +b.dataset.mv, j = i + +b.dataset.d, o = S.order; [o[i], o[j]] = [o[j], o[i]]; done(); });
  $('toBins').querySelectorAll('[data-rm]').forEach(b => b.onclick = () => { S.order.splice(+b.dataset.rm, 1); done(); });
  $('toAdds').innerHTML = Object.entries(TH.BINS).map(([k, b]) => `<button class="btn" data-add="${k}" ${S.order.length >= 6 ? 'disabled' : ''}>+ ${b.name} ${b.vol} L</button>`).join('');
  $('toAdds').querySelectorAll('button').forEach(b => b.onclick = () => { if (S.order.length < 6) S.order.push(b.dataset.add); done(); });
}
function renderToOpts() {
  const S = CFG.vp.tonne, roof = S.design === 'C' || S.design === 'D', off = { lidOpen: !TH.handleFront(S), kipp: S.wash === 'none', green: !roof, xray: S.design !== 'D' };
  $('to-on').checked = S.on; for (const f of ['design', 'mat', 'pullMode', 'wash']) $('to-' + f).value = S[f];
  $('to-handle').value = TH.handleFront(S) ? 'front' : 'back'; $('to-handle').disabled = S.design === 'D' || S.design === 'E'; $('toPullW').hidden = S.design !== 'F';
  $('toDesc').textContent = TH.DESIGNS[S.design].text; $('to-clear').value = String(S.clear); $('to-clear-v').textContent = Math.round(S.clear * 100) + ' cm';
  $('toChk').innerHTML = TO_CHK.filter(([f]) => !off[f]).map(([f, t]) => `<label class="small"><input type="checkbox" id="to-${f}" style="accent-color:var(--accent)" ${S[f] ? 'checked' : ''}> ${t}</label>`).join('');
  for (const [f] of TO_CHK) if (!off[f]) $('to-' + f).onchange = (e) => { S[f] = e.target.checked; toChanged(); };
}
function initTonne() { // Bedienelemente einmal anlegen
  const S = CFG.vp.tonne, Z = CFG.vp.altzaun, opt = (o) => Object.entries(o).map(([k, x]) => `<option value="${k}">${x}</option>`).join('');
  $('to-design').innerHTML = opt(Object.fromEntries(Object.entries(TH.DESIGNS).map(([k, d]) => [k, `${k} · ${d.name}`]))); $('to-mat').innerHTML = opt(Object.fromEntries(Object.entries(TH.MATS).map(([k, m]) => [k, m.name])));
  $('toDir').innerHTML = [[0, 'Hof'], [90, 'Straße'], [-90, 'Haus'], [180, 'Zaun']].map(([r, t]) => `<button data-r="${r}">${t}</button>`).join('');
  $('toDir').querySelectorAll('button').forEach(b => b.onclick = () => { S.rot = +b.dataset.r; toChanged(); renderToPos(); });
  const fld = ([id, l, mn, mx, st], val, un) => `<div class="field${id === 'to-rot' || id === 'tz-h' ? ' full' : ''}"><label for="${id}" class="glbl">${l}</label><input type="range" id="${id}" min="${mn}" max="${mx}" step="${st}" value="${val}"><span class="val" id="${id}-v">${f2(val)}${un}</span></div>`;
  $('toPos').innerHTML = TO_POS.map(p => fld(p, S[p[5]], p[6])).join(''); for (const [id, , , , , f] of TO_POS) $(id).oninput = (e) => { S[f] = +e.target.value; toChanged(); renderToPos(); };
  $('toZaun').innerHTML = TO_ZAUN.map(p => fld(p, Z[p[5]], ' m')).join(''); for (const [id, , , , , f] of TO_ZAUN) $(id).oninput = (e) => { Z[f] = +e.target.value; $(id + '-v').textContent = f2(Z[f]) + ' m'; toChanged(); };
  for (const f of ['design', 'mat', 'handle', 'pullMode', 'wash']) $('to-' + f).onchange = (e) => { S[f] = e.target.value; renderToOpts(); toChanged(); renderToBins(); };
  $('to-clear').oninput = (e) => { S.clear = +e.target.value; $('to-clear-v').textContent = Math.round(S.clear * 100) + ' cm'; toChanged(); };
  $('to-on').onchange = (e) => { S.on = e.target.checked; toChanged(); };
  const edge = () => { const T = tonneGeo(), A = altzaunGeo(); return { T, A, parts: T.wash ? [T.pts, T.wash] : [T.pts] }; }, cm = (x) => Math.round(x * 100) / 100;
  $('toFit').onclick = () => { // zum Hof rücken, bis neben dem Stein höchstens dessen Abstand erreicht ist (3 Schritte, weil der Ausschnitt mitwandert)
    for (let i = 0; i < 3; i++) { const { T, A, parts } = edge(), P = parts.flatMap(p => clipV(p, A.vS)); if (!P.length) break;
      const d = Math.max(...P.map(p => T.F.dist(p[0], p[1]))) - Z.stein; if (d > 0.001) S.hof = cm(S.hof - Math.ceil(d * 100 - 0.01) / 100); }
    toChanged(); renderToPos(); };
  $('toBack').onclick = () => { const { A, parts } = edge(), d = Math.max(...parts.flat().map(p => p[1])) - A.vS; if (d > 0) S.str = cm(S.str + Math.ceil(d * 100) / 100); toChanged(); renderToPos(); };
  $('toReset').onclick = () => { for (const f of ['hof', 'str', 'rot']) S[f] = CFG0.vp.tonne[f]; toChanged(); renderToPos(); };
  $('toV1').onclick = () => setView('tonne'); $('toV2').onclick = () => setView('tonneStr'); $('toV3').onclick = () => setView('tonneTop');
  $('toOpen').onclick = () => toCmd(T => TH.setAll(T, 'open')); $('toOut').onclick = () => toCmd(T => TH.setAll(T, 'out')); $('toShut').onclick = () => toCmd(T => TH.setAll(T, 'shut'));
}
function renderTonne() { renderToOpts(); renderToPos(); renderToBins(); }
// ---------- Tab Hofzaun ----------
const HZ_F = { d: ['Torlinie bis Asphalt', 0, 9.5, 0.05], x: ['Tor ab Pflasterkante Beet', 0, 3.5, 0.05], w: ['Lichte Torweite', 2.5, 5, 0.05], s: ['Zaun neben Stellplatz 1', 0.1, 2, 0.05], anb: ['Anschluss Garage ab Straßenecke', 0.1, 2.2, 0.05] };
const HZ_TXT = {
  A: 'Größter Hof, aber das Tor steht direkt an der Straße. Das Tonnenhaus schließt die Lücke zum Zaun der Schwiegereltern und ist vom Hof aus zu bedienen. Zur Leerung müssen die Tonnen durchs Tor.',
  B: 'Vor dem Tor kann ein Auto warten. Das Tonnenhaus steht außerhalb und ist ohne Tor erreichbar. Neben Stellplatz 1 bleibt Platz zum Aussteigen.',
  C: 'Kürzester Zaun ohne Versatz und viel Platz vor dem Tor, dafür der kleinste Hof. Wer aus der Garage kommt, hat bis zum Tor am wenigsten Platz.',
  D: 'Lage wie Rot, aber das Tor schiebt sich links hinter den Zaun ins Beet. Kein Flügel schwenkt durch den Hof oder zur Straße. Dafür braucht es eine Schiene mit Fundament über die Einfahrt und bis fast an den Zaun NW. Das Tor nutzt also den Streifen jenseits der heutigen Zaunlinie: erst den Grenzstein klären.',
};
function hzChecks(id = CFG.vp.hz.v) {
  const H = hzGeo(id), { V } = H, S = CFG.vp.hz, out = [], add = (l, t) => out.push([l, t]), m2 = (x) => fmt(x, 2) + ' m', C = VP.car, A = altzaunGeo();
  const at = (u) => A.wall[1] + (A.post[1] - A.wall[1]) * (u - A.wall[0]) / (A.post[0] - A.wall[0]), zu = nwU(CFG.vp.zaun.v1) + CFG.vp.zaun.off, gz = at(zu) - CFG.vp.zaun.v1;
  if (Math.abs(gz) < 0.12) add('ok', 'Zaun NW schließt an den Zaun der Schwiegereltern an.'); else add('bad', gz > 0 ? `Zwischen Zaun NW und dem Zaun der Schwiegereltern bleiben ${m2(gz)} Lücke (Ende des Zauns im Reiter Straßenseite).` : `Zaun NW ragt ${m2(-gz)} über den Zaun der Schwiegereltern hinaus.`);
  if (H.over > 0.02) add('bad', `Das Tor ist ${m2(H.over)} zu breit für diesen Verlauf.`);
  if (H.park >= MY.L) add('ok', `${m2(H.park)} vor dem Tor: Das Auto wartet ganz auf dem eigenen Grund.`);
  else add(H.park < 3 ? 'bad' : 'warn', `Nur ${m2(Math.max(0, H.park))} vor dem ${V.typ === 'dreh' && V.dir === 'out' ? 'offenen ' : ''}Tor: Ein wartendes Auto (${m2(MY.L)} lang) steht ${H.park < 1 ? '' : 'zum Teil '}auf der Straße.`);
  if (V.typ === 'schieb') { const need = V.w + HZ_LAP + 0.05; if (H.room >= need) add('ok', `Das Schiebetor braucht links ${m2(need)}, frei sind ${m2(H.room)}.`); else add('bad', `Das Schiebetor braucht links ${m2(need)}, frei sind nur ${m2(H.room)}.`); }
  else { const P = hzSweep(H), hit = [], car = [[C.u - C.B / 2, C.v - C.L / 2], [C.u + C.B / 2, C.v - C.L / 2], [C.u + C.B / 2, C.v + C.L / 2], [C.u - C.B / 2, C.v + C.L / 2]], IN = (Q) => P.some(p => inPoly(p[0], p[1], Q));
    if (P.some(p => p[1] > H.edge(p[0]) + 0.02)) add('bad', 'Die Flügel schwenken über die Straße. Das ist nicht erlaubt, das Tor muss in den Hof öffnen.');
    if (CFG.vp.tonne.on && IN(tonneGeo().pts)) hit.push('Tonnenhaus'); if (CFG.vp.car && IN(car)) hit.push('Auto im Hof'); if (stellplaetze().some(q => IN(q.pts))) hit.push('Stellplatz 1');
    if (hit.length) add('bad', `Die Flügel stoßen beim Öffnen an: ${hit.join(', ')}.`); else add('ok', `Die Flügel (je ${m2(H.leaf)}) schwenken frei.`); }
  if (CFG.vp.tonne.on) { const T = tonneGeo(), G = T.G, z = T.rect([-G.W / 2, G.W / 2, G.D / 2, G.D / 2 + 1.4]);
    if (V.typ === 'dreh' && H.hinge.some(h => polyGap(z, [h.p, [h.p[0] + h.o[0] * H.leaf, h.p[1] + h.o[1] * H.leaf]], false) < 0.02)) add('warn', 'Bei offenem Tor steht ein Flügel vor dem Tonnenhaus.');
    const lines = H.segs.map(q => [q.a, q.b]).concat([[H.L, H.R]]); if (lines.some((q, i) => !(id === 'A' && i < 2) && polyGap(T.pts, q, false) < 0.02)) add('bad', 'Der Verlauf schneidet das Tonnenhaus.');
    if (id === 'A') { add(H.box ? 'ok' : 'warn', H.box ? 'Das Tonnenhaus ist Teil des Zauns.' : 'Das Tonnenhaus schließt die Lücke nicht, der Zaun läuft an ihm vorbei.'); if (H.box) add('warn', `Das Tonnenhaus ist ${m2(G.H)} hoch und eine Kletterhilfe: ${G.H < 1.8 ? 'oben eine Blende aufsetzen oder die Rückseite erhöhen.' : 'Rückseite glatt halten.'}`); } }
  if (id !== 'C') add(V.s >= 0.55 ? 'ok' : 'warn', `${m2(V.s)} neben der Linie von Stellplatz 1${V.s >= 0.55 ? '' : ': Die Beifahrertür geht kaum auf'}.`);
  if (!H.ped) add('warn', S.ped ? 'Für die Gehtür ist neben der Garage kein Platz.' : 'Ohne Gehtür muss für jeden Fußgänger das große Tor auf.'); else add('ok', 'Gehtür direkt bei den Stellplätzen.');
  if (S.h < 1.2) add('warn', `${m2(S.h)} hoch: Kleine Kinder klettern leichter darüber.`);
  return { H, out };
}
function hzDrive(id, mode) { const S = CFG.vp.hz, v0 = S.v, on = S.on; S.v = id; S.on = true; try { const k = driveKey(mode); if (!DRIVE_CACHE.has(k)) DRIVE_CACHE.set(k, planDrive(mode)); return DRIVE_CACHE.get(k); } finally { S.v = v0; S.on = on; } }
function hzDriveTxt(id, mode, only) { const S = CFG.vp.hz, v0 = S.v, on = S.on; S.v = id; S.on = true; const k = driveKey(mode); S.v = v0; S.on = on; const R = DRIVE_CACHE.get(k); if (!R) return '–'; if (!R.ok) return 'passt nicht'; const n = driveSegs(R.pts).length; return n === 1 ? '1 Zug' : n + ' Züge'; }
function hzDriveModes() { return CFG.ga.carRev ? [['rueck', 'Rückwärts hinein'], ['ausR', 'Vorwärts hinaus']] : [['vor', 'Vorwärts hinein'], ['ausV', 'Rückwärts hinaus']]; }
let hzDeb = 0;
function hzChanged() { buildHofzaun(); WALK_OB = null; renderHz(); save(); clearTimeout(hzDeb); if (DRIVE.mode) hzDeb = setTimeout(() => showDrive(DRIVE.mode), 400); }
function renderHz() {
  const S = CFG.vp.hz, V = S.vars[S.v], ic = { ok: '✓', warn: '!', bad: '✕' }, all = Object.keys(HZ_V), R = all.map(k => hzChecks(k)), cur = R[all.indexOf(S.v)];
  $('hz-on').checked = S.on; $('hz-linien').checked = S.linien; $('hz-ped').checked = S.ped; $('hz-typ').value = V.typ; $('hz-dir').value = V.dir; $('hzDirW').hidden = V.typ !== 'dreh';
  $('hzVar').innerHTML = all.map(k => `<button class="btn" data-hz="${k}" aria-pressed="${k === S.v}" style="text-align:left"><span style="display:inline-block;width:12px;height:12px;border-radius:3px;margin-right:8px;background:${HZ_V[k].css}"></span>${k} · ${HZ_V[k].name}</button>`).join('');
  $('hzVar').querySelectorAll('button').forEach(b => b.onclick = () => { S.v = b.dataset.hz; hzChanged(); });
  $('hzTxt').textContent = HZ_TXT[S.v]; $('hzAuf').textContent = HZ.auf ? 'Tor schließen' : 'Tor öffnen';
  $('hzChecks').innerHTML = S.on ? cur.out.map(([l, t]) => `<li class="${l}">${ic[l]} <span style="color:var(--text)">${t}</span></li>`).join('') : '<li>Ausgeblendet.</li>';
  for (const f of Object.keys(HZ_F)) { const w = $('hz-' + f).parentElement; w.hidden = S.v === 'C' && f === 's'; $('hz-' + f).value = String(V[f]); $('hz-' + f + '-v').textContent = fmt(V[f], 2) + ' m'; }
  $('hz-x-l').textContent = S.v === 'A' ? 'Tor ab Zaun am Stellplatz' : HZ_F.x[0]; $('hz-h').value = String(S.h); $('hz-h-v').textContent = fmt(S.h, 2) + ' m';
  const row = (a, f) => `<tr><td>${a}</td>${R.map((r, i) => `<td class="n">${f(r.H, r, all[i])}</td>`).join('')}</tr>`, bad = (r) => r.out.filter(o => o[0] === 'bad').length, wn = (r) => r.out.filter(o => o[0] === 'warn').length;
  $('hzTab').innerHTML = `<tr><th></th>${all.map(k => `<th style="color:${HZ_V[k].css}">${k}</th>`).join('')}</tr>` + row('Hoffläche (m²)', h => fmt(h.area, 0)) + row('Zaun ohne Tor (m)', h => fmt(h.fence, 1)) + row('Tor licht (m)', h => fmt(h.V.w, 2)) + row('Vor dem Tor frei (m)', h => fmt(Math.max(0, h.park), 1))
    + row('Tonnen', (h) => h.id === 'A' ? 'innen' : 'außen') + hzDriveModes().map(([m, t]) => row(t, (h, r, k) => hzDriveTxt(k, m))).join('') + row('Konflikte / Hinweise', (h, r) => `${bad(r)} / ${wn(r)}`);
}
function initHz() {
  const S = CFG.vp.hz; $('hz-typ').innerHTML = Object.entries(HZ_TYP).map(([k, t]) => `<option value="${k}">${t}</option>`).join('');
  $('hzPos').innerHTML = Object.entries(HZ_F).concat([['h', ['Höhe Zaun und Tor', 0.9, 1.8, 0.05]]]).map(([f, [l, mn, mx, st]]) => `<div class="field"><label for="hz-${f}" id="hz-${f}-l" class="glbl">${l}</label><input type="range" id="hz-${f}" min="${mn}" max="${mx}" step="${st}"><span class="val" id="hz-${f}-v"></span></div>`).join('');
  for (const f of Object.keys(HZ_F)) $('hz-' + f).oninput = (e) => { S.vars[S.v][f] = +e.target.value; hzChanged(); };
  $('hz-h').oninput = (e) => { S.h = +e.target.value; hzChanged(); };
  for (const f of ['typ', 'dir']) $('hz-' + f).onchange = (e) => { S.vars[S.v][f] = e.target.value; hzChanged(); };
  for (const f of ['on', 'linien', 'ped']) $('hz-' + f).onchange = (e) => { S[f] = e.target.checked; hzChanged(); };
  $('hzReset').onclick = () => { S.vars[S.v] = clone(CFG0.vp.hz.vars[S.v]); hzChanged(); };
  $('hzAuf').onclick = () => { HZ.auf = !HZ.auf; $('hzAuf').textContent = HZ.auf ? 'Tor schließen' : 'Tor öffnen'; req(); };
  $('hzV1').onclick = () => setView('hz'); $('hzV2').onclick = () => setView('hzStr'); $('hzV3').onclick = () => setView('hzTop');
  panelEl.querySelectorAll('[data-hzdr]').forEach(b => b.onclick = () => showDrive(b.dataset.hzdr));
  $('hzAll').onclick = () => { const jobs = Object.keys(HZ_V).flatMap(k => hzDriveModes().map(([m]) => [k, m])), n = jobs.length, b = $('hzAll'); b.disabled = true;
    const next = () => { if (!jobs.length) { b.disabled = false; b.textContent = 'Fahrwege aller Varianten rechnen'; renderHz(); return; } b.textContent = `Rechne ${n - jobs.length + 1} von ${n} …`; setTimeout(() => { hzDrive(...jobs.shift()); renderHz(); next(); }, 30); }; next(); };
  $('hzTodo').innerHTML = [
    '<b>Strom:</b> Wo genau liegt das Kabel im Pflaster, und liegt ein Leerrohr dabei? Der Antrieb braucht 230 V an einem Pfosten. Beim Drehtor muss eine Leitung unter der Einfahrt zum zweiten Pfosten, dazu Steuerleitungen für Lichtschranken, Taster und Sprechanlage.',
    '<b>Sicherheit:</b> Elektrische Tore müssen DIN EN 12453 erfüllen: Kraftbegrenzung, Lichtschranken, gesicherte Quetschstellen an Bändern und Pfosten. Für spielende Kinder wichtig: von einer Fachfirma abnehmen und jährlich prüfen lassen.',
    '<b>Lücken im Hof:</b> Der Zaun schließt nur die Straßenseite. Offen bleiben der Kiesweg am NW-Giebel und der Durchgang zwischen Haus und Garage. Über beide geht es in den Garten und weiter zum Bach. Dort je eine selbstschließende Tür einplanen, ebenso am Tor zum Nachbarn beim Pavillon.',
    '<b>Gemeinde:</b> Zäune bis 2 m sind in Bayern meist verfahrensfrei, Bebauungsplan und Satzung gelten trotzdem. Vor Toren kann Stauraum für wartende Autos verlangt werden (GaStellV § 2). Das trifft vor allem Variante A.',
    '<b>Miteigentümer:</b> Zufahrt zu Haus, Wohnungen und Stellplätzen betrifft alle: Handsender, Klingel, Briefkasten, Paketdienst, Rettungsweg.',
    '<b>Schwiegereltern:</b> Der Anschluss an ihren Zaun und die offene Frage zum Grenzstein.',
  ].map(t => `<li>${t}</li>`).join('');
}
function markCustom() { if (ST.variant !== 'eigen') { ST.variant = 'eigen'; $('variant').value = 'eigen'; } }
function afterEdit(keepEditor) {
  const p = ST.plants.find(x => x.id === ST.sel);
  if (!p || !isVP(p)) markCustom();
  rebuildSight(); renderCoverage(); renderPlants(keepEditor); renderVPList(); save();
}
let toastT = 0;
function toast(msg) { const t = $('toast'); t.textContent = msg; t.classList.add('show'); clearTimeout(toastT); toastT = setTimeout(() => t.classList.remove('show'), 1800); }
function loadVariant(id) {
  const v = VARIANTS.find(x => x.id === id); if (!v) return;
  ST.variant = id; ST.plants = ST.plants.filter(isVP).concat(v.plants()); ST.sel = null;
  rebuildPlants(); rebuildSight(); renderCoverage(); renderPlants(); save();
}

// ---------- Ereignisse ----------
$('variant').addEventListener('change', (e) => { if (e.target.value !== 'eigen') loadVariant(e.target.value); });
const setSeason = (s) => { ST.season = s; ST.sunDay = s === 'W' ? 355 : 172; $('sS').setAttribute('aria-pressed', String(s === 'S')); $('sW').setAttribute('aria-pressed', String(s === 'W')); drawGround(); buildCtxTrees(); rebuildPlants(); rebuildSight(); updateSun(); };
$('sS').onclick = () => setSeason('S'); $('sW').onclick = () => setSeason('W');
$('tgB').onclick = () => setTarget('balcony'); $('tgT').onclick = () => setTarget('terrace');
$('stage').innerHTML = STAGES.map((s, i) => `<option value="${i}">${s}</option>`).join(''); $('stage').value = String(ST.stage);
$('stage').addEventListener('change', (e) => { ST.stage = +e.target.value; rebuildPlants(); rebuildSight(); renderCoverage(); });
$('sunT').addEventListener('input', (e) => { ST.sunT = +e.target.value; updateSun(); });
$('sunD').addEventListener('input', (e) => { ST.sunDay = +e.target.value; updateSun(); });
$('addSp').innerHTML = Object.entries(SPECIES).map(([k, s]) => `<option value="${k}">${s.name}</option>`).join('');
$('addBtn').onclick = () => { const p = mk($('addSp').value, 2.4, 1.0); ST.plants.push(p); ST.sel = p.id; markCustom(); rebuildPlants(); afterEdit(); toast('Pflanze ' + ST.plants.length + ' eingefügt. In der Draufsicht verschieben.'); };
$('resetBtn').onclick = () => { const id = ST.variant === 'eigen' ? 'H' : ST.variant; $('variant').value = id; loadVariant(id); toast('Variante zurückgesetzt'); };
$('asReset').onclick = () => { Object.assign(CFG.balcony, clone(CFG0.balcony)); Object.assign(CFG.terrace, clone(CFG0.terrace)); CFG.haus.floor0 = CFG0.haus.floor0; CFG.lattice = CFG0.lattice; for (const k of SITE_KEYS) Object.assign(CFG[k], clone(CFG0[k])); for (const k of ['garage', 'pav', 'nb']) Object.assign(CFG.vp[k], clone(CFG0.vp[k])); renderAssumeVP(); buildVorplatz(); buildTonne(); renderAssume(); renderStairFields(); renderSaunaFields(); placeRoot(); buildWinLabels(); buildHouseNb(); rebuildSite(); updateSun(); applyLabels(); renderInsights(); save(); };
$('copyBtn').onclick = () => {
  const txt = JSON.stringify({ balkon: CFG.balcony, pflanzen: ST.plants.map((p, i) => ({ nr: i + 1, art: SPECIES[p.sp].name, vorGiebel_m: +p.u.toFixed(2), abGartenecke_m: +p.v.toFixed(2), hoehe_m: p.top, breite_m: p.w, stamm_m: p.stem, quer: p.rot === 90 })) }, null, 1);
  const fb = () => { const ta = $('copyFallback'); ta.hidden = false; ta.value = txt; ta.select(); toast('Text markiert, bitte kopieren'); };
  try { navigator.clipboard.writeText(txt).then(() => toast('Plan kopiert'), fb); } catch (e) { fb(); }
};
panelEl.querySelectorAll('.tabs button').forEach(b => b.addEventListener('click', () => {
  panelEl.querySelectorAll('.tabs button').forEach(x => x.setAttribute('aria-selected', String(x === b)));
  panelEl.querySelectorAll('.tabpane').forEach(p => { p.hidden = p.id !== b.getAttribute('aria-controls'); });
  const was = ST.tab; ST.tab = b.id;
  if (b.id === 't-vp') renderVP();
  if (b.id === 't-to') { renderTonne(); if (!ST.view.startsWith('tonne')) setView('tonne'); }
  if (b.id === 't-hz') { renderHz(); if (!ST.view.startsWith('hz')) setView('hz'); }
  if ((was === 't-hz') !== (b.id === 't-hz')) buildHofzaun();
  if (b.id === 't-ga') { renderGa(); if (!GA_VIEWS.includes(ST.view)) setView('gaIn'); }
  if ((was === 't-vp') !== (b.id === 't-vp')) rebuildSight();
}));
$('vz-typ').addEventListener('change', (e) => { CFG.vp.zaun.typ = e.target.value; buildVorplatz(); rebuildSight(); renderVPFields(); renderVPCov(); renderVPNotes(); save(); });
$('vp-cars').addEventListener('change', (e) => { CFG.vp.cars = e.target.checked; buildVorplatz(); rebuildSight(); renderVPCov(); save(); });
$('vp-doors').addEventListener('change', (e) => { CFG.vp.doors = e.target.value; buildVorplatz(); save(); });
$('pkT').addEventListener('change', (e) => { CFG.vp.carType = e.target.value; buildVorplatz(); rebuildSight(); renderVPCov(); save(); });
$('pkW').addEventListener('change', (e) => { CFG.vp.spW = +e.target.value; drawGround(); buildVorplatz(); rebuildSight(); renderVPCov(); save(); });
$('pkN').addEventListener('change', (e) => { CFG.vp.spN = +e.target.value; drawGround(); buildVorplatz(); rebuildSight(); renderVPCov(); save(); });
$('pkView').onclick = () => setView('park');
$('cpT').addEventListener('change', (e) => { CFG.vp.cp.typ = e.target.value; buildVorplatz(); renderPark(); save(); });
$('cpView').onclick = () => setView('carport');
$('drV').onclick = () => showDrive(DRIVE.mode === 'vor' ? '' : 'vor');
$('drR').onclick = () => showDrive(DRIVE.mode === 'rueck' ? '' : 'rueck');
$('drAV').onclick = () => showDrive(DRIVE.mode === 'ausV' ? '' : 'ausV');
$('drAR').onclick = () => showDrive(DRIVE.mode === 'ausR' ? '' : 'ausR');
$('drOff').onclick = () => showDrive('');
$('drView').onclick = () => setView('garage');
$('drPlay').onclick = () => { if (!DRIVE.path || !DRIVE.path.ok) return; if (DRIVE.t >= 1) DRIVE.t = 0; DRIVE.play = !DRIVE.play; DRIVE.last = 0; $('drPlay').textContent = DRIVE.play ? '❚❚ Pause' : '▶ Abspielen'; req(); };
$('drT').addEventListener('input', (e) => { DRIVE.play = false; $('drPlay').textContent = '▶ Abspielen'; DRIVE.t = +e.target.value / 1000; placeDriveCar(); });
$('vp-car').addEventListener('change', (e) => { CFG.vp.car = e.target.checked; buildVorplatz(); rebuildSight(); renderVPCov(); save(); });
$('b3-on').addEventListener('change', (e) => { CFG.vp.b3.on = e.target.checked; buildVorplatz(); save(); });
$('b3-size').addEventListener('change', (e) => { CFG.vp.b3.size = e.target.value; buildVorplatz(); renderB3Notes(); save(); });
$('b3-view').onclick = () => setView('beet3');
$('b1-tree').addEventListener('change', (e) => { CFG.vp.b1.tree = e.target.value; const bed = VP.beete.find(b => b.id === 'B1').pts; ST.plants = ST.plants.filter(p => !(B1_TREE_SP.includes(p.sp) && inPoly(p.u, p.v, bed))).concat(B1_TREES[CFG.vp.b1.tree].plants()); ST.sel = null; rebuildPlants(); afterEdit(); renderB1(); });
$('b1-zaun').addEventListener('change', (e) => { CFG.vp.b1.zaun = e.target.checked; buildVorplatz(); save(); });
$('b1-mulch').addEventListener('change', (e) => { CFG.vp.b1.mulch = e.target.checked; drawGround(); save(); });
$('b1-reset').onclick = () => { const bed = VP.beete.find(b => b.id === 'B1').pts; ST.plants = ST.plants.filter(p => !inPoly(p.u, p.v, bed)).concat(b1Plan()); ST.sel = null; rebuildPlants(); afterEdit(); renderB1(); toast('Vorschlag Beet 1 eingesetzt'); };
$('vpPlan').onclick = () => setView('vpPlan'); $('vpOver').onclick = () => setView('vp');
$('vpSp').innerHTML = Object.entries(SPECIES).map(([k, sp]) => `<option value="${k}">${sp.name}</option>`).join(''); $('vpSp').value = 'hecke';
$('vpAdd').onclick = () => { const n = ST.plants.filter(isVP).length, p = mk($('vpSp').value, -15.9, 12.2 + (n % 4) * 1.2); ST.plants.push(p); ST.sel = p.id; rebuildPlants(); afterEdit(); toast('Pflanze ' + ST.plants.length + ' eingefügt. In der Draufsicht Hof verschieben.'); };
// ---------- Tab Garage ----------
const GA_F = {
  gaLiftF: [['lift', 'Hubboden', 's', [['aus', 'keiner (fester Lagerboden)'], ['eins', 'Version A: ein Hubboden'], ['drei', 'Version B: drei Hubböden']]],
    ['liftSel', 'Welcher Boden fährt (Version B)', 's', [['1', '1 (Technikseite)'], ['2', '2 (Mitte)'], ['3', '3 (Kammerlseite)']]],
    ['liftDown', 'Absenken: oben … ganz unten', 'r', 0.05, 0, 1], ['liftUp', 'Unterkante oben (m)', 'n', 0.05, 2.0, 2.6]],
  gaTorF: [['torH', 'Lichte Torhöhe (m, Öffnung 2,37)', 'n', 0.01, 1.9, 2.37], ['loft', 'Lagerboden über dem Auto', 'c'], ['loftZ', 'Lagerboden Unterkante (m)', 'n', 0.05, 1.9, 2.8]],
  gaCarF: [['car', 'Auto zeigen', 'c'], ['carRev', 'Einparken', 's', [[true, 'rückwärts, Front zum Tor'], [false, 'vorwärts, Front zur Rückwand']]], ['carGap', 'Abstand zur Rückwand (m)', 'n', 0.05, 0, 1.2],
    ['carOff', 'Seitlich aus der Tormitte (m, + = Richtung Kammerl)', 'n', 0.05, -0.9, 0.9], ['doors', 'Türen so weit wie möglich öffnen', 'c'], ['heck', 'Heckklappe offen', 'c']],
  gaWbF: [['wb', 'Werkbank', 's', [['kammer', 'an der Kammerlwand'], ['technik', 'an der Technikwand'], ['rueck', 'an der Rückwand'], ['frei', 'frei (in der Ansicht ziehen)'], ['aus', 'keine']]],
    ['wbEnd', 'Lage an der Wand', 's', [['hinten', 'zur Rückwand'], ['vorne', 'zum Tor']]], ['wbRot', 'Drehung (frei)', 's', [['0', 'längs, vorn zum Technikraum'], ['180', 'längs, vorn zum Kammerl'], ['270', 'quer, vorn zum Tor'], ['90', 'quer, vorn zur Rückwand']]],
    ['wbX', 'Mitte ab Hofwand (m, frei)', 'n', 0.05, 0.3, 5.4], ['wbB', 'Mitte ab Hausgiebel (m, frei)', 'n', 0.05, 0.3, 6.0],
    ['wbSlide', 'Schiebeschlitten an der Tischkreissäge (+0,41 m)', 'c'], ['wbSled', 'Schlitten vor/zurück (m)', 'r', 0.01, -0.32, 0.32], ['wbWing', 'Klappflügel am Frästisch aus (+0,62 m statt 0,14)', 'c'],
    ['wbSplit', 'Module einzeln, je 0,40 m Abstand', 'c'], ['wbRail', 'Tauchsägen-Station hinten (+0,15 m Tiefe)', 'c'], ['wbOut', 'Auslagetisch hinter der Säge (+0,40 m, nur frei)', 'c'],
    ['sinkX', 'Ausguss: Mitte ab Innenkante Hofwand (m)', 'n', 0.01, 0.3, 3.5], ['wbxX', 'Wallbox: Mitte ab Innenkante Hofwand (m)', 'n', 0.01, 0.2, 3.6]],
};
function gaChanged() { buildVorplatz(); renderGa(); save(); }
function renderGaFields() {
  for (const [id, defs] of Object.entries(GA_F)) {
    $(id).innerHTML = defs.map(([k, l, t, a, b, c, src]) => {
      const fid = 'ga-' + k, tag = src ? ` <span class="src ${src}">${SRC[src]}</span>` : '';
      if (t === 'c') return `<div class="field"><label class="small"><input type="checkbox" id="${fid}" style="accent-color:var(--accent)"${CFG.ga[k] ? ' checked' : ''}> ${l}</label></div>`;
      if (t === 'r') return `<div class="field"><label class="glbl" for="${fid}">${l}</label><input type="range" id="${fid}" step="${a}" min="${b}" max="${c}" value="${CFG.ga[k]}" style="width:100%;accent-color:var(--accent)"></div>`;
      if (t === 's') return `<div class="field"><label class="glbl" for="${fid}">${l}</label><select id="${fid}">${a.map(([v, n]) => `<option value="${v}"${String(CFG.ga[k]) === String(v) ? ' selected' : ''}>${n}</option>`).join('')}</select></div>`;
      return `<div class="field"><label class="glbl" for="${fid}">${l}${tag}</label><input type="number" id="${fid}" step="${a}" min="${b}" max="${c}" value="${CFG.ga[k].toFixed(2)}"></div>`;
    }).join('');
    for (const [k, , t, , b, c] of defs) $('ga-' + k).onchange = $('ga-' + k).oninput = (e) => { if (e.type === 'input' && t !== 'r') return;
      if (t === 'r') { CFG.ga[k] = parseFloat(e.target.value); const now = performance.now(); if (e.type === 'input' && now - (renderGaFields.t || 0) < 90) { clearTimeout(renderGaFields.h); renderGaFields.h = setTimeout(gaChanged, 100); return; } renderGaFields.t = now; gaChanged(); return; }
      if (t === 'c') CFG.ga[k] = e.target.checked;
      else if (t === 's') CFG.ga[k] = typeof CFG.ga[k] === 'boolean' ? e.target.value === 'true' : e.target.value;
      else { const x = parseFloat(e.target.value); if (isFinite(x)) CFG.ga[k] = Math.max(b, Math.min(c, x)); e.target.value = CFG.ga[k].toFixed(2); }
      if (k === 'lift') { if (CFG.ga.lift !== 'aus') CFG.ga.tor = 'roll'; CFG.ga.liftDown = 0; renderGaFields(); }
      gaChanged();
    };
  }
  $('gaTor').innerHTML = Object.entries(TORE).map(([k, t]) => `<button data-t="${k}" aria-pressed="${CFG.ga.tor === k}">${t.short}</button>`).join('');
  $('gaTor').querySelectorAll('button').forEach(b => b.onclick = () => { CFG.ga.tor = b.dataset.t; if (CFG.ga.tor !== 'roll' && CFG.ga.lift !== 'aus') { CFG.ga.lift = 'aus'; CFG.ga.liftDown = 0; renderGaFields(); } $('gaTor').querySelectorAll('button').forEach(x => x.setAttribute('aria-pressed', String(x === b))); gaChanged(); });
}
function renderGa() {
  const f2 = x => fmt(x, 2), pill = (ok, t) => `<span class="pill ${ok}">${t}</span>`, C = CFG.ga, gi = giGeo();
  // Vergleich der drei Tore
  const R = Object.keys(TORE).map(gateCalc), th = R.map(r => `<th${r.typ === C.tor ? ' style="text-decoration:underline"' : ''}>${r.T.short}</th>`).join('');
  const row = (l, f) => `<tr><td>${l}</td>${R.map(r => `<td class="n">${f(r)}</td>`).join('')}</tr>`;
  $('gaTorTab').innerHTML = `<tr><th></th>${th}</tr>` +
    row(`Platz neben der Öffnung je Seite: nötig / vorhanden ${Math.round(GI.post * 100)} cm`, r => `${Math.round(r.T.side * 100)} cm ${r.behind ? pill('ok', 'hinter die Öffnung') : pill('warn', 'in die Öffnung')}`) +
    row('Lichte Durchfahrt', r => `${f2(r.clearW)} m`) +
    row(`Sturz nötig / vorhanden (ca. ${f2(R[0].sturzHave)} m)`, r => `${f2(r.T.sturz)} m ${r.sturzOk ? pill('ok', 'passt') : pill('bad', 'zu wenig')}`) +
    row('Offenes Tor belegt die Decke bis', r => `${f2(r.occ)} m ab Hofwand`) +
    row(`Lagerboden ab ${f2(C.loftZ)} m Höhe`, r => r.depth > 0.3 ? `${fmt(r.area, 1)} m²<br><span class="small muted">ab ${f2(r.x0)} m, ${f2(r.depth)} m tief</span>` : '–') +
    row('davon mit mind. 1 m Kopfhöhe', r => `${fmt(r.a1, 1)} m²`) +
    row('Höchste Stelle über dem Lagerboden', r => `${f2(r.hmax)} m`) +
    row('Kopfhöhe unter dem Firstbalken', r => r.depth > 0.3 ? `${f2(r.hFirst)} m` : '–');
  const g0 = R.find(r => r.typ === C.tor);
  $('gaTorNote').innerHTML = `${TORE[C.tor].name}. ` + (C.tor === 'sek' ? 'Blatt, Laufschienen und Deckenantrieb liegen bis ca. ' + f2(g0.occ) + ' m tief knapp unter der Torhöhe. Ein Lagerboden darunter geht erst dahinter.' :
    C.tor === 'dach' ? 'Das Blatt läuft unter den Sparren hoch. Darunter bleibt Platz für einen Lagerboden, oben ist es aber flacher. Antrieb als Wellenantrieb seitlich (Annahme), keine Deckenschiene.' :
    'Nur der Wickel über der Öffnung (Ø ca. ' + f2(rollD(C.torH)) + ' m) und die Seitenführungen. Die Decke bleibt frei für einen Lagerboden fast über die ganze Tiefe.' + (g0.sturzOk ? '' : ' Der Sturz reicht nach dieser Schätzung nicht: kleinere Lamelle laut Hersteller, etwas niedrigeres Tor oder Montage außen vor der Öffnung.')) +
    ` Neben der Öffnung stehen innen je ${Math.round(GI.post * 100)} cm Pfosten. ` + (g0.behind ? 'Das reicht für Zarge und Führungen, das Tor sitzt hinter der Öffnung und die volle Breite bleibt frei.' : 'Das reicht nicht, das Tor muss in die Öffnung.');
  // Hubboden: beide Versionen im Vergleich
  { const LL = ['eins', 'drei'].map(t => liftCalc(t, true)), lrow = (l, f) => `<tr><td>${l}</td>${LL.map(r => `<td class="n">${f(r)}</td>`).join('')}</tr>`;
    $('gaLiftTab').innerHTML = `<tr><th></th>${LL.map(r => `<th${r.typ === C.lift ? ' style="text-decoration:underline"' : ''}>${r.V.short}</th>`).join('')}</tr>` +
      lrow('Böden', r => `${r.V.n} × ${f2(r.x1 - r.x0)} × ${f2(r.w)} m`) +
      lrow('Fläche', r => `${fmt(r.area, 1)} m²`) +
      lrow('Stauraum darüber (oben)', r => `ca. ${fmt(r.vol, 1)} m³`) +
      lrow('davon mit mind. 1 m Höhe', r => `${fmt(r.a1, 1)} m²`) +
      lrow('Höhe über dem Boden: Rand / unter Firstbalken / max.', r => `${f2(r.hEdge)} / ${f2(r.hFirst)} / ${f2(r.hmax)} m`) +
      lrow('Tiefste Stellung (Unterkante)', r => r.pf.map(p => f2(p.low)).join(' / ') + ' m' + (r.pf.some(p => p.under) ? '<br><span class="small muted">über der Werkbank nur bis 1,45 m</span>' : '')) +
      lrow('Eigengewicht je Boden (geschätzt)', r => `ca. ${r.self} kg`) +
      lrow('Zuladung je Boden (Ziel)', r => `${r.V.load} kg`) +
      lrow('Seile und Kurbel', r => `${r.V.ropes} Seile je Boden; ${r.V.winch}`) +
      lrow('Luft offene Heckklappe zum Boden', r => `${f2(r.heck)} m ${r.heck >= 0.05 ? pill('ok', 'passt') : pill('bad', 'stößt an')}`) +
      lrow('Vorteil', r => r.V.pro) + lrow('Nachteil', r => r.V.con);
    const Lc = liftCalc();
    $('gaLiftNote').innerHTML = C.lift === 'aus' ? 'Kein Hubboden gewählt. Mit Version A oder B wird automatisch das Rolltor gesetzt.' :
      `${LIFT[C.lift].name}. ` + (Lc && Lc.issues.length ? pill('bad', Lc.issues.join('; ')) + ' ' : '') +
      'Hubböden über Kopf sind nur mit Bremse und Absturzsicherung zulässig: Winde mit Lastdruckbremse, in der oberen Stellung zusätzlich Sicherungsbolzen oder Ketten. Die Last geht über die Umlenkrollen in die Sparren: Zimmerer oder Statiker vorher prüfen lassen. Alternativ gibt es fertige Deckenlifte mit Elektroantrieb (dann Steckdose oben).'; }
  // Auto
  const K = gaCarCalc(), side = (nm, s) => { const r = RATE(s.gMin); return `<tr><td>${nm}<br><span class="small muted">engste Stelle: ${s.who || '–'}</span></td><td class="n">${f2(s.gMin)} m ${pill(r[1], r[0])}<br><span class="small muted">Tür vorn ${Math.round(s.front)}°, hinten ${Math.round(s.rear)}°</span></td></tr>`; };
  const heck = C.loft && isFinite(K.heckLoft) ? `${f2(K.heckLoft)} m Luft zum Lagerboden ${K.heckLoft >= 0.05 ? pill('ok', 'passt') : pill('bad', 'stößt an')}` : (isFinite(K.heckGate) ? `${f2(K.heckGate)} m Luft zum Tor ${K.heckGate >= 0.05 ? pill('ok', 'passt') : pill('bad', 'stößt an')}` : 'nichts darüber');
  if (!C.car) $('gaCarTab').innerHTML = `<tr><th>Model Y</th><th></th></tr><tr><td colspan="2">Auto ausgeblendet (zum Arbeiten oder Absenken des Hubbodens). „Auto zeigen“ blendet es wieder ein.</td></tr>`;
  else $('gaCarTab').innerHTML = `<tr><th>Model Y (${fmt(MY.L, 2)} × ${fmt(MY.B, 2)} m, mit Spiegeln ${fmt(MY.Bm, 2)} m)</th><th></th></tr>` +
    `<tr><td>Platz zwischen Auto und Tor</td><td class="n">${f2(K.front)} m</td></tr>` +
    `<tr><td>Abstand zur Rückwand${C.carRev ? ' (Heckklappe braucht ca. 0,30 m)' : ''}</td><td class="n">${f2(C.carGap)} m ${C.carRev && C.carGap < GI.heckS ? pill('warn', 'Klappe knapp') : ''}</td></tr>` +
    side('Fahrerseite (' + (C.carRev ? 'Technikwand' : 'Kammerlwand') + ')', K.driver) + side('Beifahrerseite (' + (C.carRev ? 'Kammerlwand' : 'Technikwand') + ')', K.pass) +
    `<tr><td>Heckklappe offen (${fmt(GI.heckH, 2)} m, geschätzt)</td><td class="n">${heck}</td></tr>` +
    `<tr><td>Ladekabel Wallbox bis Ladeanschluss (hinten links)</td><td class="n">ca. ${fmt(K.cable, 1)} m</td></tr>` +
    `<tr><td>Überschneidungen</td><td class="n">${K.hits.length ? pill('bad', [...new Set(K.hits)].join(', ')) : pill('ok', 'keine')}</td></tr>`;
  // Werkbank
  const B = benchCalc();
  $('gaWbInfo').innerHTML = !B ? 'Keine Werkbank gewählt.' : `Werkbank ${f2(B.B.L)} × ${f2(B.B.all.x1 - B.B.all.x0 < B.B.all.b1 - B.B.all.b0 ? B.B.all.x1 - B.B.all.x0 : B.B.all.b1 - B.B.all.b0)} m ${B.B.where}, ${f2(B.B.all.x0)}–${f2(B.B.all.x1)} m ab Hofwand, ${f2(B.B.all.b0)}–${f2(B.B.all.b1)} m ab Hausgiebel. ` +
    (B.B.d.back && CFG.ga.wb !== 'frei' ? `Die Tauchsägen-Station hinten braucht ${Math.round(B.B.d.back * 100)} cm Abstand zur Wand. ` : '') +
    (B.issues.length ? pill('bad', B.issues.join('; ')) : pill('ok', 'passt')) + (C.car && K.hits.includes('Werkbank') ? ' ' + pill('bad', 'überschneidet sich mit dem Auto') : '') +
    ` Zum Arbeiten „In die Mitte“ drücken oder die Werkbank in der Ansicht ziehen. Ausguss nach Aufmaß, Wallbox 1 m daneben.`;
  $('gaOpen').innerHTML = [
    `Gesamtlänge außen entlang der Hofwand und Wandstärke an der Toröffnung (jetzt Plan 8,33 m und ${Math.round(GI.tg * 100)} cm angenommen). Daraus folgt die Tiefe der Kammerl (jetzt ${f2(gi.bK1 - gi.bK0)} m).`,
    `Wasseranschluss und Abfluss für den Ausguss: Wand, Abstand zur Ecke, Höhe (jetzt ${f2(C.sinkX)} m ab Hofwand an der Technikwand geschätzt).`,
    'Stromzuleitung für die Wallbox: woher (Verteiler im Technikraum, Leerrohr)?',
    `Model Y: Höhe mit offener Heckklappe (angenommen ${fmt(GI.heckH, 2)} m) und die Außenmaße aus Fahrzeugschein oder Handbuch.`,
    'Türen der Kammerl: im Grundriss je 0,60 m neben der Trennwand, in der Ansicht Süd anders. Bitte bestätigen.',
  ].map(t => `<li>${t}</li>`).join('');
}
$('gaV1').onclick = () => setView('gaIn');
$('gaWbMid').onclick = () => { const g = giGeo(); Object.assign(CFG.ga, { wb: 'frei', wbRot: '0', wbX: 2.80, wbB: Math.round((g.bG0 + g.bG1) / 2 * 20) / 20, car: false, liftDown: 0 }); renderGaFields(); gaChanged(); };
$('gaWbBack').onclick = () => { Object.assign(CFG.ga, { wb: 'kammer', wbEnd: 'hinten', car: true }); renderGaFields(); gaChanged(); };
$('gaV2').onclick = () => setView('gaPlan');
$('gaV3').onclick = () => setView('gaCut');
$('views').innerHTML = VIEWS.map(v => `<button class="chip" data-v="${v.id}" aria-pressed="false">${v.name}</button>`).join('') + '<button class="chip" id="plToggle" aria-pressed="false">Pflanzen ausblenden</button>';
$('views').querySelectorAll('.chip[data-v]').forEach(b => b.addEventListener('click', () => setView(b.dataset.v)));
$('plToggle').onclick = () => { plantGrp.visible = !plantGrp.visible; $('plToggle').setAttribute('aria-pressed', String(!plantGrp.visible)); $('plToggle').textContent = plantGrp.visible ? 'Pflanzen ausblenden' : 'Pflanzen einblenden'; req(); };

// ---------- Kamerafahrt (vom Hausmodell in jedem Bild aufgerufen) ----------
const ease = (t) => t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2;
function step(now) {
  const dr = [driveStep(now), toStep(now), hzStep(now)].some(Boolean);
  if (!tween) return dr;
  if (!active()) { tween = null; return false; }
  const k = tween.dur ? Math.min(1, (now - tween.t0) / tween.dur) : 1, e = ease(k);
  camera.position.lerpVectors(tween.p0, tween.p1, e); controls.target.lerpVectors(tween.q0, tween.q1, e);
  camera.fov = tween.f0 + (tween.f1 - tween.f0) * e; camera.updateProjectionMatrix(); controls.update();
  if (k >= 1) tween = null;
  return !!tween || dr;
}

// ---------- Start ----------
if (!load()) ST.plants = VARIANTS.find(v => v.id === 'H').plants();
if (!ST.plants.some(isVP)) ST.plants = ST.plants.concat(b1Plan());
else if (ST.b1Migrate) { const bed = VP.beete.find(b => b.id === 'B1').pts; ST.plants = ST.plants.filter(p => !(B1_TREE_SP.includes(p.sp) && inPoly(p.u, p.v, bed))).concat(B1_TREES.fireglow.plants()); }
placeRoot();
renderVariantSelect();
buildTerrain(); buildWinLabels(); buildHouseNb(); buildContext(); buildSite(); buildVorplatz(); buildTonne(); buildCtxTrees(); drawGround();
rebuildPlants(); rebuildSight(); updateSun();
renderCoverage(); renderPlants(); renderSpecies(); renderInsights(); renderAssume(); renderAssumeVP(); renderStairFields(); renderStair(); renderSaunaFields(); renderSauna(); renderVP(); renderGaFields(); renderGa(); initTonne(); renderTonne(); initHz(); renderHz();
applyLabels();
if (document.fonts && document.fonts.ready) document.fonts.ready.then(() => { drawGround(); buildWinLabels(); buildHouseNb(); buildVorplatz(); buildTonne(); rebuildPlants(); applyLabels(); });

return {
  panel: panelEl,
  // Garten betreten: Übersicht anfahren (oder die zuletzt gewählte Ansicht)
  enter() { applyLabels(); setView(ST.view || 'overview'); },
  leave() { tween = null; drag = null; applyLabels(); },
  step,
  floor0: () => CFG.haus.floor0,
  // begehbare Terrasse für den Rundgang (Hauskoordinaten: x, y, z ab FFB EG)
  // Rundgang draußen: Boden, Hindernisse und Startpunkt an der Einfahrt (Blick zum Haus)
  walkGround, walkBlocked,
  walkStart() {
    if (ST.walkAt === 'sauna' && CFG.sauna.on) { // Rundgang vor der Saunatür beginnen
      ST.walkAt = ''; const F = saunaFrame(), q = F.P(F.doorX, (F.rise < 0 ? -1.0 : 0) - 0.28 * Math.max(0, F.nS - 1) - 0.7);
      return { x: q[0] + OFF_X, y: q[1], look: Math.atan2(F.d[1], F.d[0]) * 180 / Math.PI };
    }
    ST.walkAt = ''; return { x: -9.6 + OFF_X, y: 29.6, look: -95 };
  },
  terrace() { const T = CFG.terrasse; return { x0: T.uA + OFF_X, x1: T.over - T.curb + OFF_X, y0: -T.depth + T.curb, y1: 0, z: T.top - T.fill - CFG.haus.floor0 }; },
  debug: { hzGeo, hzChecks, hzDrive, HZ, tonneGeo, tonneChecks, altzaunGeo, showDrive, DRIVE, drag: () => drag, gateCalc, gaCarCalc, benchCalc, giGeo, planDrive, driveObstacles, MY, ST, CFG, VP, vpGroups, vpCoverage, renderVP, setView, loadVariant, coverage, setSeason, rebuildSite, groundH, stairPlan, stairChecks },
};
};
