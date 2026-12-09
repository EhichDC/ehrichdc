<?php

namespace App\Http\Controllers\Auth;

use App\Http\Controllers\Controller;
use App\Utils\NewFrontend;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Auth;
use Illuminate\Support\Facades\RateLimiter;
use Illuminate\Support\Str;

/**
 * Login/Logout, nachgebaut nach AuthenticatesUsers + ThrottlesLogins aus Laravel 5.2.
 * Registrierung läuft über RegisterController.
 */
class AuthController extends Controller
{
    protected $redirectTo = '/app/dashboard';

    /** 5.2-Default: 5 Versuche, dann 60 Sekunden Sperre. */
    protected $maxLoginAttempts = 5;

    protected $lockoutTime = 60;

    public function __construct()
    {
        $this->middleware('guest', ['except' => ['logout']]);
    }

    public function showLoginForm()
    {
        if (NewFrontend::enabled()) {
            return NewFrontend::redirect('/neu/');
        }
        return view('auth.login');
    }

    public function login(Request $request)
    {
        $this->validate($request, [
            'email' => 'required',
            'password' => 'required',
        ]);

        $throttleKey = Str::lower($request->input('email')).'|'.$request->ip();

        if (RateLimiter::tooManyAttempts($throttleKey, $this->maxLoginAttempts)) {
            $seconds = RateLimiter::availableIn($throttleKey);

            return redirect()->back()
                ->withInput($request->only('email', 'remember'))
                ->withErrors(['email' => trans('auth.throttle', ['seconds' => $seconds])]);
        }

        if (Auth::attempt($request->only('email', 'password'), $request->has('remember'))) {
            RateLimiter::clear($throttleKey);

            return $this->authenticated($request, Auth::user());
        }

        RateLimiter::hit($throttleKey, $this->lockoutTime);

        return redirect()->back()
            ->withInput($request->only('email', 'remember'))
            ->withErrors(['email' => trans('auth.failed')]);
    }

    protected function authenticated(Request $request, $user)
    {
        if ($user->hasRole('admin')) {
            session()->put('is_admin', $user->id);
        }

        return redirect()->intended(NewFrontend::enabled() ? '/neu/' : $this->redirectTo);
    }

    public function logout()
    {
        Auth::logout();

        session()->flush();

        return redirect('/login');
    }
}
