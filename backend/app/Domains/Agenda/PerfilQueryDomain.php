<?php

namespace App\Domains\Agenda;

use App\Domains\Agenda\Models\Perfil;
use CasaPublicadoraBrasileira\PortalUtils\Domains\QueryDomain;

class PerfilQueryDomain extends QueryDomain
{
    protected static string $model = Perfil::class;
}
