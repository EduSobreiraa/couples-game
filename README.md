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
