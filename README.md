# Sistema de gerenciamento de tarefas

API REST em Node.js, TypeScript e Express. O PostgreSQL armazena usuários, sessões e tarefas. O Prisma aplica as migrations e acessa o banco. Os schemas Zod validam as entradas HTTP.

## Estrutura do repositório

- `backend/` contém a API Express, o schema e as migrations do Prisma e o Dockerfile da API.
- `frontend/` contém a aplicação React e a configuração do Vite.
- A raiz reúne o Docker Compose, a configuração de ambiente compartilhada e esta documentação. Cada aplicação mantém seu próprio `package.json` e lockfile.

## Executar com Docker Compose

1. Instale Docker com o plugin Compose.
2. Copie `.env.example` para `.env`. Preencha `POSTGRES_PASSWORD` com uma senha hexadecimal aleatória, que pode ser gerada com `openssl rand -hex 32`. Use o mesmo valor no lugar de `YOUR_HEX_PASSWORD` em `DATABASE_URL` para conexões locais.
3. Execute os comandos abaixo na raiz do projeto.

```sh
docker compose up --build -d
docker compose logs api
```

A API aplica as migrations antes de escutar em `http://localhost:3000`. Para usar outras portas no host, ajuste `PORT` e `DB_PORT` e atualize a porta em `DATABASE_URL`. O Compose monta a conexão interna usando o serviço `db`. O comando `docker compose down` encerra os serviços e preserva o volume do PostgreSQL.

Se o BuildKit local acusar falha de DNS ao baixar pacotes, no Linux use `BUILD_NETWORK=host docker compose up --build -d`. A variável configura a rede dos passos de construção.

## Executar com Node.js local

Use Node.js 22.12 ou superior, npm e um PostgreSQL disponível. Com o arquivo `.env` configurado, execute os comandos abaixo. A primeira linha inicia apenas o banco do Compose e pode ser omitida ao usar um banco existente.

```sh
docker compose up -d --wait db
set -a
. ./.env
set +a
cd backend
npm ci
npm run generate
npm run migrate
npm run build
npm start
```

## Contrato HTTP

Envie corpos com `Content-Type: application/json`. Cadastro e login são públicos. As demais operações exigem `Authorization: Bearer <token>`. As respostas com corpo usam JSON.

| Método e rota | Entrada | Sucesso |
| --- | --- | --- |
| `POST /users` | `name`, `email`, `password` | 201 com `id`, `name`, `email` |
| `POST /sessions` | `email`, `password` | 201 com `token`, `expiresAt` |
| `DELETE /sessions` | Token da sessão atual | 204 sem corpo |
| `POST /tasks` | `title` obrigatório, `description` e `dueAt` opcionais | 201 com a tarefa em `TODO` |
| `PATCH /tasks/:id` | Um ou mais dentre `title`, `description`, `dueAt`, `status` | 200 com a tarefa atualizada |
| `DELETE /tasks/:id` | ID da tarefa | 204 sem corpo após exclusão lógica |
| `PATCH /tasks/:id/assignee` | `assigneeId` de um usuário existente | 200 com a tarefa atribuída |
| `GET /tasks/assigned` | Token do responsável | 200 com a lista de tarefas atribuídas |
| `GET /tasks/overdue` | Token do usuário | 200 com a lista de tarefas atrasadas consultáveis |

Por exemplo, após obter um token no login, a chamada abaixo cria uma tarefa sem prazo. Defina `TOKEN` com o valor recebido.

```sh
curl -X POST http://localhost:3000/tasks \
  -H "Authorization: Bearer $TOKEN" \
  -H 'Content-Type: application/json' \
  -d '{"title":"Revisar o relatório","description":"Conferir os totais"}'
```

A tarefa retornada contém `id`, `creatorId`, `assigneeId`, `title`, `description`, `dueAt`, `status` e `overdue`. Os campos opcionais ausentes aparecem como `null`. As listagens devolvem arrays, inclusive `[]` quando vazias.

| HTTP | Condição |
| --- | --- |
| 400 | JSON sintaticamente inválido |
| 401 | Credenciais incorretas ou token ausente, inválido, expirado ou revogado |
| 403 | Usuário autenticado sem permissão para a mutação |
| 404 | Tarefa inexistente ou excluída, ou destinatário da atribuição inexistente |
| 409 | E-mail já cadastrado, inclusive com diferença apenas de caixa |
| 422 | Campos inválidos, prazo passado, ID malformado ou edição sem campos |

O corpo de erro contém `code`. Falhas de schema também incluem `fields` com os caminhos afetados. Uma senha de cadastro com sete caracteres, por exemplo, recebe `{"code":"PASSWORD_TOO_SHORT","fields":["password"]}`.

