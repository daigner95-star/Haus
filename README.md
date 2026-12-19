# Holzhaus mit Garten · 3D-Modell

Ein gemeinsames 3D-Modell von Haus und Garten:
- **Wohnung 1** im Erdgeschoss, mit unseren Einbau-Projekten
- **Wohnungen 2 und 3** als Maisonette in OG und DG
- **Garten:** Gelände nach Aufmaß, Terrasse, Hang zum Bach, Sichtschutz zum Nachbarn, Treppe zum Bach

Seite: `index.html`, der Garten-Teil liegt in `garten/garten.js`. three.js 0.147 (MIT-Lizenz) liegt lokal in `vendor/`, es werden keine externen Dienste geladen.

**Ansichten:** Außen, Puppenhaus (Dach und obere Geschosse ausgeblendet), Rundgang auf Augenhöhe (Handy: wischen und auf den Boden tippen, Computer: W A S D), Grundriss mit Flächen. Die Beispielmöblierung in OG und DG lässt sich ein- und ausblenden.

## Erdgeschoss (Wohnung 1)
Wände, Türen und Fenster stammen aus dem Fensterplan EG. Die Küche ist nach Fotos und Aufmaß gebaut. In der rechten Leiste stehen:
- **Ansichten:** Wohnraum, Essecke, Von vorne, Von oben, Linkes Fach, Küche, Kinderküche
- **Projekt 1 · Wohnzimmer-Einbauten:** Rückkasten mit Klappen, Trennwand mit Balken, Eckbank mit Rollkästen und Ablage, Ofen, Sofa und Tisch. Alle Regler und Schalter aus dem Einzelmodell sind übernommen.
- **Projekt 3 · Hängeregal über der Halbinsel:** zwei Varianten zum Umschalten. Standard ist der Hängeschrank (50 cm tief) mit zwei zu beiden Seiten offenen Nischen für Vasen, die zweite Variante ein offenes Regal im Stahlrahmen. Maße per Regler.
- **Projekt 2 · Kinderküche an der Halbinsel:** Bank, Trittstufe und Kinder-Arbeitsplatz in einem (45 cm hoch, höchstens 40 cm tief, runde Ecken vorn). Ein Kind lässt sich stehend, sitzend oder schneidend zeigen.

`wohnzimmer.html` ist das ursprüngliche Einzelmodell der Wohnzimmer-Einbauten. Es bleibt zum Vergleich erhalten.

**Neues Projekt hinzufügen:** in `index.html` ein Modul nach dem Muster von `KK` (Kinderküche) anlegen: Maße `S`, Regler `sliderDefs`, `build()`, `report()`. Dazu eine eigene Gruppe in `G` und einen Abschnitt in `renderPanelEG()`.

