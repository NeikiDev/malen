# Malen

Ein kleines Skizzenbrett im Browser. Malen, Text setzen, einen Bereich auswählen und als Bild in die Zwischenablage kopieren, zum Beispiel um die Skizze an einen KI-Assistenten zu geben.

Alles läuft im Browser. Es gibt keinen Server, kein Konto und keinen Speicher: Nach dem Neuladen ist das Blatt wieder leer.

Die Seite lässt sich auf dem Handy zum Home-Bildschirm hinzufügen und startet dann wie eine App.

## Bedienung

| Aktion | Maus / Trackpad | Touch |
|---|---|---|
| Malen | Ziehen | Mit einem Finger ziehen |
| Text | Doppelklick, oder Werkzeug Text | Doppeltipp, oder Werkzeug Text |
| Gerade Linie | Shift halten beim Malen | |
| Bereich radieren | Radierer, Schalter Bereich, dann aufziehen, oder Shift halten beim Radieren | Radierer, Schalter Bereich, dann aufziehen |
| Pfeil, Rechteck | Werkzeug wählen, dann ziehen | Werkzeug wählen, dann ziehen |
| Bild einfügen | Cmd/Strg + V, Datei aufs Blatt ziehen, oder Knopf Bild | Knopf Bild |
| Text oder Bild verschieben | Werkzeug Text, dann ziehen | Werkzeug Text, dann ziehen |
| Blatt verschieben | Scrollen (zwei Finger), mittlere Maustaste | Zwei Finger ziehen |
| Zoomen | Knöpfe rechts, `+` / `-`, `0` für 100 %, Pinch, oder Cmd/Strg + Scrollen | Knöpfe rechts, oder Pinch |
| Bereich kopieren | Cmd/Strg + S, dann Bereich aufziehen | Knopf Kopieren, dann Bereich aufziehen |
| Alles kopieren | Cmd/Strg + C | Kopieren, dann Alles kopieren |
| Teilen (zum Beispiel an die Claude App) | Knopf Teilen, falls das Kopieren nicht klappt und der Browser Teilen kann | Kopieren, Bereich aufziehen, dann Teilen |
| Menü | Rechtsklick | Lange drücken |
| Bild oder Text nach vorn, nach hinten, löschen | Rechtsklick auf Bild oder Text | Lange auf Bild oder Text drücken |
| Rückgängig | Cmd/Strg + Z, mit Shift wiederholen | Knopf oben links |

Weitere Tasten: `P` Stift, `E` Radierer, `T` Text, `A` Pfeil, `R` Rechteck, `+` / `-` Zoom, `0` Zoom 100 %, `Esc` abbrechen.

## Entwicklung

```bash
npm install
npm run dev
```

```bash
npm run build
```

Der Tab-Titel und die rechte untere Ecke der Seite zeigen den kurzen Git-Hash des ausgelieferten Commits.

Stack: React 19, Vite 8, TypeScript. Keine weiteren Laufzeit-Abhängigkeiten.

## Deployment (Cloudflare)

Das Projekt ist eine statische Seite. `wrangler.jsonc` liefert den Ordner `dist` als Workers Static Assets aus. Die Datei `public/_headers` setzt die Sicherheits-Header (CSP und weitere).

In Cloudflare unter Workers & Pages das Git-Repository importieren:

- Build command: `npm run build`
- Deploy command: `npx wrangler deploy`

Danach die eigene Domain als Custom Domain am Worker eintragen.
