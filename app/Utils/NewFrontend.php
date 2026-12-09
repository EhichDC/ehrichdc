<?php

namespace App\Utils;

/**
 * Umstellung vom alten Vue-CRM (/app) auf das neue Frontend (/neu).
 * Aktiv, wenn NEW_FRONTEND=true (config app.new_frontend). Ohne Schalter bleibt alles wie bisher.
 */
class NewFrontend
{
    /** Alte Vue-Pfade (ohne /app/) → neue Pfade. Ganze Segmente, spezifische zuerst. */
    private const MAP = [
        '#^kontakt/(\d+)(?=/|$)#' => '/neu/kontakte/$1',
        '#^kontakte(?=/|$)#' => '/neu/kontakte',
        '#^(meine-termine|termine)(?=/|$)#' => '/neu/termine',
        '#^dentist/(\d+)(?=/|$)#' => '/neu/zahnaerzte/$1',
        '#^(dentists|zahnaerzte)(?=/|$)#' => '/neu/zahnaerzte',
        '#^zahnartze-termine(?=/|$)#' => '/neu/zahnarzt-termine',
        '#^(labore|labor-bilder)/(\d+)(?=/|$)#' => '/neu/labore/$2',
        '#^labore(?=/|$)#' => '/neu/labore',
        '#^dentiststats(?=/|$)#' => '/neu/zahnarzt-statistik',
        '#^stats(?=/|$)#' => '/neu/statistik',
        '#^lab-users(?=/|$)#' => '/neu/laborbenutzer',
        '#^(labsettings|lab-settings)(?=/|$)#' => '/neu/termin-einstellungen',
        '#^settings/users/(\d+)(?=/|$)#' => '/neu/nutzer/$1',
        '#^(settings/users|neuer-nutzer)(?=/|$)#' => '/neu/nutzer',
        '#^settings/mails(?=/|$)#' => '/neu/email-vorlagen',
        '#^settings(?=/|$)#' => '/neu/einstellungen',
        '#^logs(?=/|$)#' => '/neu/protokoll',
        '#^countries(?=/|$)#' => '/neu/postleitzahlen',
        '#^todo(?=/|$)#' => '/neu/todo-vorlagen',
        '#^links(?=/|$)#' => '/neu/links',
        '#^tools(?=/|$)#' => '/neu/tools',
        '#^guides(?=/|$)#' => '/neu/guide',
        '#^downloads(?=/|$)#' => '/neu/downloads-material',
        '#^partner(?=/|$)#' => '/neu/partner',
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

        return '/neu/';
    }

    /** Relativer Location-Header, damit die Weiterleitung hinter Proxys auf demselben Host bleibt. */
    public static function redirect(string $path)
    {
        return response('', 302, ['Location' => $path]);
    }
}
