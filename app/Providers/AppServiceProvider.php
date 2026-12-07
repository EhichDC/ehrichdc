<?php

namespace App\Providers;

use Carbon\Carbon;
use Illuminate\Support\Facades\Blade;
use Illuminate\Support\ServiceProvider;

class AppServiceProvider extends ServiceProvider
{
    /**
     * Bootstrap any application services.
     *
     * @return void
     */
    public function boot()
    {
        setlocale(LC_TIME, 'German');
        Carbon::setLocale('de');

        // Carbon 1 (5.2) kam in JSON als DateTime-Objekt an, Carbon 3 als ISO-String.
        // Das Frontend liest bei rohen Carbon-Werten teils .date, daher altes Format.
        Carbon::serializeUsing(function ($date) {
            return [
                'date' => $date->format('Y-m-d H:i:s.u'),
                'timezone_type' => 3,
                'timezone' => $date->getTimezone()->getName(),
            ];
        });

        // Ersatz für Entrusts @role(...) / @endrole
        Blade::if('role', function ($role) {
            return auth()->check() && auth()->user()->hasRole($role);
        });
    }

    /**
     * Register any application services.
     *
     * @return void
     */
    public function register()
    {
        //
    }
}
