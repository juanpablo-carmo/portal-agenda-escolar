<?php

namespace App\Http\Middleware;

use Closure;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Auth;
use PHPOpenSourceSaver\JWTAuth\Exceptions\JWTException;
use Symfony\Component\HttpFoundation\Response;

class AuthenticateWithJwt
{
    public function handle(Request $request, Closure $next): Response
    {
        try {
            if (! Auth::guard('api')->user()) {
                return response()->json(['message' => 'Unauthenticated.'], 401);
            }

            Auth::shouldUse('api');

            return $next($request);
        } catch (JWTException) {
            return response()->json(['message' => 'Unauthenticated.'], 401);
        }
    }
}
