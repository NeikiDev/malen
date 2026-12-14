# malen

Ein kleines Skizzenbrett im Browser. Malen, Text setzen, einen Bereich auswählen und als Bild in die Zwischenablage kopieren, zum Beispiel um die Skizze an einen KI-Assistenten zu geben.

Alles läuft im Browser. Es gibt keinen Server, kein Konto und keinen Speicher: Nach dem Neuladen ist das Blatt wieder leer.

## Bedienung

| Aktion | Maus / Trackpad | Touch |
|---|---|---|
| Malen | Ziehen | Mit einem Finger ziehen |
| Text | Doppelklick, oder Werkzeug Text | Doppeltipp, oder Werkzeug Text |
| Text verschieben | Werkzeug Text, dann Text ziehen | Werkzeug Text, dann Text ziehen |
| Blatt verschieben | Scrollen (zwei Finger), mittlere Maustaste | Zwei Finger ziehen |
| Zoomen | Pinch, oder Cmd/Strg + Scrollen | Pinch |
| Bereich kopieren | Cmd/Strg + S, dann Bereich aufziehen | Knopf Kopieren, dann Bereich aufziehen |
| Alles kopieren | Cmd/Strg + C | Kopieren, dann Alles kopieren |
| Menü | Rechtsklick | |
| Rückgängig | Cmd/Strg + Z, mit Shift wiederholen | Knopf oben links |

Weitere Tasten: `P` Stift, `E` Radierer, `T` Text, `Esc` abbrechen.

## Entwicklung

```bash
npm install
npm run dev
```

```bash
npm run build
```

Stack: React 19, Vite 8, TypeScript. Keine weiteren Laufzeit-Abhängigkeiten.

## Deployment (Cloudflare)

Das Projekt ist eine statische Seite. `wrangler.jsonc` liefert den Ordner `dist` als Workers Static Assets aus. Die Datei `public/_headers` setzt die Sicherheits-Header (CSP und weitere).

In Cloudflare unter Workers & Pages das Git-Repository importieren:

- Build command: `npm run build`
- Deploy command: `npx wrangler deploy`

Danach die eigene Domain als Custom Domain am Worker eintragen.
