# Integração de Pedidos, Documentos e Exames

![CI](https://github.com/Dev-Haian/mobilemed-integracao/actions/workflows/ci.yml/badge.svg)

API em **Node.js (NestJS)** que relaciona três informações que chegam de sistemas diferentes e em qualquer ordem:

- **Pedido médico** (sistema hospitalar), com um ou mais exames solicitados;
- **Documento** anexo ao pedido (por exemplo, o pedido escaneado);
- **Exame** (chegada da imagem DICOM na plataforma).

A ligação entre o pedido e a imagem é feita pelo **AccessionNumber**. Quando os dois se encontram, o pedido fica **integrado** e os documentos dele são **vinculados** ao exame, dando ao médico o contexto para o laudo.

**Autor:** Haian Vilas Boas · [LinkedIn](https://www.linkedin.com/in/haian-vilas-boas-806647221/)

---

## Como rodar

### Com Docker (recomendado)

```bash
docker compose up --build
```

- API: http://localhost:3000
- Swagger: http://localhost:3000/docs

O Compose sobe a API e um PostgreSQL 17. A API só inicia depois que o banco estiver pronto (healthcheck).

### Sem Docker (banco em memória)

```bash
npm install
npm run build
DB_TYPE=sqljs LOG_PRETTY=true npm start
```

### Testes

```bash
npm test             # testes unitários e de integração (Jest + Supertest)
npm run test:cov     # com cobertura
```

Os testes sobem a aplicação inteira com um banco em memória novo a cada cenário, então não precisam de Docker nem de PostgreSQL. O GitHub Actions roda os testes e, em seguida, sobe o `docker compose` e executa o fluxo completo contra a API real.

---

## Endpoints

| Método | Rota | O que faz |
|---|---|---|
| POST | `/pedidos` | Recebe um pedido. **201** se é novo; **200** se já existia (adiciona só os exames novos). |
| POST | `/documentos` | Recebe um documento. **201** criado; **409** se for duplicado. |
| POST | `/exames` | Simula a chegada de um exame. **201** na primeira vez; **200** se reenviado. |
| GET | `/pedidos/:codigoPedido` | Consulta o pedido, seus exames e se está integrado. **404** se não existe. |
| GET | `/documentos/:codigoPedido` | Lista os documentos do pedido e os exames vinculados a cada um. **200** com `[]` se não há. |
| GET | `/exames/:accessionNumber` | Consulta o exame e os documentos vinculados. **404** se não existe. |

A documentação interativa, com exemplos, fica no **Swagger** (`/docs`).

### Exemplo de fluxo

```bash
# 1. Pedido chega (ainda sem imagem) -> Integrado: false
curl -XPOST localhost:3000/pedidos -H 'content-type: application/json' -d '{
  "CodigoPedido": 616, "NomePaciente": "ALEFHER MONTONI DE ALMEIDA", "DataNascimento": "19970601",
  "Sexo": "M", "CodUnidade": 104,
  "Exames": [{ "CodigoItemPedido": 930, "AccessionNumber": "930", "Modalidade": "CR", "NomeProcedimento": "RX ANTEBRACO ESQUERDO" }]
}'

# 2. Documento chega -> fica pendente (Integrado: false)
curl -XPOST localhost:3000/documentos -H 'content-type: application/json' -d '{
  "CodigoDocumento": 251, "CodigoPedido": 616, "NomeDocumento": "PEDIDO", "Documento": "SGVsbG8="
}'

# 3. Imagem chega -> pedido vira integrado e o documento é vinculado ao exame
curl -XPOST localhost:3000/exames -H 'content-type: application/json' -d '{
  "AccessionNumber": "930", "NomePaciente": "ALEFHER MONTONI DE ALMEIDA", "Modalidade": "CR", "Status": "NOVO"
}'
```

---

## Regras de negócio e como foram implementadas

| Regra | Onde |
|---|---|
| Pedido salvo pelo `CodigoPedido`; ao reenviar, adiciona só exames que ainda não existem | `PedidosService.receber` |
| Pedido integrado se já existe exame com algum `AccessionNumber` dele | `VinculacaoService.existeExameParaPedido` |
| Documento único por `CodigoDocumento` + `CodigoPedido` (409 se duplicado) | `DocumentosService.receber` + índice único no banco |
| Documento de pedido integrado é vinculado aos exames e marcado como integrado | `VinculacaoService.vincularDocumentosDoPedido` |
| Chegada de exame integra os pedidos com o mesmo `AccessionNumber` e vincula documentos pendentes | `ExamesService.receber` |

### Casos mínimos cobertos pelos testes

| # | Cenário | Resultado | Teste |
|---|---|---|---|
| 1 | Pedido chega sem exame correspondente | salvo como não integrado | ✅ |
| 2 | Pedido chega e já existe exame | salvo como integrado | ✅ |
| 3 | Documento chega para pedido não integrado | salvo, sem vínculo | ✅ |
| 4 | Depois chega o exame | pedido integrado e documento vinculado | ✅ |
| 5 | Pedido chega de novo com exame novo | adiciona só o novo | ✅ |
| 6 | Documento duplicado | 409 Conflict | ✅ |

Além desses, há testes para: documento que chega **antes do pedido e do exame**, documento para pedido já integrado, mesmo `CodigoDocumento` em pedidos diferentes, exame reenviado, exame sem pedido, pedido com dois exames, 404 nas consultas e validação de entrada (formato da data, sexo, base64, campos obrigatórios e campos desconhecidos). São **25 testes** no total.

---

## Decisões técnicas

**NestJS com camadas separadas.** Cada recurso tem `controller` (HTTP), `service` (regra) e `entity` (persistência). Os controllers só traduzem HTTP; não há regra de negócio neles.

**Regra de integração em um só lugar (`VinculacaoService`).** As três entradas (pedido, documento e exame) precisam da mesma lógica de vinculação. Centralizar evita três versões da mesma regra e garante que **o resultado final é o mesmo seja qual for a ordem de chegada**. A vinculação é **idempotente**: chamar duas vezes não duplica vínculos.

**Transação por requisição.** Cada `POST` roda dentro de uma transação: ou salva o pedido e atualiza os vínculos juntos, ou não salva nada. Isso evita estados pela metade, como um pedido integrado com documentos não vinculados.

**Duplicidade com duas barreiras.** O serviço verifica antes de inserir e devolve 409 com uma mensagem clara. O índice único no banco é a segunda barreira, para o caso de duas requisições iguais chegarem ao mesmo tempo. O filtro de erros também converte essa violação em 409.

**Documento sem chave estrangeira para o pedido.** Em integração, o documento pode chegar antes do pedido. Por isso o `CodigoPedido` do documento é uma referência lógica, e o documento fica pendente até o pedido e o exame chegarem.

**Contrato em PascalCase.** Entrada e saída usam os mesmos nomes do sistema de origem (`CodigoPedido`, `AccessionNumber`), para que quem integra não precise lidar com dois formatos. Internamente, o código usa camelCase.

**Validação na entrada.** `class-validator` com `whitelist` e `forbidNonWhitelisted`: campos obrigatórios, `DataNascimento` no formato `AAAAMMDD` (o mesmo do DICOM), `Sexo` em `M`, `F` ou `O`, e `Documento` em base64 válido. Campos desconhecidos são recusados com 400.

**Erros padronizados e seguros.** Um filtro global devolve sempre `statusCode`, `error`, `message`, `path` e `timestamp`, **sem stack trace nem SQL**. O detalhe completo vai só para o log do servidor.

**Logs estruturados (pino).** Logs em JSON com um id por requisição e eventos de negócio nomeados (`pedido_criado`, `documento_vinculado`, `exame_sem_pedido`, `documento_duplicado`). Isso permite filtrar e criar alertas em ferramentas de observabilidade. **O corpo das requisições não é logado**, porque contém dados de paciente e documentos (LGPD).

**Banco.** PostgreSQL no Docker. Para os testes e para rodar sem Docker, `DB_TYPE=sqljs` usa um banco em memória, sem dependência nativa.

---

## Premissas e simplificações

- **Pedido reenviado** não altera os dados do paciente já salvos; só adiciona exames. Um exame é considerado já existente se o `CodigoItemPedido` **ou** o `AccessionNumber` já estiverem no pedido.
- **Integrado é um estado que não volta atrás**: uma vez integrado, o pedido continua integrado.
- **Documento de pedido integrado** é vinculado a todos os exames do pedido que já chegaram. Se outro exame do mesmo pedido chegar depois, ele também recebe o vínculo.
- **Documento que chega antes do pedido** é aceito e fica pendente até o pedido e o exame chegarem.
- **Exame reenviado** é idempotente: atualiza nome, modalidade e status e responde 200, sem duplicar.
- **Exame sem pedido** é salvo e gera um log de alerta (`exame_sem_pedido`). Quando o pedido chegar, ele já nasce integrado.
- `GET /documentos/:codigoPedido` responde **200 com lista vazia** quando não há documentos, em vez de 404.
- `synchronize: true` no TypeORM cria as tabelas automaticamente. **Em produção, eu usaria migrations.**
- Conforme o enunciado, ficaram de fora: parsing real de DICOM, HL7, autenticação, mensageria, AWS, storage real dos anexos (o base64 fica no banco) e controle de concorrência além do índice único.

## O que eu faria em seguida

- **Migrations** no lugar do `synchronize`.
- **Fila ou mensageria** para receber os eventos, com reprocessamento em caso de falha.
- **Storage de objetos** (S3 ou similar) para os anexos, guardando no banco só a referência.
- **Health check** (`/health`) e métricas para monitorar o volume de pedidos não integrados.
- **Autenticação** entre os sistemas (token ou mTLS).

## Estrutura

```
src/
  pedidos/       controller, service, entidades (Pedido, ItemPedido) e DTO
  documentos/    controller, service, entidade e DTO
  exames/        controller, service, entidade e DTO
  integracao/    VinculacaoService: regras de integração compartilhadas (+ testes unitários)
  common/        filtro de erros, configuração do banco e mapeamento das respostas
  app.module.ts  módulos, logs e banco
  main.ts        bootstrap e Swagger
test/            testes de integração ponta a ponta (Jest + Supertest)
```
