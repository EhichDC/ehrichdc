<?php

namespace App;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\SoftDeletes;

class DentistContactMeta extends BaseModel
{
    use SoftDeletes;


    public function dentist()
    {
        return $this->belongsTo(DentistContact::class);
    }
}
