# Design-Plan: CRM 2.0

Stand: 08.12.2026 · Branch `redesign` · ergänzt [PLAN.md](PLAN.md). Dort steht, *was* gebaut wird. Hier steht, *wie es aussieht und sich bedient*.

## Kurzfassung

> **Aktualisiert 08.12.2026 – Richtung „Klarglas“.** Die ursprüngliche Trennung „Glas für Rahmen, feste Flächen für Daten“ und der Website-Verlauf auf Buttons sind abgelöst. Das gültige System steht in [DESIGN.md](DESIGN.md); Abschnitte 2 und 3 unten sind der Stand vor Klarglas und bleiben als Verlauf stehen.

- **Klarglas statt Linien und Verläufen.** Alles ist klares Glas in Ebenen: Platten für Daten (Tabelle, Karten, Kennzahlen), Glasfelder in Werkzeugleisten, der Drawer als dichteres Glas mit Abschnittsplatten, helles schwebendes Glas für Dialoge, Menüs, ⌘K und Toasts. Form entsteht aus Lichtkante, hellem Innenrand und großen, weichen, getönten Schatten; Bedienelemente haben keine Verläufe.
- **Brücke zur Website rainerehrich.de:** Inter für Text, Lora Semibold für Überschriften. Die Hauptaktion ist eine klare Petrol-Fläche mit Lichtkante statt Verlauf.
- **Der Zahnfarbring wird zum durchgehenden System:** Filter, Phasen-Leiste in der Tabelle und Stepper im Drawer.
- **Der Kontakt-Drawer wird zur Arbeitsfläche fürs Telefonieren:** fester Kopf mit Nummer und Aktionen, „3 von 41“ mit Pfeilen und J/K, Rückruf-Schnellwahl. Die Telefonie selbst bleibt, wie sie ist (keine Anbindung, kein Anrufmodus).
- **Alle shadcn-Bausteine, die uns fehlen,** kommen dazu: Kalender und Datum-Zeit-Auswahl, Befehlspalette, Spinner, Field, Accordion, Item, Resizable und weitere. Jeder Baustein bekommt eine Story im Storybook.

## 1 · Für wen und in welcher Lage

Labor-Mitarbeiter und der Padento-Telefonservice arbeiten am Desktop eine Liste von Anfragen ab, oft unter Zeitdruck und nebenbei.

**Bestand Telefonie:** Das alte CRM zeigt die Nummer nur als Eingabefeld. Es gibt keinen Anruf-Link und keine Telefonie-Anbindung, sipgate wird nur für SMS genutzt. Die Nummer wird also abgetippt oder kopiert.

**Entscheidung (08.12.2026):** Die Telefonie bleibt, wie sie ist. Es gibt keine Anbindung und keinen eigenen Anrufmodus.

Daraus folgt: Die Nummer ist das wichtigste Element im Drawer. Sie steht groß und mit tabellarischen Ziffern da und lässt sich mit einem Klick kopieren. Der `tel:`-Link (schon gebaut) funktioniert, sobald am Rechner ein Softphone eingerichtet ist.

Erfolg heißt: Nach dem Gespräch sind Notiz, Phase und Rückruf in wenigen Klicks erfasst, und der nächste Kontakt ist mit einer Taste offen.

## 2 · Richtung

**These:** eine Glas-Werkstatt, durch die der Zahnfarbring führt. Abgelehnt wird der Branchenstandard: graue Tabelle, bunte Status-Pillen, KPI-Kacheln.

| Ebene | Material | Wo |
|---|---|---|
| Rahmen | Glas auf Petrol-Grund | Seitenleiste, Seitengrund mit Raster und Lichtflecken |
| Arbeitsfläche | feste weiße Fläche, Haarlinie, 22px Radius, Website-Schatten | Tabelle, Drawer-Inhalt, Formulare, Karten |
| Schwebend | Glas hoch (86 % → 50 %), Weichzeichner, helle Kante, `--shadow-float` | Drawer-Kopf beim Scrollen, Dialoge, Menüs, Popover, ⌘K |

