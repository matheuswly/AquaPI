# AquaPI — Monitoramento Inteligente da Qualidade da Água

## Sobre o projeto

O AquaPI é um protótipo de aplicação web voltado ao monitoramento e à análise da qualidade da água em viveiros de carcinicultura, com foco nos produtores de camarão do litoral do Piauí.

O projeto busca auxiliar produtores e técnicos no acompanhamento de parâmetros da água que influenciam diretamente a saúde dos camarões e a produtividade dos viveiros.

Entre os principais desafios abordados estão as alterações dos parâmetros da água, especialmente a redução do oxigênio dissolvido durante o período noturno.

## Objetivos

- Facilitar o acompanhamento das condições da água dos viveiros.
- Registrar e consultar medições de qualidade da água.
- Auxiliar na identificação de possíveis situações de risco.
- Disponibilizar informações e orientações aos produtores.
- Utilizar recursos de inteligência artificial como apoio à interação e à análise.

## Arquitetura do sistema

O AquaPI utiliza uma arquitetura cliente-servidor, organizada em três camadas principais.

### 1. Frontend

Desenvolvido com HTML, CSS e JavaScript.

É responsável pela interface e pela interação com os usuários, permitindo consultar produtos, realizar pedidos, registrar medições e acessar as funcionalidades de monitoramento.

A comunicação com o backend acontece por meio de requisições HTTP, utilizando JSON para transmissão de informações.

### 2. Backend

Desenvolvido em Node.js.

Responsável por:

- Receber as requisições HTTP.
- Validar os dados recebidos.
- Aplicar regras de negócio.
- Executar consultas SQL.
- Intermediar a comunicação entre a interface e o banco de dados.

### 3. Banco de dados

O projeto utiliza PostgreSQL hospedado na plataforma Neon.

A comunicação é realizada através da biblioteca `pg`, que disponibiliza um pool de conexões para o gerenciamento das operações com o banco.

Inicialmente, o projeto utilizava SQLite, com armazenamento local. A migração para PostgreSQL permitiu centralizar os dados na nuvem e facilitar o desenvolvimento colaborativo em diferentes máquinas.

## Tecnologias utilizadas

| Tecnologia | Finalidade |
|---|---|
| HTML | Estrutura da interface |
| CSS | Estilização |
| JavaScript | Interatividade e lógica da aplicação |
| Node.js | Execução do backend |
| PostgreSQL | Gerenciamento do banco de dados relacional |
| Neon | Hospedagem do PostgreSQL na nuvem |
| pg | Comunicação entre Node.js e PostgreSQL |
| Gemini API | Integração da assistente virtual Lia |

## Estrutura do banco de dados

O banco de dados possui quatro entidades principais: `clientes`, `produtos`, `pedidos` e `leituras`.

### Tabela `clientes`

Armazena informações dos clientes cadastrados.

Principais atributos:
- `id`: chave primária.
- `nome`: nome do cliente.
- `email`: endereço de e-mail, com restrição de unicidade.

### Tabela `produtos`

Armazena informações dos produtos disponíveis.

Principais atributos:
- `id`: chave primária.
- `nome`: nome do produto.
- `descricao`: descrição do produto.
- Valor monetário armazenado em centavos.

O armazenamento de valores inteiros em centavos evita problemas de precisão associados à utilização de números de ponto flutuante em operações monetárias.

### Tabela `pedidos`

Armazena os pedidos realizados pelos clientes.

Principais atributos:
- `id`: chave primária e identificador utilizado como protocolo.
- `cliente_id`: chave estrangeira relacionada à tabela `clientes`.
- `produto_id`: chave estrangeira relacionada à tabela `produtos`.
- `status`: situação do pedido.
- `criado_em`: data de criação.

Os pedidos podem assumir os estados `aberto` ou `cancelado`.

O cancelamento modifica o status do pedido, preservando seu histórico.

### Tabela `leituras`

Responsável pelo armazenamento das medições relacionadas à qualidade da água.

Principais atributos:
- `id`: identificador da leitura.
- `viveiro`: identificação numérica do viveiro.
- `oxigenio`: nível de oxigênio.
- `temperatura`: temperatura da água.
- `ph`: nível de pH.
- `salinidade`: salinidade da água.
- `amonia`: concentração de amônia.
- `criado_em`: data e horário do registro.

Na implementação atual, os viveiros são identificados pelos números 1, 2 e 3.

A tabela não possui relacionamento direto com as entidades comerciais.

## Relacionamentos

A tabela `pedidos` estabelece dois relacionamentos principais:

