<?php

namespace App\Domains\Auth;

use App\Domains\Auth\Services\GoogleIdTokenVerifier;
use App\Models\User;
use Illuminate\Support\Facades\Http;
use Symfony\Component\HttpKernel\Exception\HttpException;
use Throwable;

class AuthDomain
{
    public static function configuracaoGoogle(): array
    {
        return ['clientId' => config('services.google.client_id')];
    }

    public static function loginComGoogle(string $code, ?string $requestedWith, ?string $origin): array
    {
        $clientId = config('services.google.client_id');
        $clientSecret = config('services.google.client_secret');
        $frontendUrl = rtrim((string) config('services.google.frontend_url'), '/');

        if (! $clientId || ! $clientSecret) {
            throw new HttpException(503, 'Google login is not configured.');
        }

        if ($requestedWith !== 'XmlHttpRequest' || $origin !== $frontendUrl) {
            throw new HttpException(403, 'Invalid authentication request.');
        }

        $claims = static::verificarCodigoGoogle($code, $clientId, $clientSecret, $frontendUrl);

        if (
            ! $claims ||
            empty($claims['sub']) ||
            empty($claims['email']) ||
            ($claims['email_verified'] ?? false) !== true
        ) {
            throw new HttpException(401, 'The Google credential is invalid or the email is not verified.');
        }

        return static::emitirToken(UserDomain::sincronizarGoogle($claims));
    }

    public static function emitirToken(User $user): array
    {
        $guard = auth('api');

        return [
            'access_token' => $guard->login($user),
            'token_type' => 'Bearer',
            'expires_in' => $guard->factory()->getTTL() * 60,
            'user' => UserDomain::resumo($user),
        ];
    }

    public static function usuarioAtual(User $user): array
    {
        return UserDomain::resumo(UserDomain::garantirAdminConfigurado($user));
    }

    public static function logout(): void
    {
        auth('api')->logout();
    }

    private static function verificarCodigoGoogle(string $code, string $clientId, string $clientSecret, string $redirectUri): array|false
    {
        try {
            $googleResponse = Http::asForm()->post('https://oauth2.googleapis.com/token', [
                'code' => $code,
                'client_id' => $clientId,
                'client_secret' => $clientSecret,
                'redirect_uri' => $redirectUri,
                'grant_type' => 'authorization_code',
            ])->throw()->json();

            return app(GoogleIdTokenVerifier::class)->verify($googleResponse['id_token'] ?? '', $clientId);
        } catch (Throwable $exception) {
            report($exception);

            return false;
        }
    }
}
