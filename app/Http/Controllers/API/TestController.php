<?php

namespace App\Http\Controllers\API;

use Auth;
use Mail;
use App\Http\Requests;
use Illuminate\Http\Request;
use App\Http\Controllers\Controller;

class TestController extends Controller
{
    public function __construct()
    {
        $this->middleware('auth');
    }

    /**
     * Testmail einer E-Mail-Vorlage mit dem übergebenen (noch ungespeicherten) Text.
     * Nur für Admins und nur an die eigene Adresse: vorher war die Route ohne Login offen
     * und schickte beliebigen Text an beliebige Empfänger.
     */
    public function sendTestmail(Request $request, $id)
    {
        if (!Auth::user()->hasRole('admin')) {
            return response()->json(['status' => '403', 'message' => 'you are not allowed to do that']);
        }

        $mail = $request->mail;
        $to = Auth::user()->email;
        $subject = '[Test] ' . ($mail['subject'] ?? 'E-Mail-Vorlage');
        $send = function ($view, $data) use ($to, $subject) {
            Mail::send($view, $data, function ($message) use ($to, $subject) {
                $message->getHeaders()->addTextHeader('X-MC-Tags', 'Padento v2.0, Testmail');
                $message->to($to)->subject($subject);
                $message->from('info@padento.de', 'PadentoTest');
            });
        };

        $body = $mail['body'] ?? '';
        $footer = $mail['footer'] ?? '';
        if ($id == 3) {
            $send('emails.kontakt1', ['token' => '1234', 'name' => 'Test', 'body' => $body, 'footer' => $footer]);
        } else if ($id == 4) {
            $send('emails.kontakt2', ['laborname' => 'Test-Labor', 'id' => '23', 'labor' => 'testlabor', 'kontaktperson' => 'Die Kontaktperson', 'name' => 'Test', 'body' => $body, 'footer' => $footer]);
        } else {
            $send('emails.testmail', ['name' => 'Test', 'body' => $body, 'footer' => $footer]);
        }

        return response()->json(['status' => 'sent', 'to' => $to]);
    }
}