- `clientes` → `pedidos`: relacionamento de um para muitos (1:N).
- `produtos` → `pedidos`: relacionamento de um para muitos (1:N).

Um cliente pode realizar vários pedidos, enquanto cada pedido está associado a um único cliente.

Da mesma forma, um produto pode aparecer em diferentes pedidos, mas cada pedido está associado a um único produto na modelagem atual.

A separação das entidades contribui para reduzir redundâncias e preservar a integridade das informações.

## Integridade e validação dos dados

O projeto utiliza restrições do PostgreSQL para preservar a consistência das informações.

Entre elas:

- `PRIMARY KEY`: identifica exclusivamente cada registro.
- `FOREIGN KEY`: estabelece relacionamentos entre tabelas.
- `UNIQUE`: impede duplicidade em atributos específicos.
- `NOT NULL`: impede valores nulos em campos obrigatórios.
- `CHECK`: estabelece condições que os valores precisam atender.
- `DEFAULT`: define valores padrão para determinados atributos.

Além das restrições do banco, o backend realiza validações antes de executar operações de inserção e atualização.

## Registro e consulta de leituras

As medições podem ser registradas manualmente através da interface.

Antes de armazenar os dados, o backend verifica se:
- O viveiro informado pertence ao conjunto permitido.
- Os parâmetros recebidos são valores numéricos finitos.
- Os valores estão dentro dos intervalos de entrada definidos pela aplicação.

Os limites de entrada são:

| Parâmetro | Intervalo permitido |
|---|---:|
| Viveiro | 1, 2 ou 3 |
| Oxigênio | 0 a 30 |
| Temperatura | 0 a 55 |
| pH | 0 a 14 |
| Salinidade | 0 a 80 |
| Amônia | 0 a 50 |

Esses limites representam validações de entrada da aplicação, não necessariamente as condições ideais para o cultivo.

Exemplo de consulta ao histórico:

```sql
SELECT * FROM leituras
WHERE viveiro = $1
ORDER BY id DESC
LIMIT 10;
```

A consulta filtra as leituras pelo viveiro, ordena os registros pelo identificador em ordem decrescente e limita o resultado aos dez registros mais recentes por identificador.

## API e endpoints

A comunicação entre frontend e backend é realizada por meio de uma API HTTP.

| Método | Endpoint | Finalidade |
|---|---|---|
| GET | `/api/produtos` | Listar produtos |
| POST | `/api/produtos` | Cadastrar produto |
| GET | `/api/pedidos` | Listar pedidos por status |
| POST | `/api/pedidos` | Criar pedido |
| POST | `/api/pedidos/consulta` | Consultar pedido individual |
| PATCH | `/api/pedidos/cancelamento` | Cancelar pedido |
| GET | `/api/leituras` | Consultar leituras |
| POST | `/api/leituras` | Registrar leitura |
| POST | `/api/chat` | Interagir com a assistente |

### Códigos HTTP utilizados

| Código | Significado |
|---|---|
| 200 | Operação realizada com sucesso |
| 201 | Recurso criado |
| 400 | Requisição inválida |
| 404 | Recurso não encontrado |
| 409 | Conflito com o estado atual do recurso |

O método PATCH é utilizado no cancelamento para modificar o status do pedido sem realizar sua exclusão física.

## Operações SQL e técnicas utilizadas

### CTE — Common Table Expression

O projeto utiliza CTE por meio da cláusula `WITH` para organizar operações SQL que envolvem mais de uma etapa.

### UPSERT

Na criação de pedidos, o sistema utiliza `ON CONFLICT` para tratar situações em que o e-mail do cliente já está cadastrado.

Exemplo da operação:

```sql
WITH cliente AS (
    INSERT INTO clientes (nome, email)
    VALUES ($1, $2)
    ON CONFLICT (email)
    DO UPDATE SET nome = EXCLUDED.nome
    RETURNING id
)
INSERT INTO pedidos (cliente_id, produto_id)
SELECT id, $3 FROM cliente
RETURNING id;
```

Essa operação permite inserir um novo cliente ou atualizar o nome de um cliente existente, recuperando seu identificador para criar o pedido associado.

O `RETURNING` retorna o identificador gerado pela operação.

### JOIN

O JOIN permite recuperar informações distribuídas em diferentes tabelas.

Exemplo:

```sql
SELECT
    p.id,
    c.nome AS cliente,
    pr.nome AS produto,
    p.status
FROM pedidos AS p
JOIN clientes AS c
    ON c.id = p.cliente_id
JOIN produtos AS pr
    ON pr.id = p.produto_id
WHERE p.id = $1::bigint
    AND c.email = $2;
```

