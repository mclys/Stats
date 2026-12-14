# Stats

Een app voor statistische analyses die helpt de juiste analyse te kiezen.
Hij rekent op je eigen laptop: je data gaat nergens heen.
Gemaakt voor de Green en Black Belt-opleidingen van Lean Nederland.

**Stand:** stap 0 van het bouwplan. Deze versie test of de app op een laptop
start, zich laat installeren en zonder internet werkt. De analyses volgen.

![De app in stap 0](docs/schermafbeelding-stap0.png)

- Ontwerp: [docs/superpowers/specs/2026-12-14-statistiek-app-design.md](docs/superpowers/specs/2026-12-14-statistiek-app-design.md)
- Bouwplan stap 0: [docs/superpowers/plans/2026-12-14-stap0-installeerbare-schil.md](docs/superpowers/plans/2026-12-14-stap0-installeerbare-schil.md)

## Het adres aanzetten (eenmalig)

De app komt op `https://mclys.github.io/Stats/`. Daarvoor moet GitHub Pages
één keer aangezet worden:

1. Open de repository op GitHub en klik op **Settings**.
2. Klik in de zijbalk op **Pages**.
3. Kies onder **Build and deployment**, bij **Source**, voor **GitHub Actions**.
4. De publicatie van vóór het aanzetten is mislukt en moet één keer opnieuw
   gestart worden: klik op **Actions**, open de bovenste run, klik rechtsboven
   op **Re-run jobs** en kies **Re-run all jobs**.

Daarna zet elke wijziging op de hoofdbranch de nieuwe versie vanzelf online.
Het adres is openbaar bereikbaar voor wie het kent.

## Installeren op een laptop

Open het adres in Edge of Chrome. Verschijnt in het testrapport de knop
**Installeren**, klik daarop. De app staat daarna in het Startmenu en opent in
een eigen venster. Na de eerste keer werkt hij ook zonder internet.

## Zelf draaien en testen

Nodig: Node.js 22 en Python 3.13.

```bash
npm install
npm run dev
```

De eerste keer haalt `npm run dev` de rekenbibliotheken op (ongeveer 30 MB).

Tests:

```bash
npm test
```

De tests in een echte browser hebben de Chromium van Playwright nodig. Die
installeer je één keer:

```bash
npx playwright install chromium
```

```bash
npm run e2e
```

```bash
python -m venv .venv && .venv/bin/pip install -r engine/requirements.txt && (cd engine && ../.venv/bin/python -m pytest -q)
```

## Opbouw

| Map | Inhoud |
|---|---|
| `engine/stats_engine/` | De rekenkern: gewone Python, los van het scherm te testen |
| `src/engine/` | Start de rekenkern in de browser (Pyodide, in een achtergrondproces) |
| `src/shell/` | Het scherm van stap 0: de drie stappen en het testrapport |
| `scripts/` | Zet de rekenmotor en de bibliotheken naast de app, zodat niets van een server van derden komt |
| `e2e/` | Tests in een echte browser: starten, offline, installeren, nieuwe versie |
