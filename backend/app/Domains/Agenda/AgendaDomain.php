<?php

namespace App\Domains\Agenda;

use App\Domains\Agenda\Models\Agenda;
use CasaPublicadoraBrasileira\PortalUtils\Domains\Domain;

class AgendaDomain extends Domain
{
    protected static string $model = Agenda::class;
}
