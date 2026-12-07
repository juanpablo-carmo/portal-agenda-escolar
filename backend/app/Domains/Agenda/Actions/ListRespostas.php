<?php

namespace App\Domains\Agenda\Actions;

use App\Domains\Agenda\Models\Agenda;
use Illuminate\Database\Eloquent\Collection;

class ListRespostas
{
    public function execute(int $agendaId): Collection
    {
        return Agenda::findOrFail($agendaId)->respostas;
    }
}
