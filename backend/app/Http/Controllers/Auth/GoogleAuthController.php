<?php

namespace App\Http\Controllers\Auth;

use App\Domains\Auth\AuthDomain;
use App\Http\Controllers\Controller;
use App\Payloads\Auth\GoogleLoginPayload;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class GoogleAuthController extends Controller
{
    public function config(): JsonResponse
    {
        return response()->json(AuthDomain::configuracaoGoogle());
    }

    public function login(Request $request): JsonResponse
    {
        $payload = new GoogleLoginPayload($request->all());

        return response()->json(AuthDomain::loginComGoogle(
            (string) $payload->code,
            $request->header('X-Requested-With'),
            $request->header('Origin'),
        ));
    }

    public function me(Request $request): JsonResponse
    {
        return response()->json(AuthDomain::usuarioAtual($request->user()));
    }

    public function logout(): JsonResponse
    {
        AuthDomain::logout();

        return response()->json(['message' => 'Logged out.']);
    }
}
