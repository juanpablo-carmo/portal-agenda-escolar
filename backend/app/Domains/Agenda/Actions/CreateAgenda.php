<?php

namespace App\Domains\Agenda\Actions;

use App\Domains\Agenda\Models\Agenda;
use App\Domains\Agenda\Payloads\StoreAgendaData;

class CreateAgenda
{
    public function execute(StoreAgendaData $data): Agenda
    {
        return Agenda::create($data->toArray());
    }
}