Kein Glas über dichten Daten: Das sagen die Recherche und die Kontrast-Regel. Der Seitengrund darf ruhig verspielt sein, die Daten nicht.

**Signature-Interaktion: „Erfasst, weiter“.** Wechselt die Phase, gleitet der Phasen-Chip in der Tabelle einen Reiter weiter, und die Zeile bekommt kurz einen Haken. Mit J oder ↓ schiebt der Drawer den nächsten Kontakt der Liste herein (320ms, ohne Neuladen).

## 3 · Brandkit

Quelle bleibt [design/tokens.json](design/tokens.json) → `npm run tokens` → `src/styles/tokens.css`. Nur dort ändern.

### Farben (bleiben, mit Ergänzungen)

| Token | Wert | Neu/geändert |
|---|---|---|
| primary / primary-dark / primary-hi | `#317c92` / `#115667` / `#3f93ab` | – |
| **cta-gradient** | `linear-gradient(135deg, #1f6f8b, #0f4c5c)` | **neu**, 1:1 von der Website (`.btn-primary`) |
| **shadow-cta** | `0 10px 24px rgba(15,76,92,.28)` | **neu**, von der Website |
| **shadow-card** | `0 8px 24px rgba(20,40,60,.08)` | **geändert**, Website-Wert für feste Karten; das petrol-getönte Glas behält `--shadow-float` |
| highlight (Ocker) | `#d6812e` | – (nur Fälligkeit und „unbestätigt“) |
| phase-1 … phase-5, phase-off | wie bisher | Dark-Mode-Werte prüfen |
| logo-violet | `#2d2674` | unverändert, nur im Logo |

### Schrift

- **Inter** für die ganze Arbeitsfläche, Ziffern tabellarisch (`.num`).
- **Lora 600 nur für den Seitentitel (H1)** und die Begrüßung auf der Übersicht. Das ist die Brücke zur Website, deren Abschnittstitel in Lora stehen. *Zu bestätigen*, siehe offene Entscheidungen.
- Feste Stufen statt freier Pixelwerte: 12 (Meta) · 13 (Tabelle klein) · 14 (Text) · 15 (Abschnitt) · 17 (Kartentitel) · 20 · 26 (H1) · 30 (Telefonnummer).

### Form

| | Radius | Höhe |
|---|---|---|
| Bedienelemente (Input, Select, Ghost/Outline-Button) | 12px | 36px (klein 32px) |
| **Hauptaktion (Primary)** | **999px (Pill)** wie auf der Website | 36px / groß 44px |
| Karten, Tabelle | **22px** (Website) | – |
| Drawer, Dialog | 24px | – |
| Reiter (Zahnfarbring) | 14px oben / 6px unten | 84px, kompakt 64px |
| Chips, Badges | 999px | 22–24px |

### Bewegung

- Dauern: 120ms (Hover, Fokus) · 200ms (Popover, Reiter) · 320ms (Drawer, Kontaktwechsel).
- Kurve: `cubic-bezier(.2,.8,.2,1)`.
- Choreografie: Der Drawer schiebt, der Chip gleitet, der Zeilen-Haken blendet aus. `prefers-reduced-motion` schaltet auf reines Überblenden.

### Phasen-Anzeige in der Tabelle

Der kleine Zahn-Swatch im Phasen-Chip liest sich wie eine leere Checkbox, vor allem bei „Neu“. **Ersatz:** eine Mini-Leiste aus fünf Segmenten (16×6px), gefüllt bis zur aktuellen Stufe. Sie ist dieselbe Form wie der Stepper im Drawer, nur kleiner. Für „Kein Interesse“ gibt es eine graue, durchgestrichene Leiste.

## 4 · Bausteine (shadcn)

Wir bleiben bei **Radix** (`radix-ui`). Seit Juli 2026 ist Base UI zwar der Standard bei shadcn, aber Radix wird weiter unterstützt. Ein Wechsel brächte uns nichts.

### Neu holen

