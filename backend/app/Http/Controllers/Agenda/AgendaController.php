<?php

namespace App\Http\Controllers\Agenda;

use App\Domains\Agenda\AgendaDomain;
use App\Domains\Agenda\PerfilQueryDomain;
use App\Http\Controllers\Controller;
use App\Payloads\Agenda\StoreAgendaPayload;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Http\Response;

class AgendaController extends Controller
{
    public function index(Request $request): JsonResponse
    {
        return response()->json(
            AgendaDomain::listar($request->input('perfil_id'), $request->has('perfil_id'))
        );
    }

    public function store(Request $request): JsonResponse
    {
        $payload = new StoreAgendaPayload($request->all());

        return response()->json(AgendaDomain::criar($payload->toData()), 201);
    }

    public function destroy(int $id): Response
    {
        AgendaDomain::excluir($id);

        return response()->noContent();
    }

    public function perfis(): JsonResponse
    {
        return response()->json(PerfilQueryDomain::listar());
    }
}
