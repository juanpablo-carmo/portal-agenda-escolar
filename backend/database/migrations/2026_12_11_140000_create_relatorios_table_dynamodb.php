<?php

use App\Domains\Relatorio\Models\Relatorio;
use Illuminate\Database\Migrations\Migration;
use Illuminate\Support\Facades\Artisan;

return new class extends Migration
{
    public function up(): void
    {
        Artisan::call('dynamodb:ensure-tables');
    }

    public function down(): void
    {
        $model = new Relatorio();
        $client = $model->getClient();
        $tabela = $model->getTable();

        if (in_array($tabela, $client->listTables()['TableNames'] ?? [], true)) {
            $client->deleteTable(['TableName' => $tabela]);
            $client->waitUntil('TableNotExists', ['TableName' => $tabela]);
        }
    }
};
