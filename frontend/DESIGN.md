---
name: EDC CRM (neu)
description: CRM für Dentallabore – Klarglas auf kühlem, farbig beleuchtetem Grund
colors:
  primary: "#317c92"
  primary-dark: "#115667"
  primary-hi: "#3f93ab"
  primary-foreground: "#ffffff"
  cta: "#3a8ea7"
  highlight: "#d6812e"
  highlight-subtle: "#f8e6d3"
  highlight-ink: "#8f4f12"
  success: "#38a065"
  success-subtle: "#dcf0e3"
  success-ink: "#1d6b40"
  destructive: "#c53732"
  area-contacts: "#317c92"
  area-dentists: "#5b4fd6"
  area-labs: "#d0782a"
  area-dates: "#16967c"
  area-stats: "#3a7bd0"
  phase-1: "#eef5f7"
  phase-2: "#d3e7ed"
  phase-3: "#a8d0dc"
  phase-4: "#5f9fb3"
  phase-off: "#f4f4f5"
  background: "#e9eef2"
  background-tint: "#e8eef1"
  foreground: "#0b1215"
  muted-foreground: "#5f6b74"
  card: "#ffffff"
  plate: "rgba(255,255,255,0.42)"
  plate-hi: "rgba(255,255,255,0.82)"
  field-glass: "rgba(255,255,255,0.45)"
  surface-glass-hi: "rgba(255,255,255,0.84)"
  surface-modal: "rgba(255,255,255,0.93)"
  control-well: "rgba(16,40,50,0.05)"
  control-well-hover: "rgba(16,40,50,0.075)"
  rim-hi: "rgba(255,255,255,0.95)"
  glass-edge: "rgba(255,255,255,0.7)"
  plate-edge: "rgba(16,40,50,0.05)"
  scrim: "rgba(12,24,30,0.22)"
typography:
  display:
    fontFamily: "Lora Variable, ui-serif, Georgia, serif"
    fontSize: "26px"
    fontWeight: 600
    lineHeight: "32px"
    letterSpacing: "-0.01em"
  headline:
    fontFamily: "Lora Variable, ui-serif, Georgia, serif"
    fontSize: "22px"
    fontWeight: 600
    lineHeight: "28px"
    letterSpacing: "-0.01em"
  title:
    fontFamily: "Lora Variable, ui-serif, Georgia, serif"
    fontSize: "20px"
    fontWeight: 600
    lineHeight: "28px"
    letterSpacing: "-0.01em"
  body:
    fontFamily: "Inter Variable, ui-sans-serif, system-ui, sans-serif"
    fontSize: "14px"
    fontWeight: 400
    lineHeight: "20px"
    fontFeature: "\"cv11\""
  label:
    fontFamily: "Inter Variable, ui-sans-serif, system-ui, sans-serif"
    fontSize: "13px"
    fontWeight: 500
    lineHeight: "20px"
rounded:
  sm: "6px"
  md: "8px"
  lg: "12px"
  card: "14px"
  sheet: "16px"
  pill: "999px"
spacing:
  space-1: "4px"
  space-2: "8px"
  space-3: "12px"
  space-4: "16px"
  space-5: "20px"
  space-6: "24px"
  space-8: "32px"
  space-10: "40px"
components:
  button-primary:
    backgroundColor: "{colors.cta}"
    textColor: "{colors.primary-foreground}"
    rounded: "{rounded.md}"
    height: "36px"
    padding: "0 16px"
  button-secondary:
    backgroundColor: "{colors.field-glass}"
    textColor: "{colors.foreground}"
    rounded: "{rounded.md}"
    height: "36px"
    padding: "0 16px"
  button-destructive:
    backgroundColor: "{colors.destructive}"
    textColor: "{colors.primary-foreground}"
    rounded: "{rounded.md}"
    height: "36px"
    padding: "0 16px"
  input-field:
    backgroundColor: "{colors.control-well}"
    textColor: "{colors.foreground}"
    rounded: "{rounded.md}"
    height: "36px"
    padding: "0 12px"
  input-field-focus:
    backgroundColor: "{colors.card}"
  filter-field:
    backgroundColor: "{colors.field-glass}"
    textColor: "{colors.foreground}"
    rounded: "{rounded.pill}"
    height: "32px"
    padding: "0 12px"
  plate:
    backgroundColor: "{colors.plate}"
    rounded: "{rounded.card}"
  drawer-section:
    backgroundColor: "{colors.plate-hi}"
    rounded: "{rounded.lg}"
    padding: "12px 16px 16px"
  dialog:
    backgroundColor: "{colors.surface-modal}"
    rounded: "{rounded.sheet}"
    padding: "24px"
