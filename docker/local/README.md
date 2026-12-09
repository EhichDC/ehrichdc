# Lokale Testumgebung (Docker)

Nur zum lokalen Testen des Upgrades. Mit Forge hat das nichts zu tun.

| Dienst | Version | Erreichbar unter |
|---|---|---|
| app (Apache + PHP) | PHP 8.5, wie auf dem Forge-Server | http://127.0.0.1:8085, https://crm.ehrich-dc.test (Herd-Proxy) |
| mysql | MySQL 8.4 | 127.0.0.1:3308, DB `edc`, User `crm` / Passwort `crm` |
| Mails | Mailpit auf dem Host (Herd) | http://localhost:8025 |

Die Variablen in `docker-compose.yml` haben Vorrang vor der `.env`. `APP_ENV` ist `local`, deshalb verschickt `SMS::sendDateReminders()` keine SMS.

## Einrichten

```bash
docker compose up -d --build

# Dump importieren. Der Dump bleibt außerhalb des Repos, die Daten liegen nur im Docker-Volume.
gzip -dc ~/crm-fixed.sql.gz | docker compose exec -T mysql mysql -uroot -proot edc

# Neue Migrationen ausführen (activity_log v5)
docker compose exec app php artisan migrate

# Herd-Proxy für https://crm.ehrich-dc.test anlegen (fragt einmal nach dem Passwort)
herd proxy crm.ehrich-dc http://127.0.0.1:8085 --secure
```

Docker Desktop braucht unter macOS Zugriff auf `~/Documents`: Systemeinstellungen → Datenschutz & Sicherheit → Festplattenvollzugriff → Docker. Fehlt der Zugriff, endet jeder Aufruf im Container mit „Operation not permitted“.

## Nützliche Befehle

```bash
docker compose exec app php artisan tinker
docker compose exec app tail -f storage/logs/laravel-$(date +%F).log
docker compose down        # stoppen, die Daten bleiben erhalten
docker compose down -v     # stoppen und die DB löschen
```
