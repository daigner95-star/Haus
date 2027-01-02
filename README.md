# Holzhaus mit Garten · 3D-Modell

Ein gemeinsames 3D-Modell von Haus und Garten:
- **Wohnung 1** im Erdgeschoss, mit unseren Einbau-Projekten
- **Wohnungen 2 und 3** als Maisonette in OG und DG
- **Garten:** Gelände nach Aufmaß, Terrasse, Hang zum Bach, Sichtschutz zum Nachbarn, Treppe zum Bach

Seite: `index.html`, der Garten-Teil liegt in `garten/garten.js`, das Tonnenhaus in `garten/tonnenhaus.js`. three.js 0.147 (MIT-Lizenz) liegt lokal in `vendor/`, es werden keine externen Dienste geladen.

**Ansichten:** Außen, Puppenhaus (Dach und obere Geschosse ausgeblendet), Rundgang auf Augenhöhe (Handy: wischen und auf den Boden tippen, Computer: W A S D), Grundriss mit Flächen. Die Beispielmöblierung in OG und DG lässt sich ein- und ausblenden.

## Erdgeschoss (Wohnung 1)
Wände, Türen und Fenster stammen aus dem Fensterplan EG. Die Küche ist nach Fotos und Aufmaß gebaut. In der rechten Leiste stehen:
- **Ansichten:** Wohnraum, Essecke, Von vorne, Von oben, Linkes Fach, Küche, Kinderküche, Hängeregal, Stuckleiste
- **Projekt 1 · Wohnzimmer-Einbauten:** Rückkasten mit Klappen, Trennwand mit Balken, Eckbank mit Rollkästen und Ablage, Ofen, Sofa und Tisch. Alle Regler und Schalter aus dem Einzelmodell sind übernommen.
- **Projekt 3 · Hängeregal über der Halbinsel:** zwei Varianten zum Umschalten. Standard ist der Hängeschrank (50 cm tief) mit zwei zu beiden Seiten offenen Nischen für Vasen, die zweite Variante ein offenes Regal im Stahlrahmen. Maße per Regler.
- **Projekt 8 · Stuckleiste mit LED und Vorhang:** fertiges L-Profil (15 cm hoch, Fuß 3 cm) an der Decke entlang Fensterwand und Akzentwand, 17,5 cm vor der Wand. Eine Trägerplatte (13,5 × 2 cm) wird in die Betondecke geschraubt (27 Schrauben) und trägt Vorhangschiene (Interdeco PRIMAX 240 + 540 cm) und LED-Profil (meine-LEDs, Aufputz Flach). Die Leiste (6 Stücke à 2 m) wird direkt davor durch den Fuß an die Decke geschraubt, nur über dem Hochschrank geklebt. Die Leiste läuft vor dem Pfosten durch bis zur Außenwand über dem Hochschrank; Platte, LED und Schiene enden am Pfosten und beginnen dahinter neu. Wandlängen gemessen. Strom: Taster und Eltako-Dimmer im Verteiler bleiben, neuer 24-V-Trafo (mind. 150 W, Phasenabschnitt) hinter der Leiste. Im Panel: Schnitt, Zuschnittliste, Stöße, Bohrplan, Abgleich mit den Bestellungen. Vorhang olivgrün in 6 Teilen (je Öffnung zwei). Zuschnitt- und Packliste als PDF: `node projekte/stuckleiste/pdf.js` → `projekte/stuckleiste/Stuckleiste-Zuschnitt-und-Packliste.pdf` (Maße direkt aus dem Modell). Strom: Trafo und Dose sitzen am Flurende hinter der Leiste, eine 24-V-Leitung versorgt alle Streifen parallel; Schaltplan im Panel und in der PDF. Gedimmt wird mit einem Shelly 0/1-10V in der Dose; die drei vorhandenen Taster bleiben. Der Deckenbalken kommt in 1–2 Jahren.
- **Projekt 5 · Abstellraum (Technik):** vier Modelle zum Umschalten. D (Standard) ist ein Regal aus gehobelten Leisten (Pfosten 35/54, Auflagen 20/54, keine Platten) über die ganze rechte Stirnwand vor den Rohren. An der Türwand steht ein Turm ab Boden, zur Rückwand hin beginnen zwei Spalten bei 1,20 m. Darunter bleiben Arbeitsraum vor dem Heizkreisverteiler, Wäscheständer und Staubsauger. Boxhöhe, Fachhöhe (5-cm-Raster) und Inhalt je Fach sind im Modell einstellbar, dauerhaft über `COLS0` im Modul `AR`. Einkaufs- und Schnittliste nach Katalog Gasteiger 2026: `projekte/abstellraum/Abstellraum-Einkauf-und-Zuschnitt.pdf`, erzeugt mit `node projekte/abstellraum/pdf.js`. A, B und C sind ältere Varianten aus Platten.
- **Projekt 7 · Holzlager unter Außentreppe und Laubengang (außen, Straßenseite):** zwei Varianten zum Umschalten. A: Palettengasse an der Wand ohne Pfosten, Einfahrt mit dem Hubwagen von links (Haustür), Gitterboxen oder gestapelte Paletten. B: festes Regal aus Lärche, von Hand befüllt, hoch unter der Treppe und zwischen den Fenstern, niedrig unter den Fenstern. Beide mit Pultdach unter der Treppe. Die Fenster bleiben frei. Ansicht „von vorne“ mit Schnitt an der Beetkante.
- **Projekt 2 · Kinderküche an der Halbinsel:** Bank, Trittstufe und Kinder-Arbeitsplatz in einem (45 cm hoch, höchstens 40 cm tief, runde Ecken vorn). Ein Kind lässt sich stehend, sitzend oder schneidend zeigen.