---

# Design System: EDC CRM (neu)

Quelle der Tokens ist `design/tokens.json`; `scripts/tokens.mjs` erzeugt daraus `src/styles/tokens.css` (hell in `:root`, dunkel in `[data-theme="dark"]`). Nie `tokens.css` von Hand ändern. Die Oberflächen-Rezepte stehen als `@utility` in `src/styles/globals.css`. Die Werte oben sind der helle Modus.

## Overview

**Creative North Star: "Klarglas"**

Form entsteht aus Transparenz und weichen, petrolgetönten Schatten, nicht aus Linien oder Verläufen. Jede Fläche ist echtes Glas: Unschärfe mit Farbverstärkung (`blur() saturate(1.8)`), eine helle Lichtkante oben, ein heller Innenrand, eine kaum sichtbare Außenkante. Damit das Glas nicht milchig wirkt, liegt hinter allem ein kühler Grund mit farbigem Licht (Bereichsfarbe oben links, Violett oben rechts, Bernstein unten). Der Eindruck soll klinisch-clean sein: ruhig, dicht, präzise, ohne Kunststoff-Glanz. Schrift wie auf rainerehrich.de: Inter für alles, Lora Semibold nur für Überschriften.

Die Richtung ist über die Commits `75a4c59` bis `76f5281` entstanden: zuerst Glas mit Verlaufsrand und Korn, dann der Schritt weg von „weichem Kunststoff“ hin zu klarem Glas, zuletzt schwebende Ebenen als helles Klarglas und Bedienelemente ohne Verlauf.

**Key Characteristics:**
- Fünf Ebenen mit festen Rezepten, keine weiteren.
- Lichtkante + Innenrand + getönter Schatten statt `border`.
- Zustände über Attribute (`aria-pressed`, `aria-selected`, `data-active`, `data-state`) innerhalb der Utility.
- Bereichsfarbe `--area` je Seite färbt Licht, Auswahl und Kachel.
- Dichte Datenansichten: 13–14px Text, 36px Bedienhöhe.

## Colors

Ein Petrol-Akzent auf kühlem Grau, dazu eine Bereichsfarbe je Seite und eine Petrol-Rampe für Phasen.

### Primary
- **Petrol** (`primary`): Marke, Fokusring (`ring`), aktive Navigation, Auswahl-Tönung von Filtern (12 % Petrol in `plate-hi`).
- **Petrol-Knopf** (`cta`, Token `--cta-from`): Fläche des Hauptbuttons, angehakter Checkbox und eingeschalteter Switch. Ohne Verlauf; Hover mischt 8 % Weiß hinein (`--sheen`).
- **Tiefes Petrol** (`primary-dark`): Petrol als Text und Häkchen auf hellem Grund (8,2:1).

### Secondary
- **Bereichsfarbe** (`--area`, abgeleitet aus `area-contacts | area-dentists | area-labs | area-dates | area-stats`): `PageHeader` setzt `data-area` am `<html>` über `useArea`. `--area` speist das Farblicht im Grund, die Bereichs-Kachel im Seitenkopf, die Kante der ausgewählten Tabellenzeile und Kennzahl-Kachel, 4 % Tönung im Drawer und den Schein im Erfolgs-Toast. Nie direkt `area-*` in Komponenten verwenden, immer `var(--area)`.

### Tertiary
- **Ocker** (`highlight`, `-subtle`, `-ink`): Fälligkeit und Aufmerksamkeit. Als Fläche oder Markierung, als Text nur `highlight-ink`.
- **Grün** (`success`, `-subtle`, `-ink`) und **Rot** (`destructive`): Status und Löschaktionen.
- **Phasen** (`phase-1` … `phase-4`, `phase-5 = primary`, `phase-off`): Petrol-Rampe hell→kräftig für die fünf Stufen; `PhaseMeter`, `PhaseRing`, Stufen-Chips. Text darauf in `phase-foreground`. Diagramme nutzen die eigene Rampe `chart-1` … `chart-6` mit passenden `chart-ink-*`.

