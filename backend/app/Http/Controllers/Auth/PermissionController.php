<?php

namespace App\Auth\Http\Controllers;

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
        $users = User::orderByRaw("CASE role WHEN 'pendente' THEN 0 ELSE 1 END")
            ->orderBy('name')
            ->get(['id', 'name', 'email', 'role', 'created_at']);

        return response()->json($users);
    }

    public function updateRole(Request $request): JsonResponse
    {
        $payload = new UpdateUserRolePayload([
            'role' => $request->input('role'),
            'user' => $request->user(),
        ]);

        $response = UserDomain::update($payload);

        if ($response['message'] ?? false) {
            return response()->json(['message' => $response['message']], 422);
        }
        return response()->json([$response]);
    }
}
