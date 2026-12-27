/* Zuschnitt- und Packliste für Projekt 8 (Stuckleiste mit LED und Vorhang) als PDF.
   Alle Maße kommen aus dem Modell (index.html, Modul ST). Aufruf aus dem Repo-Ordner:
   node projekte/stuckleiste/pdf.js   → projekte/stuckleiste/Stuckleiste-Zuschnitt-und-Packliste.pdf */
const {chromium}=require('playwright');
const path=require('path');
const ROOT=path.resolve(__dirname,'..','..');
const OUT=path.join(__dirname,'Stuckleiste-Zuschnitt-und-Packliste.pdf');

(async()=>{
  const b=await chromium.launch();const pg=await b.newPage();
  await pg.goto('file://'+path.join(ROOT,'index.html'));await pg.waitForTimeout(2000);
  const d=await pg.evaluate(()=>{
    const ST=window.__tour.ST,p=ST.plan(),q=p.q;
    const segs=q.segs.map(g=>({id:g.id,name:g.name,s0:g.s0,s1:g.s1,L:g.L,tall:g.tall,b0:g.b0,c0:g.c0,l0:g.l0,l1:g.l1,r0:g.r0,r1:g.r1,rj:g.rj,bj:g.j.bj,cj:g.j.cj}));
    const clips=[];p.led.forEach(l=>{const n=ST.clipsOf(l.L);for(let i=0;i<n;i++)clips.push({seg:l.seg.id,s:l.a+5+i*(l.L-10)/(n-1)});});
    return {S:ST.S,O:ST.ORDER,BT:ST.BT,CT:ST.CT,GAP:ST.GAP,RAIL:ST.RAIL,D:q.D,led:q.led,an:q.an,e:q.e,a:q.a,segs,clips,
      boards:p.boards.map(x=>({seg:x.seg.id,a:x.a,b:x.b,miter:x.miter,joint:x.joint})),
      carriers:p.carriers.map(x=>({seg:x.seg.id,a:x.a,b:x.b,holes:ST.anchorsOf(x.a,x.b,x.seg.drillMax)})),
      leds:p.led.map(x=>({seg:x.seg.id,a:x.a,b:x.b,L:x.L})),rails:p.rails.map(x=>({seg:x.seg.id,a:x.a,b:x.b,L:x.L,rj:x.seg.rj})),
      curt:p.curt,curtH:p.curtH,holes:p.anchors.length};
  });

  const f1=v=>(Math.round(v*10)/10).toLocaleString('de-DE',{maximumFractionDigits:1});
  const mm=v=>Math.round(v*10).toLocaleString('de-DE')+' mm';
  const from={S1:'Fensterwand',S2:'Akzentwand',S3:'Pfosten'};
  const seg=id=>d.segs.find(s=>s.id===id);
  const W=d.D-d.BT-d.GAP;               // Breite Trägerplatte
  const anOff=d.an-d.GAP, clipOff=d.led+1-d.GAP, railOff=d.S.railAx-d.GAP;

  /* Teile Holz mit Beschriftung */
  const wood=[];
  ['S1','S2','S3'].forEach(id=>{
    const bs=d.boards.filter(x=>x.seg===id),cs=d.carriers.filter(x=>x.seg===id),g=seg(id);
    bs.forEach((x,i)=>{const cuts=[];
      cuts.push(x.miter?'Anfang: Gehrung 45°, hinten lang, vorne kurz':x.joint[0]?'Anfang: Stoß 45°, hinten kurz, vorne lang':'Anfang: gerade 90°');
      cuts.push(x.joint[1]?'Ende: Stoß 45°, hinten lang, vorne kurz':'Ende: gerade 90°');
      if(g.tall&&x.b>g.tall)cuts.push(`<b>über dem Schrank: ab ${f1(g.tall-1-x.a)} cm bis Ende ggf. niedriger sägen (Maß ④)</b>`);
      wood.push({lab:`${id}-B${i+1}`,kind:'Stuckbrett',L:x.b-x.a,ex:x.joint[0]?d.BT:0,from:x.a-g.s0,to:x.b-g.s0,cuts,seg:id});});
    cs.forEach((x,i)=>{
      const holes=x.holes.map(h=>h-x.a);
      const cl=d.clips.filter(c=>c.seg===id&&c.s>=x.a-0.01&&c.s<=x.b+0.01).map(c=>c.s-x.a);
      wood.push({lab:`${id}-T${i+1}`,kind:'Trägerplatte',L:x.b-x.a,from:x.a-g.s0,to:x.b-g.s0,holes,clips:cl,seg:id,cuts:['beide Enden gerade 90°']});});
  });
  wood.push({lab:'S1-E',kind:'Abschlussstück',L:d.S.boardH,from:0,to:0,cuts:['gerade, '+f1(W)+' cm breit (= Brettbreite)'],seg:'S1'});

  /* L-Teile: je Trägerplatte eines. Ein Brett über dem Plattenstoß gehört zur späteren Platte. */
  const pairs=wood.filter(w=>w.kind==='Trägerplatte').map(t=>({t,bs:[]}));
  wood.filter(w=>w.kind==='Stuckbrett').forEach(b=>{const c=pairs.filter(p=>p.t.seg===b.seg&&Math.min(b.to,p.t.to)-Math.max(b.from,p.t.from)>5);c[c.length-1].bs.push(b);});
  pairs.forEach((p,i)=>{p.id='W'+(i+1);p.from=Math.min(p.t.from,p.bs[0].from);p.to=Math.max(p.t.to,p.bs[p.bs.length-1].to);p.len=p.to-p.from;p.txt=`${p.t.lab} + ${p.bs.map(b=>b.lab).join(' + ')}`;});
  const PS=id=>pairs.filter(p=>p.t.seg===id).map(p=>p.id), LL=id=>PS(id).join(' und ');
  const longest=Math.max(...pairs.map(p=>p.len));
  /* Zuschnitt: Stuckbretter und Abschlussstück aus 3-m-, Trägerplatten aus 5-m-Brettern; Säge 3 mm, 1 cm Verschnitt am Anfang */
  const KERF=0.3,TRIM=1;
  const pack=(list,stock,pre)=>{const raw=[];[...list].sort((x,y)=>(y.L+(y.ex||0))-(x.L+(x.ex||0))).forEach(w=>{const n=w.L+(w.ex||0)+KERF;let r=raw.find(r=>r.free>=n);
    if(!r){r={free:stock-TRIM,parts:[],stock};raw.push(r);}r.free-=n;r.parts.push(w);});
    raw.forEach((r,i)=>{r.id=pre+(i+1);r.parts.forEach(p=>p.raw=r.id);});return raw;};
  const rawB=pack(wood.filter(w=>w.kind!=='Trägerplatte'),d.S.maxLen,'R'), rawT=pack(wood.filter(w=>w.kind==='Trägerplatte'),d.S.maxLenT,'P');

  /* LED-Profil aus 2-m-Stangen */
  const ledParts=[];
  d.leds.forEach(l=>{let L=l.L,k=1;while(L>d.O.profLen+0.01){ledParts.push({lab:`${l.seg}-L${k++}`,L:d.O.profLen,full:true});L-=d.O.profLen;}ledParts.push({lab:`${l.seg}-L${k}`,L,full:false});});
  const bars=[];ledParts.filter(x=>x.full).forEach(x=>bars.push({parts:[x],free:0}));
  ledParts.filter(x=>!x.full).sort((x,y)=>y.L-x.L).forEach(x=>{let r=bars.find(r=>!r.parts[0].full&&r.free>=x.L+KERF);if(!r){r={parts:[],free:d.O.profLen};bars.push(r);}r.free-=x.L+KERF;r.parts.push(x);});
  bars.forEach((r,i)=>r.id='A'+(i+1));
  /* LED-Streifen */
  const strips=[];d.leds.forEach(l=>{let L=l.L-1,k=1;while(L>d.O.rollLen){strips.push({lab:`${l.seg}-LED${k++}`,L:d.O.rollLen});L-=d.O.rollLen;}strips.push({lab:`${l.seg}-LED${k}`,L});});
  const rolls=[];[...strips].sort((x,y)=>y.L-x.L).forEach(s=>{let r=rolls.find(r=>r.free>=s.L);if(!r){r={free:d.O.rollLen,parts:[]};rolls.push(r);}r.free-=s.L;r.parts.push(s);});

  /* Schrauben */
  const boardLen=wood.filter(w=>w.kind==='Stuckbrett').reduce((s,w)=>s+w.L,0);
  const nLeim=Math.ceil(boardLen/30)+wood.filter(w=>w.kind==='Stuckbrett').length*2;
  const nRail=d.rails.reduce((s,r)=>s+Math.ceil(r.L/(2*d.RAIL.step))+1+2*r.rj.length,0);
  const nClip=d.clips.length;

  /* ---------- HTML ---------- */
  const bar=(L,items,scale)=>{ // items: [{x0,x1,lab,cls}]
    const w=680;let s=`<svg viewBox="0 0 ${w+40} 46" class="bar"><rect x="0" y="8" width="${w}" height="26" fill="#f4f1ea" stroke="#999" stroke-width="0.6"/>`;
    items.forEach(it=>{const x0=it.x0/scale*w,x1=it.x1/scale*w;s+=`<rect x="${x0}" y="8" width="${Math.max(1,x1-x0)}" height="26" fill="${it.fill||'#e2cfa6'}" stroke="#333" stroke-width="0.8"/>`+
      `<text x="${(x0+x1)/2}" y="25" font-size="10" text-anchor="middle" font-weight="700">${it.lab}</text>`+
      `<text x="${(x0+x1)/2}" y="44" font-size="8.5" text-anchor="middle">${it.sub||''}</text>`;});
    return s+'</svg>';};
  const ticks=(L,marks)=>{const w=680;let s=`<svg viewBox="0 -4 ${w+40} 40" class="bar"><rect x="0" y="6" width="${w}" height="16" fill="#e2cfa6" stroke="#333" stroke-width="0.8"/>`+
    `<text x="2" y="34" font-size="8">◄ Anfang</text>`;
    marks.forEach(m=>{const x=m.v/L*w;s+=`<line x1="${x}" y1="${m.top?2:6}" x2="${x}" y2="22" stroke="${m.c}" stroke-width="${m.wd||1.6}"/>`+(m.t?`<text x="${x}" y="${m.top?0:32}" font-size="7.5" text-anchor="middle" fill="${m.c}">${m.t}</text>`:'');});
    return s+'</svg>';};

  const rawHTML=raw=>raw.map(r=>{const STOCK=r.stock;let x=TRIM;const it=r.parts.map(p=>{const o={x0:x,x1:x+p.L+(p.ex||0),lab:p.lab,sub:f1(p.L),fill:p.kind==='Stuckbrett'?'#fbfaf6':p.kind==='Trägerplatte'?'#e2cfa6':'#d8e2c8'};x+=p.L+(p.ex||0)+KERF;return o;});
    return `<div class="rb"><b>${r.id}</b> (${STOCK/100} m) – Rest ${f1(r.free)} cm ${bar(STOCK,it,STOCK)}</div>`;}).join('');

  const partRows=wood.map(w=>`<tr><td class="lab">☐ ${w.lab}</td><td>${w.kind}<br><small>${w.raw}${w.kind!=='Abschlussstück'?` · liegt ${f1(w.from)}–${f1(w.to)} cm ab ${from[w.seg]}`:''}</small></td>`+
    `<td class="n"><b>${f1(w.L)} cm</b><br><small>${mm(w.L)}</small></td><td><small>${w.cuts.join('<br>')}</small></td></tr>`).join('');

  const carHTML=wood.filter(w=>w.kind==='Trägerplatte').map(w=>{
    const marks=[...w.holes.map(v=>({v,c:'#c0392b',t:f1(v),top:true,wd:2.2})),...w.clips.map(v=>({v,c:'#2e6da4',t:f1(v)}))];
    return `<div class="car"><div class="ch"><b>${w.lab}</b> · ${f1(w.L)} × ${f1(W)} cm · Anfang = Seite ${from[w.seg]}</div>${ticks(w.L,marks)}
      <div class="cl"><span class="r">● Bohrung Ø 7 mm, unten versenken:</span> ${w.holes.map(f1).join(' · ')} cm &nbsp; <i>(${f1(anOff)} cm ab Wandkante)</i><br>
      <span class="bl">● LED-Klammer:</span> ${w.clips.length?w.clips.map(f1).join(' · ')+' cm':'keine'} &nbsp; <i>(Mitte ${f1(clipOff)} cm ab Wandkante)</i></div></div>`;}).join('');

  const barHTML=bars.map(r=>{let x=0;const it=r.parts.map(p=>{const o={x0:x,x1:x+p.L,lab:p.lab,sub:f1(p.L),fill:'#dfe3e8'};x+=p.L+KERF;return o;});
    return `<div class="rb"><b>${r.id}</b> (2 m)${r.parts[0].full?' – ganz lassen':` – Rest ${f1(r.free)} cm`} ${bar(d.O.profLen,it,d.O.profLen)}</div>`;}).join('');
  const rollHTML=rolls.map((r,i)=>`<li>Rolle ${i+1}: ${r.parts.map(p=>`<b>${p.lab}</b> ${f1(p.L)} cm`).join(' + ')} (Rest ${f1(r.free)} cm)</li>`).join('');
  const curtRows=d.curt.map(c=>`<tr><td class="lab">☐ ${c.id}</td><td>${c.name}</td><td class="n">${f1(c.w)} cm</td><td class="n">${f1(2*c.w)} cm</td><td class="n">${c.n}</td><td class="n">${f1(c.stack)} cm</td></tr>`).join('');
  const S2=seg('S2'),S3=seg('S3'),S1=seg('S1'),TALL=S3.tall-S3.s0,POST=859.9-S2.L-S3.L;

  const chk=a=>a.map(x=>`<li>☐ ${x}</li>`).join('');
  const html=`<!DOCTYPE html><html lang="de"><head><meta charset="utf-8"><title>Stuckleiste – Zuschnitt und Packliste</title><style>
  @page{size:A4;margin:12mm 12mm 14mm}
  body{font:10pt/1.35 Inter,Arial,sans-serif;color:#1d1d1b;margin:0}
  h1{font-size:19pt;margin:0 0 2px}h2{font-size:13pt;margin:14px 0 6px;border-bottom:2px solid #1d1d1b;padding-bottom:2px}
  h3{font-size:10.5pt;margin:10px 0 4px}.sub{color:#555;margin-bottom:8px}
  table{border-collapse:collapse;width:100%;font-size:9pt}td,th{border-bottom:1px solid #ccc;padding:3px 4px;vertical-align:top;text-align:left}
  th{background:#eee}.n{text-align:right;white-space:nowrap}.lab{font-weight:800;white-space:nowrap;font-size:10pt}small{color:#444}
  .page{page-break-after:always}.bar{width:100%;height:auto;display:block}.rb{margin:2px 0 6px}
  .car{border:1px solid #bbb;border-radius:4px;padding:4px 6px;margin:0 0 6px;page-break-inside:avoid}.ch{font-size:9.5pt}
  .cl{font-size:8.5pt}.r{color:#c0392b;font-weight:700}.bl{color:#2e6da4;font-weight:700}
  ul{margin:4px 0;padding-left:16px}li{margin:1px 0}.cols{display:grid;grid-template-columns:1fr 1fr;gap:12px}
  .box{border:2px solid #1d1d1b;padding:6px 8px;border-radius:4px;margin:6px 0}.warn{border-color:#c0392b}
  ol li{margin:3px 0}
  </style></head><body>

  <div class="page">
  <h1>Stuckleiste mit LED und Vorhang</h1>
  <div class="sub">Wohnraum EG · Zuschnitt (Garage) und Packliste (Haus) · alle Maße aus dem 3D-Modell, Projekt 8 · Stand ${new Date().toLocaleDateString('de-DE')}</div>

  <div class="cols"><div class="box"><b>Gemessen, eingerechnet</b>
  <table><tr><td>① Akzentwand: Fensterwand bis Wandende am Flur</td><td class="n">${f1(S1.L)} cm</td></tr>
  <tr><td>② Akzentwand bis Pfosten (roh)</td><td class="n">${f1(S2.L)} cm</td></tr>
  <tr><td>③ Pfosten (roh) bis Außenwand Küche</td><td class="n">${f1(S3.L)} cm</td></tr>
  <tr><td>Pfosten = 859,9 − ② − ③</td><td class="n">${f1(POST)} cm</td></tr></table></div>
  <div class="box warn"><b>Vor der Garage prüfen</b><ul>
  <li>☐ <b>④ Lücke Oberkante Hochschrank bis Decke:</b> ______ cm. Unter 15,5 cm: Brett dort auf „Lücke − 0,5 cm“ sägen (siehe ${pairs[pairs.length-1].bs.slice(-1)[0].lab}).</li>
  <li>☐ <b>5-m-Bretter:</b> ${f1(W)} cm breit, ${f1(d.CT)} cm stark? Sonst nicht sägen, Maß an Claude schicken.</li>
  <li>☐ <b>Pfosten:</b> An der Decke läuft ein Balken in den Raum (oder kommt noch)? Die Leiste endet deshalb dort und beginnt dahinter neu.</li>
  <li>☐ <b>Weg ins Haus:</b> Längstes Teil ${f1(longest)} cm.</li></ul></div></div>

  <h2>So ist es gebaut</h2>
  <div class="cols"><div>
  <svg viewBox="-3 -6.5 ${d.D+8} ${d.S.boardH+13}" style="width:100%">
   <rect x="-3" y="-6.5" width="${d.D+8}" height="6.5" fill="#d8d2c6"/><text x="-2.6" y="-2.6" font-size="1.4">Betondecke</text>
   <rect x="-3" y="0" width="3" height="${d.S.boardH+6.5}" fill="#e9e5dc"/><text x="-1.5" y="${d.S.boardH/2}" font-size="1.2" text-anchor="middle" transform="rotate(-90 -1.5 ${d.S.boardH/2})">Wand</text>
   <rect x="${d.GAP}" y="0" width="${W}" height="${d.CT}" fill="#e2cfa6" stroke="#222" stroke-width="0.08"/>
   <rect x="${d.D-d.BT}" y="0" width="${d.BT}" height="${d.S.boardH}" fill="#fbfaf6" stroke="#222" stroke-width="0.08"/>
   <rect x="${d.S.railAx-0.7}" y="${d.CT}" width="1.4" height="0.9" fill="#c9ccd0" stroke="#222" stroke-width="0.06"/>
   <rect x="${d.led}" y="${d.CT}" width="2" height="0.8" fill="#c9ccd0" stroke="#222" stroke-width="0.06"/>
   <line x1="${d.an}" y1="${d.CT}" x2="${d.an}" y2="-4.5" stroke="#c0392b" stroke-width="0.25" stroke-dasharray="0.6 0.3"/>
   <path d="M${d.S.railAx} ${d.CT+1.4} ${Array.from({length:22},(_,i)=>`L${(d.S.railAx+0.55*Math.sin(i*1.3)).toFixed(2)} ${(d.CT+1.6+i*0.6).toFixed(2)}`).join(' ')}" fill="none" stroke="#6b7440" stroke-width="0.35"/>
   <g font-size="1.05"><text x="${d.S.railAx}" y="${d.S.boardH+3.8}" text-anchor="middle">Vorhang ${f1(d.S.railAx)}</text>
   <text x="${d.led+1}" y="${d.CT+2.3}" text-anchor="middle">LED ${f1(d.led)}–${f1(d.led+2)}</text>
   <text x="${d.an+0.4}" y="-4.8">Betonschraube ${f1(d.an)}</text>
   <text x="${d.D+0.5}" y="${d.S.boardH/2}">Brett ${f1(d.S.boardH)}</text>
   <text x="${(d.GAP+d.D-d.BT)/2}" y="${-0.5}" text-anchor="middle" font-size="0.9">Trägerplatte ${f1(W)}</text>
   <text x="${d.D}" y="${d.S.boardH+5.8}" text-anchor="end">Tiefe ${f1(d.D)} cm ab Wand</text></g></svg>
  <small>Schnitt, Maße in cm ab Wandoberfläche. Trägerplatte ${f1(W)} × ${f1(d.CT)} cm, 1 cm Luft zur Wand.</small>
  </div><div>
  <h3>Drei Abschnitte</h3><ul>
  <li><b>S1</b> Akzentwand, ${f1(S1.L)} cm, Anfang an der Fensterwand, Ende am Flur (dort Abschlussstück S1-E, nur geschraubt: Einspeisung kommt später).</li>
  <li><b>S2</b> Fensterwand von der Akzentwand bis zum rohen Pfosten, ${f1(S2.L)} cm.</li>
  <li><b>S3</b> Fensterwand vom Pfosten bis zur Außenwand, ${f1(S3.L)} cm. Front Hochschrank bei ${f1(TALL)} cm; darüber nur Brett und Platte, ohne LED, Schiene und Schrauben.</li><li>An Pfosten und Außenwand sind je 3 mm Luft eingerechnet (Acryl). Die Pfostenverkleidung kommt später und wird an die Leiste angepasst.</li></ul>
  <h3>Beschriftung (mit Bleistift auf die Rückseite)</h3><ul>
  <li><b>B</b> = Stuckbrett, <b>T</b> = Trägerplatte, <b>E</b> = Abschlussstück, <b>L</b> = LED-Profil, <b>R</b> = Vorhangschiene, <b>V</b> = Vorhang, <b>W</b> = fertig verleimter Winkel (B + T).</li>
  <li>Nummer zählt ab dem <b>Anfang</b> des Abschnitts: S1 ab Fensterwand, S2 ab Akzentwand, S3 ab Pfosten.</li>
  <li>Label immer an das <b>Anfangs-Ende</b> schreiben, dazu ein Pfeil ◄. Auf jede Trägerplatte zusätzlich „DECKE“ auf die Oberseite.</li></ul>
  <h3>Kennzahlen</h3><ul>
  <li>${d.holes} Löcher in der Betondecke (direkt montiert wären es rund dreimal so viele)</li>
  <li>${rawB.length} Bretter à 3 m · ${rawT.length} Bretter à 5 m · ${bars.length} LED-Profile à 2 m · ${rolls.length} LED-Rollen</li>
  <li>Vorhang olivgrün, 6 Teile, je Öffnung zwei, die sich in der Mitte treffen</li></ul>
  </div></div>
  <p><small>Annahmen, bitte prüfen: Stuckbretter weiß lackiert; 5-m-Bretter ${f1(W)} × ${f1(d.CT)} cm; Balken an der Decke am Pfosten; Hochschrank 59 cm tief; LED endet vor dem Hochschrank; Schenkel Eckverbinder ${f1(d.a)} cm; Stofffaktor 2.</small></p>
  </div>

  <div class="page">
  <h2>Garage 1 · Zuschnitt</h2>
  <small>Weiß = Stuckbrett, beige = Trägerplatte, grün = Abschlussstück. Am Rohbrett-Anfang 1 cm abschneiden (Enden selten winklig). Sägeschnitt 3 mm eingerechnet. Erst alle langen Teile, dann die kurzen.</small>
  <h3>Stuckbretter: ${rawB.length} Bretter à 3 m (15 × ${f1(d.BT)} cm)</h3>${rawHTML(rawB)}
  <h3>Trägerplatten: ${rawT.length} Bretter à 5 m (${f1(W)} × ${f1(d.CT)} cm)</h3>${rawHTML(rawT)}
  </div><div class="page">
  <h2>Teileliste Holz</h2>
  <table><tr><th>Label</th><th>Teil</th><th class="n">Länge</th><th>Schnitte</th></tr>${partRows}</table>
  <p><small><b>Gehrung und schräger Stoß:</b> Brett flach auf der Säge, Schnitt quer 90°, Sägeblatt 45° geneigt. <b>Alle Längen der Stuckbretter gelten auf der Rückseite (Wandseite), auch bei schrägen Enden.</b> „Hinten lang“ heißt: Die Spitze liegt auf der Rückseite, vorne ist das Brett 1,5 cm kürzer. „Hinten kurz“ ist umgekehrt: Vorne steht die Spitze 1,5 cm über, das ist im Zuschnittplan eingerechnet. So überlappt jeder Stoß genau 1,5 cm. An einem Reststück probieren.</small></p>
  </div>

  <div class="page">
  <h2>Garage 2 · Trägerplatten anreißen, bohren, Klammern setzen</h2>
  <small>Maße ab dem Anfangs-Ende der Platte. Platte so hinlegen, dass die <b>Unterseite</b> (zum Raum) oben liegt und die <b>Wandkante</b> zu dir zeigt.
  Rot = Durchgangsloch für die Betonschraube: Ø 7 mm bohren, auf der Unterseite versenken (Kopf bündig). Blau = Montageklammer Typ U mit Schraube 3 × 12 mm.
  Dazu auf S2- und S3-Platten eine Bleistiftlinie ${f1(railOff)} cm ab Wandkante: Achse der Vorhangschiene.</small>
  ${carHTML}
  <h2>Garage 2b · Winkel verleimen (W1–W${pairs.length})</h2>
  <table><tr><th>Teil</th><th>Besteht aus</th><th class="n">Länge gesamt</th><th>Brett zur Platte (Rückseite Brett)</th></tr>${pairs.map(p=>{const o=p.bs[0].from-p.t.from,e=p.bs[p.bs.length-1].to-p.t.to;const w=v=>Math.abs(v)<0.05?'bündig':v>0?'steht '+f1(v)+' cm über':f1(-v)+' cm kürzer';
    return `<tr><td class="lab">☐ ${p.id}</td><td>${p.txt}</td><td class="n">${f1(p.len)} cm</td><td>Anfang ${w(-o)}, Ende ${w(e)}</td></tr>`;}).join('')}</table><ol>
  <li>Platte flach, Oberseite „DECKE“ nach unten auf den Tisch. Stuckbrett hochkant vor die Vorderkante (nicht Wandkante), Oberkanten bündig.</li>
  <li>Holzleim D3 auf die Plattenkante. Brett von vorn alle 30 cm mit 3,5 × 30 mm Senkkopf verschrauben (2,5 mm vorbohren, versenken).</li>
  <li>Schräge Brettstöße innerhalb eines Teils gleich hier verleimen. Nur wo ein Brett über seine Platte hinaussteht, kein Leim: Dieses Stück wird im Haus an die Nachbarplatte geschraubt.</li>
  <li>Schraubenköpfe spachteln, schleifen (120), ausbessern. Trocknen lassen, dann laden.</li></ol>
  <h3>Stöße im Überblick (Maße ab Anfang des Abschnitts)</h3><ul>
  ${d.segs.map(g=>`<li><b>${g.id}</b>: ${g.bj.length?'Brettstoß '+g.bj.map(v=>f1(v-g.s0)).join(', ')+' cm':'Brett am Stück'} · ${g.cj.length?'Plattenstoß '+g.cj.map(v=>f1(v-g.s0)).join(', ')+' cm':'Platte am Stück'}${g.rj.length?' · Schienenverbinder '+g.rj.map(v=>f1(v-g.s0)).join(', ')+' cm':''}</li>`).join('')}</ul>
  </div>

  <div class="page">
  <h2>Garage 3 · Alu und LED</h2>
  <h3>LED-Profil (6 × 2 m, Metallsäge oder Kappsäge mit Alu-Blatt, entgraten)</h3>
  ${barHTML}
  <small>S1-L und S2-L enden an der Ecke im Eckverbinder (Schenkel geschätzt ${f1(d.a)} cm, vor dem Schneiden am Teil messen und ggf. anpassen). Stöße mit Längsverbinder Typ X.</small>
  <h3>LED-Streifen (3 × 5 m) – nur an den Schnittmarken schneiden, auf die nächste Marke abrunden (nie länger als das Profil)</h3><ul>${rollHTML}</ul>
  <small>Ecke S1/S2 und Stoß in S3 mit Verbinder Slim. Einspeisung kommt später: Enden am Flur frei lassen.</small>
  <h3>Vorhangschiene PRIMAX (geliefert)</h3><ul>
  <li><b>S2-R</b> 240 cm am Stück: Platz ${f1(S2.L)} cm. Mit Endkappen probehalten; ist es zu eng, mit der Metallsäge kürzen.</li>
  <li><b>S3-R1 … R3</b> 3 × 180 cm mit 2 Verbindern = 540 cm: Platz ${f1(TALL)} cm bis zur Schrankfront, 1 cm Abstand zum Pfosten.</li>
  <li>Schrauben: Senkkopf 3,5 × 16 mm in jedes 2. Loch, dazu das letzte Loch an jedem Ende und die Löcher links und rechts jedes Verbinders. Vorher testen: Der Kopf darf die Gleiter nicht bremsen.</li></ul>
  </div><div class="page">
  <h2>Vorhang (olivgrün)</h2>
  <table><tr><th>Teil</th><th>Lage</th><th class="n">Breite zu</th><th class="n">Stoff (Faktor 2)</th><th class="n">Gleiter</th><th class="n">offen ca.</th></tr>${curtRows}</table>
  <p><small>Fertighöhe aller Teile ca. <b>${f1(d.curtH)} cm</b> (Gleiter bis 1,5 cm über Boden; nach Montage der Schiene nachmessen, bevor genäht oder gekürzt wird). Gleiter je Teil auf die Schiene schieben, bevor die Endkappen drauf kommen: S2-R zuerst V1 dann V2, S3-R von V3 bis V6. Insgesamt ${d.O.gliders} Gleiter.</small></p>
  </div>

  <div class="page">
  <h2>Packliste: einmal aus der Garage ins Haus</h2>
  <div class="cols"><div>
  <h3>Teile (alle beschriftet)</h3><ul>
  ${chk([`${pairs.length} verleimte Winkel: ${pairs.map(p=>p.id+' ('+p.txt+')').join(', ')}`,'S1-E Abschlussstück',
   `${bars.length} LED-Profile zugeschnitten (S1-L…, S2-L…, S3-L…)`,'1 Eckverbinder 90°, Längsverbinder Typ X','LED-Streifen zugeschnitten, beschriftet','3 Verbinder Slim',
   'PRIMAX S2-R (240) und S3-R1…R3 (3 × 180) mit 2 Verbindern und Endkappen',`${d.O.gliders} Schleuderwagen mit Faltengleiter (20 Packungen)`,'6 Vorhangteile V1…V6, olivgrün'])}</ul>
  <h3>Schrauben und Kleinteile</h3><ul>
  ${chk([`${Math.ceil(d.holes*1.2)} Betonschrauben Ø 6 mm, Senkkopf, ca. 60 mm lang (${d.holes} nötig + Reserve)`,
   `${Math.ceil(nRail*1.2)} Senkkopf 3,5 × 16 mm für die Schiene (${nRail} nötig)`,`10 Senkkopf 3,5 × 30 mm für den Überstand am Stoß und S1-E`,
   `${nClip+4} Schrauben 3 × 12 mm (Reserve LED-Klammern, ${nClip} schon in der Garage gesetzt)`,'Montagekleber (1 Kartusche), für das Stück über dem Hochschrank','Acryl weiß (1 Kartusche), Spachtel/Holzkitt weiß, Lack zum Ausbessern',
   'Abdeckfolie, Malerkrepp, Müllbeutel'])}</ul>
  </div><div>
  <h3>Werkzeug</h3><ul>
  ${chk(['Bohrhammer SDS-plus, Akku geladen + Ersatzakku','Betonbohrer passend zur Schraube (meist Ø 5 oder 6 mm, siehe Packung), lang (≥ 160 mm), 2 Stück','Tiefenanschlag auf 50 mm',
   'Ortungsgerät (Leitungen, Bewehrung)','Akkuschrauber + Bitverlängerung 150 mm, Bits für Betonschraube, PZ2, TX15/TX20','Staubsauger mit Fugendüse (Bohrloch aussaugen)',
   '2 Leitern oder Leiter + Gerüst','2 Montage-Deckenstützen (halten das L an der Decke) und zweite Person (Teile bis '+f1(longest)+' cm)','Kreuzlinienlaser oder Schlagschnur, Wasserwaage',
   'Holzbohrer Ø 7 mm + Senker (Ersatzloch)','Zollstock, Maßband, Bleistift','Metallsäge + Feile (Schiene kürzen), Schere (LED), Cuttermesser','Kartuschenpistole, Spachtel, Schleifklotz 120',
   'Schutzbrille, Gehörschutz, Staubmaske'])}</ul>
  </div></div>
  <h2>Montage im Haus (Reihenfolge)</h2><ol>
  <li>Möbel unter der Wand abrücken, Boden abdecken. An der Decke die <b>Vorderkante der Trägerplatte</b> anzeichnen: ${f1(d.D-d.BT)} cm ab Wand (Laser oder Schnur), an beiden Wänden.</li>
  <li>Mit dem Ortungsgerät entlang der Schraubenlinie (${f1(d.an)} cm ab Wand) prüfen. Liegt ein Treffer unter einem Loch: dieses Loch auslassen und 3 cm daneben ein neues Ø 7 mm durch die Platte bohren.</li>
  <li><b>${LL('S2')} (S2) zuerst</b>, die Ecke ist die Referenz: hochheben, an die Linie und in die Ecke schieben, mit Stützen halten. Erstes Loch durch die Platte bohren (50 mm tief), aussaugen, Betonschraube rein. Ausrichten, alle weiteren Löcher.</li>
  <li><b>${LL('S1')} (S1):</b> Gehrung an S2 anlegen, Platte stumpf an die S2-Platte, verschrauben. S1-E am Flurende nur schrauben.</li>
  <li><b>${PS('S3')[0]} (S3, am Pfosten)</b>, dann <b>${PS('S3').slice(1).join(', ')}</b>: Montagekleber auf die letzten ${f1(S3.L-TALL)} cm der Plattenoberseite. Teil auf Deckenhöhe <b>von vorn waagrecht</b> über den Hochschrank schieben. Das überstehende Brett greift vor ${PS('S3')[0]}, dort mit 3 × 3,5 × 30 mm anschrauben. Über dem Schrank wird nicht gebohrt.</li>
  <li>Fuge Decke/Brett mit Acryl, Schraubenköpfe spachteln, ausbessern.</li>
  <li>Schienen: Gleiter in der richtigen Zahl aufschieben (Tabelle Vorhang), Endkappen, an die Bleistiftlinie schrauben. S3 mit den zwei Verbindern.</li>
  <li>LED-Profile in die Klammern klicken, mit Typ X und Eckverbinder verbinden. Streifen einkleben, Ecke und Stoß mit Verbinder Slim. Enden am Flur frei lassen.</li>
  <li>Vorhänge V1–V6 einhängen. Fertig – Einspeisung folgt.</li></ol>
  </div>
  </body></html>`;
  await pg.setContent(html,{waitUntil:'load'});
  await pg.pdf({path:OUT,format:'A4',printBackground:true,margin:{top:'12mm',bottom:'14mm',left:'12mm',right:'12mm'},
    displayHeaderFooter:true,headerTemplate:'<span></span>',footerTemplate:'<div style="font-size:8px;width:100%;text-align:center;color:#666">Stuckleiste · Seite <span class="pageNumber"></span>/<span class="totalPages"></span></div>'});
  console.log('PDF:',OUT,'3-m-Bretter',rawB.length,'5-m-Bretter',rawT.length,'Profile',bars.length,'Rollen',rolls.length);
  await b.close();
})();
