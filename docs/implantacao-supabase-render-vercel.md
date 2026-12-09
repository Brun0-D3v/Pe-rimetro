# Implantação com Supabase, Render e Vercel

Três serviços, cada um com seu papel:

| Peça | Serviço | O que roda |
|---|---|---|
| Banco | **Supabase** | PostgreSQL (só o banco; o app não usa o resto do Supabase) |
| Backend | **Render** | Spring Boot, pelo `backend/Dockerfile` |
| Frontend | **Vercel** | Arquivos estáticos gerados pelo Vite (sem o `frontend/Dockerfile`, que é do Railway) |

> Planos gratuitos, limites e telas mudam com frequência. Os nomes de campos abaixo podem estar um pouco diferentes no painel; confira os limites atuais antes de depender deles.

**Ordem:** Supabase → Render → Vercel → voltar ao Render para fechar o CORS. O backend precisa do banco para subir, e o frontend precisa da URL do backend para ser construído.

## 1. Supabase (banco)

1. Em supabase.com: **New project**. Escolha uma região próxima (a mesma região do Render, se possível) e **guarde a senha do banco**: ela não é exibida de novo.
2. Com o projeto criado, clique em **Connect** (barra superior) e copie os dados do **Session pooler** (modo sessão, porta **5432**). Você terá algo como:
   - Host: `aws-0-<regiao>.pooler.supabase.com`
   - Porta: `5432`
   - Banco: `postgres`
   - Usuário: `postgres.<ref-do-projeto>` (com o ponto e o *ref*; não é só `postgres`)
3. Por que o *session pooler*: a conexão direta do Supabase costuma ser só IPv6 e o Render pode não alcançá-la. O modo transação (porta 6543) não combina com o Flyway e com o Hibernate; use o modo **sessão**.
4. Não crie tabelas à mão: o Flyway cria tudo na primeira subida do backend.

Valores que o Render vai receber:

| Variável | Valor |
|---|---|
| `DB_HOST` | host do *session pooler* |
| `DB_PORT` | `5432` |
| `DB_NAME` | `postgres` |
| `DB_USER` | `postgres.<ref-do-projeto>` |
| `DB_PASSWORD` | a senha do passo 1 |

## 2. Render (backend)

1. Em render.com: **New → Web Service → Build and deploy from a Git repository** → conecte o GitHub e escolha `Pe-rimetro`, branch `main`.
2. **Language:** `Docker`. **Root Directory:** `backend`. O Render usa o `Dockerfile` dessa pasta.
3. **Instance Type:** o plano gratuito, se disponível. Ele costuma ter pouca memória (512 MB) e **dorme após alguns minutos sem uso**; a primeira requisição depois disso pode demorar bastante.
4. **Environment Variables:**

   | Variável | Valor |
   |---|---|
   | `DB_HOST`, `DB_PORT`, `DB_NAME`, `DB_USER`, `DB_PASSWORD` | os valores do passo 1 |
   | `JWT_SECRET` | texto aleatório com **32 caracteres ou mais** (sem isso o app não sobe) |
   | `ADMIN_EMAIL` | e-mail do administrador |
   | `ADMIN_SENHA` | senha forte do administrador |
   | `FRONTEND_URL` | deixe em branco por enquanto (passo 4) |
   | `JAVA_TOOL_OPTIONS` | `-XX:MaxRAMPercentage=70 -Xss512k` (ajuda o Java a caber em 512 MB; ajuste se faltar memória) |

   Não defina `PORT`: o Render já define, e o `application.yml` lê essa variável.
5. **Advanced → Health Check Path:** `/api/v1/health`.
6. **Create Web Service.** O primeiro build demora (baixa o Maven e compila). Anote a URL pública, do tipo `https://perimetro-api.onrender.com`.
7. Confira: `https://<url-do-render>/api/v1/health` deve responder `"status":"UP","banco":"UP"`. No log do Render aparecem as migrações do Flyway.

Gerar o `JWT_SECRET` (PowerShell): `-join ((48..57)+(65..90)+(97..122) | Get-Random -Count 48 | % {[char]$_})`

## 3. Vercel (frontend)

1. Em vercel.com: **Add New → Project** → importe `Pe-rimetro`.
2. **Root Directory:** `frontend`. **Framework Preset:** `Vite` (o Build Command `npm run build` e o Output Directory `dist` já vêm certos).
3. **Environment Variables:** `VITE_API_URL` = `https://<url-do-render>/api/v1`. Ela é gravada no código **durante o build**: se mudar depois, faça **Redeploy**.
4. **Deploy.** Anote a URL de produção, do tipo `https://pe-rimetro.vercel.app`.
5. O arquivo `frontend/vercel.json` já reescreve qualquer rota para o `index.html`, para `/app`, `/entrar` etc. funcionarem ao recarregar a página.

## 4. Fechar o CORS

No Render, defina `FRONTEND_URL` com a URL de produção da Vercel, **sem barra no final** (ex.: `https://pe-rimetro.vercel.app`). O serviço reinicia sozinho. Sem isso o navegador bloqueia as chamadas ao backend.

Use sempre a URL de **produção**: as URLs de *preview* da Vercel (uma por commit) são diferentes e seriam bloqueadas.

## 5. Conferir

1. Abra o frontend. Se o backend estava dormindo, a primeira chamada demora; aguarde e recarregue.
2. Cadastre-se, entre, avalie um trecho e registre uma ocorrência **sem foto**.
3. Entre com `ADMIN_EMAIL` para testar a moderação.

## Limitações conhecidas

- **Fotos não persistem.** O Render gratuito não tem disco persistente: as fotos de ocorrência ficam em `/data/uploads` dentro do contêiner e **somem a cada deploy ou reinício**. Para uma demonstração, avise isso; para guardar de verdade é preciso mudar o código para um armazenamento de arquivos (por exemplo o Supabase Storage) e registrar uma ADR (a ADR-015 define o disco local hoje).
- **Backend dorme** no plano gratuito. Antes de uma apresentação, abra o `/api/v1/health` uns minutos antes para acordá-lo.
- **Uma instância só:** o limite de tentativas de login fica na memória (ADR-017).
- **Supabase gratuito pode pausar** um projeto sem uso por um período; é possível reativá-lo no painel.
- HTTPS já vem nos domínios gerados pelos três serviços (a geolocalização do navegador só funciona em HTTPS).

## Se algo der errado

| Sintoma | Causa provável |
|---|---|
| Backend não sobe e o log diz "JWT_SECRET ausente ou curto demais" | `JWT_SECRET` faltando ou com menos de 32 caracteres |
| Log com erro de conexão ou "Network is unreachable" | Usou a conexão direta (IPv6) em vez do *session pooler* |
| Log com "password authentication failed" | Usuário sem o `postgres.<ref>` ou senha errada |
| Frontend abre, mas as chamadas falham com erro de CORS | `FRONTEND_URL` vazia, com barra no final ou diferente da URL da Vercel |
| Frontend chama `localhost` ou a URL errada | `VITE_API_URL` errada; corrija e faça **Redeploy** na Vercel |
| Backend reinicia sozinho / "OutOfMemory" | Pouca memória no plano gratuito; reduza `MaxRAMPercentage` ou use um plano maior |
