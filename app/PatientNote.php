<?php

namespace App;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\SoftDeletes;

class PatientNote extends BaseModel
{
	use SoftDeletes;


	public function user()
	{
		return $this->belongsTo(User::class);
	}
}
