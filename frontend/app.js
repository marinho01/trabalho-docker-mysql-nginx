// Importante: chamamos /api/users (caminho relativo), nao um IP/porta fixo.
// Isso garante que o Nginx (que recebe a requisicao do navegador) eh quem
// decide para onde rotear - exatamente o papel do proxy reverso no trabalho.
const API_URL = '/api/users';

const form = document.getElementById('user-form');
const nameInput = document.getElementById('name');
const emailInput = document.getElementById('email');
const messageEl = document.getElementById('message');
const tableEl = document.getElementById('users-table');
const tbody = document.getElementById('users-body');
const emptyEl = document.getElementById('empty');

function showMessage(text, type) {
  messageEl.textContent = text;
  messageEl.className = type;
}

function formatDate(isoString) {
  const d = new Date(isoString);
  return d.toLocaleString('pt-BR');
}

async function loadUsers() {
  try {
    const res = await fetch(API_URL);
    const users = await res.json();

    if (!Array.isArray(users) || users.length === 0) {
      tableEl.style.display = 'none';
      emptyEl.style.display = 'block';
      return;
    }

    tbody.innerHTML = '';
    users.forEach((u) => {
      const tr = document.createElement('tr');
      tr.innerHTML = `
        <td>${u.id}</td>
        <td>${u.name}</td>
        <td>${u.email}</td>
        <td>${formatDate(u.created_at)}</td>
      `;
      tbody.appendChild(tr);
    });

    tableEl.style.display = 'table';
    emptyEl.style.display = 'none';
  } catch (err) {
    showMessage('Erro ao carregar usuarios. A API esta no ar?', 'error');
  }
}

form.addEventListener('submit', async (e) => {
  e.preventDefault();
  showMessage('', '');

  const payload = {
    name: nameInput.value.trim(),
    email: emailInput.value.trim(),
  };

  try {
    const res = await fetch(API_URL, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    });

    const data = await res.json();

    if (!res.ok) {
      showMessage(data.error || 'Erro ao cadastrar usuario.', 'error');
      return;
    }

    showMessage('Usuario cadastrado com sucesso!', 'success');
    form.reset();
    loadUsers();
  } catch (err) {
    showMessage('Erro de conexao com a API.', 'error');
  }
});

loadUsers();
