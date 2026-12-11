<?php

namespace App\Domains\Relatorio\Models;

use BaoPham\DynamoDb\DynamoDbModel;

class RelatorioTotal extends DynamoDbModel
{
    public const NIVEL_GERAL = 'geral';

    protected $primaryKey = 'relatorio_id';

    protected $compositeKey = ['relatorio_id', 'nivel'];

    public $timestamps = false;

    protected $fillable = [
        'relatorio_id',
        'nivel',
        'agendas',
        'respostas',
        'perfis',
        'criado_em',
    ];

    public function __construct(array $attributes = [])
    {
        $this->table = config('dynamodb.tables.relatorio_totais');

        parent::__construct($attributes);
    }
}
