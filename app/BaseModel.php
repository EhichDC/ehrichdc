<?php

namespace App;

use DateTimeInterface;
use Illuminate\Database\Eloquent\Model;

/**
 * Gemeinsame Basis der App-Models.
 * Laravel ab 7 serialisiert Datumsfelder als ISO-8601; das Vue-Frontend erwartet das 5.2-Format.
 */
abstract class BaseModel extends Model
{
    protected function serializeDate(DateTimeInterface $date)
    {
        return $date->format('Y-m-d H:i:s');
    }
}
