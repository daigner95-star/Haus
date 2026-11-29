# Holzhaus mit Garten · 3D-Modell

Ein gemeinsames 3D-Modell von Haus und Garten:
- **Wohnung 1** im Erdgeschoss, mit unseren Einbau-Projekten
- **Wohnungen 2 und 3** als Maisonette in OG und DG
- **Garten:** Gelände nach Aufmaß, Terrasse, Hang zum Bach, Sichtschutz zum Nachbarn, Treppe zum Bach

Seite: `index.html`, der Garten-Teil liegt in `garten/garten.js`. three.js 0.147 (MIT-Lizenz) liegt lokal in `vendor/`, es werden keine externen Dienste geladen.

**Ansichten:** Außen, Puppenhaus (Dach und obere Geschosse ausgeblendet), Rundgang auf Augenhöhe (Handy: wischen und auf den Boden tippen, Computer: W A S D), Grundriss mit Flächen. Die Beispielmöblierung in OG und DG lässt sich ein- und ausblenden.

## Erdgeschoss (Wohnung 1)
Wände, Türen und Fenster stammen aus dem Fensterplan EG. Die Küche ist nach Fotos und Aufmaß gebaut. In der rechten Leiste stehen:
- **Ansichten:** Wohnraum, Essecke, Von vorne, Von oben, Linkes Fach, Küche, Kinderküche, Hängeregal, Kinderbett, Schiebetür, Abstellraum
- **Projekt 1 · Wohnzimmer-Einbauten:** Rückkasten mit Klappen, Trennwand mit Balken, Eckbank mit Rollkästen und Ablage, Ofen, Sofa und Tisch. Alle Regler und Schalter aus dem Einzelmodell sind übernommen.
- **Projekt 3 · Hängeregal über der Halbinsel:** zwei Varianten zum Umschalten. Standard ist der Hängeschrank (50 cm tief) mit zwei zu beiden Seiten offenen Nischen für Vasen, die zweite Variante ein offenes Regal im Stahlrahmen. Maße per Regler.
- **Projekt 6 · Schiebetür zwischen Flur und Eingang:** Öffnung nach Aufmaß (Wand links 45 cm, Öffnung 1,00 m). Türblatt aus einem Stück Eiche, geölt, mit Baumkante links und rechts, flurseitig an einer Flachstahl-Laufschiene, läuft nach rechts. Breite, Schwankung der Baumkante, Dicke und Überstand per Regler; geprüft werden Überdeckung, Durchgang, Platz zum Parken und Gewicht.
- **Projekt 5 · Abstellraum (Technik):** vier Modelle zum Umschalten, alle aus Holz und mit Euroboxen als Schubladen auf Leisten. D (Standard): raumhohes Regal über die ganze rechte Stirnwand vor den Rohren; zur Türwand eine Spalte bis zum Boden, zur Rückwand unten bis 1,15 m frei (40 cm Arbeitsraum vor dem Heizkreisverteiler, dort Wäscheständer 100 cm und Staubsauger 110 cm), darüber zwei Spalten; Bügelbrett (140 cm) und Wischer an der linken Wand. A: Regal an der Türwand, Hakenleiste an den Holzständern links. B: Maximal, also A mit Rollwagen vor dem Medienkasten (unter dem Zählerschrank, herausziehbar), Borden über dem Heizkreisverteiler und einer Kartonablage über der Tür. C: Regal an der Rückwand über dem Heizkreisverteiler, Türwand als Hängewand mit Hochboard. Raum, Tür, Zählerschrank, Heizkreisverteiler-Kasten, Steckdose und Rohre nach Aufmaß vom 28.11.; noch geschätzt sind nur die Höhe der Zählerschrank-Teile und die Tiefe des Rohrverteilers (Regler). Für jedes Modell wird der Arbeitsraum vor dem Heizkreisverteiler geprüft. Ansichten: Regal rechts, durch die Tür, Türwand, von oben.
- **Projekt 4 · Kinderbett in der Nische von Kinderzimmer 1:** Nische 1,99 × 1,25 m (Aufmaß), Matratze 190 × 120, Bettgitter mit runden Stäben vorne und hinten über die ganze Länge, darunter ein Auszug von Wand zu Wand (heute Stauraum, später Platz für eine Gästematratze 190 × 120 bis 20 cm Höhe), drei ruhige Bilder darüber. Kopfende umschaltbar, Maße per Regler.
- **Projekt 2 · Kinderküche an der Halbinsel:** Bank, Trittstufe und Kinder-Arbeitsplatz in einem (45 cm hoch, höchstens 40 cm tief, runde Ecken vorn). Ein Kind lässt sich stehend, sitzend oder schneidend zeigen.