| Baustein | Wofür | Prio |
|---|---|---|
| **Calendar + Date-/DateTime-Picker** (react-day-picker) | ersetzt alle 12 nativen Datums- und Zeitfelder (`date-dialog`, `callback`, `stats`, `lab-settings`, `dentist-detail`); Schnellwahl-Chips vor dem Kalender | hoch |
| **Command** als globale ⌘K-Palette | Kontakte, Zahnärzte und Labore nach Name, Ort **oder Telefonnummer** finden, dazu Seiten und Aktionen; cmdk ist schon installiert | hoch |
| **Resizable** | Breite zwischen Liste und Drawer ziehen, gespeichert | hoch |
| **Scroll Area** | Drawer-Inhalt scrollt, der Kopf bleibt stehen | hoch |
| **Spinner** | ersetzt 75 einzelne `Loader2` | mittel |
| **Field** | offizielle Struktur für Label, Hinweis und Fehler; ersetzt `form-field` | mittel |
| **Accordion / Collapsible** | „Details“ im Drawer, erledigte Aufgaben, Hilfetexte; ersetzt `<details>` | mittel |
| **Item** + **Separator** | Aufgaben, Verlauf, Faktenlisten | mittel |
| **Button Group** | Aktionsleiste im Drawer, Segment-Aktionen | mittel |
| **Alert** | DSGVO-, Sperr- und Fehlerhinweise einheitlich | mittel |
| **Hover Card** | Kontakt-Vorschau in Agenda und Übersicht | mittel |
| **Context Menu** | Rechtsklick auf Zeilen: Öffnen, Archivieren, Weiterleiten | niedrig |
| **Data Table (TanStack)** | Zeilenauswahl für Sammelaktionen (Admin), Spalten ein/aus | niedrig, später |

Bleiben, wie sie sind: Button, Badge, Card, Checkbox, Switch, Tabs, Tooltip, Popover, Dialog, Sheet, Dropdown, Select, Combobox, Toast (Sonner), Skeleton, Pagination, Segmented.

### Eigene EDC-Bausteine (neu)

| Baustein | Beschreibung |
|---|---|
| `PhaseMeter` | Mini-Leiste mit 5 Segmenten (Tabelle, Agenda, ⌘K-Treffer) |
| `RecordNav` | „3 von 41 · Neu“ mit Pfeilen; folgt Filter und Sortierung der Liste |
| `QuickDates` | Schnellwahl: Heute 16:00 · Morgen 9:00 · In 2 Tagen · Nächste Woche · Kalender … |
| `ActivityFeed` | Notizen und Systemereignisse in einem Strom, mit Filterchips |
| `NextUp` | Karte „Als Nächstes“: nächster Termin, Rückruf, die wichtigsten offenen Aufgaben |
| `KeyHint` | Tastenkürzel-Hinweis in Buttons und Tooltips (`Kbd` als eigene Datei) |

## 5 · Vorzeige-Screen: Kontakt-Arbeitsfläche

### Liste

- Der Zahnfarbring nimmt die volle Breite ein (erledigt). Bei offenem Drawer wird er kompakt: 64px hoch, Kurzlabels aus `phases.ts`, kein Umbruch.
- Die gewählte Zeile bekommt einen Petrol-Akzentbalken links, der sich klar vom Hover unterscheidet.
- „Fällig“ zeigt relative Zeit in Ocker („heute 14:00“, „seit 2 Tagen“). Überfällige Zeilen bekommen einen Ocker-Punkt am Namen.
- Tastatur: ↑/↓ oder J/K wählt eine Zeile, Enter öffnet sie, Esc schließt den Drawer, `/` oder ⌘K springt in die Suche.
- Die ganze Zeile ist klickbar. Es gibt keine Aktionen, die nur beim Hover erscheinen.

### Drawer

