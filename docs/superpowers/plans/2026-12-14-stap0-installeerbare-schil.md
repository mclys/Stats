# Stap 0: installeerbare schil — Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** An installable, offline-capable web app shell that starts the Python statistics engine in the browser and shows a test report, so it can be tried on a locked-down work laptop before any analysis is built on it.

**Architecture:** A static Vite + React + TypeScript app. A web worker loads Pyodide and the libraries from files served next to the app (never a third-party server), unpacks our own Python package `stats_engine`, and exposes one JSON-in/JSON-out entry point. A service worker precaches everything so the app starts offline. GitHub Actions builds and publishes to GitHub Pages.

**Tech Stack:** Vite 8, React 19, TypeScript, vite-plugin-pwa 2 (Workbox), Pyodide 314.0.8 (Python 3.14, numpy 2.4.6, scipy 1.18.0, pandas 3.0.2, statsmodels 0.14.6), pytest, Vitest, Playwright (pre-installed; do not install browsers).

**Spec:** `docs/superpowers/specs/2026-12-14-statistiek-app-design.md` (this plan implements "Volgorde van bouwen", step 0 only; steps 1–6 get their own plans).

## Global Constraints

- All UI text is Dutch, short sentences, plain words. Numbers are shown with a decimal comma.
- No request to any third-party host at runtime: Pyodide, wheels, fonts and icons are served from the app's own folder.
- No analytics, no cookies, no account.
- The built app must work from any sub-path: Vite `base: './'`, manifest `start_url: '.'`, `scope: '.'`.
- The Python engine is plain Python, importable and testable without a browser.
- Look: cream background, generous space, no dark dashboard, no default-looking buttons. Colours and logo come from Martijn's existing material (his Drive, leannederland.nl); the font is freely licensed and bundled.
- Pyodide files and the packed engine are build output: never commit `public/pyodide/` or `public/engine/`.
- Working name of the app: `Stats`.
- Pyodide 314 is newer than commonly documented versions: check its own docs (`node_modules/pyodide/README.md`, type definitions) before using an API from memory.

## Review Focus

1. A company proxy blocks or truncates a `.wasm`/`.whl` download: the report shows "Mislukt" with the reason and a "Opnieuw proberen" button; the page never hangs on a spinner. (Task 3)
2. The browser has no service worker support or storage is full: "Offline gebruik" says so in words; the engine still starts online. (Task 5)
3. A new version is published while an old one is cached: the next start picks up app code and engine files of the same build, never a mix. (Task 5)
4. The engine takes 20+ seconds on a slow laptop: the page stays responsive and names the current stage. (Task 3, Task 4)
5. The app is opened from a folder (`file://`): it says it must be opened via the link, instead of a blank page. (Task 4)

---

### Task 1: Python engine package with self-test and dispatch

**Files:**
- Create: `engine/stats_engine/__init__.py`, `engine/stats_engine/dispatch.py`, `engine/stats_engine/selftest.py`
- Create: `engine/requirements.txt` (numpy==2.4.6, scipy==1.18.0, pandas==3.0.2, statsmodels==0.14.6, pytest; if a pin is not installable on local Python 3.13, use the nearest available and note it in the file)
- Create: `engine/pyproject.toml` (pytest config: `testpaths = ["tests"]`, `pythonpath = ["."]`)
- Test: `engine/tests/test_selftest.py`, `engine/tests/test_dispatch.py`
- Create: `.gitignore` (node_modules, dist, public/pyodide, public/engine, __pycache__, .venv, test-results, playwright-report)

**Interfaces:**
- Produces: `stats_engine.__version__: str` ("0.0.1")
- Produces: `stats_engine.dispatch.register(name: str)` decorator; `stats_engine.dispatch.dispatch(fn: str, args_json: str) -> str`. Returns JSON `{"ok": true, "value": ...}` or `{"ok": false, "error": {"type": str, "message": str}}`. Never raises. NaN/inf become `null`.
- Produces: registered function `"selftest"` → `{"ok": bool, "t": float, "df": float, "p": float}`
- Produces: registered function `"versions"` → `{"python", "numpy", "scipy", "pandas", "statsmodels", "engine"}` (all strings)

- [ ] **Step 1: Write the failing tests**

