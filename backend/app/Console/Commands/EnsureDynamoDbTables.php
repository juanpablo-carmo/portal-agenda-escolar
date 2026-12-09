<?php

namespace App\Console\Commands;

use App\Domains\Relatorio\RelatorioRepository;
use Aws\DynamoDb\DynamoDbClient;
use Illuminate\Console\Command;

class EnsureDynamoDbTables extends Command
{
    protected $signature = 'dynamodb:ensure-tables';

    protected $description = 'Garante que as tabelas da aplicação existam no DynamoDB';

    public function handle(DynamoDbClient $client, RelatorioRepository $relatorios): int
    {
        $tabela = $relatorios->tabela();
        $existentes = $client->listTables()['TableNames'] ?? [];

        if (in_array($tabela, $existentes, true)) {
            $this->info("A tabela {$tabela} já existe.");
            return self::SUCCESS;
        }

        $client->createTable([
            'TableName' => $tabela,
            'AttributeDefinitions' => [
                ['AttributeName' => 'id', 'AttributeType' => 'S'],
            ],
            'KeySchema' => [
                ['AttributeName' => 'id', 'KeyType' => 'HASH'],
            ],
            'BillingMode' => 'PAY_PER_REQUEST',
        ]);

        $client->waitUntil('TableExists', ['TableName' => $tabela]);

        $this->info("A tabela {$tabela} foi criada.");
        return self::SUCCESS;
    }
}