### Neutral
- **Kühler Grund** (`background`, oben in `background-tint` übergehend): Seitengrund unter dem Farblicht.
- **Tinte** (`foreground`) und **Grauschrift** (`muted-foreground`, 5,6:1): Text und Sekundärtext.
- **Glasdichten** (`plate` 42 % → `field-glass` 45 % → `plate-hi` 82 % → `surface-glass-hi` 84 % → `surface-modal` 93 %): je höher die Ebene oder je mehr Text darauf, desto dichter.
- **Kanten** (`rim-hi`, `glass-edge`, `plate-edge`): Lichtkante, heller Innenrand, leise Außenkante.
- **Mulde** (`control-well`, `-hover`): eingelassene Felder und Segment-Spuren.
- **Schattenton** (`--shadow-tint`, hell `22 78 96`, dunkel `0 0 0`): RGB-Tripel, immer als `rgb(var(--shadow-tint) / a)`.

### Named Rules
**The Area Rule.** Farbe, die zur Seite gehört, kommt aus `var(--area)`. Ein Bereich hat genau eine Farbe.

**The Dark Mirror Rule.** Dunkel ist kein eigenes Design: dieselben Token-Namen, dieselben Utilities. Im Dunkeln wird Glas zu 3,5–8 % Weiß auf fast schwarzem Grund, `--shadow-tint` wird neutral schwarz, das Farblicht sinkt von 30 % auf 12 % (`--glow-strength`), Petrol hellt auf (`#6fb3c7`) und bekommt dunkle Schrift. Wer einen festen Farbwert schreibt, bricht den Dunkelmodus; Ausnahmen brauchen eine `:where([data-theme="dark"]) &`-Regel in der Utility.

## Typography

**Display Font:** Lora Variable (mit ui-serif, Georgia)
**Body Font:** Inter Variable (mit ui-sans-serif, system-ui), `font-optical-sizing: auto`, `cv11`

**Character:** Inter trägt die gesamte Arbeit, Lora Semibold setzt nur den Titel einer Seite, eines Datensatzes oder Dialogs, wie auf rainerehrich.de.

### Hierarchy
- **Display** (Lora 600, 26px/32px, −0,01em): Seitentitel im `PageHeader`. Auth-Seiten 28px/36px.
- **Headline** (Lora 600, 22px/28px): Name des Datensatzes im Detail (Kontakt, Zahnarzt).
- **Title** (Lora 600, 20px/28px): `DialogTitle`, `ConfirmDialog`.
- **Body** (Inter 400, 14px/20px): Standard für alles, auch Tabellenzellen.
- **Label** (Inter 500, 13px): Buttons `sm`, Reiter, Segmente, Filter; Tabellenkopf 12px (`text-xs`) in Grauschrift.

### Named Rules
**The One Serif Rule.** `font-display` nur auf Überschriften der Ebenen Seite, Datensatz und Dialog. Nie auf Buttons, Labels, Zahlen oder Fließtext.

**The Tabular Rule.** Zahlen in Tabellen, Kennzahlen und Zählern bekommen `num` (`tabular-nums`).

## Layout

Seiten liegen in einem Rahmen mit schwebender Navigation links (240px, eingeklappt 64px, 8px Abstand zum Fensterrand). Seitenrand innen 32px (`px-8`). Reihenfolge einer Listenseite: `PageHeader` (Bereichs-Kachel, Titel, Aktionen rechts) → optional `PhaseRing` (`mt-6`) → Werkzeugleiste `role="toolbar"` mit Glasfeldern (`mt-4`, `gap-2`) → `DataTable` auf einer Platte. Ein ausgewählter Datensatz öffnet rechts den Arbeitsbereich (`RecordWorkspace`): breit als angedocktes Panel neben der Liste, schmal als Drawer über einem Schleier, Breite per Griff ziehbar.

Abstände folgen dem 4px-Raster (`space-1` … `space-10`); häufig sind 8, 12 und 16px zwischen Elementen, 24px Innenabstand in Dialogen. Bedienhöhen: 36px Standard, 32px in Werkzeugleisten und Segmenten, 40px groß.

