<?php

namespace App\Http\Controllers\Agenda;

use App\Domains\Agenda\RespostaDomain;
use App\Http\Controllers\Controller;
use App\Payloads\Agenda\StoreRespostaPayload;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class RespostaController extends Controller
{
    public function index(int $id): JsonResponse
    {
        return response()->json(RespostaDomain::listarDaAgenda($id));
    }

    public function store(Request $request, int $id): JsonResponse
    {
        $payload = new StoreRespostaPayload($request->all());

        return response()->json(RespostaDomain::criar($id, $payload->toData()), 201);
    }
}
