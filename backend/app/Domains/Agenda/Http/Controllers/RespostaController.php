<?php

namespace App\Domains\Agenda\Http\Controllers;

use App\Http\Controllers\Controller;
use App\Domains\Agenda\Actions\CreateResposta;
use App\Domains\Agenda\Actions\ListRespostas;
use Illuminate\Http\Request;
use App\Payloads\Agenda\StoreRespostaPayload;

class RespostaController extends Controller
{
    public function index(int $id, ListRespostas $listRespostas)
    {
        return response()->json($listRespostas->execute($id));
    }

    public function store(Request $request, int $id, CreateResposta $createResposta)
    {
        $payload = new StoreRespostaPayload($request->all());

        return response()->json(
            $createResposta->execute($id, $payload->toData()),
            201
        );
    }
}
