<?php

namespace App\Domains\Auth;

use App\Models\User;
use CasaPublicadoraBrasileira\PortalUtils\Domains\Domain;
use Illuminate\Database\Eloquent\Collection;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Str;
use Illuminate\Validation\ValidationException;

class UserDomain extends Domain
{
    protected static string $model = User::class;

    public static function listar(): Collection
    {
        return static::withRelations([])
            ->orderByRaw('CASE role WHEN ? THEN 0 ELSE 1 END', [User::ROLE_PENDING])
            ->orderBy('name')
            ->get(['id', 'name', 'email', 'role', 'created_at']);
    }

    public static function alterarPermissao(User $autor, User $alvo, string $role): User
    {
        if ($autor->is($alvo) && $role !== User::ROLE_ADMIN) {
            throw ValidationException::withMessages([
                'role' => 'Você não pode remover sua própria permissão de administrador.',
            ]);
        }

        if (
            $alvo->role === User::ROLE_ADMIN
            && $role !== User::ROLE_ADMIN
            && static::withRelations([])->where('role', User::ROLE_ADMIN)->count() <= 1
        ) {
            throw ValidationException::withMessages([
                'role' => 'O sistema precisa manter pelo menos um administrador.',
            ]);
        }

        return static::update($alvo->id, ['role' => $role]);
    }

    public static function sincronizarGoogle(array $claims): User
    {
        return DB::transaction(function () use ($claims): User {
            $user = static::withRelations([])->where('google_id', $claims['sub'])->first()
                ?? static::withRelations([])->where('email', $claims['email'])->first();

            if (! $user) {
                $user = static::create([
                    'name' => $claims['name'] ?? Str::before($claims['email'], '@'),
                    'email' => $claims['email'],
                    'google_id' => $claims['sub'],
                    'role' => static::ehAdminConfigurado($claims['email']) ? User::ROLE_ADMIN : User::ROLE_PENDING,
                    'password' => Str::random(64),
                ]);
                $user->forceFill(['email_verified_at' => now()])->save();

                return $user;
            }

            $dados = ['google_id' => $claims['sub']];

            if (static::ehAdminConfigurado($user->email)) {
                $dados['role'] = User::ROLE_ADMIN;
            } elseif (! $user->role) {
                $dados['role'] = User::ROLE_PENDING;
            }

            return static::update($user->id, $dados);
        });
    }

    public static function garantirAdminConfigurado(User $user): User
    {
        if (static::ehAdminConfigurado($user->email) && $user->role !== User::ROLE_ADMIN) {
            return static::update($user->id, ['role' => User::ROLE_ADMIN]);
        }

        return $user;
    }

    public static function resumo(User $user): array
    {
        return $user->only(['id', 'name', 'email', 'role']);
    }

    private static function ehAdminConfigurado(string $email): bool
    {
        $adminEmail = Str::lower(trim((string) config('services.auth.admin_email')));

        return $adminEmail !== '' && Str::lower($email) === $adminEmail;
    }
}
