# Provinter – Abschlusspräsentation

Präsentation als Webseite, läuft vollständig offline.

## Starten

`index.html` doppelt anklicken (Chrome oder Edge). Ein Server ist nicht nötig.

Falls der Browser lokale Dateien blockiert, im Ordner starten:

```
python -m http.server 8000
```

und `http://localhost:8000` öffnen.

## Bedienung

| Taste | Wirkung |
|---|---|
| → ↓ Leertaste Bild↓ Enter, Klick | weiter (erst Aufbauschritte, dann nächste Folie) |
| ← ↑ Bild↑ Rücktaste, Klick ganz links | zurück |
| Ziffern + Enter | zu Folie n springen |
| Pos1 / Ende | erste / letzte Folie |
| F | Vollbild |
| B oder . | Schwarzbild (nochmal drücken oder Esc) |

Oben rechts steht die Seitenzahl („4 | 17“, auf der Titelfolie ausgeblendet). Die Adresse merkt sich Folie und Aufbauschritt (`index.html#3`, `index.html#8.2` = Folie 8, Schritt 2),
ein Neuladen bleibt also an derselben Stelle.
`index.html?standbild` zeigt alles ohne Animation (für Prüfbilder).

## Folien

1 Titel · 2 Fehlerliste heute · 3 Von Fenster zu Fenster · 4 Fünf Fenster · 5 Wissen in Köpfen ·
6 Überblick · 7 Alles an einem Ort · 8 Live · 9 Lernschleife · 10 Arbeitsplatz nach Maß · 11 KI-Assistent ·
12 Passt in Ihre IT · 13 Ausblick · 14 Fazit · 15 Team advinters · 16 Dank

Reserve für Fragen, nach dem Dank: 17 Wir haben noch mehr · 18 „Passt hier nicht“

### Live-Demo: zwei Momente, die sitzen müssen

1. Die Korrektur wirkt: offene Meldung zeigen, korrigieren, verarbeiten, zurück zur Liste. Die Meldung steht nicht mehr
   in der Ansicht der offenen Meldungen.
2. Der Vorschlag kommt: einen dokumentierten Lösungsweg freigeben, dann einen anderen Fall mit demselben Muster öffnen
   und den Smart Tag zeigen. Die Lernfälle davor dürfen vorbereitet sein.

Einmal ein Paket aufklappen, damit sichtbar ist, dass die einzelnen Meldungen noch da sind.

## Aufbau

- `index.html` – alle Folien
- `css/praesentation.css` – Gestaltung
- `js/deck.js` – Steuerung, Aufbauschritte, Skalierung der 16:9-Bühne
- `js/folien.js` – erzeugt Beispielinhalte (alte Fehlerliste, alte Fenster, Pakete, Gruppen je Fehlermeldung, Feature-Clips der Folie „Wir haben noch mehr“)
- `js/uebersicht.js` – Klick auf die Seitenzahl öffnet alle Folien als Vorschaubilder; Bild springt zur Folie, „6.1“ zum Aufbauschritt, Esc schließt
- `js/monitor.js` – Dankfolie: spielt `assets/video/provinter-tour.mp4` in einem schwebenden Fenster in Schleife
- `js/raum.js` – 3D-Ebenen: ruhige, unscharfe Kacheln am Rand und das weiche, matte P mit Schatten, das auf dem Fazit erscheint (Three.js r159, lokal unter `js/vendor/`)
  Das P steht nur auf dem Fazit und bewegt sich nicht; auf der Titelfolie atmen die Kacheln.
- `assets/brand/` – Logos, Wortmarke, advinters-Stern (auch Tab-Symbol), Schrift Barlow (SIL OFL)
- `assets/video/` – Aufnahme der echten Anwendung (Mock-Profil, Beispieldaten), 75 s, nahtlose Schleife
- `assets/personas/` – stilisierte 3D-Porträts der zwei Demo-Rollen (KI-generiert, keine Fotos)
- `assets/team/` – advinters-Logo, Teamfoto, freigestellt und schwarzweiß (`team-freigestellt.png`; Ausgangsbild `Team-Photo.jpeg`)
