<?php

namespace App;

use Carbon\Carbon;
use Spatie\Activitylog\Traits\CausesActivity;
use App\Traits\HasRoles;
use Illuminate\Support\Facades\Mail;
use Illuminate\Foundation\Auth\User as Authenticatable;

class User extends Authenticatable
{
    use HasRoles, CausesActivity;

    protected $fillable = [
        'name', 'email', 'password', 'accepted_dsgvo_at', 'accepted_dsgvo_text',
    ];

    protected $hidden = [
        'remember_token',
    ];

    public function metas()
    {
        return $this->hasOne(UserMeta::class);
    }

    public function labs()
    {
        return $this->belongsToMany(Lab::class)->with('settings')->with('timeframes');
    }

    public function usedpatients()
    {
        return $this->belongsToMany(PatientsUsed::class);
    }

    public function lab()
    {
        return $this->hasMany(Lab::class)->with('settings')->with('timeframes');
    }

    public function labsettings()
    {
        return $this->hasMany(LabSetting::class);
    }

    /**
     * Reset-Mail wie unter 5.2 (View auth.emails.password) statt der Laravel-Notification.
     */
    public function sendPasswordResetNotification($token)
    {
        Mail::send('auth.emails.password', ['token' => $token, 'user' => $this], function ($message) {
            $message->to($this->getEmailForPasswordReset())->subject('Your Password Reset Link');
        });
    }

    public function acceptDsgvo()
    {
        $this->accepted_dsgvo_at = Carbon::now();
        $this->accepted_dsgvo_text = config('padento.dsgvo.accepted_text');

        $this->save();
    }
}
