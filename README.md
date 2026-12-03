# AquaPI

# AquaPI

Protótipo acadêmico de monitoramento da qualidade da água em viveiros de camarão, utilizando uma combinação de Hardware e Software. A demonstração tem como cenário Cajueiro da Praia (PI) e atende a tratadores, produtores e técnicos de campo.

**AV3 Interdisciplinar** · Desenvolvimento Web para IA e Banco de Dados · Instituto de Tecnologia (PIT)  
**Professor de Desenvolvimento Web para IA:** Tiago Martins Ribeiro

## Integrantes

- Matheus Wesley
- Antonio Hélio
- Renata Oliveira
- Willian Rafael

## Rodar no VS Code

Instale o **Node.js 24 LTS**. Extraia o ZIP e abra a pasta **AquaPI** no VS Code.

No terminal integrado, execute:

```bash
node --version
npm install
npm start
```

Abra [**http://localhost:3000**](http://localhost:3000) no navegador. Use o servidor do projeto para acessar a API e o banco de dados.

O projeto utiliza Node.js e PostgreSQL, com o driver `pg` para realizar a comunicação com o banco de dados hospedado no Neon. A conexão é configurada por meio da variável `DATABASE_URL` no arquivo `.env`.

Se a porta 3000 estiver ocupada, defina outra em `.env`, reinicie e abra a porta indicada no terminal.

Para interromper, pressione **Ctrl+C** no terminal.

## Banco de dados

O AquaPI utiliza **PostgreSQL**, hospedado na plataforma **Neon**, substituindo a versão inicial que utilizava um arquivo SQLite local.

A arquitetura funciona da seguinte maneira:

1. **Navegador:** exibe a interface, apresenta o catálogo e envia os formulários.
2. **Servidor Node.js:** recebe as requisições, valida os dados e executa os comandos SQL utilizando o driver `pg`.
3. **Neon:** hospeda o banco de dados PostgreSQL e armazena as informações do projeto.

A conexão com o banco é feita pelo servidor utilizando a variável de ambiente `DATABASE_URL`, configurada no arquivo `.env`. As credenciais não devem ser inseridas diretamente no código nem compartilhadas publicamente.

### Estrutura das tabelas

O banco de dados possui quatro tabelas principais:

| Tabela | Finalidade |
|---|---|
| `clientes` | Armazena os dados dos clientes, como nome e e-mail. |
| `produtos` | Armazena os planos disponíveis, com nome, descrição e preço. |
| `pedidos` | Registra as solicitações, relacionando clientes e produtos. |
| `leituras` | Armazena as medições de qualidade da água dos viveiros. |

### Relacionamentos

- Um cliente pode realizar vários pedidos.
- Um produto pode estar associado a vários pedidos.
- Cada pedido referencia um cliente e um produto por meio de chaves estrangeiras.
- A tabela `leituras` armazena as medições identificando diretamente o número do viveiro.

### Integridade dos dados

O projeto utiliza restrições para manter a consistência das informações:

- `PRIMARY KEY`: identifica exclusivamente cada registro.
- `FOREIGN KEY`: estabelece relacionamentos entre tabelas.
- `UNIQUE`: evita duplicidades em campos como e-mail e nome de plano.
- `NOT NULL`: impede que campos obrigatórios fiquem vazios.
- `CHECK`: restringe valores conforme as regras definidas para os dados.

Os preços dos planos são armazenados em centavos, evitando problemas de precisão com valores monetários. Por exemplo, `8900` representa R$ 89,00.

## Funcionalidades

| **Área** | **O que demonstrar** |
|---|---|
| Início e A solução | Identidade AquaPI, cenário da madrugada, público e cards em CSS Grid |
| Painel | Troca de viveiro, indicadores, projeções simuladas, alertas e ciclo de cultivo |
| Nova leitura | Validação e gravação de medidas fictícias. A nova leitura é exibida no histórico e nos indicadores |
| Planos e Pedidos | Catálogo PostgreSQL, solicitação sem cobrança, consulta por protocolo e e-mail e cancelamento |
| Assistente | Lia, persona de suporte ao site com integração Gemini e modo local de demonstração |

Os planos e cenários são fictícios. A linha tracejada no gráfico é uma referência do cenário acadêmico. Projeção, alertas e ciclo são demonstrativos. A confirmação do alerta dura a sessão da página. O protótipo não controla aeradores nem envia mensagens pelo WhatsApp.

## Ativar o Gemini

1. Copie `.env.example` para `.env` na raiz.
2. Preencha `GEMINI_API_KEY` com uma chave válida e mantenha `GEMINI_MODEL=gemini-2.5-flash`, ou escolha um modelo Gemini Flash compatível com a conta.
3. Configure também `DATABASE_URL` com a string de conexão do PostgreSQL hospedado no Neon.
4. Reinicie com `npm start` e pergunte à Lia **“Como solicito um plano?”**. O chat mostra **“Conectada ao Gemini”** após uma resposta bem-sucedida.

O navegador envia a pergunta ao servidor local. O servidor fornece persona e catálogo ao Gemini e retorna texto. A chave fica no servidor e é ignorada pelo Git. Envie somente perguntas fictícias porque a mensagem é transmitida ao provedor quando a integração está ativa. Sem chave, falta de rede ou falha no serviço, a interface identifica o modo demonstrativo local. Esse modo usa regras, sem geração por IA.

## Organização do projeto

```text
AquaPI/
├── public/
│   ├── index.html           # HTML semântico e diálogos
│   ├── css/
│   │   ├── base.css         # Variáveis, tipografia e foco
│   │   ├── layout.css       # Seções, Flexbox e Grid
│   │   ├── components.css   # Cards, botões, painel, formulários e chat
│   │   └── responsive.css   # Pontos de quebra de 850 px e 580 px
│   ├── js/                  # API, painel, pedidos e chat
│   └── img/                 # Ativos locais em WebP
├── src/                     # Servidor HTTP, módulo Gemini, PostgreSQL e EXPLAIN
├── sql/                     # Esquema, carga inicial e índice
├── docs/                    # Relatório, roteiro e evidências
├── .env.example
├── .gitignore
└── package.json
```

## Tecnologias e créditos

HTML5, CSS3, JavaScript em módulos, Node.js 24, PostgreSQL (Neon), driver `pg` e Gemini API.
