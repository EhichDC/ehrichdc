<?php

namespace App;

use Illuminate\Database\Eloquent\Model;

class Permission extends BaseModel
{
    protected $table = 'permissions';

    public function roles()
    {
        return $this->belongsToMany(Role::class, 'permission_role', 'permission_id', 'role_id');
    }
}
