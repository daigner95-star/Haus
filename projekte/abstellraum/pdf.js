/* Einkaufs- und Schnittliste für Projekt 5 (Abstellraum, Modell D) als PDF.
   Alle Maße kommen aus dem Modell (index.html, Modul AR, plan()). Aufruf aus dem Repo-Ordner:
   node projekte/abstellraum/pdf.js   → projekte/abstellraum/Abstellraum-Einkauf-und-Zuschnitt.pdf
   Andere Fachhöhen: in index.html COLS0 ändern, dann neu erzeugen. */
const {chromium}=require('playwright');
const path=require('path');
const ROOT=path.resolve(__dirname,'..','..');
const OUT=path.join(__dirname,'Abstellraum-Einkauf-und-Zuschnitt.pdf');

(async()=>{
  const b=await chromium.launch();const pg=await b.newPage();
  await pg.goto('file://'+path.join(ROOT,'index.html'));await pg.waitForTimeout(1500);
  const p=await pg.evaluate(()=>window.__tour.AR.plan());
  const R=p.LR,f1=v=>(Math.round(v*10)/10).toLocaleString('de-DE',{maximumFractionDigits:1}),eur=v=>v.toLocaleString('de-DE',{minimumFractionDigits:2,maximumFractionDigits:2})+' €';
  const K=['L1','L2','R'],lv=K.flatMap(k=>p.lv[k].filter(l=>l.ok)),bad=K.flatMap(k=>p.lv[k].filter(l=>!l.ok));
  if(bad.length)console.warn('Achtung: Fächer passen nicht:',bad);
  const fx=[0,1,2,3].map(i=>i*(R.px+R.bay)),zB=R.zL-R.short,colOf={A:'#e7cf9c',B:'#d9b374',C:'#c98f4e',D:'#bcd3b0',E:'#8fb39a',F:'#a9c4dd',G:'#86a8c9',H:'#d5c3df'};

  /* Vorderansicht */
  const sc=2.35,OX=52,OY=18,H=p.top+R.lt,X=v=>OX+v*sc,Y=z=>OY+(H-z)*sc;
  const rect=(x,z0,w,h,f,o='')=>`<rect x="${X(x)}" y="${Y(z0+h)}" width="${w*sc}" height="${h*sc}" fill="${f}" stroke="#222" stroke-width="0.7" ${o}/>`;
  const txt=(x,y,t,s=9,a='middle',o='')=>`<text x="${x}" y="${y}" font-size="${s}" text-anchor="${a}" ${o}>${t}</text>`;
  const wrap=(t,n)=>t.split(' ').reduce((a,w)=>{const l=a[a.length-1];if(l&&(l+' '+w).length<=n)a[a.length-1]=l+' '+w;else a.push(w);return a;},[]);
  let v=`<line x1="${X(-3)}" y1="${Y(0)}" x2="${X(p.W+3)}" y2="${Y(0)}" stroke="#222" stroke-width="2"/>`;
  v+=rect(0,R.zL-R.lt-R.bh,fx[2]+R.px,R.bh,colOf.C);
  fx.forEach((x,i)=>v+=i<2?rect(x,zB,R.px,p.top-zB,colOf.B):rect(x,R.lt,R.px,p.top-R.lt,colOf.A));
  v+=rect(0,p.top,p.W,R.lt,colOf.F)+rect(fx[2],0,p.WR,R.lt,colOf.G)+rect(fx[2]-R.lt,R.lt,R.lt,R.lb,colOf.E)+rect(fx[3]-R.lt,R.lt,R.lt,R.lb,colOf.E);
  K.forEach((k,c)=>p.lv[k].filter(l=>l.ok).forEach(l=>{const a=fx[c]+R.px;
    v+=rect(a,l.z-R.lt,R.lb,R.lt,colOf.D)+rect(a+R.bay-R.lb,l.z-R.lt,R.lb,R.lt,colOf.D);
    if(l.h)v+=rect(a+0.5,l.z,30,l.h,'#eceff1');
    const ls=[...wrap(l.n||'–',l.h&&l.h<=12?40:15)],yc=Y(l.z+(l.h||l.f)/2)-(ls.length-1)*4.5;
    ls.forEach((t,i)=>v+=txt(X(a+R.bay/2),yc+i*9.5,t,t.length>15?7:8.6,'middle','font-weight="700"'));
    v+=txt(X(a+R.bay/2),yc+ls.length*9.5,l.h?`Box ${f1(l.h)} · Fach ${l.f}`:`Fach ${l.f}`,7.8);}));
  p.lv.L1.forEach(l=>{v+=`<line x1="${X(-5)}" y1="${Y(l.z)}" x2="${X(0)}" y2="${Y(l.z)}" stroke="#888" stroke-width="0.6"/>`+txt(X(-6),Y(l.z)+3,l.z,8.5,'end');});
  p.lv.R.forEach(l=>{v+=`<line x1="${X(p.W)}" y1="${Y(l.z)}" x2="${X(p.W+5)}" y2="${Y(l.z)}" stroke="#888" stroke-width="0.6"/>`+txt(X(p.W+6),Y(l.z)+3,l.z,8.5,'start');});
  v+=txt(X(p.W+6),Y(H)+4,f1(H),8.5,'start')+txt(X(fx[2]/2),Y(zB-16),'frei bis '+f1(zB)+' cm:',9)+txt(X(fx[2]/2),Y(zB-21),'Arbeitsraum, Staubsauger,',9)+txt(X(fx[2]/2),Y(zB-26),'Wäscheständer',9)+txt(X(fx[2]+p.WR/2),Y(16),'Eimer',9);
  fx.forEach((x,i)=>v+=txt(X(x+R.px/2),OY-5,'F'+(i+1),9,'middle','font-weight="700"'));
  v+=txt(X(-6),Y(60),'Rückwand',9,'middle',`transform="rotate(-90 ${X(-6)} ${Y(60)})"`)+txt(X(p.W+19),Y(60),'Türwand',9,'middle',`transform="rotate(-90 ${X(p.W+19)} ${Y(60)})"`);
  const yd=Y(0)+14,dim=(a,c)=>`<line x1="${X(a)}" y1="${yd}" x2="${X(c)}" y2="${yd}" stroke="#444"/><line x1="${X(a)}" y1="${yd-4}" x2="${X(a)}" y2="${yd+4}" stroke="#444"/><line x1="${X(c)}" y1="${yd-4}" x2="${X(c)}" y2="${yd+4}" stroke="#444"/>`+txt(X((a+c)/2),yd+12,f1(c-a),9);
  v+=dim(0,fx[2])+dim(fx[2],p.W);
  const front=`<svg viewBox="0 0 ${X(p.W+24)} ${yd+16}" style="width:100%;display:block">${v}</svg>`;

  /* Draufsicht auf ein Fach: Löcher in der Auflage */
  const s2=4.4,q=(x,y,w,h,f)=>`<rect x="${20+x*s2}" y="${14+y*s2}" width="${w*s2}" height="${h*s2}" fill="${f}" stroke="#222" stroke-width="0.7"/>`;
  const bx=R.px+R.bay,scr=(x,y,d)=>`<line x1="${20+x*s2}" y1="${14+y*s2}" x2="${20+(x+d)*s2}" y2="${14+y*s2}" stroke="#c0392b" stroke-width="1.8"/>`;
  let t=q(0,0,R.px,R.py,colOf.A)+q(0,R.D-R.py,R.px,R.py,colOf.A)+q(bx,0,R.px,R.py,colOf.A)+q(bx,R.D-R.py,R.px,R.py,colOf.A)+q(R.px,0,R.lb,R.D,colOf.D)+q(bx-R.lb,0,R.lb,R.D,colOf.D);
  // Außenkante unten = Vorderseite
  [[R.D-1.8,3.6]].forEach(()=>{t+=scr(0.9,R.D-1.8,8)+scr(0.9,3.6,8)+scr(bx-R.lb,R.D-3.6,8)+scr(bx-R.lb,1.8,8);});
  t+=`<rect x="${20+(R.px+0.5)*s2}" y="${14+1*s2}" width="${30*s2}" height="${40*s2}" fill="none" stroke="#555" stroke-dasharray="5 3"/>`+txt(20+(R.px+R.bay/2)*s2,14+20*s2,'Box 30 × 40',9.5)+txt(20+(R.px+R.bay/2)*s2,10,'hinten (Rohre)',8.5)+txt(20+(R.px+R.bay/2)*s2,14+R.D*s2+11,'vorne',8.5)
    +txt(20+(bx+R.px+1)*s2,14+(R.D-3.6)*s2+3,'3,6',8.5,'start','fill="#c0392b"')+txt(20+(bx+R.px+1)*s2,14+1.8*s2+3,'1,8',8.5,'start','fill="#c0392b"')+txt(17,14+(R.D-1.8)*s2+3,'1,8',8.5,'end','fill="#c0392b"')+txt(17,14+3.6*s2+3,'3,6',8.5,'end','fill="#c0392b"');
  const top=`<svg viewBox="0 0 ${20+(bx+R.px+6)*s2} ${14+R.D*s2+16}" style="width:72%;display:block;margin:0 auto">${t}</svg>`;

  /* Stangen */
  let sn=0;const bar=(r,pre)=>{const w=680,o=p.bars[pre];let x=R.trim,s='';
    r.parts.slice().sort((a,c)=>c.L-a.L).forEach(q=>{s+=`<rect x="${x/r.cap*w}" y="1" width="${q.L/r.cap*w}" height="21" fill="${colOf[q.id]}" stroke="#222" stroke-width="0.8"/>`+txt((x+q.L/2)/r.cap*w,15,`${q.id} ${f1(q.L)}`,9.5,'middle','font-weight="700"');x+=q.L+0.3;});
    return `<div class="rb"><b>${pre==='P'?'Pfosten':'Leiste'} ${o.indexOf(r)+1}</b> · ${f1(r.cap/100)} m · Rest ${f1(r.cap-r.used)} cm<svg viewBox="0 0 ${w+2} 23" class="bar"><rect x="0" y="1" width="${w}" height="21" fill="#fff" stroke="#999" stroke-width="0.6"/>${s}</svg></div>`;};
  const count=k=>{const m={};p.bars[k].forEach(r=>m[r.cap]=(m[r.cap]||0)+1);return Object.keys(m).sort((a,c)=>c-a).map(c=>({c:+c,n:m[c]}));};
  const buyW=k=>count(k).map(x=>`<tr><td>☐ <b>Leiste Fichte gehobelt und gefast ${R.name[k]} mm</b></td><td class="n"><b>${x.n} × ${f1(x.c/100)} m</b></td><td class="n">${eur(R.price[k])}/m</td><td class="n">${eur(x.n*x.c/100*R.price[k])}</td></tr>`).join('');
  const grp={};p.parts.forEach(q=>{const g=grp[q.id+q.what]=grp[q.id+q.what]||{...q,n:0};g.n++;});
  const note={A:'F3 hinten und vorne: je 2 Löcher Ø 5,5 in die schmale 35er-Fläche, durch 5,4 cm Holz, '+f1(zB+2-R.lt)+' und '+f1(zB+4-R.lt)+' cm ab unten (für C). F4: je 3 Löcher Ø 6,5 durch 3,5 cm Holz für die Wand (Höhen Seite 4).',
    B:'Alle 4: 2 Löcher Ø 5,5 in die schmale 35er-Fläche, durch 5,4 cm Holz, 2 und 4 cm ab unten, seitlich leicht versetzt (für C). F1 zusätzlich je 3 Löcher Ø 6,5 durch 3,5 cm Holz für die Wand (Höhen Seite 4).',C:'keine Löcher, mit Ø 3 vorbohren',
    D:'2 Löcher Ø 5,5 durch die 54er-Breite, mittig in der 20er-Kante: <b>1,8 cm</b> vom einen, <b>3,6 cm</b> vom anderen Ende',E:'2 Löcher Ø 5 je Ende, flach',F:'Löcher Ø 5,5 flach über den Pfosten: '+fx.map(x=>f1(x+R.px/2)).join(' · ')+' cm',G:'Löcher Ø 5,5 flach: '+f1(R.px/2)+' und '+f1(p.WR-R.px/2)+' cm',H:'2 Löcher, in tragendes Holz schrauben'};
  const partRows=Object.values(grp).map(g=>`<tr><td class="lab"><span class="sw" style="background:${colOf[g.id]}"></span>☐ ${g.id}</td><td>${g.what}</td><td>${R.name[g.sec]}</td><td class="n"><b>${g.n} ×</b></td><td class="n"><b>${f1(g.L)} cm</b></td><td><small>${g.what.includes('Reserve')?'wie D, für spätere Fächer':note[g.id]}</small></td></tr>`).join('');

  const nD=2*lv.length,s80=2*nD+12+8+4+2*R.spare+2,stop=nD,bx2={};lv.filter(l=>l.h).forEach(l=>(bx2[l.h]=bx2[l.h]||[]).push(l.n));
  const inner=h=>Math.floor(37*27*(h-1)/1000);
  const boxRows=Object.keys(bx2).map(Number).sort((a,c)=>c-a).map(h=>`<tr><td>☐ <b>Eurobox 40 × 30 × ${f1(h)} cm</b></td><td class="n"><b>${bx2[h].length} Stück</b></td><td class="n">ca. ${inner(h)} l</td><td><small>${bx2[h].map(x=>x.replace(/,/g,' /')).join(' · ')}</small></td></tr>`).join('');
  const wall=(k,c)=>{const ls=p.lv[k].filter(l=>l.ok);return c.filter(z=>!ls.some(l=>Math.abs(z-l.z+1)<4));};
  const pick=(k,lo,hi)=>{for(let z=lo;z<=hi;z++)if(wall(k,[z]).length)return z;return lo;};
  const w4=[pick('R',58,75),pick('R',130,150),pick('R',188,197)],w1=[pick('L1',128,145),pick('L1',164,178),pick('L1',188,197)];
  const marks=(k,off)=>p.lv[k].filter(l=>l.ok).map(l=>f1(l.z-off)).join(' · ');
  const chk=a=>'<ul class="chk">'+a.map(x=>`<li>☐ ${x}</li>`).join('')+'</ul>';
  const mP=p.m.P*R.price.P,mL=p.m.L*R.price.L;
  const html=`<!DOCTYPE html><html lang="de"><head><meta charset="utf-8"><title>Abstellraum – Einkauf und Zuschnitt</title><style>
  body{font:9.6pt/1.35 Inter,Arial,sans-serif;color:#1d1d1b;margin:0}h1{font-size:18pt;margin:0 0 2px}h2{font-size:13pt;margin:12px 0 5px;border-bottom:2px solid #1d1d1b;padding-bottom:2px}h3{font-size:10.5pt;margin:9px 0 3px}
  .sub{color:#555;margin-bottom:6px}table{border-collapse:collapse;width:100%;font-size:9pt}td,th{border-bottom:1px solid #ccc;padding:3px 4px;vertical-align:top;text-align:left}th{background:#eee}.n{text-align:right;white-space:nowrap}
  .lab{font-weight:800;white-space:nowrap}.sw{display:inline-block;width:10px;height:10px;border:1px solid #222;margin-right:4px}small{color:#333;font-size:8.4pt}.page{page-break-after:always}.page:last-child{page-break-after:auto}
  .bar{width:100%;height:auto;display:block}.rb{margin:3px 0 5px;page-break-inside:avoid}ul{margin:3px 0;padding-left:16px}li{margin:2px 0}.chk{list-style:none;padding-left:0}.chk li{padding-left:16px;text-indent:-16px}ol{padding-left:19px;margin:3px 0}ol li{margin:3.5px 0}
  .cols{display:grid;grid-template-columns:1fr 1fr;gap:14px}.ov{display:grid;grid-template-columns:1.25fr 1fr;gap:12px}.box{border:2px solid #1d1d1b;padding:5px 8px;border-radius:4px;margin:0 0 8px}.warn{border-color:#c0392b}.sum td{font-weight:800;border-top:2px solid #222}
  </style></head><body>
  <div class="page"><h1>Regal im Abstellraum</h1><div class="sub">Projekt 5, Modell D · nur Holzriegel, keine Platten · alle Maße in cm · Stand ${new Date().toLocaleDateString('de-DE')}</div>
  <div class="ov"><div>${front}<small>Ansicht vom Raum aus. Zahlen außen: Oberkante Auflage ab Boden.</small></div><div>
  <div class="box"><b>So ist es gebaut</b><ul><li><b>${f1(p.W)} breit, ${R.D} tief, ${f1(H)} hoch</b>, ${f1(p.pipe)} vor der Rohrwand.</li><li><b>F3 + F4:</b> Turm am Boden, an der Türwand verschraubt.</li><li><b>F1 + F2:</b> hängen auf zwei Tragriegeln (C) zwischen Turm und Rückwand. F1 ist an der Rückwand verschraubt.</li><li>Jede Box steht auf <b>zwei Auflagen (D)</b> und zieht sich wie eine Schublade.</li><li><b>5-cm-Raster:</b> Fach = Boxhöhe + 3. Umbauen heißt: 4 Schrauben lösen, 2 Leisten versetzen.</li><li>Bis ca. 20 kg je Box.</li></ul></div>
  <div class="box warn"><b>Vor dem Einkauf prüfen</b>${chk([`<b>Höhe</b> bis Rohrverteiler mit Ventilen: mindestens <b>${f1(H+1)}</b> (gemessen ${f1(p.vtUK)}).`,`<b>Rohre</b> ragen auf ganzer Höhe höchstens ${f1(p.pipe)} vor?`,`<b>Wände</b> (Holzständer mit Fermacell): Wo sitzen die Ständer? Die Pfosten stehen mittig 33 und 69 vor der Rohrwand. Dicke der Fermacell-Wandverkleidung prüfen, gerechnet mit 1,25.`,`<b>Box</b> 40 × 30 zur Hand? Breite außen höchstens 30,2, Höhen wie in der Liste.`])}</div>
  <div class="box"><b>Was passt hinein</b> (geschätzt)<ul><li>Klopapier, Box 32: ca. 18 Rollen</li><li>Küchentücher, Box 32: 6 Rollen stehend</li><li>Pfand, Box 32 im 45er-Fach: ca. 12 Flaschen 1,5 l stehend</li><li>Putzmittel: Flaschen bis ca. 35 hoch, ab 1,60 m über Boden (Kinder)</li></ul></div></div></div></div>

  <div class="page"><h2>Einkaufsliste 1 · Sägewerk Gasteiger (Katalog 2026, Seite 58)</h2>
  <table><tr><th>Was</th><th class="n">Menge</th><th class="n">Preis</th><th class="n">Summe</th></tr>${buyW('P')}${buyW('L')}<tr class="sum"><td>Holz gesamt</td><td class="n">${f1(p.m.P+p.m.L)} m</td><td></td><td class="n">${eur(mP+mL)}</td></tr></table>
  <ul><li>Güteklasse 0–I, astarm, technisch getrocknet, Längen 3 bis 5 m in 50-cm-Stufen. Preise inkl. MwSt. laut Katalog, ohne Gewähr.</li><li><b>Gerade Stangen aussuchen</b>, vor allem für die Pfosten: entlang der Kante schauen.</li><li>Die Stangen gehen knapp auf. Auf volle Länge prüfen: Für zwei Pfosten A braucht es mindestens 397 cm.</li><li><b>Transport:</b> Die längste Stange ist ${f1(Math.max(...p.bars.P.map(r=>r.cap))/100)} m. Nach der Schnittliste vor Ort teilen, wenn das Auto zu kurz ist.</li></ul>
  <h2>Einkaufsliste 2 · Euroboxen</h2><table><tr><th>Was</th><th class="n">Menge</th><th class="n">Inhalt</th><th>Wofür</th></tr>${boxRows}</table>
  <ul><li>Geschlossen, ohne Deckel, alle vom gleichen Hersteller. Grifflöcher vorne helfen beim Ziehen.</li><li><b>40 × 30 × 42 gibt es bei Auer nicht</b> (dort nur 60 × 40). Für Pfand deshalb die 32er-Box in einem 45er-Fach.</li></ul>
  <h2>Einkaufsliste 3 · Schrauben und Kleinteile</h2><table><tr><th>Was</th><th class="n">Nötig</th><th class="n">Kaufen</th><th>Wofür</th></tr>
  <tr><td>☐ <b>Senkkopf 5 × 80 mm, Teilgewinde</b></td><td class="n">${s80}</td><td class="n">${Math.ceil(s80*1.1/50)*50}</td><td><small>Auflagen ${2*nD}, Reserve-Auflagen ${2*R.spare}, Tragriegel 12, Kopf- und Fußleisten 12, Hakenleiste 2</small></td></tr>
  <tr><td>☐ <b>Senkkopf 4,5 × 50 mm</b></td><td class="n">8</td><td class="n">20</td><td><small>Querriegel E</small></td></tr>
  <tr><td>☐ <b>Senkkopf 4 × 25 mm</b></td><td class="n">${stop}</td><td class="n">50</td><td><small>Anschlag hinten, damit keine Box in die Rohre rutscht</small></td></tr>
  <tr><td>☐ <b>Holzschrauben 6 × 100 mm</b> mit Unterlegscheibe</td><td class="n" rowspan="2">zusammen 12</td><td class="n">12</td><td><small>F1 und F4, wo ein Holzständer hinter dem Pfosten sitzt</small></td></tr>
  <tr><td>☐ <b>Metall-Hohlraumdübel M6</b> für 12,5 mm Fermacell, dazu Gewindeschrauben M6 × 80 mit Scheibe</td><td class="n">12</td><td><small>F1 und F4, wo nur Fermacell ist. Dicke der Wandverkleidung beim ersten Loch messen. Rest zurückgeben</small></td></tr>
  <tr><td>☐ Unterlagen 1–10 mm (Keile oder Plättchen)</td><td class="n"></td><td class="n">1 Pack</td><td><small>Luft zur Rückwand, unebener Boden</small></td></tr>
  <tr><td>☐ Besenhalter zum Klemmen, Haken</td><td class="n">2 + 1</td><td class="n"></td><td><small>Wischer und Bügelbrett an Leiste H</small></td></tr><tr><td>☐ Hartwachsöl, Schleifpapier 180</td><td class="n"></td><td class="n">nach Wunsch</td><td><small>nicht nötig, macht das Holz aber abwischbar</small></td></tr></table>
  <p><small>Verzinkte Schrauben reichen innen. Gasteiger führt Edelstahl (Katalog S. 45, je 100 Stück): 5 × 80 54,10 € · 4,5 × 50 17,20 € · 4 × 25 9,70 € · 6 × 100 80,50 €.</small></p></div>

  <div class="page"><h2>Schnittliste</h2><table><tr><th>Teil</th><th>Was</th><th>mm</th><th class="n">Stück</th><th class="n">Länge</th><th>Bohren</th></tr>${partRows}</table>
  <h3>So aus den Stangen schneiden</h3><small>Gerechnet: ${R.trim} cm Anschnitt am Anfang, 3 mm je Sägeschnitt. Lange Teile zuerst. Anschlag einstellen, damit alle D gleich lang werden.</small>
  ${p.bars.P.map(r=>bar(r,'P')).join('')}${p.bars.L.map(r=>bar(r,'L')).join('')}</div>

  <div class="page"><h2>Bauen</h2><div class="cols"><div><h3>Werkstatt</h3><ol>
  <li><b>Anreißen:</b> gleiche Pfosten nebeneinander spannen, in einem Strich anreißen. Strich = Oberkante Auflage, gemessen <b>ab Unterkante Pfosten</b>:
  <table><tr><td><b>A</b> (F3, F4) zum rechten Fach</td><td>${marks('R',R.lt)}</td></tr><tr><td><b>A</b> (F3) zum mittleren Fach</td><td>${marks('L2',R.lt)}</td></tr><tr><td><b>B</b> (F2) zum mittleren Fach</td><td>${marks('L2',zB)}</td></tr><tr><td><b>B</b> (F1, F2) zum linken Fach</td><td>${marks('L1',zB)}</td></tr></table></li>
  <li><b>Auflagen D bohren:</b> Ø 5,5 durch die 54er-Breite, am besten mit Ständerbohrmaschine.</li>
  <li><b>Leitern bauen:</b> je zwei Pfosten flach hinlegen, 42 cm außen. Auflagen mit 5 × 80 anschrauben, im Pfosten Ø 3 vorbohren. An F2 und F3 auf beiden Seiten.</li>
  <li><b>Löcher versetzen:</b> Auflage auf der einen Seite mit dem 1,8er-Loch vorne, auf der anderen mit dem 3,6er-Loch vorne. So treffen sich die Schrauben nicht.</li>
  <li><b>Querriegel E</b> unten an F3 (zur Mitte) und F4 (zum Fach), direkt über der Fußleiste, mit je 4 Schrauben 4,5 × 50.</li>
  <li><b>Turm:</b> F3 und F4 mit den Fußleisten G verbinden, 5 × 80 von unten, Ø 3 vorbohren. Diagonalen messen.</li>
  <li><b>Oberteil:</b> F1 und F2 mit den Tragriegeln C verschrauben, durch den Pfosten von außen. C liegt innen an den Pfosten, unten bündig, und steht rechts ${f1(R.bay+R.px)} cm über F2 hinaus. Die untersten Auflagen liegen auf C auf.</li></ol></div>
  <div>${top}<small>Draufsicht auf ein Fach. Rot: Schrauben 5 × 80, Maße ab Pfosten-Außenkante.</small>
  <h3>Im Abstellraum (zu zweit)</h3><ol>
  <li><b>Ständer und Leitungen orten</b> (Rückwand: Zählerschrank und Heizung), Ständer anzeichnen. Beide Teile hineintragen.</li>
  <li><b>Ca. 35 cm vor der Endlage</b> aufstellen, weil hinten der Rohrverteiler stört. Turm rechts, Oberteil auf zwei Stützen (ca. ${f1(zB)} cm) halten.</li>
  <li>Riegel C von außen an F3 schrauben, je 2 Schrauben. Kopfleisten F oben auf alle Pfosten.</li>
  <li>Mit den Stützen nach hinten schieben: Hinterkante <b>${f1(p.pipe)} cm vor der Rohrwand</b>. Ins Lot stellen, unterlegen.</li>
  <li><b>Wandlöcher anzeichnen</b> durch die Pfosten. F4 auf ${w4.join(', ')} cm, F1 auf ${w1.join(', ')} cm Höhe.</li>
  <li><b>Ständer dahinter:</b> 6 × 100, Ø 4 vorbohren. <b>Nur Fermacell:</b> Regal vorziehen, Hohlraumdübel setzen und spreizen, zurückschieben, mit M6 × 80 anschrauben.</li>
  <li><b>F4 zuerst, dann F1.</b> Spalt an F1 satt unterlegen. <b>Erst danach die Stützen weg.</b></li>
  <li><b>Anschlag:</b> Box vorne bündig einsetzen, hinter dem Boxboden anzeichnen. Je Auflage eine 4 × 25, 1 cm vorstehen lassen.</li>
  <li>Leiste H an die linke Wand, Oberkante ca. 1,50 m, mit 5 × 80 in die Ständer.</li></ol></div></div>
  <h2>Später umbauen</h2><div class="cols"><div><table><tr><th>Boxhöhe</th>${R.boxH.map(h=>`<th class="n">${f1(h)}</th>`).join('')}</tr><tr><td><b>Fach mindestens</b></td>${R.boxH.map(h=>`<td class="n"><b>${Math.ceil((h+R.lt+0.3)/5)*5}</b></td>`).join('')}</tr></table></div>
  <div><small>Links und Mitte sind je ${p.top-R.zL} cm zu verteilen, rechts ${p.top-R.zR}. Auflagen auf gleicher Höhe anschrauben, Ø 3 vorbohren. Im Fach ist wenig Platz: Winkelvorsatz nehmen. Ohne Box: ein Brett 30 × 40 auf die Auflagen legen.</small></div></div>
  <p><small><b>Annahmen:</b> Rahmen nach Aufmaß vom 28.11. (Breite 108, mindestens 107,5 bestätigt, Rohre ${f1(p.pipe)}, Rohrverteiler ${f1(p.vtUK)}). Boxinhalte sind ein Vorschlag. Die Tragkraft ist überschlagen, kein Statiknachweis. An F1 hängen voll beladen (20 kg je Box) ca. 65 kg. Sechs Befestigungen tragen in 12,5 mm Fermacell laut Hersteller je 50 kg (Dübel).</small></p></div></body></html>`;
  await pg.setContent(html,{waitUntil:'load'});
  await pg.pdf({path:OUT,format:'A4',printBackground:true,margin:{top:'11mm',bottom:'13mm',left:'12mm',right:'12mm'},displayHeaderFooter:true,headerTemplate:'<span></span>',
    footerTemplate:'<div style="font-size:8px;width:100%;text-align:center;color:#666">Abstellraum · Seite <span class="pageNumber"></span>/<span class="totalPages"></span></div>'});
  console.log(OUT,p.m,p.eur,'5x80:',s80,'Wand',w1,w4);await b.close();
})();
