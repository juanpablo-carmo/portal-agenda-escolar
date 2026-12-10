<?php

namespace App\Domains\Auth\Services;

use Google\Client as GoogleClient;

class GoogleIdTokenVerifier
{
    public function verify(string $idToken, string $clientId): array|false
    {
        $client = new GoogleClient(['client_id' => $clientId]);

        return $client->verifyIdToken($idToken);
    }
}
