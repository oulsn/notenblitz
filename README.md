# Notenblitz

Kleine React-App zum Notenlesen lernen (Violin- & Bassschlüssel), mit
Karteikasten-Lernsystem (Leitner) und Timer-basiertem Punktesystem.

Kinder üben, Noten auf beiden Notensystemen möglichst schnell zu erkennen.
Richtige und falsche Antworten wandern nach dem Leitner-Prinzip zwischen
Karteikästen, sodass schwierige Noten häufiger, bekannte seltener abgefragt
werden. Der Fortschritt wird lokal im Browser gespeichert (`localStorage`) –
es gibt kein Backend und keinen Server.

## Features

- Notenlesen in Violin- und Bassschlüssel, einzeln oder gemischt
- Zwei Schritte pro Note: erst den Namen antippen, dann die richtige Taste
  auf der Klaviatur
- Leitner-Karteikasten: falsch beantwortete Noten kommen häufiger dran
- Timer-basiertes Punktesystem (schnelle richtige Antworten zählen mehr)
- Runden mit 10, 15 oder 20 Übungen, jeweils mit eigenem Highscore
- Üben mit oder ohne Zeit und Punkte, Zeit pro Note einstellbar (5–30 s)
- Drei Farbschemata (Dunkel, Hell, Sepia), Rütteln abschaltbar
- Fortschritt bleibt im Browser erhalten, kein Login/Backend nötig

## Lokal entwickeln

```
npm install
npm run dev
```

## Für Deployment bauen

```
npm run build
```

Das Ergebnis liegt danach in `dist/` – das sind reine statische Dateien
(HTML/CSS/JS), die auf jedem Webserver funktionieren.

## Deployment: GitHub Pages

Das Repo enthält bereits einen Workflow
(`.github/workflows/deploy.yml`), der bei jedem Push auf `main`
automatisch baut und über GitHub Actions auf GitHub Pages veröffentlicht.

Einmalig einrichten:

1. Im GitHub-Repo unter **Settings → Pages** bei **Source** die Option
   **GitHub Actions** auswählen.
2. Auf `main` pushen (oder den Workflow unter **Actions** manuell über
   „Run workflow“ starten).
3. Nach dem Deploy ist die App unter der in **Settings → Pages**
   angezeigten URL erreichbar (z. B.
   `https://<user>.github.io/notenblitz/`).

## Deployment: Synology NAS

1. DSM → Paketzentrum → "Web Station" installieren (falls nicht vorhanden).
2. Freigabeordner anlegen, z. B. `web/notenschule`.
3. Inhalt von `dist/` (index.html + assets/) per File Station dort hochladen.
4. In Web Station einen virtuellen Host auf diesen Ordner zeigen lassen,
   oder direkt über die Standard-Webfreigabe erreichbar machen.
5. Optional: über DDNS + Reverse Proxy auch von außerhalb des
   Heimnetzes erreichbar machen.

## Lizenz

[GPL-3.0](LICENSE)
