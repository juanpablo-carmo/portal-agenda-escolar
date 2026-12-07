# Organização do backend

O backend continua em Laravel. A estrutura abaixo aplica uma organização por recurso inspirada no Payload e separa os contextos de negócio, sem adicionar o CMS Payload ao projeto.

```text
app/Domains/
├── Agenda/
│   ├── Actions/       # casos de uso da agenda, perfis e respostas
│   ├── Http/
│   │   ├── Controllers/
│   │   └── Payloads/  # FormRequests que validam e tipam a entrada HTTP
│   ├── Models/        # registros que formam a coleção Agenda
│   └── Payloads/      # dados imutáveis entregues às ações de domínio
├── Auth/
│   └── Http/
│       ├── Controllers/
│       └── Payloads/
└── Relatorio/
    ├── Actions/
    ├── Http/Controllers/
    └── Jobs/
```

## Como os conceitos se relacionam

- **Collections:** Agenda, Perfil e Resposta são os recursos persistentes. Seus campos e relacionamentos ficam nos models e nas migrations Laravel.
- **Endpoints:** controllers por domínio recebem as rotas definidas em `routes/api.php` e traduzem HTTP para ações de aplicação.
- **Payloads:** cada entrada HTTP tem um `FormRequest` tipado no controller, responsável por autorização e validação. Ele converte os dados validados para um objeto imutável tipado antes da chamada à ação.
- **Access control:** a autorização por papel continua nas rotas e no middleware `role`, compartilhado entre domínios.
- **Hooks e tarefas assíncronas:** efeitos de ciclo de vida ficam em ações, eventos ou jobs do Laravel conforme o caso. A geração do relatório é um job do domínio Relatório.
- **Globals:** não há hoje conteúdo singleton editável pela API; configurações globais permanecem em `config/` e no ambiente.

As migrations e os caminhos HTTP permanecem estáveis. Ao adicionar um novo recurso, crie seu domínio em `app/Domains/<Recurso>` e concentre nele models, actions e endpoints relacionados.
