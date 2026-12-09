<?php

namespace App\Utils;

/**
 * Umstellung vom alten Vue-CRM (/app) auf das neue Frontend (oberste Ebene, Build in public/neu).
 * Aktiv, wenn NEW_FRONTEND=true (config app.new_frontend). Ohne Schalter bleibt alles wie bisher.
 */
class NewFrontend
{
    /** Alte Vue-Pfade (ohne /app/) → neue Pfade. Ganze Segmente, spezifische zuerst. */
    private const MAP = [
        '#^kontakt/(\d+)(?=/|$)#' => '/kontakte/$1',
        '#^kontakte(?=/|$)#' => '/kontakte',
        '#^(meine-termine|termine)(?=/|$)#' => '/termine',
        '#^dentist/(\d+)(?=/|$)#' => '/zahnaerzte/$1',
        '#^(dentists|zahnaerzte)(?=/|$)#' => '/zahnaerzte',
        '#^zahnartze-termine(?=/|$)#' => '/zahnarzt-termine',
        '#^(labore|labor-bilder)/(\d+)(?=/|$)#' => '/labore/$2',
        '#^labore(?=/|$)#' => '/labore',
        '#^dentiststats(?=/|$)#' => '/zahnarzt-statistik',
        '#^stats(?=/|$)#' => '/statistik',
        '#^lab-users(?=/|$)#' => '/laborbenutzer',
        '#^(labsettings|lab-settings)(?=/|$)#' => '/termin-einstellungen',
        '#^settings/users/(\d+)(?=/|$)#' => '/nutzer/$1',
        '#^(settings/users|neuer-nutzer)(?=/|$)#' => '/nutzer',
        '#^settings/mails(?=/|$)#' => '/email-vorlagen',
        '#^settings(?=/|$)#' => '/einstellungen',
        '#^logs(?=/|$)#' => '/protokoll',
        '#^countries(?=/|$)#' => '/postleitzahlen',
        '#^todo(?=/|$)#' => '/todo-vorlagen',
        '#^links(?=/|$)#' => '/links',
        '#^tools(?=/|$)#' => '/tools',
        '#^guides(?=/|$)#' => '/guide',
        '#^downloads(?=/|$)#' => '/downloads-material',
        '#^partner(?=/|$)#' => '/partner',
    ];

    public static function enabled(): bool
    {
        return (bool) config('app.new_frontend');
    }

    /** Neuer Pfad für einen alten /app-Pfad; Unbekanntes landet auf der Startseite der Rolle. */
    public static function path(?string $old): string
    {
        $old = trim((string) $old, '/');
        foreach (self::MAP as $pattern => $target) {
            if (preg_match($pattern, $old, $m)) {
                return preg_replace_callback('/\$(\d)/', fn ($x) => $m[$x[1]] ?? '', $target);
            }
        }

        return '/';
    }

    /** Erste Pfad-Segmente, die das neue Frontend selbst rendert (Routen aus frontend/src/App.tsx). */
    public const SPA_PATHS = 'kontakte|zahnaerzte|termine|zahnarzt-termine|uebersicht|statistik|zahnarzt-statistik'
        .'|guide|downloads-material|partner|links|todo-vorlagen|postleitzahlen|tools|labore|profil'
        .'|termin-einstellungen|laborbenutzer|nutzer|email-vorlagen|einstellungen|protokoll|karte|start'
        .'|passwort-vergessen|passwort-neu';

    /** Die gebaute Single-Page-App (frontend/ → public/neu). */
    public static function index()
    {
        $index = public_path('neu/index.html');
        abort_unless(is_file($index), 404);

        return response()->file($index, ['Cache-Control' => 'no-cache']);
    }

    /** Relativer Location-Header, damit die Weiterleitung hinter Proxys auf demselben Host bleibt. */
    public static function redirect(string $path)
    {
        return response('', 302, ['Location' => $path]);
    }
}