`wohnzimmer.html` ist das ursprüngliche Einzelmodell der Wohnzimmer-Einbauten. Es bleibt zum Vergleich erhalten.

**Neues Projekt hinzufügen:** in `index.html` ein Modul nach dem Muster von `KK` (Kinderküche) anlegen: Maße `S`, Regler `sliderDefs`, `build()`, `report()`. Dazu eine eigene Gruppe in `G` und einen Abschnitt in `renderPanelEG()`.

## Garten
Oben auf **Garten** tippen. Das Haus ist dasselbe Modell wie in den Wohnungen, der Garten liegt drumherum und ist in allen 3D-Ansichten zu sehen. Im Rundgang geht es durch die Schiebetür auf die Terrasse. Beschriftungen, Sichtlinien und das Verschieben von Pflanzen gibt es nur im Bereich Garten.
- **Ansichten:** Übersicht, Draufsicht, Garten, Blick aus EG 1 und OG 1–3, vom Nachbarbalkon, von der Nachbarterrasse, vom Nachbargrund, Terrasse, Bachseite, vom Hang, Treppe. Dazu Sonnenstand per Regler, Sommer und Winter, Wuchsstadium.
- **Sichtschutz:** Varianten mit 2 m Grenzabstand (A, B, D) und unter 2 m, nur mit Zustimmung des Nachbarn (C, E, F, G, H). Pflanzen lassen sich ziehen. Berechnet wird, wie viel der Blickachsen Fenster → Nachbarbalkon bzw. Nachbarterrasse verdeckt ist, dazu Grenzabstand (Art. 47 AGBGB), Überhang und Abstand zur Hauswand.
- **Bachseite:** Terrassenmauer, Hang, Bach und Grenzen aus dem Aufmaß des Vermessers (16.01.2024, Höhen DHHN2016), als Dreiecksnetz hinterlegt. Seither Gebautes (Betonbalken, Geländer, Kalksteinmauer, Beet) nach Fotos vom 11.11.
- **Treppe zum Bach:** Beton-Blockstufen auf dem bestehenden Weg, mit Podesten in den Bögen. Stufenhöhe, Auftritt, Bogenradius und Breite sind einstellbar; geprüft werden Steigung, Auftritt, Schrittmaß, Trittfläche innen und Lauflänge, dazu ein Längsschnitt.
- **Annahmen:** Im Tab „Annahmen“ steht, was aus dem Aufmaß stammt, was am Meterstab abgelesen und was geschätzt ist. Nachbarhaus und Nachbarbalkon sind aus Fotos geschätzt.
- **Tonnenhaus:** Mülltonnenhäuschen im Beet B4 an der Straße, übernommen aus dem Tonnenhaus-Planer (Bauarten A–F, Material, Tonnen, Waschplatz). Im Modell ziehen verschiebt es, ein Fach antippen öffnet es. Lage, Drehung und Abstände per Regler, dazu Prüfungen gegen Pflaster, Straße, Zaun, Mast, Pavillon und Durchfahrt.
- **Zaun NW zur Straße (Bestand):** Er endet auf unserem Grund und bleibt. Gemessen: Zaunpfosten und Laterne je 2,00 m von der Pflasterkante, Zaunpfosten 0,80 m vom Asphalt, Höhe 1,10 m geschätzt. In der Flucht des Zauns steht ein alter Grenzstein, 1,50 m von der Pflasterkante. Er passt nicht zum Kataster. Bis zur Klärung prüft das Modell: neben dem Stein höchstens 1,50 m tief oder ganz dahinter. Im Reiter Tonnenhaus einstellbar. Die Grenze im Modell ist weiterhin die aus dem Kataster.
- **Hofzaun mit Tor:** Vier Verläufe zur Straße im Vergleich, mit elektrischem Dreh- oder Schiebetor und Gehtür. A blau (Tor an der Straße), B rot (zurückgesetzt), C grün (gerade zur Garage) nach Skizze, auf etwa 20 cm genau übertragen; D (Schiebetor ins Beet) ist ein eigener Vorschlag. Torweite, Lage, Öffnungsrichtung und Höhe sind einstellbar. Geprüft werden Platz vor dem Tor, Schwenkbereich, Rücklauf, Tonnenhaus, Stellplatz 1 und der Fahrweg in die Garage. Der Zaun NW reicht jetzt bis zum Zaun der Schwiegereltern.

