# Provinter – Abschlusspräsentation

Präsentation als Webseite, läuft vollständig offline.

## Starten

`index.html` doppelt anklicken (Chrome oder Edge). Ein Server ist nicht nötig.

Falls der Browser lokale Dateien blockiert, im Ordner starten:

```
python -m http.server 8000
```

und `http://localhost:8000` öffnen.

**Für die Dankfolie den Server verwenden:** Nur dann läuft das Provinter-Video auf dem gebogenen 3D-Monitor.
Direkt aus dem Dateisystem geöffnet erlaubt der Browser WebGL keinen Zugriff auf das Video; die Folie zeigt es dann flach.

## Bedienung

| Taste | Wirkung |
|---|---|
| → ↓ Leertaste Bild↓ Enter, Klick | weiter (erst Aufbauschritte, dann nächste Folie) |
| ← ↑ Bild↑ Rücktaste, Klick ganz links | zurück |
| Ziffern + Enter | zu Folie n springen |
| Pos1 / Ende | erste / letzte Folie |
| F | Vollbild |
| B oder . | Schwarzbild (nochmal drücken oder Esc) |

Oben rechts steht die Seitenzahl („4 | 16“, auf der Titelfolie ausgeblendet). Die Adresse merkt sich Folie und Aufbauschritt (`index.html#3`, `index.html#8.2` = Folie 8, Schritt 2),
ein Neuladen bleibt also an derselben Stelle.
`index.html?standbild` zeigt alles ohne Animation (für Prüfbilder).

## Folien

1 Titel · 2 Fehlerliste heute · 3 Fenster · 4 Wissen in Köpfen · 5 Wende · 6 Überblick · 7 Ein Klick ·
8 Lernschleife · 9 Live · 10 Arbeitsplatz nach Maß · 11 KI-Assistent · 12 Passt in Ihre IT · 13 USP ·
14 Team advinters · 15 Wir haben noch mehr · 16 Dank

## Aufbau

- `index.html` – alle Folien
- `css/praesentation.css` – Gestaltung
- `js/deck.js` – Steuerung, Aufbauschritte, Skalierung der 16:9-Bühne
- `js/folien.js` – erzeugt Beispielinhalte (alte Fehlerliste, alte Fenster, Pakete, Gruppen je Fehlermeldung, Feature-Clips der Folie „Wir haben noch mehr“)
- `js/monitor.js` – Dankfolie: 34-Zoll-Ultrawide aus weißem Ton (gebogenes 21:9-Panel), spielt `assets/video/provinter-tour.mp4` in Schleife
- `js/raum.js` – 3D-Ebenen: ruhige, unscharfe Kacheln am Rand und das weiche, matte P mit Schatten, das ab der Wende erscheint (Three.js r159, lokal unter `js/vendor/`)
  Das P steht nur auf den Aussagefolien (Wende, Alleinstellung, Dank) und bewegt sich nicht; auf der Titelfolie atmen die Kacheln.
- `assets/brand/` – Logos, Wortmarke, advinters-Stern (auch Tab-Symbol), Schrift Barlow (SIL OFL)
- `assets/video/` – Aufnahme der echten Anwendung (Mock-Profil, Beispieldaten), 75 s, nahtlose Schleife
- `assets/personas/` – stilisierte 3D-Porträts der zwei Demo-Rollen (KI-generiert, keine Fotos)
- `assets/team/` – advinters-Logo, Teamfoto, freigestellt und schwarzweiß (`team-freigestellt.png`; Ausgangsbild `Team-Photo.jpeg`)
