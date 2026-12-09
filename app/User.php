<?php

namespace App;

use Carbon\Carbon;
use App\Traits\HasRoles;
use Illuminate\Support\Facades\Mail;
use Illuminate\Foundation\Auth\User as Authenticatable;

class User extends Authenticatable
{
    use HasRoles;

    protected $fillable = [
        'name', 'email', 'password', 'accepted_dsgvo_at', 'accepted_dsgvo_text',
    ];

    protected $hidden = [
        'password', 'remember_token',
    ];

    /**
     * Datumsformat in JSON wie unter 5.2 (siehe BaseModel).
     */
    protected function serializeDate(\DateTimeInterface $date)
    {
        return $date->format('Y-m-d H:i:s');
    }

    /**
     * Activities mit diesem User als Causer (vorher aus Spatie CausesActivity v1).
     */
    public function activity()
    {
        return $this->morphMany(Activity::class, 'causer');
    }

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
