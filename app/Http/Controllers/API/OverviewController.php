<?php

namespace App\Http\Controllers\API;

use App\Activity;
use App\Http\Controllers\Controller;
use App\Lab;
use App\Patient;
use Carbon\Carbon;
use DB;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Http\Request;

/**
 * Übersicht im neuen Frontend (GET /api/overview): was stockt, wo sich Kontakte stauen, wie die letzten 30 Tage liefen.
 *
 * Sichtbarkeit wie in ContactController@allcontacts: Admin sieht alles, der Telefonservice (Rolle „user“) die
 * Verwaltungsschleife, Labore ihre eigenen Kontakte. Rückrufe und Termine holt die Seite weiter aus /api/mydates.
 */
class OverviewController extends Controller
{
    /** Ab so vielen Tagen in derselben Phase gilt ein Kontakt als „liegt lange“. */
    const STALE_DAYS = 14;

    /** Einträge je Liste; die Gesamtzahl kommt als `total` mit. */
    const LIST_SIZE = 5;

    public function __construct()
    {
        $this->middleware('auth');
    }

    public function index(Request $request)
    {
        $user  = $request->user();
        $admin = $user->hasRole('admin');
        $staff = $admin || $user->hasRole('user');
        $lab   = $staff ? null : ($user->lab->first() ?: $user->labs()->first());

        if (!$staff && !$lab) {
            return response()->json(['status' => '403', 'message' => 'you are not allowed to do that'], 403);
        }

        $morph = (new Patient)->getMorphClass();
        $scope = function () use ($user, $admin, $staff, $lab): Builder {
            $q = Patient::query()->where('patients.archived', 0);
            if ($staff) {
                return $admin ? $q : $q->where('patients.queued', 1);
            }
            $q->where('patients.lab_id', $lab->id);
            if ($user->hasRole('lab')) {
                // wie allcontacts: Labore sehen Unbestätigte erst nach 24 Stunden und nichts aus der Schleife
                $q->where('patients.queued', 0)->where(function ($w) {
                    $w->where('patients.confirmed', 1)->orWhere('patients.created_at', '<', Carbon::now()->subHours(24));
                });
            }

            return $q;
        };

        // Das Protokoll wird je Frage einmal gruppiert gelesen und dann verknüpft. Eine Unterabfrage je Kontakt
        // war auf Live-Datenmengen (MyISAM, ohne passenden Index) nicht tragbar.
        // Seit wann in der aktuellen Phase: letzter Phasenwechsel, sonst Eingang
        $phaseSwitch = Activity::query()->toBase()
            ->selectRaw('subject_id, MAX(created_at) AS at')
            ->where('subject_type', $morph)->where('description', 'phase_switched')
            ->groupBy('subject_id');
        // Letzte Aktivität eines Menschen (automatische Mails zählen nicht), sonst Eingang
        $lastAction = Activity::query()->toBase()
            ->selectRaw('subject_id, MAX(created_at) AS at')
            ->where('subject_type', $morph)->whereNotNull('causer_id')
            ->groupBy('subject_id');

        $staleBefore = Carbon::now()->subDays(self::STALE_DAYS)->toDateTimeString();
        $rows        = $scope()
            ->whereBetween('patients.phase', [1, 5])
            ->leftJoinSub($phaseSwitch, 'ps', 'ps.subject_id', '=', 'patients.id')
            ->selectRaw('patients.phase, COUNT(*) AS total, SUM(CASE WHEN patients.phase < 5 AND COALESCE(ps.at, patients.created_at) < ? THEN 1 ELSE 0 END) AS stale', [$staleBefore])
            ->groupBy('patients.phase')
            ->get()
            ->keyBy('phase');
        $pipeline = [];
        foreach (range(1, 5) as $phase) {
            $pipeline[] = [
                'phase' => $phase,
                'count' => (int) data_get($rows, "{$phase}.total", 0),
                'stale' => (int) data_get($rows, "{$phase}.stale", 0),
            ];
        }

        $stalled = self::applyNextStepNone($scope(), $staff);

        $waiting = $scope()->where('patients.phase', 1);
        $result  = [
            'stale_days' => self::STALE_DAYS,
            'pipeline'   => $pipeline,
            'stalled'    => [
                'total' => (clone $stalled)->count(),
                'items' => $this->items(
                    $stalled->leftJoinSub($lastAction, 'la', 'la.subject_id', '=', 'patients.id')
                        ->selectRaw('patients.*, COALESCE(la.at, patients.created_at) AS since')
                        ->orderBy('since')->take(self::LIST_SIZE)->get(),
                    true
                ),
            ],
            'waiting'    => [
                'total' => (clone $waiting)->count(),
                'items' => $this->items($waiting->select('patients.*', 'patients.created_at as since')->orderBy('patients.created_at')->take(self::LIST_SIZE)->get()),
            ],
            'new_since_yesterday' => $scope()->where('patients.created_at', '>=', Carbon::yesterday())->count(),
            'new_7_days'          => $scope()->where('patients.created_at', '>=', Carbon::today()->subDays(6))->count(),
            'trend'               => $this->trend($user, $admin, $staff, $lab, $morph),
        ];

        if ($staff) {
            $unconfirmed           = $scope()->where('patients.confirmed', 0);
            $result['unconfirmed'] = [
                'total' => (clone $unconfirmed)->count(),
                'items' => $this->items($unconfirmed->select('patients.*', 'patients.created_at as since')->orderBy('patients.created_at', 'desc')->take(self::LIST_SIZE)->get()),
            ];
        }

        if ($admin) {
            $result['attention'] = [
                'queued'        => Patient::where('archived', 0)->where('queued', 1)->count(),
                'no_lab'        => Patient::where('archived', 0)->whereNull('lab_id')->count(),
                'new_documents' => Activity::where('subject_type', $morph)->where('description', 'attachment_uploaded')
                    ->where('created_at', '>=', Carbon::today()->subDays(6))->distinct()->count('subject_id'),
            ];
            $result['activity'] = $this->activity($morph);
        }

        return $result;
    }

