<?php

use Illuminate\Support\Facades\Schedule;

// Übernommen aus dem alten App\Console\Kernel. backup:clean/backup:run entfallen (Backups über Forge).

Schedule::command('cronmail:lastday')->daily()->at('06:00');
Schedule::command('crondates:nextday')->daily()->at('06:00');
Schedule::command('mail:dentist-dates')->daily()->at('07:00');

Schedule::command('dsgvo:auto-delete-reminder')->daily()->at('07:30');
Schedule::command('dsgvo:auto-delete')->daily()->at('08:00');
// Schedule::command('delete:archived-contacts')->daily()->at('08:15');

Schedule::command('sms:date-reminders')->daily()->at('13:00');
