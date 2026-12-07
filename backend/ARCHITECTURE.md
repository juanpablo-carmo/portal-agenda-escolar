# Organização do backend

O backend continua em Laravel. A estrutura abaixo aplica uma organização por recurso inspirada no Payload e separa os contextos de negócio, sem adicionar o CMS Payload ao projeto.

```text
app/Domains/
├── Agenda/
│   ├── Actions/       # casos de uso da agenda, perfis e respostas
│   ├── Http/
│   │   └── Controllers/
│   ├── Models/        # registros que formam a coleção Agenda
│   ├── Payloads/      # dados imutáveis tipados para casos de uso
│   └── *Domain.php    # acesso a dados via portal-utils
├── Auth/
│   └── Http/
│       ├── Controllers/
│       └── Payloads/
└── Relatorio/
    ├── Actions/
    ├── Http/Controllers/
    └── Jobs/

app/Payloads/
├── Agenda/            # entradas validadas pelo Payload do portal-utils
└── Auth/
```

## Como os conceitos se relacionam

- **Collections:** Agenda, Perfil e Resposta são os recursos persistentes. Seus campos e relacionamentos ficam nos models e nas migrations Laravel.
- **Endpoints:** controllers por domínio recebem as rotas definidas em `routes/api.php` e traduzem HTTP para ações de aplicação.
- **Payloads:** as classes em `app/Payloads` herdam do `Payload` de `portal-utils`. O construtor valida as regras e só então preenche os campos permitidos. Os controllers instanciam esses payloads a partir da requisição e os convertem em objetos de dados tipados para as ações.
- **Domains:** `AgendaDomain`, `RespostaDomain`, `PerfilQueryDomain` e `UserDomain` estendem `Domain` ou `QueryDomain` de `portal-utils`; as ações coordenam casos de uso e efeitos específicos do negócio.
- **Access control:** a autorização por papel continua nas rotas e no middleware `role`, compartilhado entre domínios.
- **Hooks e tarefas assíncronas:** efeitos de ciclo de vida ficam em ações, eventos ou jobs do Laravel conforme o caso. A geração do relatório é um job do domínio Relatório.
- **Respostas HTTP:** os controllers mantêm o formato JSON já consumido pelo frontend; o helper `Response` do pacote cria um envelope diferente e não foi aplicado para evitar uma quebra de contrato.
- **Globals:** não há hoje conteúdo singleton editável pela API; configurações globais permanecem em `config/` e no ambiente.

As migrations, os caminhos HTTP e o formato atual das respostas permanecem estáveis. Ao adicionar um recurso, crie seu domínio em `app/Domains/<Recurso>` e seu payload de entrada em `app/Payloads/<Recurso>`.
