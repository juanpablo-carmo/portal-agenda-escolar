<?php

namespace App\Domains\Agenda\Http\Controllers;

use App\Http\Controllers\Controller;
use App\Domains\Agenda\Actions\CreateResposta;
use App\Domains\Agenda\Actions\ListRespostas;
use App\Domains\Agenda\Http\Payloads\StoreRespostaPayload;

class RespostaController extends Controller
{
    public function index(int $id, ListRespostas $listRespostas)
    {
        return response()->json($listRespostas->execute($id));
    }

    public function store(StoreRespostaPayload $payload, int $id, CreateResposta $createResposta)
    {
        return response()->json(
            $createResposta->execute($id, $payload->toData()),
            201
        );
    }
}
