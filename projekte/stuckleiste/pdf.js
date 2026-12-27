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
    return {S:ST.S,O:ST.ORDER,CT:ST.CT,GAP:ST.GAP,RAIL:ST.RAIL,D:q.D,pe:q.pe,carW:q.carW,led:q.led,an:q.an,a:q.a,sec:ST.section(q),wire:ST.wiring(p),psu:ST.psuPlan(p),el:p.el,
      segs:q.segs.map(g=>({id:g.id,s0:g.s0,L:g.L,tall:g.tall,rj:g.rj,cj:g.cj})),lines:q.lines.map(g=>({id:g.id,s0:g.s0,s1:g.s1,tall:g.tall,bj:g.bj})),
      boards:p.boards.map(x=>({seg:x.seg.id,a:x.a,b:x.b,miter:x.miter,holes:x.holes.map(h=>h-x.a)})),clips:p.clips.map(c=>({seg:c.seg.id,s:c.s})),
      carriers:p.carriers.map(x=>({seg:x.seg.id,a:x.a,b:x.b,holes:ST.anchorsOf(x.a,x.b,x.seg.drillMax)})),
      leds:p.led.map(x=>({seg:x.seg.id,L:x.L})),rails:p.rails.map(x=>({L:x.L,rj:x.seg.rj})),curt:p.curt,curtH:p.curtH,holes:p.anchors.length,foot:p.foot.length};
  });

  const f1=v=>(Math.round(v*10)/10).toLocaleString('de-DE',{maximumFractionDigits:1});
  const mm=v=>Math.round(v*10).toLocaleString('de-DE')+' mm';
  const seg=id=>d.segs.find(s=>s.id===id),line=id=>d.lines.find(s=>s.id===id);
  const S1=seg('S1'),S2=seg('S2'),S3=seg('S3'),F=line('F'),FT=d.S.foot,TALL=S3.tall-S3.s0,WALL=F.s1-F.s0,POST=WALL-S2.L-S3.L;
  const NOTCH=0.8,overLen=d.boards[d.boards.length-1].b-(F.tall-0.5);

  /* Stuckleisten. Links/rechts: Einbaulage, vom Raum auf die glatte Vorderseite gesehen */
  const stuck=[];
  d.lines.forEach(g=>{const bs=d.boards.filter(x=>x.seg===g.id),s1=g.id==='S1';
    bs.forEach((x,i)=>{const L=x.b-x.a,last=i===bs.length-1;
      const st=x.miter?'<b>Gehrung innen</b> (vorne kurz, Fuß lang)':'gerade 90°', en='gerade 90°';
      const o={lab:`${g.id}-B${i+1}`,L,front:x.miter?L-FT:L,left:s1?st:en,right:s1?en:st,where:`${f1(x.a-g.s0)}–${f1(x.b-g.s0)} cm ab ${s1?'Fensterwand':'Akzentwand'}`,ex:`Löcher im Fuß: ${x.holes.map(f1).join(' · ')} cm ab ${s1?'Ende Fensterwand (links)':'Ende Akzentwand (rechts)'}`};
      if(!s1&&last)o.ex+=`<br>Über dem Hochschrank: am linken Ende auf ${f1(overLen)} cm Länge die Unterkante 8 mm kürzen.`;
      stuck.push(o);});});
  /* Trägerplatten */
  const plates=[];
  ['S1','S2','S3'].forEach(id=>{const cs=d.carriers.filter(x=>x.seg===id);cs.forEach((x,i)=>plates.push({lab:`${id}-T${i+1}`,seg:id,L:x.b-x.a,holes:x.holes.map(h=>h-x.a),
    clips:d.clips.filter(c=>c.seg===id&&c.s>=x.a&&c.s<x.b).map(c=>c.s-x.a)}));});
  const from={S1:'Fensterwand',S2:'Akzentwand',S3:'Pfosten'};

  /* Zuschnitt: Säge 3 mm, 1 cm Verschnitt am Anfang */
  const KERF=0.3,TRIM=1;
  const pack=(list,stock,pre)=>{const raw=[];[...list].sort((x,y)=>y.L-x.L).forEach(w=>{let r=raw.filter(r=>r.free>=w.L+KERF).sort((x,y)=>y.free-x.free)[0];   // Stange mit dem größten Rest
    if(!r){r={free:stock-TRIM,parts:[],stock};raw.push(r);}r.free-=w.L+KERF;r.parts.push(w);});
    raw.forEach((r,i)=>{r.id=pre+(i+1);r.parts.forEach(p=>p.raw=r.id);});return raw;};
  const rawB=pack(stuck,d.S.maxLen,'R'),rawT=pack(plates,d.S.maxLenT,'P');
  /* LED-Profil aus 2-m-Stangen */
  const ledParts=[];d.leds.forEach(l=>{let L=l.L,k=1;while(L>d.O.profLen+0.01){ledParts.push({lab:`${l.seg}-L${k++}`,L:d.O.profLen,full:true});L-=d.O.profLen;}ledParts.push({lab:`${l.seg}-L${k}`,L});});
  const bars=ledParts.filter(x=>x.full).map(x=>({parts:[x],free:0,full:true}));
  ledParts.filter(x=>!x.full).sort((x,y)=>y.L-x.L).forEach(x=>{let r=bars.find(r=>!r.full&&r.free>=x.L+KERF);if(!r){r={parts:[],free:d.O.profLen};bars.push(r);}r.free-=x.L+KERF;r.parts.push(x);});
  bars.forEach((r,i)=>r.id='A'+(i+1));
  const nRail=d.rails.reduce((s,r)=>s+Math.ceil(r.L/(2*d.RAIL.step))+1+2*r.rj.length,0),nClip=d.clips.length;
  const longest=Math.max(...plates.map(p=>p.L),...stuck.map(p=>p.L));

  /* ---------- HTML ---------- */
  const bar=(items,scale)=>{const w=680;let s=`<svg viewBox="0 6 ${w+4} 41" class="bar"><rect x="0" y="8" width="${w}" height="24" fill="#f4f1ea" stroke="#999" stroke-width="0.6"/>`;
    items.forEach(it=>{const x0=it.x0/scale*w,x1=it.x1/scale*w;s+=`<rect x="${x0}" y="8" width="${Math.max(1,x1-x0)}" height="24" fill="${it.fill}" stroke="#333" stroke-width="0.8"/>`+
      `<text x="${(x0+x1)/2}" y="24" font-size="10" text-anchor="middle" font-weight="700">${it.lab}</text><text x="${(x0+x1)/2}" y="43" font-size="9.5" text-anchor="middle">${f1(it.x1-it.x0)}</text>`;});
    return s+'</svg>';};
  const stock=(list,fill,x00)=>list.map(r=>{let x=x00;const len=r.stock||d.O.profLen;const it=r.parts.map(p=>{const o={x0:x,x1:x+p.L,lab:p.lab,fill};x+=p.L+KERF;return o;});
    return `<div class="rb"><b>${r.id}</b> (${len/100} m)${r.full?' – ganz lassen':' – Rest '+f1(r.free)+' cm'}${bar(it,len)}</div>`;}).join('');
  const ticks=(L,marks)=>{const w=680;let s=`<svg viewBox="-10 -9 ${w+20} 46" class="bar"><rect x="0" y="6" width="${w}" height="16" fill="#e2cfa6" stroke="#333" stroke-width="0.8"/>`;
    marks.forEach(m=>{const x=m.v/L*w;s+=`<line x1="${x}" y1="${m.top?2:6}" x2="${x}" y2="${m.top?22:26}" stroke="${m.c}" stroke-width="2"/><text x="${x}" y="${m.top?0:35}" font-size="8.5" text-anchor="middle" fill="${m.c}">${f1(m.v)}</text>`;});
    return s+'</svg>';};
  const stuckRows=stuck.map(w=>`<tr><td class="lab">☐ ${w.lab}</td><td><small>${w.raw} · ${w.where}</small></td><td class="n"><b>${f1(w.front)} cm</b><br><small>${mm(w.front)}</small></td>`+
    `<td><small>links: ${w.left}<br>rechts: ${w.right}${w.ex?'<br><b>'+w.ex+'</b>':''}</small></td></tr>`).join('');
  const plHTML=plates.map(w=>`<div class="car"><div class="ch">☐ <b>${w.lab}</b> · aus ${w.raw} · <b>${f1(w.L)} cm</b> (${mm(w.L)}) × ${f1(d.carW)} cm · ◄ Anfang = Seite ${from[w.seg]}</div>
    ${ticks(w.L,[...w.holes.map(v=>({v,c:'#c0392b',top:true})),...w.clips.map(v=>({v,c:'#2e6da4'}))])}
    <div class="cl"><span class="r">● Loch Ø 7 mm:</span> ${w.holes.map(f1).join(' · ')} cm<br><span class="bl">● LED-Klammer:</span> ${w.clips.map(f1).join(' · ')} cm</div></div>`).join('');
  const rollHTML=[1,2,3].map(n=>`<li><b>Rolle ${n}:</b> ${d.el.strips.filter(x=>x.roll===n).map(x=>`<b>${x.lab||x.id}</b> ${f1(x.L)} cm`).join(' + ')}</li>`).join('');
  const curtRows=d.curt.map(c=>`<tr><td class="lab">☐ ${c.id}</td><td>${c.name}</td><td class="n">${f1(c.w)} cm</td><td class="n">${f1(2*c.w)} cm</td><td class="n">${c.n}</td><td class="n">${f1(c.stack)} cm</td></tr>`).join('');
  const nBet=Math.ceil((d.holes+d.foot)*1.2/5)*5;
  const buy=a=>'<table><tr><th>Was</th><th class="n">Menge</th><th>Wofür</th></tr>'+a.map(x=>`<tr><td>☐ <b>${x[0]}</b></td><td class="n">${x[1]}</td><td><small>${x[2]}</small></td></tr>`).join('')+'</table>';
  const labs=stuck.map(x=>x.lab),fl=labs.filter(x=>x[0]==='F'),lastB=fl[fl.length-1],ord=['F-B1','S1-B1',...fl.slice(1),...labs.filter(x=>x[0]==='S'&&x!=='S1-B1')].join(', ');
  const chk=a=>'<ul class="chk">'+a.map(x=>`<li>☐ ${x}</li>`).join('')+'</ul>';
  const html=`<!DOCTYPE html><html lang="de"><head><meta charset="utf-8"><title>Stuckleiste – Zuschnitt und Packliste</title><style>
  body{font:10pt/1.35 Inter,Arial,sans-serif;color:#1d1d1b;margin:0}
  h1{font-size:19pt;margin:0 0 2px}h2{font-size:13pt;margin:14px 0 6px;border-bottom:2px solid #1d1d1b;padding-bottom:2px}
  h3{font-size:10.5pt;margin:10px 0 4px}.sub{color:#555;margin-bottom:8px}
  table{border-collapse:collapse;width:100%;font-size:9pt}td,th{border-bottom:1px solid #ccc;padding:3px 4px;vertical-align:top;text-align:left}
  th{background:#eee}.n{text-align:right;white-space:nowrap}.lab{font-weight:800;white-space:nowrap;font-size:10pt}small{color:#333}
  .page{page-break-after:always}.page:last-child{page-break-after:auto}.bar{width:100%;height:auto;display:block}.rb{margin:2px 0 5px}
  .car{border:1px solid #bbb;border-radius:4px;padding:4px 6px;margin:0 0 7px;page-break-inside:avoid}.ch{font-size:9.5pt;margin-bottom:3px}
  .cl{font-size:9pt}.r{color:#c0392b;font-weight:700}.bl{color:#2e6da4;font-weight:700}
  ul{margin:4px 0;padding-left:16px}li{margin:1px 0}.chk{list-style:none;padding-left:0}.chk li{padding-left:17px;text-indent:-17px;margin:2px 0}.cols{display:grid;grid-template-columns:1fr 1fr;gap:14px}
  .box{border:2px solid #1d1d1b;padding:6px 8px;border-radius:4px;margin:6px 0}.warn{border-color:#c0392b}ol{padding-left:20px;margin:4px 0}ol li{margin:3px 0}
  </style></head><body>

  <div class="page">
  <h1>Stuckleiste mit LED und Vorhang</h1>
  <div class="sub">Wohnraum EG · Zuschnitt (Garage) und Packliste (Haus) · Stand ${new Date().toLocaleDateString('de-DE')} · ersetzt alle früheren Fassungen</div>
  <div class="cols"><div class="box"><b>Gemessen, eingerechnet</b>
  <table><tr><td>Akzentwand: Fensterwand bis Wand am Flur</td><td class="n">${f1(S1.L)} cm</td></tr><tr><td>Fensterwand, ganze Länge</td><td class="n">${f1(WALL)} cm</td></tr>
  <tr><td>Akzentwand bis Pfosten (roh)</td><td class="n">${f1(S2.L)} cm</td></tr><tr><td>Pfosten (roh)</td><td class="n">${f1(POST)} cm</td></tr>
  <tr><td>Pfosten bis Außenwand</td><td class="n">${f1(S3.L)} cm</td></tr><tr><td>Pfosten vor der Wand (roh)</td><td class="n">14 cm</td></tr><tr><td>Bretter für die Trägerplatte</td><td class="n">19,5 × ${f1(d.CT)} cm</td></tr></table></div>
  <div class="box warn"><b>Vor dem ersten Schnitt prüfen</b>${chk([
    `<b>Leiste und Bretter:</b> Leiste 15 cm hoch, Fuß ${f1(FT)} cm außen, Bretter 19,5 × ${f1(d.CT)} cm.`,
    `<b>Menge:</b> ${rawB.length} Stuckleisten à ${f1(d.S.maxLen/100)} m (alle 6, es bleibt kein Ersatz), ${rawT.length} Bretter à 5 m.`,
    `<b>Eckverbinder LED:</b> Schenkel ${f1(d.a)} cm lang? Sonst S1-L2 und S2-L2 anpassen.`,
    `<b>Material der Leiste unklar:</b> an einem Reststück bohren und eine Schraube mit Scheibe (höchstens Ø 18 mm) festziehen. Reißt nichts aus?`])}</div></div>
  <h2>So ist es gebaut</h2>
  <div class="cols"><div>${d.sec}<small>Schnitt an der Fensterwand, cm ab Wand bzw. ab Decke. Schenkel, Fußstärke und Nase der Leiste nach Foto.</small></div><div><ul>
  <li><b>Trägerplatte</b> in der Betondecke verschraubt, 1 cm Luft zur Wand. Trägt Schiene und LED.</li>
  <li><b>Stuckleiste</b> direkt davor durch den Fuß <b>verschraubt</b>, ${d.foot} Schrauben. Nur über dem Hochschrank geklebt, dort passt kein Bohrhammer hin.</li>
  <li><b>Tiefe ${f1(d.D)} cm:</b> das kleinste Maß, bei dem die Leiste vor dem rohen Pfosten durchläuft (${f1(d.pe-14)} cm Luft).</li>
  <li><b>Am Pfosten:</b> Platte, LED und Schiene enden und beginnen dahinter neu. Nur die Leiste läuft durch.</li>
  <li><b>Am Hochschrank:</b> Platte, Schiene und LED enden vor der Front. Nur die Leiste geht bis zur Außenwand.</li>
  <li><b>Am Flur:</b> Die Leiste endet stumpf an der Wand. Dort kommt der Strom an, Trafo und Dose sitzen hinter der Leiste.</li>
  <li><b>Balken später:</b> nur die Leiste auf Balkenbreite aussägen. Die Pfostenverkleidung endet unter der Leiste.</li></ul>
  <h3>Beschriftung (Bleistift, Rückseite)</h3><ul>
  <li><b>S1</b> Akzentwand · <b>F</b> ganze Fensterwand · <b>S2</b> Ecke bis Pfosten · <b>S3</b> ab Pfosten</li>
  <li><b>B</b> Stuckleiste · <b>T</b> Trägerplatte · <b>L</b> LED-Profil · <b>R</b> Schiene · <b>V</b> Vorhang</li>
  <li>Gezählt wird ab der Ecke Akzentwand/Fensterwand, S3 ab dem Pfosten.</li></ul></div></div>
  </div>

  <div class="page">
  <h2>Garage 1 · Stuckleisten: ${rawB.length} Stück à ${f1(d.S.maxLen/100)} m</h2>
  <small><b>Die 6 Leisten reichen genau, ein Fehlschnitt kostet eine neue Leiste.</b> Am Anfang jeder Leiste 1 cm gerade schneiden. Größte Länge = bei Gehrung innen der Fuß.</small>
  <ul>${rawB.filter(x=>x.parts.length===1).map(x=>`<li><b>${x.id}</b>: ${x.parts[0].lab}, größte Länge ${f1(x.parts[0].L)} cm</li>`).join('')}</ul>${stock(rawB.filter(x=>x.parts.length>1),'#fbfaf6',TRIM)}
  <table><tr><th>Label</th><th>Woher · wohin</th><th class="n">Vorderseite</th><th>Enden (Einbaulage, von vorne gesehen)</th></tr>${stuckRows}</table>
  <h3>Gehrungen: zuerst an einer alten Latte üben, dann die Ecke probehalten</h3><ul>
  <li>Sägen wie auf dem Foto: Fuß flach auf den Tisch, glatte Seite an den Anschlag, Blatt waagrecht 45° drehen, senkrecht schneiden. Die Leiste steht dabei auf dem Kopf und du siehst ihre Rückseite: Links in der Tabelle ist auch an der Säge links.</li>
  <li><b>Nur zwei Gehrungen</b>, S1-B1 und F-B1 in der Raumecke: Der Fuß ist ${f1(FT)} cm länger als die Vorderseite.</li>
  <li><b>Löcher im Fuß:</b> Ø 7 mm, 1 cm ab der Hinterkante, unten leicht versenken. Bei Gehrung ab der langen Spitze am Fuß messen.</li>
  <li>Feine Zähne, langsam. Über dem Hochschrank 8 mm unten ab: Das bleibt unter der Nase (glatter Rand 9 mm). Ist die Lücke kleiner als 14,7 cm, entsprechend mehr.</li></ul>
  </div>

  <div class="page">
  <h2>Garage 2 · Trägerplatten: ${rawT.length} Bretter à 5 m, auf ${f1(d.carW)} cm Breite gesägt</h2>
  <small>Erst ablängen, dann jedes Stück längs von 19,5 auf <b>${f1(d.carW)} cm</b> sägen (Tischkreissäge oder Handkreissäge mit Schiene). Die Werkskante kommt nach vorne zur Leiste.</small>
  ${stock(rawT,'#e2cfa6',TRIM)}
  <h3>Anreißen, bohren, Klammern setzen</h3>
  <small>Maße ab dem Anfang ◄. Unterseite (zum Raum) nach oben legen. Quer gemessen <b>ab der Wandkante</b>: Schraubenlöcher ${f1(d.an-d.GAP)} cm, Mitte LED-Klammer ${f1(d.led+1-d.GAP)} cm,
  Achse Vorhangschiene ${f1(d.S.railAx-d.GAP)} cm (Bleistiftlinie auf S2 und S3). Löcher unten versenken. Klammern Typ U mit 3 × 12 mm. Oberseite mit „DECKE“ beschriften.</small>
  <div style="height:5px"></div>${plHTML}
  <h3>Vor dem Verladen streichen</h3><ul><li>Trägerplatten unten und an der Wandkante weiß (vor den Klammern): Man sieht sie von schräg unten, und Weiß wirft mehr Licht zurück.</li>
  <li>Stuckleisten vorne, unten und innen vorstreichen. Schnittkanten und die Oberseite über dem Hochschrank frei lassen (Kleber). Schlussanstrich nach dem Spachteln im Haus.</li></ul>
  </div>

  <div class="page">
  <h2>Garage 3 · LED-Profil, LED-Streifen, Schiene</h2>
  <h3>LED-Profil (6 × 2 m, Alu-Blatt oder Metallsäge, entgraten)</h3>${stock(bars,'#dfe3e8',0)}
  <small>S1-L und S2-L beginnen am Eckverbinder (Schenkel geschätzt ${f1(d.a)} cm: am Teil messen und das gekürzte Stück anpassen). Stöße mit Längsverbinder Typ X.</small>
  <h3>LED-Streifen (3 × 5 m)</h3><ul>${rollHTML}</ul>
  <small>Jede Rolle hat an beiden Enden ein Anschlusskabel. Jedes Stück behält <b>eines davon</b>: Rolle 2 vom einen Ende S1-LED abschneiden, vom anderen Ende S3-LED1. Nur an den Schnittmarken (Kupferpunkte) schneiden, sonst auf die Marke davor.</small>
  <h3>Vorhangschiene PRIMAX (geliefert)</h3><ul>
  <li><b>S2-R</b> 240 cm: Platz ${f1(S2.L)} cm. Mit Endkappen probehalten, sonst kürzen.</li>
  <li><b>S3-R1 … R3</b> 3 × 180 cm mit 2 Verbindern: Platz ${f1(TALL)} cm bis zur Schrankfront, 1 cm Abstand zum Pfosten.</li>
  <li>Senkkopf 3,5 × 16 mm in jedes 2. Loch, dazu die Endlöcher und beide Seiten jedes Verbinders. Der Kopf darf die Gleiter nicht bremsen.</li></ul>
  <h2>Vorhang (olivgrün)</h2>
  <table><tr><th>Teil</th><th>Lage</th><th class="n">Breite zu</th><th class="n">Stoff (Faktor 2)</th><th class="n">Gleiter</th><th class="n">offen ca.</th></tr>${curtRows}</table>
  <p><small>Fertighöhe ca. <b>${f1(d.curtH)} cm</b>, vor dem Nähen an der montierten Schiene nachmessen. Gleiter vor den Endkappen aufschieben, zusammen ${d.O.gliders}.</small></p>
  </div>

  <div class="page">
  <h2>Strom · Schaltplan (vom Raum aus gesehen, nicht maßstäblich)</h2>${d.wire}
  <h3>Lage von Trafo und Dose (Draufsicht, maßstäblich)</h3>${d.psu}
  <div class="cols"><div><h3>Dimmen</h3><ul><li>Die 3 Taster und der Eltako im Verteiler bleiben: kurz drücken = an/aus, halten = dimmen.</li><li>Getauscht wird nur der Trafo. <b>PWM-200-24 nicht an diese Leitung anschließen</b>, er verträgt sich nicht mit dem Dimmer.</li><li><b>Elektriker bestätigt vorher:</b> Dimmer ist der Eltako EUD12NPN, Trafo passt dazu.</li></ul><h3>Test vor der Montage</h3><ul><li>Trafo an den Auslass (Elektrofachkraft), <b>2 Rollen</b> LED abgerollt parallel anschließen. Nicht alle 3: 15 m = 165 W, zu viel für 150 W.</li><li>Hell, mittel, ganz dunkel, je einige Minuten: kein Flackern, kein Brummen, startet auch dunkel. Sonst zurückgeben.</li></ul></div>
  <div><h3>Verbinden</h3><ol><li><b>K1</b> am Trafo: Trafo + Leitung + S1-LED</li><li><b>K2</b> in der Ecke: Leitung ankommend + weiter + S2-LED</li><li><b>K3</b> am Stoß, ${f1(d.el.k3)} cm hinter dem Pfosten: Leitung + S3-LED1 + S3-LED2</li>
  <li>Je Punkt eine Klemme nur Rot (+) und eine nur Schwarz (−).</li><li>Leitung zwischen Schiene und LED-Profil verlegen, am Pfosten vorne unter dem Fuß der Leiste vorbei.</li></ol>
  <small>Last ${f1(d.el.W)} W = ${f1(d.el.amp)} A, Trafo (${d.O.psu} W) zu ${f1(d.el.W/d.O.psu*100)} % ausgelastet. Spannungsverlust bis K3 ca. ${f1(d.el.drop/24*100)} %.</small></div></div>
  </div>

  <div class="page">
  <h2>Einkaufsliste</h2>
  <h3>Kabel und Strom</h3>${buy([['<b>Trafo 24 V DC Konstantspannung, 150–200 W</b>','1 Stück','<b>„dimmbar per Phasenabschnitt“</b>, höchstens 30 × 7 × 5 cm, Dauerlast mind. '+Math.ceil(d.el.W)+' W, Klemmen abgedeckt. Mit Rückgaberecht, ab ca. 80 €'],['Zwillingslitze 2 × 1,5 mm², rot/schwarz','10 m','24 V vom Trafo zu K1, K2, K3 (gebraucht ca. '+f1(d.el.len/100)+' m)'],['Schlauchleitung 3 × 1,5 mm²','1 m','Auslass – Dose – Trafo'],
   ['Klemmen WAGO 221-413 (3 Leiter)','12 Stück','6 für K1 bis K3, 3 in der Dose, Rest Reserve'],['Aderendhülsen 1,5 mm²','20 Stück','Litze in Schraubklemmen'],['Verbindungsdose Aufputz, mit Zugentlastung','1 Stück','höchstens 12 × 8 × 5 cm'],['Kabelschellen oder Klebesockel, klein','20 Stück','Litze an der Trägerplatte'],['Schrauben 4 × 16 mm','4 Stück','Trafo an der Trägerplatte']])}
  <h3>Befestigung, Leiste, Farbe</h3>${buy([['Betonschrauben Ø 6 mm, Senkkopf, ca. 60 mm',nBet+' Stück',d.holes+' Trägerplatte + '+d.foot+' Leiste + Reserve'],['Betonbohrer SDS-plus, ≥ 160 mm lang','2 Stück','Ø laut Schraubenpackung'],['Bitverlängerung, mind. 15 cm','1 Stück','sonst stößt der Schrauber an die Leiste'],['Unterlegscheiben, höchstens Ø 18 mm',Math.ceil(d.foot*1.2)+' Stück','unter jede Schraube der Leiste'],
   ['Senkkopf 3,5 × 16 mm',Math.ceil(nRail*1.2)+' Stück','Vorhangschiene'],['Schrauben 3 × 12 mm',nClip+5+' Stück','LED-Klammern'],['Stuckleiste 2 m, gleiches Profil','1 Stück','empfohlen als Reserve'],['Montagekleber, lösemittelfrei','1 Kartusche','Leiste über dem Hochschrank, Stöße'],['Acryl weiß, überstreichbar','1 Kartusche','Fuge zur Decke'],['Feinspachtel, Wandfarbe weiß','je 1','Stöße, Anstrich']])}
  <h3>Schon da</h3><ul><li>3 × 5 m LED-Streifen, 6 LED-Profile, 20 Klammern, Eck- und Längsverbinder</li><li>6 Stuckleisten à 2 m, Bretter à 5 m (${rawT.length} nötig), Vorhangschienen, ${d.O.gliders} Schleuderwagen</li><li><b>Hier nicht mehr gebraucht:</b> Trafo PWM-200-24 und Shelly Dimmer 0/1-10V (passen zusammen, für eine andere Stelle mit Dauerstrom)</li></ul>
  </div>

  <div class="page">
  <h2>Packliste: einmal aus der Garage ins Haus</h2>
  <div class="cols"><div>
  <h3>Teile</h3>${chk([`${plates.length} Trägerplatten: ${plates.map(p=>p.lab).join(', ')}`,`${stuck.length} Stuckleisten: ${stuck.map(p=>p.lab).join(', ')}`,'Reserveleiste, falls gekauft',
   `LED-Profile: ${ledParts.map(p=>p.lab).join(', ')}`,'1 Eckverbinder 90°, Längsverbinder Typ X','LED-Streifen: '+d.el.strips.map(x=>x.id).join(', '),'<b>Strom:</b> neuer Trafo (getestet), alles aus „Kabel und Strom“ der Einkaufsliste','PRIMAX S2-R, S3-R1 bis R3, 2 Verbinder, Endkappen',`${d.O.gliders} Schleuderwagen mit Faltengleiter`,'Vorhang V1 bis V6'])}
  <h3>Schrauben, Kleber, Farbe</h3>${chk([`${nBet} Betonschrauben Ø 6 mm, Senkkopf, ca. 60 mm (${d.holes+d.foot} nötig), Unterlegscheiben für die Leiste`,`${Math.ceil(nRail*1.2)} Senkkopf 3,5 × 16 mm für die Schiene (${nRail} nötig)`,`Reserve 3 × 12 mm (${nClip} Klammern sind gesetzt)`,
   '1 Kartusche Montagekleber, lösemittelfrei','1 Kartusche Acryl weiß, überstreichbar','Feinspachtel, Wandfarbe weiß, Tiefgrund falls die Decke kreidet','Abdeckfolie, Malerkrepp, Müllbeutel'])}
  </div><div>
  <h3>Werkzeug</h3>${chk(['Bohrhammer SDS-plus, Ersatzakku','2 Betonbohrer (Ø laut Schraubenpackung), ≥ 160 mm lang','Tiefenanschlag','Ortungsgerät (Leitungen, Bewehrung)','Akkuschrauber, Bits, Bitverlängerung mind. 15 cm','Holzbohrer Ø 7 mm + Senker (Ersatzloch)',
   'Staubsauger mit Fugendüse','2 Leitern','2 Deckenstützen oder Latten, dünne Holzkeile','Kreuzlinienlaser oder Schlagschnur','Zollstock, Bleistift','Feinsäge + Gehrungslade, Cutter','Metallsäge + Feile, Schere (LED), Abisolierzange, Spannungsprüfer','Kartuschenpistole, Spachtel, Schleifpapier 180','Pinsel, kleine Rolle, feuchter Schwamm','Schutzbrille, Gehörschutz, Staubmaske',`Zweite Person (Teile bis ${f1(longest)} cm)`])}
  </div></div>
  <h2>Montage im Haus</h2><ol>
  <li>Boden abdecken. Decke staubfrei machen. Linie anzeichnen: <b>${f1(d.pe)} cm ab Wand</b> = Vorderkante Platte = Hinterkante Fuß.</li>
  <li>Schraubenlinie (${f1(d.an)} cm ab Wand) orten. Treffer unter einem Loch: 3 cm daneben neu durch die Platte bohren.</li>
  <li><b>Platten:</b> S2-T1 in die Ecke, dann S1-T1 stumpf daran, dann S3 ab dem Pfosten. Stützen, durch die Platte 50 mm tief in den Beton bohren, aussaugen, schrauben.</li>
  <li><b>Löcher der Leiste jetzt bohren</b> (vor den LEDs, wegen Staub): Stücke der Reihe nach anhalten, Ecke zuerst, durch den Fuß anzeichnen, abnehmen, orten, 50 mm tief bohren, aussaugen.</li>
  <li><b>Schiene</b> an die Bleistiftlinie schrauben, vorher Gleiter aufschieben.</li>
  <li><b>LED-Profile</b> einklicken, Streifen einkleben. Trafo und Dose anschrauben, 24-V-Leitung verlegen, K1 bis K3 klemmen.</li>
  <li><b>Sicherung aus, Spannungsfreiheit prüfen.</b> 230 V schließt eine Elektrofachkraft in der Dose an. Alles testen, auch das Dimmen, <b>bevor</b> die Leiste drankommt.</li>
  <li><b>Leiste schrauben:</b> ${ord}. Stöße mit etwas Kleber. ${lastB} über dem Hochschrank oben mit Kleber versehen, mit Keilen hochdrücken. Schrauben nur handfest.</li>
  <li>Stöße und Gehrungen spachteln, schleifen, Fuge zur Decke mit Acryl, Schlussanstrich.</li>
  <li>Vorhänge einhängen.</li></ol>
  <p><small>Annahmen: Schrauben im Fuß höchstens 90 cm auseinander; Stofffaktor 2; Hochschrank 59 cm tief.</small></p>
  </div></body></html>`;
  await pg.setContent(html,{waitUntil:'load'});
  await pg.pdf({path:OUT,format:'A4',printBackground:true,margin:{top:'12mm',bottom:'14mm',left:'12mm',right:'12mm'},
    displayHeaderFooter:true,headerTemplate:'<span></span>',footerTemplate:'<div style="font-size:8px;width:100%;text-align:center;color:#666">Stuckleiste · Seite <span class="pageNumber"></span>/<span class="totalPages"></span></div>'});
  console.log('PDF:',OUT,'Leisten',rawB.length,'5-m-Bretter',rawT.length,'Profile',bars.length,'Klammern',nClip);
  await b.close();
})();
