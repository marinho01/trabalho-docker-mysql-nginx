const mysql = require('mysql2/promise');

const DB_HOST = process.env.DB_HOST || 'mysql';
const DB_USER = process.env.DB_USER || 'appuser';
const DB_PASSWORD = process.env.DB_PASSWORD || 'apppassword';
const DB_NAME = process.env.DB_NAME || 'usersdb';
const DB_PORT = process.env.DB_PORT || 3306;

let pool;

async function getPool() {
  if (pool) return pool;
  pool = mysql.createPool({
    host: DB_HOST,
    user: DB_USER,
    password: DB_PASSWORD,
    database: DB_NAME,
    port: DB_PORT,
    waitForConnections: true,
    connectionLimit: 10,
  });
  return pool;
}

// O container da API costuma iniciar antes do MySQL estar pronto para aceitar
// conexoes. Esta funcao tenta conectar repetidamente em vez de falhar de cara.
async function connectWithRetry(maxRetries = 15, delayMs = 2000) {
  for (let attempt = 1; attempt <= maxRetries; attempt++) {
    try {
      const p = await getPool();
      const conn = await p.getConnection();
      await conn.ping();
      conn.release();
      console.log('Conectado ao MySQL com sucesso.');
      return p;
    } catch (err) {
      console.log(`Tentativa ${attempt}/${maxRetries} de conexao com o MySQL falhou: ${err.message}`);
      await new Promise((resolve) => setTimeout(resolve, delayMs));
    }
  }
  throw new Error('Nao foi possivel conectar ao MySQL apos varias tentativas.');
}

module.exports = { getPool, connectWithRetry };
