# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Stack

Bestehendes Laravel-13-Backend (PHP 8.5) mit JSON-API unter `/api/*`. Neues Frontend für `/app/*` und Login: React + shadcn/ui + Tailwind CSS 4, gebaut mit Vite. Entschieden vom Nutzer (Branch `redesign`). Das alte Frontend (Vue 1, Laravel Elixir) wird ersetzt, das Backend nur so weit angefasst wie nötig.

## Users

Hauptnutzer sind **Mitarbeiter in Dentallaboren**, die am Telefon arbeiten. Sie bekommen Patientenanfragen, rufen die Patienten an, vereinbaren Termine und halten Notizen fest. Das passiert am Desktop im Laboralltag, oft nebenbei und unter Zeitdruck.

Weitere Rollen aus dem System (Stand Dump 12/2026):
- `lab`: 427 Labor-Accounts
- `crm-user`: 33 zusätzliche Labor-Mitarbeiter
- `dentist-crm-user`: 228 User für die Zahnarzt-Akquise der Labore
- `dent`: 26 Zahnarzt-Accounts
- `admin`: 5 EDC-Mitarbeiter (verteilen Anfragen, pflegen Einstellungen und Labore, sehen Statistiken)

## Product Purpose

Padento vermittelt Patientenanfragen an teilnehmende Dentallabore, zum Beispiel zu Zahnersatz oder von Angstpatienten. EDC (Ehrich Dental Consulting) betreut die Labore und hilft ihnen zusätzlich bei der Zahnarzt-Akquise. Das CRM ist das Arbeitswerkzeug dafür: Kontakte, Termine, Notizen, SMS-Erinnerungen und Statistiken.

Erfolg heißt: Eine Anfrage wird schnell bearbeitet und wird zu einem Termin, und kein Kontakt geht verloren.

## Operating Context

- Telefonate mit Patienten: Kontakt öffnen, Daten und Historie sehen, Notiz und Status erfassen, Termin eintragen.
- SMS-Erinnerung am Vortag eines Termins (sipgate) und tägliche E-Mails an Labore (Scheduler).
- Zahnarzt-Akquise für Labore: Zahnarzt-Kontakte, Zahnarzt-Termine.
- EDC-Admin: Labore, User, Rollen, Patienten-Eigenschaften, E-Mail-Vorlagen, Statistiken, Logs.
- Öffentliche Seiten (Anfrageformulare, Labor-Direktlinks) gehören nicht zum Redesign.

## Capabilities and Constraints

- Nur Deutsch.
- Desktop zuerst. Tablet und Handy müssen nutzbar sein, aber nicht optimiert.
- Die bestehende `/api/*`-Schnittstelle bleibt die Datenquelle. Funktionen bleiben erhalten, das Redesign entfernt keine Abläufe.
- Fachbegriffe aus dem Bestand: Kontakte (Patienten), Labore, Zahnärzte, Termine, Notizen, Eigenschaften, Zeitfenster.

## Brand Commitments

- Marke **EDC / Rainer Ehrich, Berater für Dentallabore**. Referenz ist die Website https://rainerehrich.de/, die selbst auf Tailwind und shadcn läuft. CRM und Website sollen wie aus einem Guss wirken (Entscheidung des Nutzers, 07.12.2026).
- Logo: die violette EDC-Bildmarke `#2d2674` als SVG von der Website. Sie wird nicht verändert und nicht umgefärbt, außer in die weiße Variante auf dunklem Grund.
- Farben aus den Website-Tokens:

  | Rolle | OKLCH | Hex |
  |---|---|---|
  | primary | `oklch(55% .08 220)` | `#317c92` |
  | primary-dark | `oklch(42% .07 220)` | `#115667` |
  | highlight | `oklch(68% .14 60)` | `#d6812e` |
  | success | `oklch(63% .13 155)` | `#38a065` |
  | destructive | `oklch(55% .18 27)` | `#c53732` |
  | background | `oklch(97.8% .003 240)` | `#f6f8fa` |
  | foreground | `oklch(26% .02 250)` | `#1d252d` |
  | muted-foreground | `oklch(50% .02 245)` | `#5a656e` |
  | border | `oklch(90% .008 240)` | `#d9dfe3` |

- Schriften der Website: Inter (sans) und Lora (serif). Radius 14px.
- Die alten CRM-Farben (Violett `#2a216f` als UI-Farbe, Grün `#55aa32`) sind abgelöst.

## Evidence on Hand

- Echte Datenstruktur und Rollen in der lokalen DB-Kopie (Docker, siehe `docker/local/README.md`). Patientendaten dürfen nie in Designs, Screenshots oder Commits landen; für Mockups nur erfundene Platzhalter verwenden.
- Es gibt keine Testimonials, Kennzahlen-Claims oder Pressematerial.

## Product Principles

1. **Das Telefonat hat Vorrang.** Was während eines Anrufs gebraucht wird (Name, Telefonnummer, Historie, nächster Schritt), ist sofort sichtbar und mit wenigen Klicks erfasst.
2. **Nichts geht verloren.** Offene Anfragen, fällige Termine und unbestätigte Kontakte fallen auf und verschwinden nicht in Listen.
3. **Patientendaten sind sensibel.** DSGVO-Hinweise wie Löschfristen und Einwilligung bleiben im UI sichtbar.
4. **Vertrautheit vor Neuheit.** Bestehende Abläufe und Begriffe bleiben erkennbar, damit Labore ohne Schulung weiterarbeiten können.

## Accessibility & Inclusion

Keine spezielle Anforderung vereinbart. Es gilt die Grundregel von 4.5:1 Kontrast für Text.
