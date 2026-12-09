<?php

use Illuminate\Foundation\Application;
use Illuminate\Foundation\Configuration\Exceptions;
use Illuminate\Foundation\Configuration\Middleware;
use Illuminate\Foundation\Http\Middleware\ConvertEmptyStringsToNull;
use Illuminate\Foundation\Http\Middleware\TrimStrings;
use Illuminate\Session\TokenMismatchException;
use Illuminate\Support\Facades\Mail;
use Illuminate\Support\Facades\Request;
use Illuminate\Support\Facades\Route;
use libphonenumber\NumberParseException;
use Symfony\Component\HttpKernel\Exception\NotFoundHttpException;

return Application::configure(basePath: dirname(__DIR__))
    ->withRouting(
        // Routen nutzen noch 'Controller@method'-Strings, daher der Namespace wie im alten RouteServiceProvider.
        using: function () {
            Route::middleware('web')
                ->namespace('App\Http\Controllers')
                ->group(base_path('routes/web.php'));
        },
        commands: __DIR__.'/../routes/console.php',
    )
    // Listener sind explizit im EventServiceProvider registriert; Discovery würde sie doppelt anmelden.
    ->withEvents(discover: false)
    ->withMiddleware(function (Middleware $middleware): void {
        // Nur hinter einem Reverse-Proxy setzen (z.B. lokal: Valet -> Docker). Auf Forge leer lassen.
        if ($proxies = env('TRUSTED_PROXIES')) {
            $middleware->trustProxies(at: $proxies);
        }

        // Unter 5.2 gab es diese globalen Middlewares nicht. Ohne sie bleiben leere Felder '' statt NULL.
        $middleware->remove([
            ConvertEmptyStringsToNull::class,
            TrimStrings::class,
        ]);

        $middleware->validateCsrfTokens(except: [
            'api/allcontacts',
            'api/contact/used',
            'danke/blog',
        ]);

        $middleware->alias([
            'auth' => \App\Http\Middleware\Authenticate::class,
            'guest' => \App\Http\Middleware\RedirectIfAuthenticated::class,
        ]);
    })
    ->withExceptions(function (Exceptions $exceptions): void {
        $exceptions->dontReport([
            NumberParseException::class,
        ]);

        // Jeder gemeldete Fehler (außer 404) geht per Mail an die Dev-Adresse, wie im alten Handler.
        $exceptions->report(function (Throwable $e) {
            if ($e instanceof NotFoundHttpException) {
                return;
            }

            try {
                $user = auth()->id() ?: 'Guest';
                $url = app()->runningInConsole() ? 'console' : Request::url();
                $env = config('app.env', 'not set');
                $body = "User: $user\n$env\nURL: $url\n".$e;

                Mail::raw($body, function ($message) {
                    $message->from('noreply@padento.de');
                    $message->to(getDevMail());
                    $message->subject('Padento Error – Occured In Application!');
                });
            } catch (Throwable) {
                // Mailversand darf das Logging nicht verhindern.
            }
        });

        // Abgelaufenes CSRF-Token: zurück zum Formular statt 419-Seite.
        $exceptions->render(function (TokenMismatchException $e, $request) {
            return redirect()
                ->back()
                ->withInput($request->except('password', '_token'))
                ->withError('Validation token has expired. Please try again');
        });
    })->create();
