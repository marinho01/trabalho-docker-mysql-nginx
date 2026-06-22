# Trabalho Prático — Docker, MySQL, Nginx e Wireshark

Infraestrutura simples com cadastro e listagem de usuários, composta por 3 serviços orquestrados via Docker Compose:

- **Frontend**: HTML/JS puro, servido pelo Nginx
- **API Backend**: Node.js + Express + mysql2 (rotas `POST /users` e `GET /users`)
- **Banco de dados**: MySQL 8 em container, não exposto ao host
- **Proxy reverso**: Nginx (`/` → frontend, `/api/` → API)

## Arquitetura

```
Navegador  →  Nginx (porta 80)  →  API (porta 3000, interna)  →  MySQL (porta 3306, interna)
                  │
                  └── serve arquivos estáticos do frontend
```

Só o Nginx tem porta exposta ao host. API e MySQL só são acessíveis pela rede interna do Docker Compose — isso é proposital, por segurança.

## Pré-requisitos

- Docker e Docker Compose instalados:
  - Windows/Mac: [Docker Desktop](https://www.docker.com/products/docker-desktop/)
  - Linux: Docker Engine + plugin `docker-compose`
- Wireshark instalado (para a etapa de análise de tráfego): https://www.wireshark.org/download.html
- Git instalado

## Passo a passo completo

### 1. Clonar o repositório

```bash
git clone <URL_DESTE_REPOSITORIO>
cd <pasta-do-repositorio>
```

### 2. Subir o ambiente

```bash
docker-compose up --build
```

Aguarde até aparecer no terminal:

```
mysql_db     | ... ready for connections
api_backend  | Conectado ao MySQL com sucesso.
api_backend  | API rodando na porta 3000
nginx_proxy  | ...
```

O MySQL pode levar alguns segundos para ficar pronto. A API tenta se reconectar automaticamente (não precisa reiniciar nada se aparecer "tentativa X/15 falhou" no início — é esperado).

Se quiser rodar em segundo plano: `docker-compose up --build -d`

### 3. Verificar que os 3 containers estão de pé

Em outro terminal:

```bash
docker ps
```

Você deve ver 3 containers rodando: `nginx_proxy`, `api_backend`, `mysql_db`.

### 4. Acessar a aplicação

Abra no navegador: **http://localhost**

Cadastre um usuário pelo formulário e veja ele aparecer na tabela de listagem.

### 5. Testar a API manualmente (opcional, via terminal)

```bash
# Listar usuários
curl http://localhost/api/users

# Cadastrar usuário
curl -X POST http://localhost/api/users \
  -H "Content-Type: application/json" \
  -d '{"name":"Seu Nome","email":"seu@email.com"}'
```

Respostas esperadas: `201` ao cadastrar, `200` ao listar, `400` se faltar campo, `409` se o e-mail já existir.

### 6. Capturar e analisar tráfego com Wireshark

**Passo a passo:**

1. Abra o Wireshark.
2. Selecione a interface de **loopback** (`Loopback` no Windows/Mac, `lo` no Linux). É nela que passa o tráfego para `http://localhost`.
3. Use o filtro `http` na barra de filtros para limpar o ruído.
4. Clique em **Start Capturing**.
5. No navegador, acesse `http://localhost`, cadastre um usuário e atualize a listagem.
6. Volte ao Wireshark e clique em **Stop**.
7. Identifique pelo menos 3 pacotes distintos para comentar no documento, por exemplo:
   - O handshake TCP (SYN, SYN-ACK, ACK) na porta 80.
   - Um pacote `GET /api/users HTTP/1.1`.
   - Um pacote `POST /api/users HTTP/1.1` com o corpo JSON do cadastro.
8. Para cada pacote, anote: protocolo, IP de origem/destino, porta, e o que ele representa no fluxo da aplicação.
9. Tire pelo menos 2 prints de tela das capturas (mínimo exigido no documento).

**Observação importante para o relatório:** o tráfego está em HTTP puro (sem TLS) — é proposital para fins didáticos deste trabalho, mas vale comentar isso na seção de "interpretação geral do tráfego" como ponto de atenção de segurança.

**Limitação a mencionar (opcional, mas mostra que você entende a rede):** essa captura mostra o tráfego entre o seu navegador e o Nginx. O tráfego *interno* entre os containers (Nginx↔API, API↔MySQL) passa pela rede bridge do Docker e não aparece nessa captura do host. Para capturar isso também, seria necessário rodar `tcpdump` dentro dos containers (`docker exec -it api_backend sh`, se a imagem tiver a ferramenta) ou usar `docker network inspect` para entender a topologia.

### 7. Parar o ambiente

```bash
docker-compose down          # para os containers, mantém os dados do banco
docker-compose down -v       # para os containers e apaga os dados do banco (reset completo)
```

## Estrutura do projeto

```
.
├── docker-compose.yml
├── README.md
├── api/
│   ├── Dockerfile
│   ├── package.json
│   ├── index.js
│   └── db.js
├── frontend/
│   ├── index.html
│   └── app.js
├── nginx/
│   └── default.conf
├── mysql/
│   └── init.sql
└── docs/
    └── diagrama-arquitetura.png
```

## Variáveis de ambiente (já configuradas no docker-compose.yml)

| Variável | Serviço | Descrição |
|---|---|---|
| `MYSQL_ROOT_PASSWORD` | mysql | Senha do usuário root do MySQL |
| `MYSQL_DATABASE` | mysql | Nome do banco criado na inicialização |
| `MYSQL_USER` / `MYSQL_PASSWORD` | mysql | Usuário de aplicação criado na inicialização |
| `DB_HOST`, `DB_USER`, `DB_PASSWORD`, `DB_NAME`, `DB_PORT` | api | Credenciais usadas pela API para conectar ao MySQL |

Não é necessário criar nenhum arquivo `.env` — tudo já está declarado no `docker-compose.yml` para fins didáticos deste trabalho.

## Segurança

- A porta do MySQL **não é exposta** ao host — só é acessível pela rede interna do Docker Compose.
- A porta da API **não é exposta** ao host — todo o tráfego externo passa obrigatoriamente pelo Nginx.
- A comunicação atual é em **HTTP puro** (sem TLS), adequada para fins didáticos deste trabalho, mas não recomendada em produção.

## Checklist antes de entregar o trabalho

- [ ] `docker-compose up --build` sobe sem erro do zero
- [ ] Cadastro e listagem funcionam pelo navegador
- [ ] Repositório está **público** no GitHub (ou compartilhado com o professor)
- [ ] Este README está no repositório
- [ ] Capturas do Wireshark feitas e comentadas no documento (mín. 3 pacotes, mín. 2 prints)
- [ ] Vídeo gravado (máx. 10 minutos) mostrando: `docker-compose up`, uso da API, página web, configuração do Nginx, análise no Wireshark
- [ ] Links do Git e do vídeo preenchidos no documento
- [ ] Nome e matrícula preenchidos no documento