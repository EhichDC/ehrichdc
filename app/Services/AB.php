<?php

namespace App\Services;

/**
 * Ersatz für bart/ab: wählt pro Session eine Testvariante aus config/ab.php, gewichtet.
 * Die Wahl hängt am Session-Seed und bleibt damit für den Besucher stabil.
 */
class AB
{
    public static function getCurrentTest()
    {
        if (! config('ab.enabled', false)) {
            return config('ab.default', 'none');
        }

        $tests = array_filter(config('ab.tests', []), fn ($weight) => $weight > 0);
        if (! $tests) {
            return config('ab.default', 'none');
        }

        if (! session('ab_seed')) {
            session(['ab_seed' => mt_rand()]);
        }

        $pick = (session('ab_seed') % array_sum($tests)) + 1;
        foreach ($tests as $name => $weight) {
            $pick -= $weight;
            if ($pick <= 0) {
                return $name;
            }
        }

        return array_key_last($tests);
    }
}