```
┌─ Kopf (fest, Glas beim Scrollen) ───────────────────────────┐
│ ‹ 3 von 41 · Neu ›                          ⋯   ✕           │
│ Werner                                  [Einwilligung ✓]    │
│ 55471 Simmern · Anfrage 03.12. · ohne Labor  [unbestätigt]  │
│ +49 162 753 10 50  ⧉                                        │
│ (● Anrufen A)  (Termin T)  (Notiz N)                        │
│ ▰▱▱▱▱  Neu · seit 4 Tagen                 Kein Interesse    │
├─ Inhalt (fest, scrollt) ────────────────────────────────────┤
│ ┌ Als Nächstes ─────────────────────────────────────────┐   │
│ │ Rückruf morgen 9:00 · 2 offene Aufgaben               │   │
│ └───────────────────────────────────────────────────────┘   │
│ [Überblick] [Fragen] [Verlauf 3]                            │
│ Termine · Rückruf · Aufgaben · ▸ Details (Labor, Intern)    │
└─────────────────────────────────────────────────────────────┘
```

- **Breite:** Mit Resizable zwischen 440 und 760px ziehbar, Standard 540px, die Breite bleibt gespeichert. Unter 1280px Fensterbreite öffnet der Kontakt als Sheet über der Liste.
- **Kopf:** Er bleibt beim Scrollen stehen. Anrufen, die Nummer und die Phase sind immer sichtbar. Das behebt den größten Fehler im heutigen Stand.
- **DSGVO** steht als Badge im Kopf und bleibt damit sichtbar (Produktprinzip 3). Die ausführliche Box wandert in „Details“.
- **Aufgaben:** Checkbox oben am Text ausgerichtet; Titel höchstens zwei Zeilen, ausklappbar; erledigte in einem Collapsible.
- **Labor, Intern:** im Accordion „Details“, standardmäßig zu.
- **Verlauf:** Composer oben, darunter der Feed mit den Filtern Alle · Notizen · System.
- **Rückruf:** DateTime-Picker mit Schnellwahl (Heute 16:00 · Morgen 9:00 · In 2 Tagen · Nächste Woche) statt des nativen Feldes.

## 6 · Der Rest der App übernimmt das System

| Bereich | Was sich ändert |
|---|---|
| Übersicht | Lora-Begrüßung; Agenda mit Hover-Card-Vorschau |
| Termine | DateTime-Picker; Tagesgruppen mit der Jetzt-Linie bleiben |
| Zahnärzte | dieselbe Arbeitsfläche mit Zahnarzt-Skala (6 Stufen) und RecordNav |
| Labore, Labor-Detail | Field, Accordion, Item; Bild-Upload als Dropzone statt `type="file"` |
| Admin- und Pflegeseiten | Field, Alert, Data Table; rohe `<table>` in Tools und Statistik ersetzen |
| Statistik | Chart-Tokens bleiben; Zeitraum mit Range-Picker statt zweier Datumsfelder |
| Login | Pill-Primary, Lora-Titel, Glas-Karte auf dem Seitengrund |

## 7 · Storybook als Design-System

Gliederung (bisher liegen die Stories flach nebeneinander):

```
Brand/        Farben · Schrift · Form & Ebenen · Bewegung · Logo · Zahnfarbring
Bausteine/    eine Story je ui-Komponente mit allen Zuständen:
              Standard · Hover · Fokus · Deaktiviert · Lädt · Fehler · Leer
EDC/          PhaseMeter · RecordNav · QuickDates ·
              ActivityFeed · NextUp · Avatar · NextStep · DsgvoNote
Muster/       Formular mit Fehlern · Bestätigen · Leerzustände · Sperre
Screens/      Kontakte (Liste, mit Drawer, leer, gesperrt) ·
              Termine · Übersicht · Zahnärzte · Labor-Detail · Login
```

- Fehlende Stories nachziehen: Segmented, Popover, SortableList, Tooltip, Avatar.
- Werkzeugleiste: Umschalter Hell/Dunkel und Viewports 1280, 1440 und 1920.
- a11y-Addon, damit Kontrastfehler direkt in der Story auffallen.
- Interaction-Test für den Arbeitsfluss im Drawer (Phase setzen → Rückruf wählen → J zum nächsten Kontakt).
- Nur erfundene Daten aus `fixtures.ts`, nie echte Patientendaten.

## 8 · Reihenfolge

Aufwand: S = bis ein halber Tag, M = etwa ein Tag, L = mehrere Tage.

