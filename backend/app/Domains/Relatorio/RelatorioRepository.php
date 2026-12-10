<?php

namespace App\Domains\Relatorio;

use Aws\DynamoDb\DynamoDbClient;
use Aws\DynamoDb\Marshaler;

/**
 * Persiste o estado e o resultado dos relatórios assíncronos no DynamoDB.
 *
 * Tabela: chave de partição "id" (string). Cada item guarda status, tipo,
 * datas, o caminho do arquivo no MinIO e o resultado estruturado.
 * Atenção: o DynamoDB limita cada item a 400 KB.
 */
class RelatorioRepository
{
    private Marshaler $marshaler;

    public function __construct(private DynamoDbClient $client)
    {
        $this->marshaler = new Marshaler(['nullify_invalid' => true]);
    }

    public function tabela(): string
    {
        return config('services.dynamodb.tables.relatorios');
    }

    public function criar(string $id, string $tipo): void
    {
        $agora = now()->toIso8601String();

        $this->client->putItem([
            'TableName' => $this->tabela(),
            'Item' => $this->marshaler->marshalItem([
                'id' => $id,
                'tipo' => $tipo,
                'status' => 'aguardando',
                'criado_em' => $agora,
                'atualizado_em' => $agora,
            ]),
        ]);
    }

    /**
     * Atualiza apenas os campos informados do relatório.
     */
    public function atualizar(string $id, array $campos): void
    {
        $campos['atualizado_em'] = now()->toIso8601String();

        $sets = [];
        $nomes = [];
        $valores = [];

        foreach ($campos as $campo => $valor) {
            $sets[] = "#{$campo} = :{$campo}";
            $nomes["#{$campo}"] = $campo;
            $valores[":{$campo}"] = $valor;
        }

        $this->client->updateItem([
            'TableName' => $this->tabela(),
            'Key' => $this->marshaler->marshalItem(['id' => $id]),
            'UpdateExpression' => 'SET ' . implode(', ', $sets),
            'ExpressionAttributeNames' => $nomes,
            'ExpressionAttributeValues' => $this->marshaler->marshalItem($valores),
        ]);
    }

    public function buscar(string $id): ?array
    {
        $resultado = $this->client->getItem([
            'TableName' => $this->tabela(),
            'Key' => $this->marshaler->marshalItem(['id' => $id]),
            'ConsistentRead' => true,
        ]);

        if (empty($resultado['Item'])) {
            return null;
        }

        return $this->marshaler->unmarshalItem($resultado['Item']);
    }

    /**
     * Lista os relatórios (mais recentes primeiro). Usa Scan, adequado ao
     * volume baixo de relatórios deste portal.
     */
    public function listar(?string $tipo = null): array
    {
        $params = ['TableName' => $this->tabela()];

        if ($tipo) {
            $params['FilterExpression'] = '#tipo = :tipo';
            $params['ExpressionAttributeNames'] = ['#tipo' => 'tipo'];
            $params['ExpressionAttributeValues'] = $this->marshaler->marshalItem([':tipo' => $tipo]);
        }

        $itens = [];

        foreach ($this->client->getPaginator('Scan', $params) as $pagina) {
            foreach ($pagina['Items'] ?? [] as $item) {
                $itens[] = $this->marshaler->unmarshalItem($item);
            }
        }

        usort($itens, fn ($a, $b) => strcmp($b['criado_em'] ?? '', $a['criado_em'] ?? ''));

        return $itens;
    }
}
