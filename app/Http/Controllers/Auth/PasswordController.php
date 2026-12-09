<?php

namespace App\Http\Controllers\Auth;

use App\Http\Controllers\Controller;
use App\Utils\NewFrontend;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Auth;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Facades\Password;
use Illuminate\Support\Str;

/**
 * Passwort-Reset, nachgebaut nach ResetsPasswords aus Laravel 5.2.
 * Die Mail verschickt User::sendPasswordResetNotification() mit der alten View.
 */
class PasswordController extends Controller
{
    /** In 5.2 war das '/home' (existiert nicht, endete im 404). */
    protected $redirectTo = '/app/dashboard';

    public function __construct()
    {
        $this->middleware('guest');
    }

    public function showResetForm(Request $request, $token = null)
    {
        if (NewFrontend::enabled()) {
            $path = is_null($token) ? '/neu/passwort-vergessen' : '/neu/passwort-neu/'.rawurlencode($token).'?email='.rawurlencode((string) $request->input('email'));

            return NewFrontend::redirect($path);
        }
        if (is_null($token)) {
            return view('auth.passwords.email');
        }

        return view('auth.passwords.reset')->with([
            'token' => $token,
            'email' => $request->input('email'),
        ]);
    }

    public function sendResetLinkEmail(Request $request)
    {
        $this->validate($request, ['email' => 'required|email']);

        $response = Password::sendResetLink($request->only('email'));

        if ($response === Password::RESET_LINK_SENT) {
            return redirect()->back()->with('status', trans($response));
        }

        return redirect()->back()->withErrors(['email' => trans($response)]);
    }

    public function reset(Request $request)
    {
        $this->validate($request, [
            'token' => 'required',
            'email' => 'required|email',
            'password' => 'required|confirmed|min:6',
        ]);

        $response = Password::reset(
            $request->only('email', 'password', 'password_confirmation', 'token'),
            function ($user, $password) {
                $user->forceFill([
                    'password' => Hash::make($password),
                    'remember_token' => Str::random(60),
                ])->save();

                Auth::login($user);
            }
        );

        if ($response === Password::PASSWORD_RESET) {
            return redirect($this->redirectTo)->with('status', trans($response));
        }

        return redirect()->back()
            ->withInput($request->only('email'))
            ->withErrors(['email' => trans($response)]);
    }
}