Angedockte Leisten (Tabellenkopf beim Scrollen, Speichern-Leisten unten) nutzen `glass-dock-top` / `glass-dock-bottom`: die Unschärfe reicht 56px unsichtbar über die Leiste hinaus, damit Inhalt schon vor der Kante ins Glas schimmert. Tönung über `--dock-bg`.

## Elevation & Depth

Tiefe kommt aus Glasdichte, Unschärfe und mehrschichtigen, getönten Schatten. Es gibt keine Rahmenlinien. Jede Ebene hat genau ein Rezept:

| Ebene | Utility | Einsatz | Nicht verwenden für |
|---|---|---|---|
| 0 Grund | `body` (Farblicht über `--area`) | Seitengrund, nie selbst gestalten | eigene Hintergrundfarben auf Seiten |
| 1 Platte | `plate` (Standard von `Card`), `plate-tile` | Daten: `DataTable`, Karten, Formulare auf der Seite, Kennzahl-Kacheln (`PhaseRing`) | Werkzeugleisten, schwebende Ebenen, Abschnitte im Drawer |
| 2 Glasfeld | `glass-field` (`look="glass"`), `glass-btn` | Suche, Filter, Filter-Schalter in Werkzeugleisten; Suchfeld der Navigation | Formularfelder (dafür `well`), Datenflächen |
| 3 Drawer | `sheet-glass` + `shadow-float`, darin `raised` | `Sheet`, `RecordWorkspace`; `raised` für Abschnitte (`Section`) statt Trennlinien | Menüs, kurze Rückfragen |
| 4 Schwebend | `float-glass` | `Dialog`, `ConfirmDialog`, `Select`-Liste, `Popover`, `Combobox`, Menüs, ⌘K, Toasts | Datenflächen auf der Seite, Werkzeugleisten |

Rahmen-Glas `glass` (66 % Dichte, Korn, Verlaufsrand) trägt im Bestand die Navigation und die schwebende `Pagination`. Es ist keine Ebene für neue Inhalte.

### Das Glas-Rezept

Alle Ebenen 1–4 bauen aus denselben Schichten, nur Dichte, Unschärfe und Schattengröße wachsen:

```css
background: var(--plate);                         /* Dichte: plate | field-glass | plate-hi | surface-modal */
backdrop-filter: blur(20px) saturate(1.8);        /* 12px Feld/Knopf · 20px Platte · 24px schwebend · 32px Drawer */
box-shadow:
  inset 0 1px 0 var(--rim-hi),                    /* Lichtkante oben */
  inset 0 0 0 1px var(--glass-edge),              /* heller Innenrand */
  0 0 0 1px var(--plate-edge),                    /* leise Außenkante */
  0 24px 48px -32px rgb(var(--shadow-tint) / .22);/* großer, weicher, getönter Hauch */
```

| Utility | Fläche | Unschärfe | Hauch-Schatten |
|---|---|---|---|
| `glass-field`, `glass-btn` | `field-glass` / Weiß 45 % | 12px | `0 8px 20px -16px / .25–.30` |
| `plate` | `plate` | 20px | `0 24px 48px -32px / .22` |
| `plate-tile` | `plate` | 20px | `0 18px 36px -28px / .20` |
| `raised` | `plate-hi` | keine (der Drawer ist schon unscharf) | `0 12px 28px -22px / .22` |
| `sheet-glass` | Korn + 4 % `--area` + `surface-glass-hi` | 32px | `shadow-float`; Rand per `::before` mit `--rim` |
| `float-glass` | `surface-modal` | 24px | `0 2px 6px / .06` + `0 22px 44px -20px / .38` |

Weitere Schatten: `shadow-float` (Drawer, Navigation), getönte Bereichsschatten (`area-tile`, ausgewählte Zeile, `plate-tile[aria-selected]`).

### Named Rules
**The Five Layers Rule.** Es gibt genau diese Glasstufen. Keine neue Dichte, keine neue Unschärfe, kein eigenes `box-shadow`-Rezept für eine Fläche. Passt nichts, ist die Ebene falsch gewählt.

**The Legible Glass Rule.** Daten stehen auf `plate`, `raised` oder dichter. Schwebendes Glas unter Modal-Dichte (`surface-modal`, 93 %) trägt keine Daten.

## Shapes

