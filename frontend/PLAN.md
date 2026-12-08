# Plan: Neues Frontend komplett

Stand: 07.12.2026 · Branch `redesign`

Ziel: Das neue Frontend unter `/neu/` ersetzt das alte Vue-CRM unter `/app/` vollständig, für alle Rollen. Danach wird umgestellt.

## Spielregeln

- **API bleibt, wie sie ist.** Laravel wird nur angefasst, wo es nötig ist, zum Beispiel für die whoami-Lücke. Jede Backend-Änderung wird im Commit benannt.
- **Parallelbetrieb.** Jeder Bereich, der noch nicht neu gebaut ist, verlinkt ins alte CRM. Man kann also jederzeit aufhören und trotzdem alles nutzen.
- **Pro Bereich ein Paket:** Seiten, Storybook-Stories mit erfundenen Daten, ein Playwright-Durchlauf gegen die lokale DB (Antworten anonymisiert), ein Commit.
- **Funktionsgleichheit vor Neuem.** Was das alte CRM kann, kann das neue auch. Verbesserungen kommen nur dort, wo sie nichts wegnehmen.
- **Aktionen, die Mails auslösen, löschen oder archivieren,** laufen immer über einen Bestätigungsdialog. Der Text sagt, was passiert.

## Wer nutzt was

Lokale DB, Nutzer je Rolle. Die Menüs stammen aus `resources/views/common/admin-sidebar.blade.php`.

| Rolle | Nutzer | Sieht im alten CRM |
|---|---:|---|
| `lab`, Mitgliedschaft 0/1 (Standardlabor, Kontaktverwaltung) | 427 Labor-Nutzer insgesamt | Übersicht, Kontakte (eigene), Termine |
| `lab`, Mitgliedschaft 5 (Zahnarzt-Labor) | ↑ | Zahnärzte, Zahnarzt-Statistik, Termin-Einstellungen, Laborseite, Mein Labor |
| `lab`, Mitgliedschaft 6 (EDC-Kunde) | ↑ | Übersicht, Zahnärzte, Termine, Mein Labor |
| `dentist-crm-user` | 228 | Zahnärzte, Statistiken, Termine, Laborbenutzer |
| `crm-user` / `user` | 33 | Übersicht, Kontakte, Labore |
| `admin` | 5 | alles, dazu Nutzer, E-Mails, Einstellungen, PLZ, ToDo, Links, Tools, Karte |
| `dent` | 26 | kein eigener Menüpunkt; Zahnarzt-Ansichten `/app/zahnaerzte/*` prüfen |

Daraus folgt: Die Labore sind die größte Gruppe, danach die Zahnarzt-CRM-Nutzer. Admin betrifft nur 5 Personen.

## Schritte

Aufwand: S = bis ein halber Tag, M = etwa ein Tag, L = mehrere Tage.

### 0 · Fundament (M) ✓ erledigt

- **Rollen und Mitgliedschaft aus `whoami`.**
  - Ein Helfer `useAccess()` beantwortet Fragen wie „darf Kontakte sehen“ oder „ist Zahnarzt-Labor“.
  - Die linke Leiste zeigt je Rolle genau die Menüpunkte der alten Sidebar.
- **whoami-Lücke schließen.** `password` und `remember_token` kommen in `$hidden` im User-Model (Backend, eine Zeile).
- **Gemeinsame Bausteine**, alle mit Stories:
  - `PageHeader`, `DataTable` mit Sortierung, fester Kopfzeile und unten klebender Seitenleiste
  - `Pagination`, `Tabs`, `Combobox` (Labor- und Nutzerauswahl), `DatePicker`/`TimeField`
  - `ConfirmDialog`, `Toast`, `EmptyState`, `FormField` mit Fehlermeldung, `Sheet` (Seitenpanel)
- **Fehler-, Lade- und Leerzustände** einheitlich.

### 1 · Kontakte vollständig (L) ✓ erledigt

Das ist die tägliche Arbeit von Laboren und Padento-Team. Gebaut:

- **Liste:**
  - Filter (Status, Labor, Schleife, Dokumente; für crm-user „Nur dieses Labor“), Sortierung je Spalte, „Pro Seite“; alles in der URL.
  - Zeilenmenü; Kompaktansicht neben offenem Detail.
- **Neuer Kontakt** (`/danke`), nur Nicht-Labor oder crm-user. Der Patient bekommt die Mail „Termin selbst machen“, außer das Labor läuft über die Schleife.
- **Detail:**
  - Kontaktdaten bearbeiten, bestätigen, archivieren.
  - An Labor weiterleiten (drei Gründe, mit Hinweis, wer eine Mail bekommt); an Padento zurückgeben (nur Mitgliedschaft 1/4).
  - Löschen (Admin), Termine löschen, Rückruf (Admin/Telefonservice).
  - Aufgaben anlegen, abhaken, umbenennen, löschen; lange Listen klappen ein.
  - Fragen (Ja/Nein/k.A. plus „Warum Zahnersatz?“), Notizen mit Löschen (Admin), Verlauf.
  - Bearbeitungssperre („X arbeitet gerade an diesem Kontakt“).
  - Nachgezogen (08.12.): **Drucken** im Menü (wie `window.print()` im alten CRM) gibt ein eigenes Kontaktblatt aus: Logo, Stufe, Kontaktdaten, Labor, Termine und Rückruf, Fragen, Aufgaben zum Abhaken, Notizen, für das Team „Intern“. Auch Strg/⌘+P druckt nur das Blatt. Dasselbe als Praxisblatt bei Zahnärzten. **Aufgaben sortieren** per Ziehen oder Tastatur (`todo/sort` bzw. `tododentist/sort`), wie im alten CRM; Pfeiltasten am Griff blättern nicht mehr zum nächsten Datensatz.
- **Labor-Ansicht:** Labore sehen nur ihre Kontakte, ohne Weiterleiten, Löschen und Rückruf.
- **Bewusst weggelassen:** Diese Teile sind im alten Template auskommentiert, also schon heute nicht sichtbar:
  - Dokumente anfordern (`contact/sendReminder`)
  - Karte und PLZ-Vorschlag beim Weiterleiten (`distribution/lookup`)
  - Notiz-Timeline (`note-timeline/forContact`)
- **Backend-Fund (Aufgaben):** Die Routen `api/todo*` und `api/tododentist*` liegen außerhalb jeder Anmeldeprüfung; die Controller haben keine Middleware. Anlegen, Ändern, Abhaken, Sortieren und Löschen von Aufgaben geht damit ohne Login (nur mit XSRF-Token, das jede öffentliche Seite ausgibt).
- **Verschoben:** Der CSV-Export (`patients/export`) liegt im Bestand auf der Tools-Seite und kommt mit Schritt 6.

### 2 · Termine (M) ✓ erledigt

- **Termine** (`/termine`, ersetzt `/app/meine-termine`):
  - Labore sehen ihre Labortermine, Admin/Telefonservice die Rückrufe (gleiche API `mydates`).
  - „Anstehend“ ist nach Tagen gruppiert, mit Jetzt-Linie am heutigen Tag. „Vergangen“ zeigt die neuesten zuerst, seitenweise.
  - Suche nach Name, Ort, Telefon. Ein Klick öffnet den Kontakt rechts, dort lassen sich Termine eintragen und löschen.
- **Admin-Kalender** (`/app/termine`): Im Bestand ist das Template leer, es gibt dort nichts nachzubauen.
- Zahnarzt-Termine folgen mit Schritt 5.

### 3 · Übersicht und Statistik (M) ✓ erledigt

- **Übersicht** (`/uebersicht`):
  - Phasen-Kacheln (Klick öffnet die Kontakte der Phase) und „Termine heute und morgen“. Für Admin/Telefonservice sind es die Rückrufe, bei Zahnarzt-Laboren kommen die Zahnarzt-Termine dazu.
  - Neueste Kontakte und, wo erlaubt, zuletzt hinzugefügte Zahnärzte.
  - Zahnarzt-Links führen bis Schritt 5 ins bisherige CRM.