| Schritt | Inhalt | Aufwand |
|---|---|---|
| **D0 Brandkit** | Token-Ergänzungen, Pill-Primary, Karten-Schatten, Typo-Stufen; Storybook-Bereich `Brand/`; Storybook neu gliedern | M |
| **D1 Bausteine** | Calendar/DateTimePicker + QuickDates, Spinner, Field, Accordion, Item, Separator, Button Group, Alert, Scroll Area, Resizable – je mit Story | L |
| **D2 Kontakt-Arbeitsfläche** | Drawer-Kopf fest, RecordNav + J/K, Resizable/Sheet, kompakter Ring, PhaseMeter, Aufgaben-Fix, Details-Accordion | L |
| **D3 Arbeitsfluss** | Rückruf-Schnellwahl, ActivityFeed mit Filtern, „Erfasst, weiter“-Choreografie | M |
| **D4 ⌘K** | globale Befehlspalette mit Telefonnummer-Suche und Aktionen | M |
| **D5 Übertragen** | native Datumsfelder ersetzen, Zahnärzte-Arbeitsfläche, Agenda-HoverCard, Login, Admin-Formulare | L |
| **D6 Abschluss** | Dark-Mode-Werte, Finish-Review, DESIGN.md aus dem gebauten Stand – dazwischen Richtungswechsel zu Klarglas auf allen Seiten, im Drawer und in allen schwebenden Ebenen (08.12.2026) | M |

Jeder Schritt wird im Browser geprüft (1280 und 1440, hell und dunkel) und als eigener Commit abgelegt, wie in PLAN.md.

## 9 · Bewusst nicht

- Kanban als Hauptansicht. Bei Hunderten Kontakten über 5 Phasen ist eine gefilterte Tabelle schneller.
- Datensätze im Modal oder Aktionen, die nur beim Hover erscheinen.
- KPI-Kachelwände, sehr kleine graue Schrift und Glas über Tabellenzeilen. Das ist die typische Dribbble-Ästhetik.
- Predictive Dialer und KI-Felder, die sich selbst ausfüllen. Bei Patientendaten ist beides heikel, und es verwirrt Nutzer ohne Technik-Hintergrund.
- Mehr als drei Reiter im Drawer. Termin und Rückruf dürfen nicht in einem Reiter verschwinden.
- HoverCard in der Agenda (in D5 verworfen). Die Zeile zeigt Name, Telefon, Ort und Notiz schon, ein Klick öffnet das Detail. Eine Vorschau beim Überfahren würde beim Überfliegen der Liste nur stören.
- Die zwei Zahlentabellen in Statistik und Tools bleiben echte `<table>` mit Caption (in D5 entschieden). Für reine Zahlen ohne Sortierung und Zeilenaktionen ist das zugänglicher als `DataTable`.

## 10 · Offene Entscheidungen

Entschieden am 08.12.2026, jeweils wie empfohlen:

1. **Lora für Seitentitel:** ja, nur für H1 (Seiten und Anmeldung).
2. **Pill-Form:** nur für die Hauptaktion.
3. **Nächster Kontakt:** J/↓ folgt der aktuellen Liste mit Filter und Sortierung, auch über Seitengrenzen.

## Quellen

- Website-Tokens per DevTools von https://rainerehrich.de/ gelesen (Button-Verlauf, Kartenradius, Schatten, Lora-Titel).
- Attio Record-Vorschau mit Position und Pfeilen: https://attio.com/help/reference/managing-your-data/records/create-and-view-records
- Pipedrive Folge-Aktivität und Detailansicht: https://support.pipedrive.com/en/article/deal-detail-view
- Twenty: Seitenpanel oder Vollseite wählbar: https://twenty.com/releases
- Master-Detail-Muster: https://www.saasui.design/blog/saas-list-detail-master-detail-ux-patterns
- Screenshot-Sammlung echter CRMs: https://www.saasui.design/crm-dashboard-ui-design
- shadcn-Bestand: https://ui.shadcn.com/docs/components · https://ui.shadcn.com/docs/changelog