Weiche, klare Rundungen, nach Ebene gestaffelt: Felder und Buttons 8px (`rounded-md`), Reiter-Segmente 6px in 12px-Spur (`rounded-lg`), Drawer-Abschnitte und Kennzahl-Kacheln 12px (`rounded-xl`), Platten 14px (`rounded-card`), Drawer 16px (`rounded-sheet`), Dialoge 16px (`rounded-2xl`), Navigation 18px. Glasfelder in Werkzeugleisten sind Pillen (`rounded-full`), Avatare und Toggles rund. Tabellenzeilen sind 10px gerundete Inseln innerhalb der Platte, keine Streifen.

Kanten werden als `box-shadow` gezeichnet, nie als `border`, damit sich die Größe beim Zustandswechsel nicht ändert.

## Components

### Buttons
- **Hauptaktion** (`variant="default"` → `cta`): klare Petrol-Fläche ohne Verlauf; Lichtkante oben, heller Innenring, petrolgetönter Schatten. Hover: 8 % heller (`--sheen`) und 1px angehoben (`--lift`), weich überblendet über registrierte `@property`. Active: eingedrückt.
- **Zweitaktion** (`outline` → `glass-btn`): Glas wie das Glasfeld. Hover verdichtet das Glas (45 % → 85 %) und hebt 1px an. `aria-pressed="true"` macht ihn zum Filter-Schalter: Petrol-getönt mit Petrol-Innenrand, gleich wie ein gesetztes Glasfeld.
- **Leise** (`ghost`): nur Text, Hover `accent`. Für Schließen und Zeilenaktionen.
- **Löschen** (`destructive`): rote Fläche, gleicher Aufbau wie die Hauptaktion. Nur im Bestätigungsdialog oder als Auslöser dafür.
- **Größen:** `sm` 32px, `md` 36px, `lg` 40px, `icon` 36px, `icon-sm` 32px. Icons 16px.

### Inputs / Fields
- **Formularfeld** (`Input`, `Textarea`, `Select`, `Combobox`; `look="field"` → `well`): eingelassene, leicht getönte Mulde ohne Haarlinie. Hover dunkelt minimal, Fokus oder offen (`data-state="open"`) wird die Fläche weiß.
- **Fokus-Schein:** `0 0 0 1px` Petrol 55 % + `0 0 0 4px` Petrol 14 %. Fehler (`aria-invalid`) gleich in Rot.
- **Glasfeld** (`look="glass"` → `glass-field`, Pille, 32px): Suche und Filter. `active` setzt `data-active`, die Utility tönt es Petrol.

### Tabs / Segmente
- `TabsList` und `Segmented` nutzen `seg-track` (eingelassene Spur) und `seg-thumb`. Das aktive Segment (`data-state="active" | "checked"`) wird eine helle Platte mit Lichtkante und kleinem Schatten. Phasen wählt man nicht mit Tabs, sondern mit dem `PhaseRing`.

### Checkbox / Switch
- **Checkbox** 18px, 6px Radius, weiße Fläche mit Grau-Kontur; angehakt `cta`-Petrol mit Lichtkante.
- **Switch** 46×26px, Spur als Mulde; an: `cta`-Petrol mit getöntem Schatten, weißer Knopf gleitet 20px (`cubic-bezier(.2,.8,.2,1)`, 200ms).

### Cards / Containers
- `Card` ohne `variant` ist eine Platte (14px). Abschnitte im Drawer sind `Section` → `raised` (12px, `px-4 pb-4 pt-3`).

### Data Table
- Platte als Träger, Zeilen als Inseln: Hover/Fokus `plate-hi` mit Innenrand und Hauch-Schatten, Auswahl zusätzlich mit `--area`-Kante und Bereichsschatten (`aria-selected`). Kopf dockt beim Scrollen mit `glass-dock-top` an.

### Navigation
- Schwebende Glasplatte links mit Logo, Suchfeld (Glasfeld + ⌘K) und Gruppen; eingeklappt nur Icons mit Tooltip.

