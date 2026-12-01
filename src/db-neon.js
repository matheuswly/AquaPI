import pg from 'pg';

export const db = new pg.Pool({
  connectionString: process.env.DATABASE_URL
});

export async function criarPedido(nome, email, produtoId) {
  const { rows } = await db.query(
    `WITH cliente AS (
      INSERT INTO clientes (nome, email)
      VALUES ($1, $2)
      ON CONFLICT (email) DO UPDATE SET nome = EXCLUDED.nome
      RETURNING id
    )
    INSERT INTO pedidos (cliente_id, produto_id)
    SELECT id, $3 FROM cliente
    RETURNING id`,
    [nome, email, produtoId]
  );

  return rows[0];
}