<?php

namespace App\Domains\Agenda\Actions;

use App\Domains\Agenda\PerfilQueryDomain;
use Illuminate\Database\Eloquent\Collection;

class ListPerfis
{
    public function execute(): Collection
    {
        return PerfilQueryDomain::withRelations([])->orderBy('nome')->get();
    }
}
