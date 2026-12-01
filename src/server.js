import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { extname } from 'node:path';
import { parseArgs } from 'node:util';
import { criarPedido, db } from './db-neon.js';
import { responder } from './assistente.js';

const tipos = {
  '.html': 'text/html; charset=utf-8', '.css': 'text/css; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8', '.svg': 'image/svg+xml',
  '.webp': 'image/webp', '.png': 'image/png', '.jpg': 'image/jpeg'
};
async function listarProdutos() {
  const { rows } = await db.query(
    'SELECT id, nome, descricao, centavos FROM produtos ORDER BY id'
  );
  return rows;
}

async function consultarPedido(id, email) {
  const { rows } = await db.query(`
    SELECT pedidos.id, clientes.nome AS cliente, produtos.nome AS produto,
           pedidos.status, pedidos.criado_em
    FROM pedidos
    JOIN clientes ON clientes.id = pedidos.cliente_id
    JOIN produtos ON produtos.id = pedidos.produto_id
    WHERE pedidos.id = $1::bigint AND clientes.email = $2
  `, [id, email]);

  return rows[0];
}
const emailValido = email => email.length <= 160 && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
const limpar = valor => typeof valor === 'string' ? valor.trim() : '';
const falha = (status, mensagem) => Object.assign(new Error(mensagem), { status });

async function lerJson(req) {
  if (!req.headers['content-type']?.startsWith('application/json')) {
    throw falha(415, 'Envie um objeto JSON.');
  }
  let tamanho = 0;
  const partes = [];
  for await (const parte of req.iterator({ destroyOnReturn: false })) {
    tamanho += parte.length;
    if (tamanho > 8192) {
      req.resume();
      throw falha(413, 'Dados acima do limite.');
    }
    partes.push(parte);
  }
  try {
    const dados = JSON.parse(Buffer.concat(partes).toString());
    if (dados && typeof dados === 'object' && !Array.isArray(dados)) return dados;
  } catch {
    throw falha(400, 'JSON inválido.');
  }
  throw falha(400, 'Envie um objeto JSON.');
}