## Garten
Oben auf **Garten** tippen. Das Haus ist dasselbe Modell wie in den Wohnungen, der Garten liegt drumherum und ist in allen 3D-Ansichten zu sehen. Im Rundgang geht es durch die Schiebetür auf die Terrasse. Beschriftungen, Sichtlinien und das Verschieben von Pflanzen gibt es nur im Bereich Garten.
- **Ansichten:** Übersicht, Draufsicht, Garten, Blick aus EG 1 und OG 1–3, vom Nachbarbalkon, von der Nachbarterrasse, vom Nachbargrund, Terrasse, Bachseite, vom Hang, Treppe. Dazu Sonnenstand per Regler, Sommer und Winter, Wuchsstadium.
- **Sichtschutz:** Varianten mit 2 m Grenzabstand (A, B, D) und unter 2 m, nur mit Zustimmung des Nachbarn (C, E, F, G, H). Pflanzen lassen sich ziehen. Berechnet wird, wie viel der Blickachsen Fenster → Nachbarbalkon bzw. Nachbarterrasse verdeckt ist, dazu Grenzabstand (Art. 47 AGBGB), Überhang und Abstand zur Hauswand.
- **Bachseite:** Terrassenmauer, Hang, Bach und Grenzen aus dem Aufmaß des Vermessers (16.01.2024, Höhen DHHN2016), als Dreiecksnetz hinterlegt. Seither Gebautes nach Fotos: Betonbalken, Geländer und die vier Jurakalk-Mauern mit den Beeten dahinter. Mauer 1 und 2 stehen südöstlich der Treppe untereinander, Mauer 3 setzt unten die alte Betonmauer bis zum Zaun fort, Mauer 4 steht nordwestlich an der Bergseite des alten Wegs bis zum Steinhaufen am Bach. Lage und Höhe von Mauer 2–4 sind geschätzt und im Tab „Annahmen“ einstellbar. Den Mauerfuß von Mauer 3 und 4 liefert das Aufmaß.
- **Treppe zum Bach:** Leisten- oder Kantensteine als Stirn, Terrassenplatten als Auftritt, im Verlauf der alten Treppe: ein Lauf vom Podest bis zum Weg am Fuß von Mauer 4 mit Wendelstufen im ersten Bogen, im Weg an Mauer 4 wenige Stufen auf der heutigen Weghöhe, am Wegende hinunter auf die Ebene am Bach. Alle Steigungen sind gleich hoch. Der Auftritt ergibt sich aus der Länge des alten Verlaufs, die Ziel-Steigung legt die Zahl der Stufen fest. Vorschlag: 29 × 16,1 cm bei 30 cm Auftritt, Schrittmaß 62 cm. Geplant waren 18 / 27; auf dem alten Verlauf ergäbe das 33 cm Auftritt und 69 cm Schrittmaß. Oben ein Podest mit 2 % Gefälle wie die Terrasse, 11 cm unter OK Betonbalken: bündig mit dem Giebelboden, eine Stufe von 15 cm zur Terrasse. Die Terrasse liegt an der Schiebetür auf Höhe der Alu-Leiste = EG-Fußboden, 18 cm über dem Giebelboden. Geprüft werden Steigung, Auftritt, Schrittmaß, Wendelstufen innen und außen, Lauflänge, Anschlüsse oben, Platz unten und die Abweichung vom Weg an Mauer 4. Ein Vergleich zeigt andere Stufenzahlen, dazu ein Längsschnitt.
- **Sauna am Bach:** Tab „Sauna“. Blockbohlen-Sauna aus dem Modell „Sauna – 3D-Planung“ (2,2 × 3,4 m, Vorraum, Satteldach) auf der Ebene am Bach zwischen Mauer 3 und Bach, Fußboden 741,30 m ü. NHN (1,30 m tiefer als ohne Aushub, Gelände wird abgegraben, Höhe per Regler). Längs zum Bach, Tür nach Nordwest zur Treppe, Bänke an der Mauerseite, Fenster zum Bach. Abstand zu Mauerfuß und Grenze, Drehung, Maße, Dach, Fenster, Ofen und Fußbodenhöhe sind einstellbar. Geprüft werden Abstände zu Mauer, Grenze, Böschungskante und Wasser, Aushub, Stufen zur Tür, Wandhöhe zur Grenze und Rauminhalt.
- **Annahmen:** Im Tab „Annahmen“ steht, was aus dem Aufmaß stammt, was am Meterstab abgelesen und was geschätzt ist. Nachbarhaus und Nachbarbalkon sind aus Fotos geschätzt.

Gartenkoordinaten: „vor Giebel“ = Abstand von der Südost-Hauswand Richtung Nachbar, „ab Gartenecke“ = Abstand von der Hausecke Süd Richtung Straße. Umrechnung ins Hausmodell: Gartenkoordinate = Hauskoordinate x − 13,54 m; Höhe 0 im Garten = Gelände am Südost-Giebel, 0,25 m unter FFB EG. Der Sonnenstand wird für Datum und Uhrzeit (Regler im Garten) mit der auf etwa 1 km gerundeten Lage des Hauses gerechnet, mit Sommerzeit. Sommer/Winter stellt Laub und Datum (21. Juni bzw. 21. Dezember) um. Eigene Pflanzanordnungen speichert der Browser.

## Garage (Garten → Reiter „Garage“)
- Innenausbau nach Plan: außen 6,00 × 8,33 m, Dach 26°, Technikraum 1,88 × 3,66 m am Hausgiebel, Toröffnung 3,74 m in der Hofwand.
- Zwei Kammerl an der Straßenseite (je 2,75 × 2,00 m, nach dem Kammerl-Planer), nicht mit der Garage verbunden.
- Drei Torvarianten (Sektionaltor, Sektionaltor in Dachneigung, Rolltor), jeweils mit dem Platz, den das offene Tor braucht, und der Fläche für einen Lagerboden.
- Tesla Model Y (4,79 × 1,92 m, mit Spiegeln 2,13 m) mit Türwinkeln, Heckklappe und Ladekabel bis zur Wallbox; Ausguss und Wallbox nach Aufmaß.
- Werkbank Entwurf 6 mit allen fünf Modulen, an einer Wand oder frei: in der Ansicht ziehen oder „In die Mitte“.
- Hubboden über dem Auto (nur mit Rolltor): Version A ein großer Boden, Version B drei schmale Böden, jeweils mit Kurbel absenkbar.
- Offene Maße stehen im Reiter unter „Offene Maße“.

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
