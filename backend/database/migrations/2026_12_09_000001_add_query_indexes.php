<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

/**
 * Índices para consultas que hoje fazem full scan:
 * - users.role: PermissionController::updateRole conta administradores (WHERE role = ?).
 * - perfis.nome: ListPerfis ordena por nome (ORDER BY nome).
 *
 * agendas.perfil_id e respostas.agenda_id já são indexados pelas foreign keys.
 */
return new class extends Migration
{
    public function up(): void
    {
        if (! Schema::hasIndex('users', ['role'])) {
            Schema::table('users', function (Blueprint $table): void {
                $table->index('role');
            });
        }

        if (! Schema::hasIndex('perfis', ['nome'])) {
            Schema::table('perfis', function (Blueprint $table): void {
                $table->index('nome');
            });
        }
    }

    public function down(): void
    {
        if (Schema::hasIndex('users', ['role'])) {
            Schema::table('users', function (Blueprint $table): void {
                $table->dropIndex(['role']);
            });
        }

        if (Schema::hasIndex('perfis', ['nome'])) {
            Schema::table('perfis', function (Blueprint $table): void {
                $table->dropIndex(['nome']);
            });
        }
    }
};
