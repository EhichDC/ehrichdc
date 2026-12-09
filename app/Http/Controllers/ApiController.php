<?php

namespace App\Http\Controllers;

use Auth;
use Event;
use Illuminate\Http\Request;
use App\User;
use App\Dentist;
use \App\Events\UserStatusChanged;
use Spatie\Activitylog\Models\Activity;

class ApiController extends Controller
{
    public function __construct()
    {
        $this->middleware('auth');
    }

    public function dentists()
    {
        return Dentist::with('dentistmeta')->get();
    }

    public function changeUserStatus($id)
    {
        if (Auth::user()->hasRole('admin')) {
            $user = User::find($id);

            if ($user->status == 'Aktiv') {
                $user->status = 'Deaktiviert';
            } else {
                $user->status = 'Aktiv';
            }

            $user->save();

            $msg = '[UserLogger] => ' . Auth::user()->name . ' schaltete den Nutzer ' . $user->name . ' (ID: ' . $user->id . ') auf ' . $user->status;
            Event::dispatch(new UserStatusChanged($msg));

            return redirect('/app/settings/users');
        }

        return response()->json(['status' => '403', 'message' => 'you are not allowed to do that']);
    }

    /**
     * Aktivitätsprotokoll für Admins, 50 je Seite, filterbar nach Aktion und Bezug.
     * Schlanke Antwort: keine geladenen Kontakte, nur die Angaben, die die Liste zeigt.
     * (Vorher: `with('user')` gab es als Relation nicht, die Route antwortete mit 500.)
     */
    public function showLogs(Request $request)
    {
        if (!Auth::user()->hasRole('admin')) {
            return response()->json(['status' => '403', 'message' => 'you are not allowed to do that']);
        }

        $types = ['Patient' => \App\Patient::class, 'DentistContact' => \App\DentistContact::class, 'Lab' => \App\Lab::class];
        $query = \App\Activity::with('causer')->latest('id');
        if ($request->filled('action')) {
            $query->where('description', $request->input('action'));
        }
        if (isset($types[$request->input('type')])) {
            $query->where('subject_type', $types[$request->input('type')]);
        }

        return $query->paginate(50)->through(function (\App\Activity $a) {
            $date = $a->getExtraProperty('date');
            $lab = $a->getExtraProperty('lab');

            return [
                'id'           => $a->id,
                'action'       => $a->description,
                'causer'       => $a->causer_name,
                'subject_type' => $a->subject_type ? class_basename($a->subject_type) : null,
                'subject_id'   => $a->subject_id,
                'phase'        => $a->getExtraProperty('phase'),
                'mail'         => $a->getExtraProperty('subject'),
                'task'         => $a->getExtraProperty('task'),
                'date'         => is_array($date) ? ($date['date'] ?? null) : $date,
                'lab'          => is_array($lab) ? ($lab['name'] ?? null) : null,
                'created_at'   => $a->created_at ? $a->created_at->format('Y-m-d H:i:s') : null,
            ];
        });
    }

    public function testFunction()
    {
        return Activity::with('user')->where('user_id', '=', '1')->where('text', 'LIKE', '%angemeldet%')->latest()->limit(100)->count(); // TODO: remove this
    }

    public function sortByDate($a, $b)
    {
        return strcmp($a["date"], $b["date"]);
    }

    public function unobtainable($id)
    {
        return ['Yeah'];
    }
}
