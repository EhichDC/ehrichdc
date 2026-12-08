<?php

namespace App\Http\Controllers\API;

use Auth;
use App\User;
use App\Http\Requests;
use Illuminate\Http\Request;
use App\Http\Controllers\Controller;

class UserController extends Controller
{
    public function __construct()
    {
        $this->middleware('auth');
    }

    public function index()
    {
        if (Auth::user()->hasRole('admin')) {
            // Nur Name und ID der Labore: die Relationen laden sonst Einstellungen und Zeitfenster mit.
            return User::with([
                'roles',
                'labs' => fn ($q) => $q->without(['settings', 'timeframes'])->select('labs.id', 'labs.name'),
                'lab'  => fn ($q) => $q->without(['settings', 'timeframes'])->select('id', 'user_id', 'name'),
            ])->get();
        }

        return response()->json(['status' => '403', 'message' => 'you are not allowed to do that']);
    }

    /**
     * Neuer Zugang mit genau einer Rolle (nur Admin). Labore samt Inhaber entstehen weiter über
     * die Labor-Registrierung, weitere Laborzugänge über die Laborbenutzer.
     */
    public function store(Request $request)
    {
        if (!Auth::user()->hasRole('admin')) {
            return response()->json(['status' => '403', 'message' => 'you are not allowed to do that']);
        }

        $this->validate($request, [
            'name'     => 'required|max:255',
            'email'    => 'required|email|max:255|unique:users,email',
            'password' => 'required|min:8',
            'role'     => 'required|exists:roles,id',
        ]);

        $user = User::create([
            'name'     => $request->name,
            'email'    => $request->email,
            'password' => bcrypt($request->password),
        ]);
        $user->roles()->attach($request->role);

        return $user->load('roles');
    }

    public function view($id)
    {
        if (Auth::user()->hasRole('admin') || Auth::user()->id == $id) {
            return User::with('labs')->with('roles')->with('metas')->where('id', '=', $id)->first();
        }

        return response()->json(['status' => '403', 'message' => 'you are not allowed to do that']);
    }

    public function update(Request $request, $id)
    {
        if (Auth::user()->hasRole('admin') || Auth::user()->id == $id) {
            $user = User::find($id);

            $user->name = $request->name;
            if ($user->email != $request->email) {
                $user->email = $request->email;
            };

            if ($request->pw_two != '') {
                if ($request->pw_one == $request->pw_two) {
                    $user->password = \Hash::make($request->password);
                }
            }

            $user->save();

            return "updated user";
        }

        return response()->json(['status' => '403', 'message' => 'you are not allowed to do that']);
    }

    public function updateUserPassword(Request $request, $id)
    {
        if (Auth::user()->hasRole('admin') || Auth::user()->id == $id) {
            $user = User::find($id);

            $this->validate($request, [
                'metas.firstname' => 'max:64',
                'metas.lastname'  => 'max:128',
            ]);

            $user->name = $request->name;
            if ($user->email != $request->email) {
                $user->email = $request->email;
            };

            $user->password = bcrypt($request->password);

            $user->save();

            $oldmetas = $user->metas;

            if ($request['metas'] != '') {
                $oldmetas->firstname = $request['metas']['firstname'];
                $oldmetas->lastname  = $request['metas']['lastname'];
                $oldmetas->save();
            }

            return "updated user";
        }

        return response()->json(['status' => '403', 'message' => 'you are not allowed to do that']);
    }

    public function delete(Request $request, $id)
    {
        if (Auth::user()->hasRole('admin') || Auth::user()->id == $id) {
            $user = User::find($id);
            $user->delete();
        }
    }

    public function whoami()
    {
        if (!Auth::check()) {
            return abort(404);
        }

        $user = User::with(['roles', 'lab', 'labs'])->where('id', '=', Auth::id())->first();
        // Admin ist über /fl als jemand anderes angemeldet: ID für den Rückweg (wie im alten Kopf).
        $user->setAttribute('admin_return', session('is_admin') && !$user->hasRole('admin') ? (int) session('is_admin') : null);

        return $user;
    }
}
