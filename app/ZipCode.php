<?php

namespace App;

use Illuminate\Database\Eloquent\Model;

class ZipCode extends BaseModel
{
    protected $fillable = [
        'zip_code', 'country_id'
    ];

    public function country()
    {
        return $this->belongsTo(Country::class);
    }
}


