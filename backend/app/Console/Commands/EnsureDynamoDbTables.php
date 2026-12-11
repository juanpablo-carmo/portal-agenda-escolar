<?php

namespace App\Console\Commands;

use App\Domains\Relatorio\Models\Relatorio;
use App\Domains\Relatorio\Models\RelatorioTotal;
use BaoPham\DynamoDb\DynamoDbModel;
use Illuminate\Console\Command;

class EnsureDynamoDbTables extends Command
{
    protected $signature = 'dynamodb:ensure-tables';

    protected $description = 'Garante que as tabelas da aplicação existam no DynamoDB';

    private const MODELS = [
        Relatorio::class,
        RelatorioTotal::class,
    ];

    public function handle(): int
    {
        foreach (self::MODELS as $class) {
            $this->garantirTabela(new $class());
        }

        return self::SUCCESS;
    }

    private function garantirTabela(DynamoDbModel $model): void
    {
        $client = $model->getClient();
        $tabela = $model->getTable();

        if (in_array($tabela, $client->listTables()['TableNames'] ?? [], true)) {
            $this->info("A tabela {$tabela} já existe.");

            return;
        }

        $atributos = [];
        $chaves = [];

        foreach (array_values($model->getKeyNames()) as $posicao => $nome) {
            $atributos[] = ['AttributeName' => $nome, 'AttributeType' => 'S'];
            $chaves[] = ['AttributeName' => $nome, 'KeyType' => $posicao === 0 ? 'HASH' : 'RANGE'];
        }

        $client->createTable([
            'TableName' => $tabela,
            'AttributeDefinitions' => $atributos,
            'KeySchema' => $chaves,
            'BillingMode' => 'PAY_PER_REQUEST',
        ]);

        $client->waitUntil('TableExists', ['TableName' => $tabela]);

        $this->info("A tabela {$tabela} foi criada.");
    }
}
