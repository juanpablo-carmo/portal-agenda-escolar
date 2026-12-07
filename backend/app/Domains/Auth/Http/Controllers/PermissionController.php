<?php

namespace App\Domains\Auth\Http\Controllers;

use App\Payloads\Auth\UpdateUserRolePayload;
use App\Http\Controllers\Controller;
use App\Domains\Auth\UserDomain;
use App\Models\User;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class PermissionController extends Controller
{
    public function index(): JsonResponse
    {
        $users = UserDomain::withRelations([])
            ->orderByRaw("CASE role WHEN 'pendente' THEN 0 ELSE 1 END")
            ->orderBy('name')
            ->get(['id', 'name', 'email', 'role', 'created_at']);

        return response()->json($users);
    }

    public function updateRole(Request $request, User $user): JsonResponse
    {
        $payload = new UpdateUserRolePayload($request->all());
        $role = (string) $payload->role;

        if ($request->user()->is($user) && $role !== User::ROLE_ADMIN) {
            return response()->json([
                'message' => 'Você não pode remover sua própria permissão de administrador.',
            ], 422);
        }

        if (
            $user->role === User::ROLE_ADMIN
            && $role !== User::ROLE_ADMIN
            && UserDomain::withRelations([])->where('role', User::ROLE_ADMIN)->count() <= 1
        ) {
            return response()->json([
                'message' => 'O sistema precisa manter pelo menos um administrador.',
            ], 422);
        }

        UserDomain::update($user->id, ['role' => $role]);
        $user->role = $role;

        return response()->json([
            'id' => $user->id,
            'name' => $user->name,
            'email' => $user->email,
            'role' => $user->role,
            'created_at' => $user->created_at,
        ]);
    }
}
