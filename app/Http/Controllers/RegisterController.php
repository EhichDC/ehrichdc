<?php

namespace App\Http\Controllers;

use Auth;
use Uuid;
use App\Lab;
use App\LabMeta;
use App\User;
use App\Role;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Validator;

class RegisterController extends Controller
{
    /**
     * Show the registration form
     *
     * @return \Illuminate\Http\Response
     */
    public function show()
    {
        return view('pages.register');
    }

    /**
     * Handle the registration request
     *
     * @param  \Illuminate\Http\Request $request
     * @return \Illuminate\Http\Response
     */
    public function register(Request $request)
    {
        
        $lab = $request->all()['lab'];

        $request->merge(['slug' => \Illuminate\Support\Str::slug($lab['lab']['name'])]);

        $this->validate($request, [
            'slug' => 'unique:labs',
            'lab.user.email' => 'required|email|unique:users,email',
        ]);

        $user = User::create([
            'name'       => $lab['lab']['labmeta']['contact_person'],
            'email'      => $lab['user']['email'],
            'password'   => bcrypt($lab['user']['password']),
            'allowlogin' => 'allow',
        ]);

        $user->roles()->attach('3');

        if($request->dsgvo) {
            $user->acceptDsgvo();
        }

        $geo = ['longitude' => 0, 'latitude' => 0];

        if (array_key_exists('zip', $lab['lab']['labmeta']) && array_key_exists('country_code', $lab['lab']['labmeta'])) {
            $geo = getLocation($lab['lab']['labmeta']['zip'], $lab['lab']['labmeta']['country_code']);
        }

        $city = '';
        if (array_key_exists('city', $lab['lab']['labmeta'])) {
            $city = $lab['lab']['labmeta']['city'];
        }

        $zip = '';
        if (array_key_exists('zip', $lab['lab']['labmeta'])) {
            $zip = $lab['lab']['labmeta']['zip'];
        }

        $street = '';
        if (array_key_exists('street', $lab['lab']['labmeta'])) {
            $street = $lab['lab']['labmeta']['street'];
        }

        $country_code = '';
        if (array_key_exists('country_code', $lab['lab']['labmeta'])) {
            $country_code = $lab['lab']['labmeta']['country_code'];
        }

        $google_city = '';
        if (array_key_exists('city', $lab['lab']['labmeta'])) {
            $google_city = $lab['lab']['labmeta']['city'];
        }
        $newLab = Lab::create([
            'user_id'     => $user->id,
            'name'        => $lab['lab']['name'],
            'status'      => 'aktiv',
            'google_city' => $google_city,
            'slug'        => \Illuminate\Support\Str::slug($lab['lab']['name'], '-'),
            'directtoken' => (string) \Illuminate\Support\Str::uuid(),
            'membership'  => 6, 
            'lat'         => $geo['latitude'],
            'lon'         => $geo['longitude'],
        ]);

        $labMeta = LabMeta::create([
            'contact_person' => $lab['lab']['labmeta']['contact_person'],
            'contact_mail'   => $lab['user']['email'],
            'street'         => $street,
            'city'           => $city,
            'zip'            => $zip,
            'country_code'   => $country_code,
        ]);

        $dentistCrmUserRole = Role::where('name', 'dentist-crm-user')->first();

        $labUser = $newLab->user;

        if ($labUser->hasRole('dentist-crm-user')) {
            $labUser->roles()->detach($dentistCrmUserRole);
            $newLab->users->each(function ($user) use ($dentistCrmUserRole) {
                $user->roles()->detach($dentistCrmUserRole);
            });
        } else {
            $labUser->roles()->attach($dentistCrmUserRole);
            $newLab->users->each(function ($user) use ($dentistCrmUserRole) {
                $user->roles()->attach($dentistCrmUserRole);
            });
        }

        
        $newLab->labmeta()->save($labMeta);

        if (Auth::guest()) {
            Auth::loginUsingId($user->id);
        }

        return redirect('app/labore/' . $newLab->id);

        
    }
} 