`wohnzimmer.html` ist das ursprüngliche Einzelmodell der Wohnzimmer-Einbauten. Es bleibt zum Vergleich erhalten.

**Neues Projekt hinzufügen:** in `index.html` ein Modul nach dem Muster von `KK` (Kinderküche) anlegen: Maße `S`, Regler `sliderDefs`, `build()`, `report()`. Dazu eine eigene Gruppe in `G` und einen Abschnitt in `renderPanelEG()`.

## Garten
Oben auf **Garten** tippen. Das Haus ist dasselbe Modell wie in den Wohnungen, der Garten liegt drumherum und ist in allen 3D-Ansichten zu sehen. Im Rundgang geht es durch die Schiebetür auf die Terrasse. Im Bereich Garten startet der Rundgang draußen an der Einfahrt: begehbar sind Hof, Garten, Terrasse, Hang, Treppe zum Bach und Straße, über die Außentreppe der Laubengang und die Wohnungstüren. Beschriftungen, Sichtlinien und das Verschieben von Pflanzen gibt es nur im Bereich Garten.
- **Ansichten:** Übersicht, Draufsicht, Garten, Blick aus EG 1 und OG 1–3, vom Nachbarbalkon, von der Nachbarterrasse, vom Nachbargrund, Terrasse, Bachseite, vom Hang, Treppe. Dazu Sonnenstand per Regler, Sommer und Winter, Wuchsstadium.
- **Sichtschutz:** Varianten mit 2 m Grenzabstand (A, B, D) und unter 2 m, nur mit Zustimmung des Nachbarn (C, E, F, G, H). Pflanzen lassen sich ziehen. Berechnet wird, wie viel der Blickachsen Fenster → Nachbarbalkon bzw. Nachbarterrasse verdeckt ist, dazu Grenzabstand (Art. 47 AGBGB), Überhang und Abstand zur Hauswand.
- **Bachseite:** Terrassenmauer, Hang, Bach und Grenzen aus dem Aufmaß des Vermessers (16.01.2024, Höhen DHHN2016), als Dreiecksnetz hinterlegt. Seither Gebautes (Betonbalken, Geländer, Kalksteinmauer, Beet) nach Fotos vom 11.11.
- **Treppe zum Bach:** Beton-Blockstufen auf dem bestehenden Weg, mit Podesten in den Bögen. Stufenhöhe, Auftritt, Bogenradius und Breite sind einstellbar; geprüft werden Steigung, Auftritt, Schrittmaß, Trittfläche innen und Lauflänge, dazu ein Längsschnitt.
- **Annahmen:** Im Tab „Annahmen“ steht, was aus dem Aufmaß stammt, was am Meterstab abgelesen und was geschätzt ist. Nachbarhaus und Nachbarbalkon sind aus Fotos geschätzt.

- **Straßenseite (Tab „Straßenseite“):** Hof mit Pflaster, vier Beete (B1–B4) mit Fläche, Kiesbett mit Wärmepumpe, Nebengebäude, Betonpodest am Fuß der Außentreppe mit Sichtschutz über Eck, zur Grenze NW und an der Rückseite (2,5 m über dem Podest, ca. 3,0 m ab Gelände) (Stufen frei), Pavillon, Nachbarhaus NW mit Sitzplatz, Straße und Bahn. Grob nach Fotos vom 23.11., Grenze aus dem Kataster. Zaun zum Nachbarn NW planbar (Typ, Höhe, Beginn, Ende, Abstand); Planung: Staketenzaun Lärche, Staketen 2,5 × 4 cm mit 9 cm Lücke, 1,2 m hoch, 4-cm-Seite sichtbar, Tor 1,1 m vor dem Pavillon. Der Bauzaun (heute) ist als Typ wählbar. Beet B2 mit 45°-Kante ab 2,0 m vor der Hausfront. Berechnet wird, wie viel der Blickachsen von NW-Giebel (EG, OG, DG), Hausfront EG und Laubengang zu Haus NW, Garten NW, Straße oder Hof verdeckt ist. Ansichten: Straßenseite, Draufsicht Hof, Vom Laubengang, Blick NW-Giebel OG, Blick Kinderzimmer EG, Vom Garten NW, Von der Einfahrt.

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