- **Statistiken** (`/statistik`):
  - Zeitraum mit Voreinstellungen oder eigenem Zeitraum.
  - Admin-Filter: Labor, Kontaktverwaltung, aktive oder inaktive Labore.
  - Vier Kennzahlen mit Vergleich zum Vorzeitraum.
  - Gestapelte Monatssäulen nach Phase mit Tooltip, Anteile je Zeitraum, Monatstabelle.
  - Farben: eigene ordinale Diagramm-Rampe (`--chart-1…5`, `--chart-off`), mit dem dataviz-Validator hell und dunkel geprüft.
- **Backend-Funde:**
  - `resources/lang/de/months.php` übersetzte „May“ mit „Kann“. Korrigiert auf „Mai“.
  - `/api/stats/contacts` grenzt nicht nach Rolle ein: Wer `lab_ids` leer lässt oder fremde IDs schickt, bekommt die Zahlen anderer Labore. Das neue Frontend schickt immer die eigene Labor-ID. Die Lücke ist offen (siehe Offene Fragen).

### 4 · Labore (L)

- ✓ **Liste** (`/labore`, Admin und Mitarbeiter): Filter Status, Gruppe, Patienten-CRM, Zahnarzt-CRM; Suche; Sortierung; Kennzahlen im Kopf; Zeilenmenü mit Profil online, Kurzlink kopieren, „Als dieses Labor anmelden“ (`/fl/{id}`, Admin).
- ✓ **Labor-Detail** (`/labore/:id`) und **eigenes Profil** (`/profil`, Labor-Rollen):
  - Kennzahlen (Admin/Mitarbeiter), Kontaktdaten mit Speichern-Leiste, Adresse der Laborseite (nur Admin)
  - Zugangsdaten: E-Mail ändern (doppelt eingeben), Passwort setzen (mindestens 8 Zeichen)
  - Verwaltung (Admin): Gruppe, Status mit Hinweis auf die Archivierung, Anmeldung erlaubt; Zugänge Patienten-CRM und Zahnarzt-CRM sofort schaltbar
  - Weitere Nutzer mit „Als Nutzer anmelden“; Löschen nur nach Eintippen des Labornamens
  - Zusatznutzer eines Labors sehen die Stammdaten nur lesend (der Server lehnt ihre Änderungen ab)
- **Neues Labor:** Das alte Formular `/app/labore/neues-labor` war nirgends verlinkt und entfällt.
- ✓ **Neuer EDC-Kunde** (08.12.): dasselbe Formular zweimal, beide über `POST /labor` wie bisher (Zugang mit Rolle Labor und Zahnarzt-CRM, Mitgliedschaft 6, Status inaktiv, keine Mail).
  - Öffentlich `/neu/neues-labor` (Link aus der Anfrage-Mail): Das Labor legt seinen Zugang selbst an, ist danach angemeldet und landet im Profil.
  - In der Laborliste als Dialog „Neuer EDC-Kunde“ (`/labore?neu=1`); das Team bleibt angemeldet und landet im neuen Labor. Passwort-Manager schlagen dort nichts vor.
  - Backend: `NewLabController@store` antwortet bei `Accept: application/json` mit `{id, signed_in_as_lab}`; Fehler je Feld (E-Mail vergeben, Name schon vergeben) erscheinen am Feld.
  - Befund und Fix (auch auf `upgrade`): `UUid::generate('4')` war beim Paket-Ersatz durchgerutscht. Anlegen eines EDC-Kunden, Registrierung (`/register`) und `API\DentistController` brachen mit „Class Uuid not found“ ab, nachdem der Nutzer schon angelegt war (halbe Zugänge). Jetzt `Str::uuid()`.
- **Backend-Funde (Labore):**
  - `GET /api/lab/{id}/delete` prüft keine Rolle: Jeder Angemeldete kann per Link ein Labor samt Kontakten löschen.
  - `toggle-crm-access`/`toggle-dentist-crm-access` prüfen keine Rolle. Patienten-CRM einschalten entzieht den weiteren Nutzern die Rolle, Zahnarzt-CRM gibt sie ihnen.
  - `POST /api/lab/{id}`: Der Inhaber kann Gruppe, Status und Login selbst setzen; der Server prüft nur Inhaber oder Admin.
  - `POST /api/user/{id}` prüft E-Mail-Adressen weder auf Format noch auf Dubletten.
  - Zeitfenster sind Teil der Termin-Einstellungen (unten).
