<?php

namespace App\Domains\Auth;

use App\Models\User;
use App\Payloads\Auth\UpdateUserRolePayload;

class UserDomain
{
    protected static string $model = User::class;


    public static function update(UpdateUserRolePayload $payload): mixed
    {
        $role = (string) $payload->role;
        $user = user() || JWTAuth::user();

        if ($payload->user->is($user) && $role !== User::ROLE_ADMIN) {
            return ['message' => 'Você não pode remover sua própria permissão de administrador.'];
        }

        if (
            $user->role === User::ROLE_ADMIN
            && $role !== User::ROLE_ADMIN
            && UserDomain::withRelations([])->where('role', User::ROLE_ADMIN)->count() <= 1
        ) {
            return ['message' => 'O sistema precisa manter pelo menos um administrador.'];
        }

        $user::update(['role' => $role]);

        return [
            'id' => $user->id,
            'name' => $user->name,
            'email' => $user->email,
            'role' => $role,
            'created_at' => $user->created_at,
        ];
    }
}
