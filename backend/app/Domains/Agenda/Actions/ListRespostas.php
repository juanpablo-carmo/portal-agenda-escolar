<?php

namespace App\Domains\Agenda\Actions;

use App\Domains\Agenda\AgendaDomain;
use Illuminate\Database\Eloquent\Collection;

class ListRespostas
{
    public function execute(int $agendaId): Collection
    {
        return AgendaDomain::withRelations(['respostas'])->findOrFail($agendaId)->respostas;
    }
}