### Signature: PageHeader und PhaseRing
- **Bereichs-Kachel** (`area-tile`, 44px, 13px Radius): Bereichsfarbe voll, Lichtkante, farbiger Schatten, weißes Icon.
- **PhaseRing**: Kennzahl-Kacheln als `plate-tile`; Hover und Auswahl regelt die Utility über `aria-selected`. Erfolgsmomente (A-Kunde, Auftrag) mit einmaligem `phase-shine`.
- **Avatar** (`avatar-tint`): Farbton aus dem Namen (`--h`), weicher OKLCH-Verlauf. **Icon-Chip** (`tone-chip`, `--tone`): Kennzahlen, Verlauf.

### Named Rules
**The State-in-Utility Rule.** Zustände stehen als Attribut am Element (`aria-pressed`, `aria-selected`, `data-active`, `data-state`) und werden in der Utility selbst ausgewertet. Grund: Mehrere Tailwind-Klassen für `background`/`box-shadow` (Basis, Hover, aktiv) stehen sonst gegeneinander, die Reihenfolge im erzeugten CSS entscheidet und der Zustand geht verloren. Außerdem tragen die Attribute zugleich die Semantik für Screenreader.

## Do's and Don'ts

### Do:
- **Do** Daten auf `plate` (Seite) oder `raised` (Drawer) legen.
- **Do** Werkzeugleisten aus Glasfeldern bauen: `look="glass"`, Filterzustand über `active`, An/Aus-Filter als `Button variant="outline"` mit `aria-pressed`.
- **Do** Abschnitte durch Abstand und `raised` gliedern. Einzige Linie: die leise Plattenkante `border-[var(--plate-edge)]` zwischen Zeilen einer Liste (Fragenliste, Accordion).
- **Do** Mails auslösen, Löschen und Archivieren immer über `ConfirmDialog`: konkreter Text, was passiert; Abbrechen hat den Fokus, Primäraktion rechts.
- **Do** Farben, Radien und Schatten nur über Tokens und Utilities; `rgb(var(--shadow-tint) / a)` für Schattentöne.
- **Do** in Storybook-Stories, Screenshots und Beispielen nur erfundene Daten verwenden (z.B. „Zahnarztpraxis Dr. Mila Sonnberg“, „Labor Weißkamm“).

### Don't:
- **Don't** Verläufe auf Bedienelementen (Buttons, Felder, Schalter, Chips). Verläufe gehören nur dem Grund und dem Avatar.
- **Don't** Haarlinien (`border`, `divide-y`) zur Gliederung von Bereichen, Kopf/Fuß oder Abschnitten.
- **Don't** neue Glasstufen, eigene Dichten, eigene `backdrop-filter`-Werte oder handgeschriebene Flächenschatten erfinden.
- **Don't** Daten auf Glas unter Modal-Dichte legen (`glass`, `glass-field`, `float-glass`-artige Eigenbauten mit weniger Deckkraft).
- **Don't** konkurrierende Zustandsklassen (`bg-…` + `hover:bg-…` + `data-[…]:bg-…`) auf eine Glas-Utility setzen; Zustand als Attribut übergeben.
- **Don't** `font-display` außerhalb von Seiten-, Datensatz- und Dialogtiteln.
- **Don't** echte Patienten- oder Personendaten in Designs, Stories, Screenshots, Fixtures oder Commits. Für UI-Tests in Chrome die Daten per fetch-Patch anonymisieren.

## Checkliste: neue Seite bauen

1. `PageHeader` mit Titel (Lora kommt automatisch) und Aktionen; der Bereich setzt `data-area`, nichts selbst einfärben.
2. Hauptaktion genau einmal als `Button` (Standard), Zweitaktionen `outline`.
3. Werkzeugleiste `role="toolbar"`: `InputGroup look="glass"`, `FilterSelect` / `Combobox look="glass"` mit `active`, Schalter mit `aria-pressed`.
4. Daten in `DataTable` oder `Card` (Platte); Zahlen mit `num`.
5. Bearbeiten und Details im `Sheet` / `RecordWorkspace`; darin Abschnitte als `Section` (`raised`), Felder mit `look="field"`.
6. Folgenreiche Aktionen (Mail, Löschen, Archivieren) hinter `ConfirmDialog`; Rückmeldung per Toast.
7. Hell und dunkel prüfen (`data-theme="dark"`), Fokus per Tastatur durchgehen.
8. Story und Screenshot nur mit erfundenen Daten; vor dem Commit prüfen, dass keine echten Namen oder Patientendaten enthalten sind.
