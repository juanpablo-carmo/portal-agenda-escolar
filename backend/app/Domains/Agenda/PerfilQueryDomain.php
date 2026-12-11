<?php

namespace App\Domains\Agenda;

use App\Domains\Agenda\Models\Perfil;
use CasaPublicadoraBrasileira\PortalUtils\Domains\QueryDomain;
use Illuminate\Database\Eloquent\Collection;

class PerfilQueryDomain extends QueryDomain
{
    protected static string $model = Perfil::class;

    public static function listar(): Collection
    {
        return static::withRelations([])->orderBy('nome')->get();
    }
}
