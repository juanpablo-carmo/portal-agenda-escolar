<?php

namespace App\Domains\Relatorio\Models;

use BaoPham\DynamoDb\DynamoDbModel;

class Relatorio extends DynamoDbModel
{
    public $timestamps = false;

    protected $fillable = [
        'id',
        'tipo',
        'status',
        'caminho',
        'erro',
        'resultado',
        'criado_em',
        'atualizado_em',
        'concluido_em',
    ];

    public function __construct(array $attributes = [])
    {
        $this->table = config('dynamodb.tables.relatorios');

        parent::__construct($attributes);
    }
}
