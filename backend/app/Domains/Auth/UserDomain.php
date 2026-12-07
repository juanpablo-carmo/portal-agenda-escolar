<?php

namespace App\Domains\Auth;

use App\Models\User;
use CasaPublicadoraBrasileira\PortalUtils\Domains\Domain;

class UserDomain extends Domain
{
    protected static string $model = User::class;
}
