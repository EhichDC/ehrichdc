<?php

namespace App\Traits;

use App\Role;
use Illuminate\Database\Eloquent\Model;

/**
 * Ersatz für Zizaco\Entrust\Traits\EntrustUserTrait, beschränkt auf das, was die App nutzt.
 * Arbeitet auf den bestehenden Entrust-Tabellen roles / role_user.
 */
trait HasRoles
{
    public static function bootHasRoles()
    {
        static::deleting(function ($user) {
            $user->roles()->sync([]);
        });
    }

    public function roles()
    {
        return $this->belongsToMany(Role::class, 'role_user', 'user_id', 'role_id');
    }

    /**
     * @param  string|array  $name
     */
    public function hasRole($name, $requireAll = false)
    {
        if (is_array($name)) {
            foreach ($name as $roleName) {
                $hasRole = $this->hasRole($roleName);

                if ($hasRole && ! $requireAll) {
                    return true;
                }
                if (! $hasRole && $requireAll) {
                    return false;
                }
            }

            return $requireAll;
        }

        // Bewusst ohne geladene Relation: Entrust hat ohne taggable Cache ebenfalls jedes Mal abgefragt,
        // Controller vergeben Rollen per roles()->attach() und prüfen direkt danach.
        return $this->roles()->where('name', $name)->exists();
    }

    public function attachRole($role)
    {
        $this->roles()->attach($role instanceof Model ? $role->getKey() : $role);
        $this->unsetRelation('roles');
    }

    public function detachRole($role)
    {
        $this->roles()->detach($role instanceof Model ? $role->getKey() : $role);
        $this->unsetRelation('roles');
    }
}
