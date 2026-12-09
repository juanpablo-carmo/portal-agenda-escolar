<?php

namespace Tests\Feature;

use App\Domains\Auth\Services\GoogleIdTokenVerifier;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Http;
use PHPOpenSourceSaver\JWTAuth\Facades\JWTAuth;
use Tests\TestCase;

class JwtAuthenticationTest extends TestCase
{
    use RefreshDatabase;

    protected function setUp(): void
    {
        parent::setUp();
        config(['services.google.client_id' => 'google-client-id']);
        config(['services.google.client_secret' => 'google-client-secret']);
        config(['services.google.frontend_url' => 'http://localhost:4200']);
    }

    public function test_google_login_issues_an_application_jwt(): void
    {
        Http::fake([
            'https://oauth2.googleapis.com/token' => Http::response(['id_token' => 'google-id-token']),
        ]);

        $this->mock(GoogleIdTokenVerifier::class)
            ->shouldReceive('verify')
            ->once()
            ->with('google-id-token', 'google-client-id')
            ->andReturn([
                'sub' => 'google-subject-123',
                'email' => 'jwt-user@example.com',
                'email_verified' => true,
                'name' => 'JWT User',
            ]);

        $response = $this->withHeaders([
            'Origin' => 'http://localhost:4200',
            'X-Requested-With' => 'XmlHttpRequest',
        ])->postJson('/api/auth/google', ['code' => 'valid-google-code']);

        $response->assertOk()
            ->assertJsonStructure(['access_token', 'token_type', 'expires_in', 'user' => ['id', 'name', 'email', 'role']])
            ->assertJsonPath('token_type', 'Bearer')
            ->assertJsonPath('user.email', 'jwt-user@example.com');

        $this->assertNotSame('google-id-token', $response->json('access_token'));
        $this->assertDatabaseHas('users', ['email' => 'jwt-user@example.com', 'google_id' => 'google-subject-123']);
    }

    public function test_private_endpoint_accepts_a_valid_jwt_and_uses_its_user(): void
    {
        $user = User::factory()->create(['email' => 'token-owner@example.com']);
        $token = JWTAuth::fromUser($user);

        $this->withToken($token)->getJson('/api/auth/me')
            ->assertOk()
            ->assertJsonPath('id', $user->id)
            ->assertJsonPath('email', $user->email);
    }

    public function test_private_endpoint_rejects_a_missing_token(): void
    {
        $this->getJson('/api/auth/me')->assertUnauthorized();
    }

    public function test_private_endpoint_rejects_an_invalid_token(): void
    {
        $this->withToken('not-a-valid-jwt')->getJson('/api/auth/me')->assertUnauthorized();
    }

    public function test_private_endpoint_rejects_an_expired_token(): void
    {
        $user = User::factory()->create();
        $token = auth('api')->setTTL(1)->login($user);
        $this->travel(2)->minutes();

        $this->withToken($token)->getJson('/api/auth/me')->assertUnauthorized();
    }

    public function test_logout_invalidates_the_jwt(): void
    {
        $user = User::factory()->create();
        $token = JWTAuth::fromUser($user);

        $this->withToken($token)->postJson('/api/auth/logout')->assertOk();
        $this->withToken($token)->getJson('/api/auth/me')->assertUnauthorized();
    }

    public function test_client_supplied_user_id_does_not_change_the_authenticated_identity(): void
    {
        $authenticatedUser = User::factory()->create();
        $otherUser = User::factory()->create();
        $token = JWTAuth::fromUser($authenticatedUser);

        $this->withToken($token)->getJson('/api/user?id='.$otherUser->id)
            ->assertOk()
            ->assertJsonPath('id', $authenticatedUser->id);
    }
}