- ✓ **Bilder und Zertifikate** als Abschnitt im Labor-Detail (Admin und Inhaber; die alte Seite `/app/labor-bilder/:id` war nirgends verlinkt): Hochladen per Button oder Ziehen, JPEG/PNG bis 1 MB (wie der alte Hinweis), Sortieren per Ziehen oder Tastatur, Löschen mit Bestätigung. Logo und Kontaktfoto waren im alten CRM schon ausgeblendet und fehlen auch hier. Backend-Fund: `DELETE /api/images/{id}` und `POST /api/images/sort` prüfen keine Rolle.
- ✓ **Termin-Einstellungen** (`/termin-einstellungen`, ersetzt `/app/lab-settings`): Zeiträume je Wochentag anlegen und löschen (nur Inhaber), Termindauer (nur Inhaber mit Gruppe 1, wie bisher), Tage freihalten als Einzeltag oder Zeitraum; aufeinanderfolgende Tage erscheinen als Block, vergangene eingeklappt. „Mein Labor“ ist das eigene Profil (`/profil`, oben). Backend-Funde: `DELETE /api/settings/lab/{id}` prüft nicht, ob die Einstellung zum eigenen Labor gehört. Sonntag ist in `timeframes.day_of_week` die 7, FullCalendar zählt Sonntag als 0; ob Sonntags-Zeiträume im Kalender ankommen, beim Zahnarzt-Kalender (Schritt 5) prüfen.

### 5 · Zahnarzt-CRM (L)

Für 228 Zahnarzt-CRM-Nutzer sowie Labore mit Mitgliedschaft 5 und 6. Liste und Detail entsprechen den Kontakten (Phasen, Notizen, Termine, Todos, Timeline), daher werden die Bausteine aus Schritt 1 wiederverwendet.

- ✓ **Zahnärzte** (`/zahnaerzte/:id?`, ersetzt `/app/dentists` und `/app/dentist/:id`; die alten Ansichten `/app/zahnaerzte/*` waren tot und entfallen):
  - Liste wie bei Kontakten: Stufen-Ring Fremd … A-Kunde plus „Kein Interesse“ mit Zahlen, Suche, Status (ohne Archiv/archiviert), Labor-Filter (Admin), Sortierung, Seiten in der URL. „Neuer Zahnarzt“ (Admin wählt das Labor), Löschen mit Rückfrage.
  - Detail rechts: Stufe per Klick, Termine (nur Admin/Telefonservice und Labore, wie bisher), Mitarbeitertermin (Admin/Telefonservice bei Gruppe 1/4, jetzt über die richtigen Zahnarzt-Routen), Aufgaben, Dokumente (Hochladen über die Token-Route), Fragen und Bemerkung, Notizen, Verlauf, Praxisdaten bearbeiten, bestätigen, archivieren, Bearbeitungssperre.
  - Aufgaben, Notizen, Verlauf, Termine und Rückruf sind dieselben Bausteine wie bei Kontakten, nur mit `kind="dentist"`.
  - Backend-Funde: `POST /dankedentist` ist ohne Anmeldung erreichbar und kopiert die *Patienten*-Aufgabenvorlagen in `todos` mit `contact_id` = Zahnarzt-ID, also an den Patienten mit derselben ID (Datenfehler). Ein leerer Geburtstag wird bei jedem Speichern zu 1970-01-01 (die Oberfläche blendet ihn aus). `dentist/{id}/update`, Notiz, Termin, Termin löschen und Stufenwechsel prüfen weder Rolle noch Labor; crm-user sieht in Liste und Detail alle Zahnärzte. Löschen durch Labore läuft am Model vorbei, Termine bleiben dann stehen. Stufe 7 („Kein Interesse“) fehlt in `dentist_phases()` und in der Statistik.
