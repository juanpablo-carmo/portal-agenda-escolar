<?php

namespace App\Domains\Agenda\Actions;

use App\Domains\Agenda\Models\Perfil;
use Illuminate\Database\Eloquent\Collection;

class ListPerfis
{
    public function execute(): Collection
    {
        return Perfil::query()->orderBy('nome')->get();
    }
}
