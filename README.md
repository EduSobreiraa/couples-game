# Nós dois

Aplicação para acompanhar objetivos pessoais em casal.

## Desenvolvimento local

```sh
python3 -m venv .venv
source .venv/bin/activate
python -m pip install -r requirements.txt
python backend/manage.py migrate
python backend/manage.py runserver
```

Em outro terminal, instale as dependências do React com `npm install` e inicie o Vite com `npm run dev`.

Para rodar o teste de aceitação no navegador, mantenha o ambiente virtual Python ativo, instale o Chromium com `npx playwright install chromium` e execute `npm run test:e2e`.

O Django usa SQLite por padrão. Para PostgreSQL, configure `DATABASE_URL`; defina também `DJANGO_SECRET_KEY`, `DJANGO_DEBUG=false` e `DJANGO_ALLOWED_HOSTS` no ambiente de produção.

## Publicação

O `Dockerfile` da raiz compila o React e entrega a interface e a API pelo Django, na mesma origem. O destino inicial é uma EC2 para o app e um RDS PostgreSQL para os dados.

Em produção, configure `DATABASE_URL` para um PostgreSQL persistente, `DJANGO_SECRET_KEY` com um valor novo, `DJANGO_DEBUG=false` e `DJANGO_ALLOWED_HOSTS` com o domínio público. Gere o segredo com `python -c 'import secrets; print(secrets.token_urlsafe(50))'` e guarde-o fora do repositório. Publique o app atrás de HTTPS e use `/api/health/` para verificar se responde. O container executa as migrações antes de iniciar o Gunicorn.

Configure um alerta de cobrança na AWS e acompanhe o saldo dos créditos. Se eles acabarem, decida entre continuar pagando a AWS e migrar para a Oracle Always Free. Veja o [AWS Free Tier](https://aws.amazon.com/free/free-tier-faqs/) e os [recursos Always Free da Oracle](https://docs.oracle.com/en-us/iaas/Content/FreeTier/freetier_topic-Always_Free_Resources.htm).

Para verificar localmente a interface servida pelo Django como em produção, ative `.venv` e execute `npm run test:e2e`. O comando compila o React, coleta os arquivos estáticos no Django e roda o teste de navegador na aplicação de mesma origem.