- ✓ **Zahnarzt-Termine** (`/zahnarzt-termine/:id?`, ersetzt `/app/zahnartze-termine`): dieselbe Terminansicht wie bei Kontakten (Anstehend nach Tagen, Vergangen seitenweise, Suche), ein Klick öffnet den Zahnarzt rechts. Vergangene Tage zeigen jetzt das Jahr, wenn es nicht das aktuelle ist (gilt auch für Termine). Die Paginierungsfehler der alten Seite entfallen, weil alles in einem Abruf kommt.
- ✓ **Zahnarzt-Statistik** (`/zahnarzt-statistik`, ersetzt `/app/dentiststats`): dieselbe Seite wie die Kontakt-Statistik mit eigener Sechs-Stufen-Skala (Fremd … A-Kunde) und eigenen Kennzahlen (neue Zahnärzte, Beziehung oder weiter, Testkunden, A- und B-Kunden). Labore sehen nur ihr Labor, Admin wählt eins. Die Fehler der alten Seite (Beschriftung `undefined`, Absturz in der Prozent-Spalte) entfallen. Fix nebenbei: Die Diagrammfarben `--chart-*` fehlten in `tokens.css`, die Säulen der Kontakt-Statistik waren dadurch schwarz; jetzt als geprüfte Rampe für hell und dunkel hinterlegt.
- ✓ **Laborbenutzer** (`/laborbenutzer`, ersetzt `/app/lab-users`; Inhaber von Gruppe 5/6 und Zahnarzt-CRM-Nutzer): Liste, anlegen (Name, E-Mail, Passwort ab 8 Zeichen), aktivieren/deaktivieren und löschen ohne Aktivität nur für den Inhaber. Grenze wie bisher: ab zwei aktiven weiteren Benutzern kein neuer Zugang und kein Aktivieren. Backend-Funde: `lab-users/toggle-active` prüft weder Rolle noch Labor (jeder angemeldete Nutzer kann jeden Nutzer sperren); `createLabUsers` prüft nur bei Gruppe 6 und nur die Gesamtzahl 3, prüft kein Passwort und gibt dem neuen Nutzer alle Rollen des Anlegenden.

### 6 · Admin (M) ✓ erledigt

- **Nutzer** ✓ erledigt (`/nutzer/:id?`)
  - Liste mit Suche, Filter Rolle und Status, Sortierung, 50 je Seite; Panel mit Zugang, Stammdaten, Rolle, Laboren, Passwort, Löschen
  - Backend: `users/all` lädt jetzt auch das eigene Labor (`lab`) und nur ID und Name der Labore. Neues `POST api/users` (nur Admin) legt Nutzer mit einer Rolle an; das alte „Neuer Nutzer“ schickte an `/register` und konnte nie funktionieren
  - Befund: `user/{id}/role/{role}` ersetzt alle Rollen (`sync`). Bei mehreren Rollen startet die Auswahl leer und warnt
  - Befund: Der Status sperrt die Anmeldung nur bei der Rolle `user`; bei Labor-Zugängen zählt `allowlogin` (im Labor)
  - Befund: Ein gelöschter Nutzer nimmt per FK-Cascade Labore, Termine, Mitarbeitertermine und Zahnärzte mit. Löschen nur ohne eigenes Labor und nicht für sich selbst
  - Befund: `allocatelab` prüft keine Rolle; eine Zuordnung lässt sich nicht wieder entfernen
  - Passwortfelder erst auf Klick, sonst bieten Passwort-Manager das eigene Passwort an
- **E-Mail-Vorlagen** ✓ erledigt (`/email-vorlagen/:id?`)
  - Liste nach Zielgruppe, Editor für Betreff, Text und Fußzeile (HTML bleibt erhalten, mit Quelltext-Ansicht), Platzhalter per Klick, Vorschau mit Beispieldaten, Warnung bei ungespeicherten Änderungen
  - Befund (Sicherheit): `send/test-mail` war ohne Login erreichbar und schickte beliebigen Text an beliebige Adressen. Jetzt nur Admin und nur an die eigene Adresse; funktioniert für alle Vorlagen (vorher nur für IDs 1, 3, 4)
  - Befund: Die Test-Views riefen `\Padento\Helper` auf, die Klasse heißt `App\Padento\Helper` (PSR-4 passt nicht zum Namespace). Testmails waren seit dem Upgrade kaputt