Gartenkoordinaten: „vor Giebel“ = Abstand von der Südost-Hauswand Richtung Nachbar, „ab Gartenecke“ = Abstand von der Hausecke Süd Richtung Straße. Umrechnung ins Hausmodell: Gartenkoordinate = Hauskoordinate x − 13,54 m; Höhe 0 im Garten = Gelände am Südost-Giebel, 0,25 m unter FFB EG. Der Sonnenstand wird für Datum und Uhrzeit (Regler im Garten) mit der auf etwa 1 km gerundeten Lage des Hauses gerechnet, mit Sommerzeit. Sommer/Winter stellt Laub und Datum (21. Juni bzw. 21. Dezember) um. Eigene Pflanzanordnungen speichert der Browser.

## Veröffentlichen (GitHub Pages)
Settings → Pages → *Deploy from a branch* → Branch wählen (z. B. `main`), Ordner `/ (root)`.

## Datengrundlage
- Maße aus dem Werkplan der Zimmerei (08/2025). Wohnung 3 ist das Spiegelbild von Wohnung 2.
- EG-Aufmaß: Schlafzimmer an der Gartenwand innen 4,03 m. Akzentwand bis Pfosten 2,44 m. Halbinsel 2,46 m, Platte 99 × 91 cm. Abstand zur Schrankzeile 1,17 m. Stirnseite bis Schiebetür 1,16 m. Hochschränke 124 × 59 × 225 cm.
- PV-Anlage: Trina Vertex S+ 440 W (1762 × 1134 × 30 mm), hochkant. Straßenseite ganz belegt, je Haushälfte 7 × 3 Module mit einem Ziegelstreifen in der Mitte (Foto). Gartenseite im gleichen Raster neben dem Zwerchgiebel, an den Kehlen getreppt; der Zwerchgiebel selbst ist frei. Im Modell 42 + 24 = 66 Module (ca. 29 kWp), Gartenseite nach dem Dachfoto geschätzt.
- Giebelüberstand 1,55 m, abgeleitet aus dem PV-Foto (2 × 7 Module passen sonst nicht aufs Dach).
- Annahmen in OG und DG: Balkon OG tiefer Teil 2,55 m, flacher Teil ca. 0,98 m. Balkon DG 2,55 m unter dem Zwerchgiebel.
- Fassade, Dach, Laubengang und Außentreppe nach Außenfotos.
- Wohnfläche Wohnung 2 und 3 laut Ausschreibung 94 m² (inkl. anteiligem Balkon).

Keine Adresse, keine Koordinaten, keine Namen im Repo.