```python
# engine/tests/test_selftest.py
import json, math
import pytest
from scipy import stats
from stats_engine.dispatch import dispatch

def test_selftest_matches_hand_calculation():
    # a=[1,2,3,4,5], b=[2,4,6,8,10]; Welch by hand:
    # t = (3-6)/sqrt(2.5/5 + 10/5) = -3/sqrt(2.5); df = 6.25/(0.0625+1)
    out = json.loads(dispatch("selftest", "{}"))
    assert out["ok"] is True
    v = out["value"]
    assert v["ok"] is True
    assert v["t"] == pytest.approx(-3 / math.sqrt(2.5), abs=1e-12)
    assert v["df"] == pytest.approx(6.25 / 1.0625, abs=1e-12)
    assert v["p"] == pytest.approx(2 * stats.t.sf(3 / math.sqrt(2.5), 6.25 / 1.0625), abs=1e-12)

def test_versions_lists_all_libraries():
    v = json.loads(dispatch("versions", "{}"))["value"]
    assert set(v) == {"python", "numpy", "scipy", "pandas", "statsmodels", "engine"}
    assert all(isinstance(x, str) and x for x in v.values())
```

```python
# engine/tests/test_dispatch.py
import json
from stats_engine.dispatch import dispatch, register

def test_unknown_function_returns_error_not_exception():
    out = json.loads(dispatch("bestaat_niet", "{}"))
    assert out == {"ok": False, "error": {"type": "UnknownFunction", "message": "bestaat_niet"}}

def test_exception_in_function_is_reported():
    @register("_boom")
    def _boom(args):
        raise ValueError("kapot")
    out = json.loads(dispatch("_boom", "{}"))
    assert out["ok"] is False and out["error"] == {"type": "ValueError", "message": "kapot"}

def test_invalid_json_is_reported():
    out = json.loads(dispatch("selftest", "{niet json"))
    assert out["ok"] is False and out["error"]["type"] == "InvalidArguments"

def test_nan_becomes_null():
    @register("_nan")
    def _nan(args):
        return {"x": float("nan"), "y": float("inf")}
    assert json.loads(dispatch("_nan", "{}"))["value"] == {"x": None, "y": None}
```

- [ ] **Step 2: Create a venv, install `engine/requirements.txt`, run `cd engine && python -m pytest -q`.** Expected: FAIL (module not found).
- [ ] **Step 3: Implement the three modules.** `selftest` calls `scipy.stats.ttest_ind(a, b, equal_var=False)` and sets `ok` to whether t matches the hand formula within 1e-9. Registered functions take one `dict` argument.
- [ ] **Step 4: Run `cd engine && python -m pytest -q`.** Expected: 6 passed.
- [ ] **Step 5: Commit** (`engine/`, `.gitignore`).

### Task 2: Build scripts that put Pyodide and the engine next to the app

**Files:**
- Create: `package.json` (scripts: `prepare:engine` = both scripts below, `dev`, `build` = `prepare:engine` then `tsc -b` then `vite build`, `preview`, `test`, `e2e`), `tsconfig.json`, `vite.config.ts` (`base: './'`), `index.html`
- Create: `scripts/lib/resolve-packages.mjs`, `scripts/fetch-pyodide.mjs`, `scripts/pack-engine.mjs`
- Test: `scripts/lib/resolve-packages.test.mjs`

**Interfaces:**
- Produces: `resolvePackages(lock: object, roots: string[]): {name, file_name, sha256}[]` — the roots and all transitive `depends`, sorted by name, no duplicates.
- Produces: `node scripts/fetch-pyodide.mjs` fills `public/pyodide/` with the Pyodide runtime files from `node_modules/pyodide/` (the `.js`/`.mjs`/`.wasm`/`.zip`/`pyodide-lock.json` it needs at runtime) plus the wheels for roots `["numpy","scipy","pandas","statsmodels"]`, downloaded from `https://cdn.jsdelivr.net/pyodide/v<version>/full/<file_name>` where `<version>` is read from `node_modules/pyodide/package.json`. Each wheel's sha256 is checked against the lock file; a mismatch deletes the file and exits non-zero. Existing files with the right hash are not downloaded again.
- Produces: `node scripts/pack-engine.mjs` writes `public/engine/stats_engine.zip` containing the folder `stats_engine/` (no `__pycache__`, no tests).

- [ ] **Step 1: Write the failing test**

