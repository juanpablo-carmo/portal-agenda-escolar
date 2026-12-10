# Autenticação JWT

O Google continua sendo o provedor de identidade. O backend valida o código OAuth e o ID token do Google, localiza ou cria o usuário e só então emite um JWT próprio do Portal Agenda Escolar. O token do Google nunca é usado como credencial da API.

## Configuração

Adicione uma chave exclusiva do JWT ao `backend/.env`:

```dotenv
JWT_SECRET=
JWT_TTL=60
JWT_REFRESH_TTL=20160
```

Gere a chave uma vez no ambiente local:

```bash
cd backend
php artisan jwt:secret
```

O comando preenche `JWT_SECRET`. Use uma chave diferente em cada ambiente e injete-a pelo gerenciador de segredos no deploy. Nunca use credenciais do Google como chave JWT, compartilhe a chave ou a coloque no frontend. Não execute a geração novamente sobre uma chave já usada: os tokens assinados com a chave antiga deixarão de ser válidos.

O token de acesso expira em 60 minutos por padrão. A blacklist usa o cache configurado pela aplicação para invalidar tokens no logout. Todas as rotas privadas usam `auth:api`; o login e a configuração pública do Google permanecem fora desse grupo.

## Fluxo e armazenamento

1. Angular obtém um código OAuth do Google e o envia a `POST /api/auth/google`.
2. Laravel valida esse código e a identidade com o Google, aplica o perfil atual e emite o JWT.
3. A resposta contém `access_token`, `token_type`, `expires_in` e `user`.
4. Angular guarda o JWT em `localStorage`; o interceptor funcional o envia como `Authorization: Bearer ...` para chamadas privadas.
5. O guard consulta `/api/auth/me`; ele só controla a navegação. A validação efetiva ocorre no middleware `auth:api`.
6. O logout invalida o token no backend e remove os dados de sessão do navegador. Um 401 de rota privada também encerra a sessão.

O projeto já usa armazenamento local por compatibilidade. `localStorage` pode ser lido por JavaScript executado na página; um XSS pode expor o token. Evite HTML não confiável, mantenha as dependências atualizadas e não armazene dados sensíveis no perfil cacheado. Cookies `HttpOnly`, `Secure` e `SameSite` exigiriam uma configuração de sessão/CSRF e CORS própria, por isso não foram introduzidos nesta alteração.

## Comandos

```bash
cd backend
composer install
php artisan test
```

No Docker, gere a chave no `backend/.env`, reconstrua a imagem com a dependência e recrie os serviços para carregar a variável:

```bash
docker compose build backend queue-worker
docker compose up -d --force-recreate backend queue-worker
```

```bash
cd frontend
npm install
npm test -- --watch=false
npm run build
```

Para teste manual, entre com Google, confirme que a resposta contém `access_token`, abra uma agenda e confira o cabeçalho Bearer. Tente `/api/auth/me` sem token e com token alterado (ambos devem responder 401), faça logout e tente usar novamente o token invalidado.

## Sanctum legado

As rotas da API deixam de aceitar tokens Sanctum. A dependência e a tabela histórica de tokens foram mantidas para não remover dados/migrações fora do escopo; o código da aplicação não emite nem valida mais esses tokens.