- **Einstellungen** ✓ erledigt (`/einstellungen`)
  - Abschnitte Kontaktverteilung, Erreichbarkeit, Formular auf padento.de, Kein Labor gefunden, Technik; Zahlen mit Einheit und Prüfung, HTML-Texte im Editor; speichert nur geänderte Werte
  - Felder werden über den Namen zugeordnet, weil der Code Einstellungen per Name sucht; Unbekanntes erscheint unter „Weitere“
  - Felder für fremde Adressen und Passwörter sind für Passwort-Manager gesperrt (`noAutofill`)
  - Patienten-Eigenschaften nicht übernommen: im Menü schon auskommentiert, keine aktive Eigenschaft, und `changePropertyStatus` schreibt `Aktiv`/`Deaktiviert` in ein Enum `aktiv`/`deaktiviert`
- **Protokoll** ✓ erledigt (`/protokoll`)
  - Aktivitätsprotokoll über Kontakte, Zahnärzte und Labore: Zeitpunkt, Wer, Aktion, Details, Bezug (Link per ID, ohne Namen zu laden); Filter Aktion und Bezug; 50 je Seite
  - Backend: `api/logs` antwortete mit 500 (`with('user')` gibt es nicht). Jetzt paginiert, filterbar (`action`, `type`) und schlank (keine geladenen Kontakte)

### 7 · Pflegeseiten (M) ✓ erledigt

- ✓ ToDo-Vorlagen (`/todo-vorlagen`): zwei Listen mit und ohne Telefonservice, Hinzufügen, Bearbeiten direkt in der Zeile, Sortieren, Löschen mit Bestätigung. Vorlagen werden beim Anlegen eines Kontakts kopiert (`Patient::createToDos`), bestehende Kontakte ändern sich nicht.
- ✓ Postleitzahlen und Länder (`/postleitzahlen`): Länder anlegen, umbenennen, löschen; PLZ je Land suchen (Server liefert höchstens 10 Treffer), hinzufügen mit Dublettenprüfung, löschen. Die Tabelle `zip_codes` wird sonst nirgends im Code gelesen.
- ✓ Links (`/links`): Liste mit Suche, Anlegen und Bearbeiten mit übergeordnetem Link, Sortieren per Ziehen oder Tastatur (`@dnd-kit`), Löschen mit Bestätigung. Backend-Fund: `LinkController` prüft keine Rolle, jeder angemeldete Nutzer kann Links ändern.
- ✓ Tools (`/tools`): Verteilung nach PLZ simulieren (mit optionaler E-Mail für bestehende Kontakte), CSV-Export aller Kontakte mit Fortschritt und Abbrechen. Die Google-Karte entfällt (war schon abgeschaltet).
- **Backend-Funde (Tools):**
  - `getLocation()` fragt seit `c63c3b1` (10.06.2021, „remove completly googlemaps“) keine Koordinaten mehr ab und liefert `null`. Für die Verteilung heißt das: Labore ohne Koordinaten haben Entfernung 0 und kommen immer in Frage, Labore mit vor 2021 gespeicherten Koordinaten liegen rechnerisch tausende Kilometer entfernt und bekommen nie einen Kontakt. Lokal betrifft das 5 aktive deutsche Labore. Die Seite zeigt deshalb keine Entfernungen, sondern einen Hinweis.
  - `/api/patients/export` prüft nur, ob jemand angemeldet ist. Jeder Login (auch Labore) kann alle Kontakte exportieren. Der Export schreibt bei jedem Lauf CSV-Dateien nach `storage/exports/`, die liegen bleiben.

### 8 · Rest (S) ✓ erledigt

- **Geklärt (08.12.):**
  - `/app/test` zeigt nur „This is test!“ und entfällt.
  - Upgrades: die Links darauf sind im alten Dashboard auskommentiert, entfällt. Dokumentation ist ein externes Google-Dokument und bleibt ein Link.
  - Rolle `dent`: 26 Konten von 2015/16 ohne Labor und ohne Menüpunkte; das Backend prüft die Rolle nirgends. Die alten Ansichten `/app/zahnaerzte/*` sind tot (Schritt 5), es gibt nichts nachzubauen.