```js
// scripts/lib/resolve-packages.test.mjs
import { expect, test } from 'vitest'
import { resolvePackages } from './resolve-packages.mjs'
const lock = { packages: {
  a: { name: 'a', depends: ['b', 'c'], file_name: 'a.whl', sha256: '1' },
  b: { name: 'b', depends: ['c'], file_name: 'b.whl', sha256: '2' },
  c: { name: 'c', depends: [], file_name: 'c.whl', sha256: '3' },
  d: { name: 'd', depends: [], file_name: 'd.whl', sha256: '4' } } }
test('roots and transitive dependencies, once each, sorted', () => {
  expect(resolvePackages(lock, ['a']).map(p => p.name)).toEqual(['a', 'b', 'c'])
})
test('unknown root is an error naming the package', () => {
  expect(() => resolvePackages(lock, ['zzz'])).toThrow(/zzz/)
})
```

- [ ] **Step 2: `npm install`, run `npx vitest run scripts`.** Expected: FAIL (module not found).
- [ ] **Step 3: Implement `resolvePackages` and both scripts.**
- [ ] **Step 4: Run `npx vitest run scripts`** (2 passed) **and `npm run prepare:engine`.** Expected: `public/pyodide/` holds the runtime and 9 wheels (numpy, packaging, pandas, patsy, python-dateutil, pytz, scipy, six, statsmodels); `public/engine/stats_engine.zip` exists; a second run downloads nothing.
- [ ] **Step 5: Commit** (not `public/pyodide`, not `public/engine`).

### Task 3: Engine worker and client

**Files:**
- Create: `src/engine/protocol.ts`, `src/engine/worker.ts`, `src/engine/client.ts`
- Test: `src/engine/client.test.ts`

**Interfaces:**
- Consumes: `stats_engine.dispatch.dispatch` (Task 1); files under `public/pyodide/` and `public/engine/stats_engine.zip` (Task 2).
- Produces (`protocol.ts`):

```ts
export type Stage = 'runtime' | 'packages' | 'engine' | 'selftest'
export type EngineInfo = {
  versions: { python: string; numpy: string; scipy: string; pandas: string; statsmodels: string; engine: string }
  selftest: { ok: boolean; t: number; df: number; p: number }
}
export type ToWorker = { id: number; type: 'init'; baseUrl: string } | { id: number; type: 'call'; fn: string; args: unknown }
export type FromWorker =
  | { type: 'progress'; stage: Stage }
  | { id: number; type: 'result'; value: unknown }
  | { id: number; type: 'error'; errorType: string; message: string }
```

- Produces (`client.ts`): `class EngineError extends Error { errorType: string }`; `class EngineClient { constructor(makeWorker: () => Worker); init(): Promise<EngineInfo>; call<T>(fn: string, args?: unknown): Promise<T>; onProgress(cb: (s: Stage) => void): () => void; restart(): void }`. `init()` is idempotent (same promise while running or done). `restart()` terminates the worker, rejects pending calls with `EngineError('Restarted')`, and makes the next `init()` start fresh. A worker `error` event rejects all pending calls.
- Worker behaviour: on `init`, post `progress` for each stage in order `runtime → packages → engine → selftest`; load Pyodide from `baseUrl + 'pyodide/'`; load the four root packages from there; fetch and unpack `baseUrl + 'engine/stats_engine.zip'` into site-packages; import `stats_engine`; resolve with `{versions, selftest}` from two `dispatch` calls. On `call`, run `dispatch(fn, JSON.stringify(args ?? {}))` and translate `ok:false` into an `error` message. Any failed fetch or import becomes an `error` message with a readable `message` (file name and HTTP status when known).

- [ ] **Step 1: Write the failing tests** in `src/engine/client.test.ts` with a hand-written fake `Worker` (records posted messages; lets the test deliver `FromWorker` messages):
  - `init resolves with EngineInfo and reports the four stages in order`
  - `init called twice posts a single init message`
  - `call resolves with the matching id even when replies arrive out of order`
  - `an error reply rejects with EngineError carrying errorType and message`
  - `a worker error event rejects every pending call`
  - `restart rejects pending calls and the next init posts a new init to a new worker`
- [ ] **Step 2: Run `npx vitest run src/engine`.** Expected: FAIL.
- [ ] **Step 3: Implement `protocol.ts`, `client.ts`, `worker.ts`.** The worker is a module worker created with `new Worker(new URL('./worker.ts', import.meta.url), { type: 'module' })`.
- [ ] **Step 4: Run `npx vitest run src/engine`.** Expected: 6 passed. (The worker itself is proven in the browser in Task 5.)
- [ ] **Step 5: Commit.**

### Task 4: The shell screen and the test report

