# Upgrade Laravel 5.2 → 13 (PHP 8.5)

Arbeitsbranch: `upgrade` (abgezweigt von `edc_master` @ `328850c`).
`edc_master` wird per Envoyer auf den alten Live-Server deployt und bleibt unangetastet, bis zum Cutover.

## Ziel

Laravel 13.x auf PHP 8.5.13 (Forge, `crm-new.ehrich-dc.de`), funktional identisch zur alten App.
Kein Refactoring über das hinaus, was der neue Stack erzwingt.

## Ausgangslage

- Laravel 5.2.45, PHP 7.1, keine Tests.
- ~70 Models/Controller/Listener, 89 Blade-Views, `app/Http/routes.php` (479 Zeilen, kein `Route::controller()`).
- Frontend (Vue, Gulp/Elixir) liegt kompiliert in `public/`, wird nicht neu gebaut.

## Pakete

| Paket | Nutzung | Maßnahme |
|---|---|---|
| zizaco/entrust | `hasRole`, `roles()`, `attachRole` | Eigenes Trait `App\Traits\HasRoles` auf bestehenden Tabellen `roles`, `role_user`, `permissions`, `permission_role` |
| laravelcollective/html | `Form::` in 8 Views | Views auf HTML umschreiben |
| draperstudio/laravel-parsedown | `Helper::markdown()` (Mailtexte) | `Str::markdown()`, HTML erlaubt (Mailvorlagen enthalten HTML). Ausgabe vorher/nachher vergleichen |
| maatwebsite/excel 2.1 | ein CSV-Export (Patienten) | Entfernt, nativer CSV-Writer im gleichen Format (alle Felder in `"`, `\r\n`) |
| spatie/laravel-activitylog 1.x | Activity-Timeline, `App\Activity` | → 5.x, Migration für neue Spalten, Bestandsdaten bleiben |
| spatie/laravel-backup 3 | Cron `backup:run --only-db` | Entfernt. Backups über Forge |
| webpatser/laravel-uuid | `Uuid::generate(4)` | `Str::uuid()` |
| awjudd/feed-reader, simplepie | Dashboard-Feeds | simplepie/simplepie 1.9 direkt |
| sofa/eloquence | `->search()` in Laborliste | Eigener `like`-Filter |
| bart/ab | `AB::getCurrentTest()` (3 Views) | Eigener Service `App\Services\AB`, gleiche `config/ab.php` |
| intervention/image 2 | Thumbnails | → 4.x |
| propaganistas/laravel-phone | `phone:DE` Validierung | → 6.x |
| rap2hpoutre/laravel-log-viewer | `/logs` | → 3.x |
| guzzlehttp/guzzle 6 | Geocoding | → 7.x |
| xmlrpc (gebündelt in `app/Libraries`) | SMS via sipgate | → phpxmlrpc/phpxmlrpc 4.x, Verhalten 1:1 (ungetestet) |
| rairlie/laravel-locking-session, barryvdh/laravel-ide-helper, laracasts/generators | – | Entfernt |

## Laravel-5.2-Altlasten

- `Route::auth()` → Login, Logout, Passwort-Reset explizit nachbauen (View `auth.emails.password`, Tabelle `password_resets`).
- `Http/Kernel`, `Console/Kernel`, `Exceptions/Handler` → `bootstrap/app.php`, `routes/console.php`. Fehler-Mail an Dev bleibt.
- `Event::fire()` → `Event::dispatch()`.
- `$dates` → `$casts`.
- `formatLocalized()` (in Carbon 3 entfernt) → `format()`.
- `str_slug()`, `array_get()` → `Str::slug()`, `Arr::get()`.

## DB und Config

- Keine Skeleton-Migrationen, bestehendes Schema bleibt. Neue Migrationen nur für Activitylog-Spalten.
- `config/database.php`: `strict => false`, Charset `utf8` / `utf8_unicode_ci` wie bisher.
- `.env`: `SESSION_DRIVER=file`, `CACHE_STORE=file`, `QUEUE_CONNECTION=sync`, `APP_KEY` aus alter `.env`.
- FK `patient_patient_prop_status_foreign` nicht wieder anlegen (MySQL 8.4, ERROR 6125).

## Phasen (je ein Commit)

1. Laravel-13-Skeleton (bootstrap, public/index.php, artisan, Configs mit alten Werten).
2. `composer.json` neu, `composer install` grün mit Plattform PHP 8.5.13.
3. Routing, Middleware, Auth, Rollen-Trait.
4. Paket-Ersatz (Markdown, UUID, Feeds, Suche, A/B, Image, CSV, Activitylog, SMS).
5. Altlasten (Events, Casts, Carbon, Helper, Exception-Mail, Scheduler).
6. Views ohne `Form::`.
7. Lokal gegen DB-Kopie testen (SSH-Tunnel `ssh -N -L 3307:127.0.0.1:3306 forge@83.171.236.230`).
8. Push `upgrade`, Forge-Site auf Branch umstellen, `migrate` erst danach ins Deploy-Script, Scheduler einrichten.

## Entscheidungen

- Envoyer deployt aus `edc_master`, dort wird nicht gepusht.
- Backups: Forge statt spatie/laravel-backup.
- Excel: nativer CSV-Export statt maatwebsite/excel.
- SMS: 1:1 portiert, nicht getestet (sipgate XML-RPC-Status unklar).

## Gefunden, nicht Teil dieses Upgrades

- sipgate-Zugangsdaten im Klartext in `app/Padento/Sms/SMS.php`.
- `/api/smsreminder` ohne Auth erreichbar.

## Smoke-Test

- [ ] Login / Logout / Passwort-Reset
- [ ] Patienten: Liste, Suche, Anlegen, Bearbeiten, Löschen
- [ ] Zahnärzte, Labore (inkl. Suche), Rollen/Rechte
- [ ] CSV-Export Patienten
- [ ] Mails (Markdown-Ausgabe wie vorher)
- [ ] Activity-Log: alte Einträge sichtbar, neue werden geschrieben
- [ ] Öffentliches Formular (`/`, `/danke`), A/B-Variante
- [ ] Bild-Upload, Thumbnails, Anhänge
- [ ] Dashboard-Feeds
- [ ] Scheduler-Commands laufen (`php artisan schedule:list`)