- ✓ **Padento-Karte** (`/karte`, Admin, ersetzt `/dashboard/karte`): OpenStreetMap über Leaflet wie bisher, aktive Labore als Punkte; daneben eine Liste mit Suche, ein Klick hebt das Labor auf der Karte hervor. Labore ohne Standort stehen darunter mit Link ins Labor-Detail und einem Hinweis. Dunkler Modus über einen Filter auf den Kacheln.
  - Befund: In `labs` stehen `lat` und `lon` vertauscht (die alte Karte las sie über Kreuz). Die neue Karte erkennt die Reihenfolge, in Europa ist die Breite größer als die Länge.
  - Befund: Nur 6 von 58 aktiven Laboren haben einen Standort, weil die Geokodierung seit 2021 aus ist (siehe Schritt 7).
  - Befund: `pAPI/labscoords` liefert ohne Anmeldung Name, Slug und Koordinaten aller aktiven Labore. Die neue Karte nutzt `/api/labs`.
- **Login-Umfeld:** ✓ Passwort vergessen (`/passwort-vergessen`) und neues Passwort (`/passwort-neu/:token`) im neuen Look. Die Antwort verrät nicht, ob ein Konto existiert.
- ✓ Guide, Downloads, Partner als Linklisten (die alten Seiten zeigen fehlende Bilder).

### 9 · Umstellung (M)

Deploy läuft über Forge (Entscheidung 08.12.). Die Umstellung ist ein Schalter, damit erst deployt und dann umgeschaltet werden kann.

- ✓ **Schalter `NEW_FRONTEND`** (`config('app.new_frontend')`, Standard aus; Logik in `App\Utils\NewFrontend`). Eingeschaltet:
  - `/app/*` leitet auf `/neu/…` um, alte Deep-Links werden übersetzt (`/app/kontakt/123` → `/neu/kontakte/123`, `/app/dentist/7` → `/neu/zahnaerzte/7`, `/app/settings/users/4/edit` → `/neu/nutzer/4` usw.; Unbekanntes → Startbereich der Rolle). Ohne Login zeigt das neue Frontend selbst die Anmeldung.
  - `GET /login` → `/neu/`; nach dem Login `intended` oder `/neu/`.
  - Passwort-Link aus der Mail (`/password/reset/{token}?email=…`) → `/neu/passwort-neu/{token}?email=…`; `/password/reset` ohne Token → `/neu/passwort-vergessen`.
  - `/fl/{id}` landet immer in `/neu/`.
  - `GET /neues-labor` → `/neu/neues-labor`.
  - Labor-Rollen mit einem alten Link aufs eigene Labor (`/app/labore/{id}`) landen im Profil.
  - Ausgeschaltet bleibt alles wie bisher (geprüft: `/app` ohne Login → `/login`, Login-Seite 200).
- ✓ **Mail-Links geprüft:** Platzhalter und Mails zeigen auf `/app/kontakt/{id}`, `/app/labore/`, `/app/zahnartze-termine` (Vorlage 22, auf `padento.de`) u. a.; alle werden übersetzt. Befund und Fix: `[kontaktlink]` in Zahnarzt-Mails zeigte auf `/app/kontakt/{Zahnarzt-ID}`, öffnete also den *Patienten* mit derselben ID. Jetzt `/app/dentist/{id}`.
- **Forge-Deploy-Skript** (in Forge eintragen, steht auch in `UPGRADE.md`): nach `composer install` den Build `cd frontend && npm ci && npm run build && cd ..`. Braucht Node ≥ 20.19 auf dem Server (Vite 8). `public/neu` ist nicht im Repo.
- **Umschalten:** `NEW_FRONTEND=true` in der Forge-Umgebung, danach neu deployen (das Deploy-Skript ruft `config:cache` auf). Zurück: Zeile entfernen, neu deployen.
- Altes Vue-Bundle und Blade-Layout erst entfernen, wenn alles eine Weile läuft
- Öffentliche Seiten (`/labor/{name}`, Landingpages, Registrierung) sind nicht Teil dieses Plans
- ✓ **„Als … anmelden“** aus dem neuen Frontend: `/fl/{id}?ziel=neu` leitet nach `/neu/`, dort wählt die App den Startbereich der Rolle (Zahnarzt-Labor → Zahnärzte). `whoami` liefert `admin_return`, solange ein Admin als jemand anderes angemeldet ist; eine Leiste oben zeigt das und führt mit „Zurück zur Administration“ zurück. `/fl` ohne `ziel` verhält sich wie bisher; mit `NEW_FRONTEND` immer `/neu/`. Befund: `/fl` erlaubt mit `is_admin` in der Session jede Ziel-ID, nicht nur die Admin-ID.