**Files:**
- Create: `src/main.tsx`, `src/App.tsx`, `src/styles/tokens.css`, `src/styles/app.css`, `src/shell/Steps.tsx`, `src/shell/TestReport.tsx`, `src/shell/reportText.ts`, `src/shell/formatNumber.ts`, `src/assets/` (logo, bundled font)
- Test: `src/shell/TestReport.test.tsx`, `src/shell/reportText.test.ts`, `src/shell/formatNumber.test.ts`

**Interfaces:**
- Consumes: `EngineClient`, `EngineInfo`, `Stage` (Task 3).
- Produces: `formatNumber(x: number, decimals: number): string` — Dutch decimal comma, real minus sign `−`, e.g. `formatNumber(-1.8973666, 3) === '−1,897'`.
- Produces: `type ReportState = { engine: {status:'loading'; stage: Stage} | {status:'ready'; info: EngineInfo} | {status:'failed'; message: string}; offline: 'pending'|'ready'|'unsupported'|'failed'; installed: boolean; canInstall: boolean; browser: string }`
- Produces: `reportText(s: ReportState): string` — the plain-text report for the clipboard, one line per row, same wording as on screen.
- Produces: `<TestReport state onRetry onInstall />`.

Before writing styles, do the brand recon the spec asks for: find the Lean Nederland logo and colours in Martijn's Drive and on leannederland.nl, record the hex values and their source in a comment at the top of `tokens.css`. Use only what is found there; if no logo file can be retrieved, use the app name in text and say so in the hand-off.

Screen, top to bottom: app name and logo; the three steps `Data → Vraag → Uitkomst` shown as not yet available; one line "Deze versie test of de app op je laptop start. De analyses volgen."; the test report; the button `Kopieer testrapport`.

Exact copy of the report rows:

| Row | State | Text |
|---|---|---|
| Rekenmotor | loading, runtime | Rekenmotor starten… |
| | loading, packages | Statistiekbibliotheken laden… |
| | loading, engine | Analyses klaarzetten… |
| | loading, selftest | Proefberekening uitvoeren… |
| | ready | Klaar · SciPy {scipy} · statsmodels {statsmodels} |
| | failed | Mislukt: {message} — button `Opnieuw proberen` |
| Proefberekening | ready, ok | Geslaagd (t = {t, 3 dec}; p = {p, 3 dec}) |
| | ready, not ok | Mislukt: de uitkomst wijkt af |
| | otherwise | Wacht op de rekenmotor |
| Offline gebruik | pending | Bestanden worden opgeslagen… |
| | ready | Klaar: de app werkt nu ook zonder internet |
| | unsupported | Niet mogelijk in deze browser |
| | failed | Mislukt: de bestanden konden niet worden opgeslagen |
| Geïnstalleerd | installed | Ja, de app draait in een eigen venster |
| | not installed, canInstall | Nog niet — button `Installeren` |
| | not installed, cannot | Nog niet |
| Browser | always | {browser} |

When `location.protocol === 'file:'`, render only: "Open de app via de link, niet vanuit een map. Vanuit een map kan de rekenmotor niet starten."

- [ ] **Step 1: Write the failing tests:** one `TestReport` test per row/state in the table asserting the exact text (and that `Opnieuw proberen` calls `onRetry`, `Installeren` calls `onInstall`); `reportText` for a fully ready state equals the five expected lines; `formatNumber` cases `(-1.8973666,3) → '−1,897'`, `(0.1069,3) → '0,107'`, `(2,1) → '2,0'`.
- [ ] **Step 2: Run `npx vitest run src/shell`.** Expected: FAIL.
- [ ] **Step 3: Implement.** `App` owns one `EngineClient`, calls `init()` on mount, maps progress and result into `ReportState`. The engine must never block rendering.
- [ ] **Step 4: Run `npx vitest run`.** Expected: all pass.
- [ ] **Step 5: Commit.**

### Task 5: Installable and offline

