<?php

namespace App;

use Illuminate\Database\Eloquent\Model;

class Settings extends BaseModel
{
  protected $fillable = [
      'name', 'value'
  ];
}