const servidor = createServer(async (req, res) => {
  const { pathname: caminho, searchParams: busca } = new URL(req.url, 'http://localhost');
  const json = (status, dados) => {
    res.writeHead(status, { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' });
    res.end(JSON.stringify(dados));
  };
  res.setHeader('X-Content-Type-Options', 'nosniff');
  try {
        if (req.method === 'GET' && caminho === '/api/produtos') {
      return json(200, await listarProdutos());
    }

    if (req.method === 'POST' && caminho === '/api/produtos') {
      const { nome, descricao, centavos } = await lerJson(req);
      const titulo = limpar(nome);
      const texto = limpar(descricao);
      if (titulo.length < 2 || titulo.length > 60 || texto.length < 4 ||
          texto.length > 200 || !Number.isInteger(centavos) ||
          centavos < 0 || centavos > 1000000) {
        return json(400, { erro: 'Revise nome, descrição e valor em centavos.' });
      }
      const { rows: [produto] } = await db.query(`
        INSERT INTO produtos (nome, descricao, centavos)
        VALUES ($1, $2, $3)
        ON CONFLICT (nome) DO NOTHING
        RETURNING id
      `, [titulo, texto, centavos]);
      return produto
        ? json(201, produto)
        : json(409, { erro: 'Já existe um plano com esse nome.' });
    }

    if (caminho === '/api/pedidos' && req.method === 'POST') {
      const dados = await lerJson(req);
      const nome = limpar(dados.nome);
      const email = limpar(dados.email).toLowerCase();
      if (nome.length < 2 || nome.length > 80 || !emailValido(email) ||
          !Number.isSafeInteger(dados.produto)) {
        return json(400, { erro: 'Revise o nome, o e-mail e o plano.' });
      }
      const produto = await db.query(
        'SELECT id FROM produtos WHERE id = $1::bigint', [dados.produto]
      );
      if (produto.rowCount === 0) {
        return json(404, { erro: 'Plano indisponível.' });
      }
      return json(201, await criarPedido(nome, email, dados.produto));
    }

    if (caminho === '/api/pedidos' && req.method === 'GET') {
      const status = busca.get('status') || 'aberto';
      if (!['aberto', 'cancelado'].includes(status)) {
        return json(400, { erro: 'Status inválido.' });
      }
      const { rows } = await db.query(`
        SELECT id, criado_em, status FROM pedidos
        WHERE status = $1 ORDER BY criado_em DESC, id DESC LIMIT 100
      `, [status]);
      return json(200, rows);
    }

    if (caminho === '/api/pedidos/consulta' && req.method === 'POST') {
      const dados = await lerJson(req);
      const email = limpar(dados.email).toLowerCase();
      if (!Number.isSafeInteger(dados.id) || dados.id < 1 || !emailValido(email)) {
        return json(400, { erro: 'Informe protocolo e e-mail válidos.' });
      }
      const pedido = await consultarPedido(dados.id, email);
      return pedido
        ? json(200, pedido)
        : json(404, { erro: 'Pedido não encontrado.' });
    }

    if (caminho === '/api/pedidos/cancelamento' && req.method === 'PATCH') {
      const dados = await lerJson(req);
      const email = limpar(dados.email).toLowerCase();
      if (!Number.isSafeInteger(dados.id) || dados.id < 1 || !emailValido(email)) {
        return json(400, { erro: 'Informe protocolo e e-mail válidos.' });
      }
      const pedido = await consultarPedido(dados.id, email);
      if (!pedido) return json(404, { erro: 'Pedido não encontrado.' });

      const { rowCount } = await db.query(`
        UPDATE pedidos SET status = 'cancelado'
        WHERE id = $1 AND status = 'aberto'
      `, [pedido.id]);
      if (rowCount === 0) {
        return json(409, { erro: 'O pedido já está cancelado.' });
      }
      return json(200, { ...pedido, status: 'cancelado' });
    }

    if (caminho === '/api/leituras' && req.method === 'GET') {
      const viveiro = Number(busca.get('viveiro'));
      if (![1, 2, 3].includes(viveiro)) {
        return json(400, { erro: 'Selecione um viveiro.' });
      }
      const { rows } = await db.query(
        'SELECT * FROM leituras WHERE viveiro = $1 ORDER BY id DESC LIMIT 10',
        [viveiro]
      );
      return json(200, rows);
    }

    if (caminho === '/api/leituras' && req.method === 'POST') {
      const dados = await lerJson(req);
      const medidas = Object.entries({
        oxigenio: 30, temperatura: 55, ph: 14, salinidade: 80, amonia: 50
      });
      if (![1, 2, 3].includes(dados.viveiro) ||
          medidas.some(([campo, max]) =>
            !Number.isFinite(dados[campo]) || dados[campo] < 0 || dados[campo] > max
          )) {
        return json(400, { erro: 'Confira o viveiro e os valores da leitura.' });
      }
      const { rows: [leitura] } = await db.query(`
        INSERT INTO leituras (viveiro, oxigenio, temperatura, ph, salinidade, amonia)
        VALUES ($1, $2, $3, $4, $5, $6)
        RETURNING *
      `, [dados.viveiro, ...medidas.map(([campo]) => dados[campo])]);
      return json(201, leitura);
    }

    if (caminho === '/api/chat' && req.method === 'POST') {
      const dados = await lerJson(req);
      const mensagem = limpar(dados.mensagem);
      if (!mensagem || mensagem.length > 500) {
        return json(400, { erro: 'Digite entre 1 e 500 caracteres.' });
      }
      return json(200, await responder(mensagem, await listarProdutos()));
    
    }
    
    if (req.method === 'GET' && (caminho === '/' || /^\/(css|js|img)\/[a-zA-Z0-9.-]+$/.test(caminho))) {
      const arquivo = caminho === '/' ? 'index.html' : caminho.slice(1);
      const tipo = tipos[extname(arquivo)];
      if (!tipo) return json(404, { erro: 'Arquivo indisponível.' });
      const conteudo = await readFile(new URL('../public/' + arquivo, import.meta.url));
      res.writeHead(200, { 'Content-Type': tipo });
      return res.end(conteudo);
    }
    return json(404, { erro: 'Rota indisponível.' });
  } catch (error) {
    if (error.code === 'ENOENT') return json(404, { erro: 'Arquivo não encontrado.' });
    if (error.status) return json(error.status, { erro: error.message });
    console.error(error);
    return json(500, { erro: 'Falha ao concluir a operação.' });
  }
});

const { values } = parseArgs({
  options: { port: { type: 'string' }, host: { type: 'string' }, strictPort: { type: 'boolean' } }
});
const porta = Number(values.port ?? process.env.PORT ?? 3000);
servidor.listen(porta, values.host || '127.0.0.1', () => console.log('AquaPI em http://localhost:' + porta));