    /**
     * In Bearbeitung (Phase 2–4), aber nichts geplant. Telefonservice/Admin: Kontakte der Schleife ohne Rückruf
     * (ein vergangener Rückruf steht als „überfällig“ schon oben). Labore: ohne kommenden Termin.
     * Dieselbe Regel nutzt der Listenfilter „Ohne nächsten Schritt“ (ContactController@allcontacts).
     */
    public static function applyNextStepNone(Builder $q, bool $staff): Builder
    {
        $q->whereBetween('patients.phase', [2, 4]);
        if ($staff) {
            return $q->where('patients.queued', 1)->whereDoesntHave('employeeDates');
        }

        return $q->whereDoesntHave('dates', function ($d) {
            $d->where('date', '>', Carbon::now());
        });
    }

    /** Listeneinträge ohne Gesamtdatensatz: nur was die Übersicht zeigt. */
    private function items($patients, bool $withNote = false): array
    {
        $patients->load('patientmeta');
        $notes = [];
        if ($withNote && $patients->count()) {
            // letzte Notiz je Kontakt, gekürzt
            $notes = DB::table('patient_notes')
                ->whereIn('patient_id', $patients->pluck('id'))
                ->whereNull('deleted_at')
                ->orderBy('created_at', 'desc')
                ->get(['patient_id', 'msg'])
                ->unique('patient_id')
                ->mapWithKeys(function ($n) {
                    $text = trim(preg_replace('/\s+/', ' ', strip_tags($n->msg)));

                    return [$n->patient_id => mb_strlen($text) > 70 ? mb_substr($text, 0, 69) . '…' : $text];
                })
                ->all();
        }

        return $patients->map(function (Patient $p) use ($notes) {
            $m = $p->patientmeta;

            return [
                'id'        => $p->id,
                'name'      => trim((string) data_get($m, 'name')) ?: null,
                'tel'       => data_get($m, 'tel') ?: data_get($m, 'mobile') ?: null,
                'city'      => data_get($m, 'city') ?: null,
                'phase'     => (int) $p->phase,
                'confirmed' => (bool) $p->confirmed,
                'since'     => (string) $p->since,
                'note'      => $notes[$p->id] ?? null,
            ];
        })->values()->all();
    }

    /**
     * Letzte 30 Tage gegen die 30 davor. Kontakte zählen nach Eingang (ohne Archiv-Filter, sonst fielen
     * „Kein Interesse“ heraus); „Termin oder weiter“ ist der Anteil dieser Kontakte, die heute in Phase 3–5 stehen;
     * Aufträge sind Wechsel auf Phase 5 im Zeitraum.
     */
    private function trend($user, bool $admin, bool $staff, ?Lab $lab, string $morph): array
    {
        $base = function () use ($user, $admin, $staff, $lab): Builder {
            $q = Patient::query();
            if ($staff) {
                return $admin ? $q : $q->where('patients.queued', 1);
            }

            return $q->where('patients.lab_id', $lab->id);
        };

        $now    = Carbon::now();
        $ranges = [
            'current'  => [$now->copy()->subDays(30), $now],
            'previous' => [$now->copy()->subDays(60), $now->copy()->subDays(30)],
        ];

        $out = [];
        foreach ($ranges as $key => [$from, $to]) {
            $created = $base()->whereBetween('patients.created_at', [$from, $to]);
            $total   = (clone $created)->count();
            $out[$key] = [
                'new'    => $total,
                'booked' => $total ? (clone $created)->whereBetween('patients.phase', [3, 5])->count() / $total : 0,
                'orders' => Activity::where('subject_type', $morph)
                    ->where('description', 'phase_switched')
                    ->whereRaw("JSON_UNQUOTE(JSON_EXTRACT(properties, '$.phase')) = '5'")
                    ->whereBetween('created_at', [$from, $to])
                    ->whereIn('subject_id', $base()->select('patients.id'))
                    ->distinct()
                    ->count('subject_id'),
            ];
        }

        return $out;
    }

    /** Letzte Ereignisse an Kontakten und Laboren, mit Namen (nur Admin, wie /api/logs). */
    private function activity(string $patientMorph): array
    {
        $labMorph = (new Lab)->getMorphClass();

        return Activity::with(['causer', 'subject'])
            ->whereIn('subject_type', [$patientMorph, $labMorph])
            ->latest('id')
            ->take(6)
            ->get()
            ->map(function (Activity $a) use ($patientMorph) {
                $patient = $a->subject_type === $patientMorph;
                $subject = $a->subject;
                $name    = $patient ? data_get($subject, 'patientmeta.name') : data_get($subject, 'name');

                return [
                    'id'         => $a->id,
                    'action'     => $a->description,
                    'phase'      => $a->getExtraProperty('phase'),
                    'causer'     => $a->causer_name,
                    'type'       => $patient ? 'Patient' : 'Lab',
                    'subject_id' => $a->subject_id,
                    'subject'    => trim((string) $name) ?: null,
                    'at'         => $a->created_at ? $a->created_at->format('Y-m-d H:i:s') : null,
                ];
            })
            ->all();
    }
}
