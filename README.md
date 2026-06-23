# Trabalho Prático — Docker, MySQL, Nginx e Wireshark

**Aluno:** Rafael Da Silva Marinho — Matrícula 202411129
**Disciplina:** Segurança de Redes / Infraestrutura de Sistemas

## O que este projeto faz

Uma infraestrutura de 3 camadas, toda orquestrada por um único comando (`docker-compose up`), com cadastro e listagem de usuários:

```
Navegador  →  Nginx (porta 80)  →  API Node.js (porta 3000, interna)  →  MySQL (porta 3306, interna)
```

- O **Nginx** é a única porta exposta ao mundo externo. Ele serve a página web e redireciona `/api/` para a API.
- A **API** (Node.js + Express) tem duas rotas: `POST /users` (cadastra) e `GET /users` (lista).
- O **MySQL** guarda os usuários numa tabela. Não tem porta exposta — só a API fala com ele.

## Guia rápido para avaliação — onde encontrar cada critério

| Critério da rubrica | O que foi implementado | Onde verificar |
|---|---|---|
| **1. Arquitetura e Containers (0,8)** | 3 serviços definidos no Compose, com variáveis de ambiente e volume de persistência configurados | `docker-compose.yml` na raiz do repositório |
| **2. API Backend — CRUD de usuários (0,8)** | Rota `POST /users` valida campos, insere no banco e retorna `201`; rota `GET /users` lista e retorna `200`; tratamento de erros (`400`, `409`, `500`) | `api/index.js` e `api/db.js` |
| **3. Front-end + Nginx (0,8)** | Página HTML com formulário e listagem; `nginx.conf` redireciona `/` → front-end e `/api/` → API | `frontend/index.html`, `frontend/app.js`, `nginx/default.conf` |
| **4. Análise Wireshark (0,8)** | 4 pacotes capturados e comentados (POST, resposta 201, GET, resposta 200) + interpretação sobre segurança da comunicação | Seção 6 do documento `trabalho-docker-preenchido.docx` |
| **5. Documentação (0,8)** | Diagrama de arquitetura, descrição de portas, explicação dos containers, fluxo de comunicação, `nginx.conf` comentado, links de Git e vídeo | `trabalho-docker-preenchido.docx` (documento completo) |

## Como executar o projeto (passo a passo)

### Pré-requisitos
- Docker e Docker Compose instalados ([Docker Desktop](https://www.docker.com/products/docker-desktop/) no Windows/Mac, ou Docker Engine no Linux)

### Passos

1. Clone o repositório:
```bash
git clone https://github.com/marinho01/trabalho-docker-mysql-nginx.git
cd trabalho-docker-mysql-nginx
```

2. Suba o ambiente:
```bash
docker-compose up --build
```

3. Aguarde aparecer no terminal:
```
api_backend  | Conectado ao MySQL com sucesso.
api_backend  | API rodando na porta 3000
```
(O MySQL pode levar até 1-2 minutos na **primeira** execução, pois precisa criar o banco do zero. Nas próximas vezes é bem mais rápido.)

4. Acesse no navegador: **http://localhost**

5. Cadastre um usuário pelo formulário — ele aparece imediatamente na tabela de listagem abaixo.

### Testando a API por linha de comando (opcional)
```bash
curl http://localhost/api/users
curl -X POST http://localhost/api/users -H "Content-Type: application/json" -d '{"name":"Teste","email":"teste@teste.com"}'
```

### Parando o ambiente
```bash
docker-compose down
```

## Estrutura do projeto

```
.
├── docker-compose.yml      ← orquestra os 3 containers
├── README.md               ← este arquivo
├── api/                     ← API Node.js/Express
│   ├── Dockerfile
│   ├── index.js            ← rotas POST/GET /users
│   └── db.js                ← conexão com o MySQL
├── frontend/                ← página web
│   ├── index.html
│   └── app.js
├── nginx/
│   └── default.conf         ← proxy reverso
├── mysql/
│   └── init.sql             ← cria a tabela users
└── docs/
    └── diagrama-arquitetura.png
```

## Por que a porta da API e do MySQL não aparecem com `docker ps` mapeadas para o host

Isso é proposital, não esquecimento: o `docker-compose.yml` não define `ports:` para esses dois serviços. Só o Nginx tem `ports: ["80:80"]`. Essa é uma prática de segurança — quanto menos serviço acessível diretamente de fora do ambiente Docker, menor a superfície de ataque. Toda comunicação externa é obrigada a passar pelo Nginx.

## Limitação conhecida da captura de Wireshark

A captura foi feita na interface de loopback do host, então mostra o tráfego **Navegador ↔ Nginx**. O tráfego interno entre os containers (Nginx↔API, API↔MySQL) passa pela rede bridge isolada do Docker e não é visível nessa captura — isso está explicado na interpretação de tráfego dentro do documento.