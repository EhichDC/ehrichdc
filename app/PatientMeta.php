<?php

namespace App;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\SoftDeletes;

class PatientMeta extends BaseModel
{
	use SoftDeletes;


	public function patient()
	{
		return $this->belongsTo(Patient::class);
	}
}
