# EDC CRM – neues Frontend

React 19 + Vite + Tailwind 4 + Komponenten im shadcn/ui-Stil (Radix, `cva`, Lucide).
Spricht mit der bestehenden Laravel-API (`/api/*`, Session-Login). Läuft bis zum Cutover
parallel zur alten Vue-App unter **`/neu/`**.

## Entwicklung

```bash
cd frontend
npm install
npm run dev          # http://localhost:5173/neu/  (Proxy auf https://crm.ehrich-dc.test)
npm run storybook    # http://localhost:6006  – alle Komponenten, Hell/Dunkel in der Toolbar
npm run build        # -> ../public/neu  (von Laravel unter /neu/* ausgeliefert)
```

Anderes Backend: `EDC_BACKEND=https://… npm run dev`.

## Aufbau

| Pfad | Inhalt |
|---|---|
| `design/tokens.json` | Design-Tokens aus dem Brand Kit (einzige Quelle) |
| `scripts/tokens.mjs` | erzeugt `src/styles/tokens.css` (läuft vor dev/build/storybook) |
| `src/styles/globals.css` | Tailwind-Theme, Glas-Utilities (`glass`, `frost`, `tab-shape`) |
| `src/components/ui` | Basis-Komponenten: Button, Input, Select, Switch, Dialog, Badge, Card, Tooltip |
| `src/components/edc` | EDC-eigene Komponenten: Zahnfarbring (PhaseRing, PhaseChip, PhaseProgress), DSGVO-Hinweis, Logo |
| `src/components/app` | Bausteine der Seiten: Leiste, Kontakttabelle, Kontakt-Detail, Dialoge |
| `src/api` | fetch-Client (XSRF-Cookie), Typen, React-Query-Hooks |
| `src/stories` | Storybook-Stories mit **erfundenen** Beispieldaten |

## Regeln

- Keine echten Patientendaten in Stories, Screenshots oder Commits.
- Notizen sind im Bestand HTML und werden nur als Text angezeigt (`htmlToText`), nie als HTML.
- „Kein Interesse“ archiviert den Kontakt und mailt bestätigte Patienten – immer mit Rückfrage.
- Termin speichern verschickt eine Terminbestätigung an den Patienten.