**Files:**
- Modify: `vite.config.ts` (vite-plugin-pwa: `registerType: 'autoUpdate'`, manifest name/short_name `Stats`, `lang: 'nl'`, `display: 'standalone'`, `start_url: '.'`, `scope: '.'`, cream `background_color`/`theme_color` from tokens, icons 192/512/maskable; Workbox `globPatterns` covering js, css, html, woff2, png, svg, wasm, whl, zip, json, mjs; `maximumFileSizeToCacheInBytes` above the largest wheel)
- Create: `public/icons/icon-192.png`, `icon-512.png`, `icon-maskable-512.png` (generated from the brand mark by `scripts/make-icons.mjs` using Playwright's Chromium to rasterise an SVG)
- Create: `src/shell/useOfflineReady.ts`, `src/shell/useInstallState.ts`
- Modify: `src/App.tsx` (feed both hooks into `ReportState`)
- Create: `playwright.config.ts` (webServer: `npm run build && npm run preview`, one Chromium project, `trace: 'off'`), `e2e/shell.spec.ts`

**Interfaces:**
- Produces: `useOfflineReady(): 'pending'|'ready'|'unsupported'|'failed'` — `unsupported` without `navigator.serviceWorker`; `ready` once the service worker reports the precache complete (or is already controlling the page); `failed` on registration/precache error.
- Produces: `useInstallState(): { installed: boolean; canInstall: boolean; install(): Promise<void> }` — `installed` from `display-mode: standalone`; `canInstall` once `beforeinstallprompt` fired; `install()` calls the saved prompt.

- [ ] **Step 1: Write the failing e2e tests** in `e2e/shell.spec.ts` (timeouts generous: engine start can take a minute here):
  - `the engine starts and the self-test passes`: open `/`, expect row Rekenmotor to contain `Klaar · SciPy 1.18.0`, row Proefberekening to contain `Geslaagd (t = −1,897; p = 0,107)`.
  - `no request leaves the app's own origin`: collect all request URLs during the above; every one starts with the preview origin.
  - `the app starts without internet after the first visit`: wait for `Klaar: de app werkt nu ook zonder internet`, `context.setOffline(true)`, reload, expect Rekenmotor `Klaar` and Proefberekening `Geslaagd` again.
  - `a blocked library download is reported and can be retried`: fresh context with service workers blocked, `page.route('**/*.whl', r => r.abort())`, expect `Mislukt:` and the button `Opnieuw proberen`; unroute, click it, expect `Klaar`.
  - `the manifest makes the app installable`: fetch the manifest linked in the page; `display === 'standalone'`, `start_url === '.'`, icons include sizes `192x192` and `512x512`, and each icon URL returns 200.
  - `without service worker support the report says so and the engine still starts`: context with `serviceWorkers: 'block'` and `navigator.serviceWorker` removed via init script; expect `Niet mogelijk in deze browser` and Rekenmotor `Klaar`.
- [ ] **Step 2: Run `npx playwright test --trace off`.** Expected: FAIL.
- [ ] **Step 3: Implement** the PWA config, icons, hooks, wiring.
- [ ] **Step 4: Run `npx playwright test --trace off` and `npx vitest run`.** Expected: all pass. Take one screenshot of the ready state at deviceScaleFactor 2 and look at it against the spec's "Vormgeving" section; fix what looks default or cramped.
- [ ] **Step 5: Check the update path by hand:** build, serve, load; change the engine version to `0.0.2`, rebuild, reload twice; the report must show engine and app from the same build (add the engine version and a build id to the Rekenmotor row's title attribute to make this visible). Revert the version change.
- [ ] **Step 6: Commit.**

### Task 6: Publish to the GitHub address

**Files:**
- Create: `.github/workflows/pages.yml` — on push to the default branch and `workflow_dispatch`: checkout, setup-node 22 with npm cache, `npm ci`, `npm run build`, `actions/configure-pages`, `actions/upload-pages-artifact` (path `dist`), `actions/deploy-pages`; permissions `pages: write`, `id-token: write`, `contents: read`; concurrency group `pages`.
- Create: `README.md` (Dutch): what the app is in three lines; the one-time click steps to switch the address on (repository Settings → Pages → Source: GitHub Actions — verify the current wording on GitHub's own docs before writing it down); how to start it locally (`npm install`, `npm run dev`); how to run the tests.

**Interfaces:**
- Consumes: `npm run build` (Task 2, Task 5).

- [ ] **Step 1: Verify the build is path-independent:** `npm run build`, serve `dist` under a sub-path (`/Stats/`) with a static server, run the first e2e test against that URL. Expected: pass.
- [ ] **Step 2: Write the workflow and README.**
- [ ] **Step 3: Push; read the workflow run result via `gh api repos/mclys/Stats/actions/runs`.** Expected before Martijn switches Pages on: build job green, deploy step failing with a Pages-not-enabled message. Report that plainly.
- [ ] **Step 4: Commit and push.**