## Regras e decisões técnicas

- **Cadastro.** Nome e título têm os espaços das extremidades removidos e devem conter texto. O e-mail é validado e armazenado em minúsculas. Uma restrição única no PostgreSQL protege cadastros simultâneos. A senha preserva os espaços e exige oito pontos de código Unicode. O banco armazena o resultado do scrypt com salt aleatório individual.
- **Sessões.** Cada login cria um token opaco de 256 bits, válido até o instante imediatamente anterior a `expiresAt`, 60 minutos após a emissão. O banco guarda seu digest SHA-256. O token continua válido após reiniciar a aplicação. O logout remove a sessão correspondente.
- **Edição e atribuição.** O criador pode editar, excluir logicamente e trocar o responsável, inclusive atribuir a tarefa a si mesmo. A chave estrangeira valida o destinatário na própria atualização. Um destinatário inexistente preserva a atribuição anterior. Uma tarefa excluída passa a responder 404 nas mutações.
- **Visibilidade.** Para a consulta de atrasadas, “consultável” compreende as tarefas ativas criadas pelo usuário ou atribuídas a ele. A consulta de atribuídas considera somente o responsável atual. Ambas ordenam os resultados por ID.
- **Prazos.** `dueAt` recebe data e hora ISO 8601 com fuso e precisão de até milissegundos. O servidor compara instantes e devolve datas em UTC. Um novo prazo igual ao instante da operação é válido. Ao editar outro campo, o usuário pode manter um prazo que já venceu. A tarefa está atrasada quando tem prazo estritamente anterior ao relógio da consulta e status diferente de `DONE`.
- **Status.** A criação define `TODO`. A edição aceita `TODO`, `IN_PROGRESS` e `DONE`, com transição livre entre esses estados.
- **Formato do contrato.** Para os formatos e sucessos sem definição expressa no anexo, a API usa UUIDs, campos JSON em camelCase e os códigos da tabela acima. Campos opcionais podem ser omitidos. Campos desconhecidos, valores nulos na entrada e tentativas de definir atributos internos recebem 422. A edição preserva cada campo omitido.

## Arquitetura

`backend/src/users`, `backend/src/sessions` e `backend/src/tasks` agrupam as operações por recurso. Cada recurso tem rotas, controller, schemas, serviço e repositório. As rotas de tarefas atendem C03 a C05. Os serviços aplicam permissões, prazos e regras de sessão sem depender do Express. Os repositórios concentram o acesso via Prisma. Os middlewares autenticam o usuário e convertem erros de domínio e validação em respostas HTTP. A composição da aplicação e a injeção do relógio ficam em `backend/src/app.ts`.


## Frontend Ponto

Com a API em execução, abra outro terminal na raiz do projeto.

```sh
cd frontend
npm ci
npm run dev
```

Abra o endereço indicado pelo Vite, normalmente `http://localhost:5173`. O navegador acessa `/api` na mesma origem. O proxy Vite encaminha as requisições para `http://localhost:3000`. Para outra porta ou host, defina `API_TARGET` no ambiente ou em `frontend/.env.local` antes de iniciar o Vite.

```sh
npm run lint
npm run check
npm run build
npx vite preview
```

Para hospedar o build estático, sirva `frontend/dist`, encaminhe `/api/*` ao Express removendo o prefixo e redirecione as rotas de navegação para `index.html`. As sessões ficam na aba atual. O cliente encerra a sessão local ao expirar ou ao receber 401 em chamada autenticada.

### Limitações do contrato

- A API lista tarefas atribuídas e atrasadas. “Minhas tarefas” reúne respostas reais de criação e edição desta sessão e tarefas dessas duas consultas cujo criador pode ser identificado. O histórico da aba pode ficar desatualizado se outro cliente modificar a tarefa. A listagem completa requer uma consulta por criador.
- O login fornece token e expiração. A interface mostra o e-mail utilizado e identifica o usuário por respostas da API quando disponíveis. Enquanto a autoria for desconhecida, mostra apenas a ação de consulta. O servidor valida cada mutação.
- A atribuição usa o UUID do destinatário. O cadastro informa esse identificador, e os detalhes da tarefa exibem os identificadores completos. A API não fornece diretório de pessoas, consulta de perfil ou remoção de responsável.
- O contrato permite alterar o prazo e preservar o existente. Limpar um prazo já definido exige suporte a valor nulo.
- A lista ilustrativa da tela de entrada reproduz o protótipo. Cadastro, autenticação e tarefas usam a API. Contas de demonstração não integram o contrato.
