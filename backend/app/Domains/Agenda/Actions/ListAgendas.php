<?php

namespace App\Domains\Agenda\Actions;

use App\Domains\Agenda\AgendaDomain;
use Illuminate\Database\Eloquent\Collection;

class ListAgendas
{
    public function execute(mixed $perfilId = null, bool $filtrarPorPerfil = false): Collection
    {
        return AgendaDomain::withRelations([])
            ->when($filtrarPorPerfil, fn ($query) => $query->where('perfil_id', $perfilId))
            ->get();
    }
}