## Reihenfolge

1. 0 Fundament
2. 1 Kontakte
3. 2 Termine
4. 3 Übersicht
5. 4 Labore
6. 5 Zahnarzt-CRM
7. 6 Admin
8. 7 Pflegeseiten
9. 8 Rest
10. 9 Umstellung

Nach Schritt 3 ist die Arbeit der Labore komplett im neuen Frontend. Damit ist die größte Nutzergruppe abgedeckt.

## Prüfung je Schritt

- `npm run build` und `npm run build-storybook` ohne Fehler
- Ein Playwright-Durchlauf je Rolle mit lokalen Test-Logins. Die Antworten sind anonymisiert, Screenshots enthalten nur erfundene Daten.
- Schreibende Aktionen werden gegen die lokale DB getestet und danach zurückgesetzt. Mails gehen an Mailpit.

## Stand

- **Schritt 0 erledigt.** Seitenleiste je Rolle, abgeglichen mit der gerenderten alten Sidebar für Admin, Standardlabor, Zahnarzt-Labor, EDC-Kunde und Zahnarzt-CRM. Gemeinsame Bausteine mit Stories, whoami ohne Passwort-Hash.
- **Lokale Test-Logins** (nur Docker-DB, Passwort wie Admin): `labor@`, `crm@`, `labor-zahnarzt@`, `labor-edc@`, `zahnarzt-crm@` jeweils `edc.test`. Sie sind als Mitglied (`lab_user`) an bestehende Labore gehängt.
- **Schritt 1 erledigt.** Admin-Durchlauf (Filter, Sortierung, Fragen, Aufgaben, Rückruf, Bearbeiten, Archiv, Notizen, Weiterleiten, Bestätigen, Neu, Löschen) und Labor-Ansichten (`labor@`, `crm@`, `labor-edc@`) geprüft, lokale DB danach zurückgesetzt.
- **Schritt 2 erledigt.** Als `labor@` mit vier lokal angelegten (und danach gelöschten) Testterminen geprüft.
- **Backend-Fund beim Testen:** `phone_format()` kam aus `propaganistas/laravel-phone` 2.x und fehlt seit v6. Damit brach `/danke` (öffentliches Formular und „Neuer Kontakt“) mit 500 ab. Nachgebaut in `app/Utils/helpers.php`, gleiches Format wie bisher.
- **Hinweis aus der lokalen DB:** Nur 3 Standardlabore sind aktiv und nicht gelöscht. Mit Mitgliedschaft 1 (Kontaktverwaltung) ist keines mehr übrig.

## Offene Fragen

- `/api/stats/contacts` für Nicht-Admins serverseitig auf das eigene Labor begrenzen? Kleine Backend-Änderung, schließt eine Datenlücke.
- `/api/patients/export` auf Admins begrenzen und die Exportdateien nach dem Download löschen?
- Verteilung: Geokodierung wieder einschalten oder die alten Laborkoordinaten leeren, damit alle aktiven Labore gleich behandelt werden? Das ist eine fachliche Entscheidung.

- Welche Seiten aus Schritt 8 werden noch genutzt?
- Testzugänge: Wir brauchen lokale Logins für Labor (Mitgliedschaft 0, 5, 6), dentist-crm-user und crm-user. Ich lege in der lokalen DB Test-Nutzer an, die echten bleiben unangetastet.
