<?php

namespace App\Domains\Relatorio\Actions;

use App\Domains\Relatorio\Jobs\GerarResumoDsa;
use Illuminate\Support\Facades\Cache;
use Illuminate\Support\Str;

class SolicitarResumoDsa
{
    public function execute(): string
    {
        $id = (string) Str::uuid();

        Cache::put("relatorio:{$id}", [
            'status' => 'aguardando',
        ], now()->addMinutes(30));

        GerarResumoDsa::dispatch($id);

        return $id;
    }
}
