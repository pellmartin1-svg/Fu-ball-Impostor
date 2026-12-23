# ⚽ Fußball Impostor

Partyspiel für Fußball-Fans: Alle kennen den gesuchten Fußballer, nur der **Impostor** bekommt bloß einen Hinweis. Ein Handy wird reihum gegeben, jeder zieht seine Karte hoch, und dann wird diskutiert.

## Regeln

1. Ball-Knowledge-Level wählen und die Namen der Mitspieler eintragen.
2. Das Handy geht reihum. Jeder zieht seine Karte hoch, merkt sich den Fußballer (oder sieht **IMPOSTOR** mit Hinweis), lässt los und gibt weiter.
3. Reihum nennt jeder einen Begriff zum Fußballer. Danach wird abgestimmt.
4. Der **Impostor gewinnt**, wenn er nicht rausgewählt wird oder am Ende den Fußballer errät.

| Level  | Fußballer                      | Hinweis für den Impostor |
| ------ | ------------------------------ | ------------------------ |
| Leicht | nur Weltstars (Tier 1)         | konkret (z. B. Nation)   |
| Mittel | Tier 1 + 2                     | Eigenschaft / Spielstil  |
| Hoch   | vor allem Tier 2 + 3 (Nische)  | abstrakte Assoziation    |

## Auf dem Handy starten

```bash
npm install
npx expo start
```

Dann den QR-Code mit **Expo Go** scannen (iOS: Kamera-App, Android: Expo-Go-App). Handy und Rechner müssen im selben WLAN sein. Klappt das nicht, hilft `npx expo start --tunnel`.

## Web-App (offline, ohne Computer)

Die App läuft auch als installierbare Web-App: **https://pellmartin1-svg.github.io/Fu-ball-Impostor/**

1. Den Link auf dem iPhone in **Safari** öffnen
2. Auf „Teilen“ tippen, dann **„Zum Home-Bildschirm“**
3. Die App über das neue Icon starten. Nach dem ersten Öffnen läuft sie auch ohne Internet.

Bei jedem Push auf `main` baut GitHub Actions die Web-App neu und veröffentlicht sie (`.github/workflows/deploy-web.yml`). Lokal bauen: `npm run build:web` (Ergebnis in `dist/`).

## Spielerdatenbank

- Rohdaten: `src/data/raw/*.json`, ein Eintrag pro Zeile:
  `{"name":"Kylian Mbappé","tier":1,"hints":["Frankreich","Stürmer","Schildkröte"]}`
- `tier`: 1 = kennt jeder, 2 = Fußballfan, 3 = Ball Knowledge
- `hints`: genau 3 Hinweise, von leicht (konkret) bis schwer (abstrakt). Ein Hinweis soll passen, den Spieler aber **nicht eindeutig verraten**.
- Nach jeder Änderung `npm run validate-players` ausführen. Das prüft Duplikate, Pflichtfelder und ob ein Hinweis Teile des Namens enthält, und schreibt `src/data/players.json`, die Datei, die die App lädt.

## Entwicklung

```bash
npm test            # Spiellogik-Tests
npm run typecheck   # TypeScript
npx expo lint       # Lint
```

Aufbau: `src/app/` (Screens: Setup, Karten, Auflösung), `src/components/` (Swipe-Karte, Animationen), `src/game/` (Logik, Speicher), `src/data/` (Datenbank), `scripts/` (Validierung).
