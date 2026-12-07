<?php

namespace App\Domains\Agenda\Actions;

use App\Domains\Agenda\Models\Agenda;
use Illuminate\Database\Eloquent\Collection;

class ListAgendas
{
    public function execute(mixed $perfilId = null, bool $filtrarPorPerfil = false): Collection
    {
        return Agenda::query()
            ->when($filtrarPorPerfil, fn ($query) => $query->where('perfil_id', $perfilId))
            ->get();
    }
}
