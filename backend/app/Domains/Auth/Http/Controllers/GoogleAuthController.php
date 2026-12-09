<?php

namespace App\Domains\Auth\Http\Controllers;

use App\Payloads\Auth\GoogleLoginPayload;
use App\Http\Controllers\Controller;
use App\Domains\Auth\UserDomain;
use App\Domains\Auth\Services\GoogleIdTokenVerifier;
use App\Models\User;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Http;
use Illuminate\Support\Str;
use PHPOpenSourceSaver\JWTAuth\JWTGuard;
use Throwable;

class GoogleAuthController extends Controller
{
    public function config(): JsonResponse
    {
        return response()->json([
            'clientId' => config('services.google.client_id'),
        ]);
    }


    public function login(Request $request, GoogleIdTokenVerifier $verifier): JsonResponse
    {
        $payload = new GoogleLoginPayload($request->all());

        $clientId = config('services.google.client_id');
        $clientSecret = config('services.google.client_secret');
        $frontendUrl = rtrim(config('services.google.frontend_url'), '/');

        if (! $clientId || ! $clientSecret) {
            return response()->json(['message' => 'Google login is not configured.'], 503);
        }

        if (
            $request->header('X-Requested-With') !== 'XmlHttpRequest' ||
            $request->header('Origin') !== $frontendUrl
        ) {
            return response()->json(['message' => 'Invalid authentication request.'], 403);
        }

        try {
            $googleResponse = Http::asForm()->post('https://oauth2.googleapis.com/token', [
                'code' => $payload->code,
                'client_id' => $clientId,
                'client_secret' => $clientSecret,
                'redirect_uri' => $frontendUrl,
                'grant_type' => 'authorization_code',
            ])->throw()->json();

            $claims = $verifier->verify($googleResponse['id_token'] ?? '', $clientId);
        } catch (Throwable $exception) {
            report($exception);
            $claims = false;
        }

        if (
            ! $claims ||
            empty($claims['sub']) ||
            empty($claims['email']) ||
            ($claims['email_verified'] ?? false) !== true
        ) {
            return response()->json([
                'message' => 'The Google credential is invalid or the email is not verified.',
            ], 401);
        }

        $configuredAdminEmail = Str::lower(trim((string) config('services.auth.admin_email')));
        $user = DB::transaction(function () use ($claims, $configuredAdminEmail): User {
            $user = UserDomain::withRelations([])->where('google_id', $claims['sub'])->first();

            if (! $user) {
                $user = UserDomain::withRelations([])->where('email', $claims['email'])->first();
            }

            if (! $user) {
                $user = new User([
                    'name' => $claims['name'] ?? Str::before($claims['email'], '@'),
                    'email' => $claims['email'],
                    'password' => Str::random(64),
                ]);
                $user->email_verified_at = now();
            }

            $user->google_id = $claims['sub'];
            if ($configuredAdminEmail !== '' && Str::lower($user->email) === $configuredAdminEmail) {
                $user->role = User::ROLE_ADMIN;
            } elseif (! $user->role) {
                $user->role = User::ROLE_PENDING;
            }
            $user->save();

            return $user;
        });

        /** @var JWTGuard $guard */
        $guard = auth('api');
        $accessToken = $guard->login($user);

        return response()->json([
            'access_token' => $accessToken,
            'token_type' => 'Bearer',
            'expires_in' => $guard->factory()->getTTL() * 60,
            'user' => [
                'id' => $user->id,
                'name' => $user->name,
                'email' => $user->email,
                'role' => $user->role,
            ],
        ]);
    }


    public function me(Request $request): JsonResponse
    {
        $user = $request->user();
        $configuredAdminEmail = Str::lower(trim((string) config('services.auth.admin_email')));

        if ($configuredAdminEmail !== '' && Str::lower($user->email) === $configuredAdminEmail && $user->role !== User::ROLE_ADMIN) {
            $user->role = User::ROLE_ADMIN;
            $user->save();
        }

        return response()->json([
            'id' => $user->id,
            'name' => $user->name,
            'email' => $user->email,
            'role' => $user->role,
        ]);
    }

    public function logout(Request $request): JsonResponse
    {
        auth('api')->logout();

        return response()->json(['message' => 'Logged out.']);
    }
}
