# Implantação no Railway

Três serviços no mesmo projeto Railway: **Postgres**, **backend** e **frontend**. Os dois `Dockerfile` (em `backend/` e `frontend/`) foram testados localmente: build, subida, `GET /api/v1/health` e CORS.

## 1. Preparar o repositório

Os arquivos novos precisam estar no GitHub (o Railway publica a partir dele): `backend/Dockerfile`, `backend/.dockerignore`, `frontend/Dockerfile`, `frontend/nginx.conf.template`, `frontend/.dockerignore` e a mudança de `server.port` em `backend/src/main/resources/application.yml`. Faça *commit* e *push* do ramo que será publicado.

## 2. Criar o projeto

1. Em railway.com: **New Project** → **Deploy from GitHub repo** → escolha `Pe-rimetro`. Isso cria um primeiro serviço; use-o como backend.
2. No mesmo projeto: **New** → **Database** → **Add PostgreSQL**.

## 3. Serviço do backend

**Settings**
- **Root Directory:** `backend` (o Railway usa o `Dockerfile` dessa pasta).
- **Networking → Generate Domain** (anote a URL pública, ex.: `https://perimetro-api.up.railway.app`).
- **Volumes → New Volume**, *mount path* `/data/uploads` (guarda as fotos entre deploys).

**Variables** (os valores `${{Postgres.…}}` são referências ao serviço do banco; o nome `Postgres` é o do serviço criado no passo 2)

| Variável | Valor |
|---|---|
| `DB_HOST` | `${{Postgres.PGHOST}}` |
| `DB_PORT` | `${{Postgres.PGPORT}}` |
| `DB_NAME` | `${{Postgres.PGDATABASE}}` |
| `DB_USER` | `${{Postgres.PGUSER}}` |
| `DB_PASSWORD` | `${{Postgres.PGPASSWORD}}` |
| `JWT_SECRET` | texto aleatório com **32 caracteres ou mais** (o app não sobe sem isso) |
| `ADMIN_EMAIL` | e-mail do administrador |
| `ADMIN_SENHA` | senha do administrador |
| `FRONTEND_URL` | URL pública do frontend, **sem barra no final** (preencher no passo 5) |
| `RAILWAY_RUN_UID` | `0` (o volume monta como root; sem isso o app, que roda como usuário comum, não consegue gravar as fotos) |

`PORT` é definida pelo próprio Railway; `UPLOAD_DIR` já vem como `/data/uploads` no `Dockerfile`.

Gerar o `JWT_SECRET` (PowerShell): `-join ((48..57)+(65..90)+(97..122) | Get-Random -Count 48 | % {[char]$_})`

## 4. Serviço do frontend

1. **New** → **GitHub Repo** → o mesmo repositório (cria um segundo serviço).
2. **Settings → Root Directory:** `frontend`.
3. **Variables:** `VITE_API_URL` = `https://<url-do-backend>/api/v1`. Ela é gravada no código **durante o build**: se mudar depois, é preciso fazer um novo deploy do frontend.
4. **Networking → Generate Domain** (anote a URL).

## 5. Fechar o ciclo

Volte ao backend e defina `FRONTEND_URL` com a URL do frontend (passo 4). Sem isso o navegador bloqueia as chamadas por CORS. O backend reinicia sozinho.

## 6. Conferir

1. `https://<backend>/api/v1/health` deve devolver `"status":"UP","banco":"UP"`.
2. Abra o frontend, cadastre-se, entre, avalie um trecho e envie uma foto de ocorrência.
3. Entre com `ADMIN_EMAIL` para testar a moderação.
4. Faça um novo deploy do backend e confirme que a foto continua aparecendo (prova que o volume funciona).

## Limitações conhecidas

- **Uma instância só do backend:** o limite de tentativas de login fica na memória (ver ADR-017).
- **Fotos em disco (volume):** serve para demonstração; o armazenamento definitivo fora do disco está em aberto (ADR-015).
- **Banco sem *backup* automático** no plano básico: não trate os dados como definitivos.
- A geolocalização do navegador só funciona em HTTPS; o Railway já entrega HTTPS nos domínios gerados.