A consulta utiliza os relacionamentos entre pedidos, clientes e produtos para recuperar informações de uma solicitação.

### Consultas parametrizadas

O projeto utiliza parâmetros como `$1`, `$2` e `$3` nas consultas SQL.

Os valores são enviados separadamente das instruções SQL através do driver `pg`, reduzindo o risco de SQL Injection.

## Índices e desempenho

O projeto documenta um índice composto para a tabela `pedidos`:

```sql
CREATE INDEX IF NOT EXISTS
idx_pedidos_status_data
ON pedidos (
    status,
    criado_em DESC,
    id DESC
);
```

O índice foi planejado para auxiliar consultas que filtram os pedidos pelo status e ordenam os resultados pela data de criação e pelo identificador.

A utilização de índices pode melhorar o desempenho de determinadas consultas, mas também possui custos de armazenamento e manutenção durante operações de escrita.

**Observação:** a demonstração de desempenho documentada utiliza SQLite. A comprovação do comportamento do índice no PostgreSQL do Neon depende de uma análise específica com `EXPLAIN ANALYZE`.

## Segurança

O AquaPI utiliza diferentes mecanismos para proteger as operações e preservar a integridade dos dados.

Entre eles:

- Validação das informações no backend.
- Restrições de integridade no PostgreSQL.
- Consultas parametrizadas.
- Separação das credenciais do código-fonte.
- Utilização de variáveis de ambiente.

As credenciais de conexão devem permanecer em um arquivo `.env`, que deve ser ignorado pelo Git através do `.gitignore`.

Exemplo de variável:

```env
DATABASE_URL=sua_url_de_conexao
```

O exemplo não contém credenciais reais.

O protótipo ainda possui oportunidades de aprimoramento em autenticação, autorização e controle de acesso.

## Assistente virtual Lia

O AquaPI possui uma assistente virtual chamada Lia, integrada à API do Gemini.

A assistente utiliza informações contextuais sobre o AquaPI e seu catálogo de produtos para auxiliar os usuários durante a navegação.

O modelo padrão configurado no código é `gemini-2.5-flash`.

Quando a API externa não está configurada ou disponível, existe um mecanismo alternativo de respostas baseadas em regras.

A assistente virtual não deve ser confundida com o componente preditivo de qualidade da água: são funcionalidades distintas.

## Limitações da implementação atual

É importante distinguir o que já está implementado daquilo que representa uma evolução futura.

Na versão atual:

- O registro das medições pode ser realizado manualmente.
- Os viveiros são previamente identificados.
- Os resultados preditivos possuem caráter demonstrativo.
- A validação experimental com dados reais ainda é necessária.
- A assistente Lia possui integração com Gemini e respostas alternativas baseadas em regras.
- Não há comprovação de uma implementação completa de RAG.
- O protótipo não possui um sistema completo de autenticação e autorização.

## Evoluções previstas

Entre as possibilidades de evolução estão:

- Integração de sensores físicos com ESP32.
- Transmissão automatizada das medições.
- Utilização do protocolo MQTT para comunicação com dispositivos IoT.
- Aprimoramento da modelagem do banco de dados.
- Evolução dos mecanismos de segurança.
- Validação do sistema preditivo com dados reais de viveiros.

O MQTT é uma proposta futura, não uma funcionalidade implementada na versão documentada.

## Execução do projeto

O projeto utiliza Node.js no backend e PostgreSQL hospedado no Neon.

Para a execução, é necessário configurar a variável de ambiente `DATABASE_URL` com a URL de conexão do banco de dados.

Os comandos documentados para o projeto incluem:

```bash
npm install
npm start
```

Também existe o script:

```bash
npm run db:plan
```

A configuração completa de dependências, scripts e estrutura de diretórios deve ser conferida no `package.json` e nos arquivos atuais do repositório.

**Importante:** nunca compartilhe o arquivo `.env` ou publique credenciais de conexão.

## Considerações finais

O AquaPI representa uma proposta tecnológica de monitoramento e apoio à tomada de decisão na carcinicultura do litoral do Piauí.

A combinação de uma aplicação web, backend em Node.js e banco de dados PostgreSQL permite organizar e gerenciar informações relevantes para o acompanhamento dos viveiros.

O projeto também demonstra possibilidades de integração entre desenvolvimento web, banco de dados e inteligência artificial, mantendo a distinção entre funcionalidades implementadas e evoluções planejadas.

## Repositório

[GitHub — AquaPI](https://github.com/matheuswly/AquaPI)
