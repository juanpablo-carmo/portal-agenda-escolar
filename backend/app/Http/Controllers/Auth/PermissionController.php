<?php

namespace App\Http\Controllers\Auth;

use App\Domains\Auth\UserDomain;
use App\Http\Controllers\Controller;
use App\Models\User;
use App\Payloads\Auth\UpdateUserRolePayload;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class PermissionController extends Controller
{
    public function index(): JsonResponse
    {
        return response()->json(UserDomain::listar());
    }

    public function updateRole(Request $request, User $user): JsonResponse
    {
        $payload = new UpdateUserRolePayload($request->all());

        $atualizado = UserDomain::alterarPermissao($request->user(), $user, (string) $payload->role);

        return response()->json($atualizado->only(['id', 'name', 'email', 'role', 'created_at']));
    }
}
