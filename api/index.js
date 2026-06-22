const express = require('express');
const cors = require('cors');
const { getPool, connectWithRetry } = require('./db');

const app = express();
const PORT = process.env.PORT || 3000;

app.use(cors());
app.use(express.json());

// Healthcheck simples - util para depurar se a API esta de pe
app.get('/health', (req, res) => {
  res.status(200).json({ status: 'ok' });
});

// R1: Cadastro de usuario
app.post('/users', async (req, res) => {
  try {
    const { name, email } = req.body;

    if (!name || !email) {
      return res.status(400).json({ error: 'Os campos "name" e "email" sao obrigatorios.' });
    }

    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(email)) {
      return res.status(400).json({ error: 'Email invalido.' });
    }

    const pool = await getPool();
    const [result] = await pool.query(
      'INSERT INTO users (name, email) VALUES (?, ?)',
      [name.trim(), email.trim().toLowerCase()]
    );

    const [rows] = await pool.query('SELECT id, name, email, created_at FROM users WHERE id = ?', [result.insertId]);

    return res.status(201).json(rows[0]);
  } catch (err) {
    if (err.code === 'ER_DUP_ENTRY') {
      return res.status(409).json({ error: 'Ja existe um usuario cadastrado com esse email.' });
    }
    console.error('Erro ao criar usuario:', err.message);
    return res.status(500).json({ error: 'Erro interno ao cadastrar usuario.' });
  }
});

// R1: Listagem de usuarios
app.get('/users', async (req, res) => {
  try {
    const pool = await getPool();
    const [rows] = await pool.query('SELECT id, name, email, created_at FROM users ORDER BY id DESC');
    return res.status(200).json(rows);
  } catch (err) {
    console.error('Erro ao listar usuarios:', err.message);
    return res.status(500).json({ error: 'Erro interno ao listar usuarios.' });
  }
});

// Rota inexistente
app.use((req, res) => {
  res.status(404).json({ error: 'Rota nao encontrada.' });
});

async function start() {
  try {
    await connectWithRetry();
    app.listen(PORT, () => {
      console.log(`API rodando na porta ${PORT}`);
    });
  } catch (err) {
    console.error('Falha fatal ao iniciar a API:', err.message);
    process.exit(1);
  }
}

start();
