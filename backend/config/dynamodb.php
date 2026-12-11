<?php

return [
    'default' => env('DYNAMODB_CONNECTION', 'aws'),

    'connections' => [
        'aws' => array_filter([
            'credentials' => [
                'key' => env('DYNAMODB_KEY', env('AWS_ACCESS_KEY_ID', 'local')),
                'secret' => env('DYNAMODB_SECRET', env('AWS_SECRET_ACCESS_KEY', 'local')),
                'token' => env('AWS_SESSION_TOKEN'),
            ],
            'region' => env('DYNAMODB_REGION', env('AWS_DEFAULT_REGION', 'us-east-1')),
            'endpoint' => env('DYNAMODB_ENDPOINT'),
            'debug' => env('DYNAMODB_DEBUG', false),
        ], fn ($value) => $value !== null),

        'aws_iam_role' => [
            'region' => env('DYNAMODB_REGION', env('AWS_DEFAULT_REGION', 'us-east-1')),
            'debug' => env('DYNAMODB_DEBUG', false),
        ],
    ],

    'tables' => [
        'relatorios' => env('DYNAMODB_TABLE_RELATORIOS', 'relatorios'),
        'relatorio_totais' => env('DYNAMODB_TABLE_RELATORIO_TOTAIS', 'relatorio_totais'),
    ],
];
