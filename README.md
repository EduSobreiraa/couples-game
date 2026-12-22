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

Para instalar o widget do iPhone nos dois aparelhos, siga o [guia do Scriptable](docs/iphone-widget.md).

O Django usa SQLite por padrão. Para PostgreSQL, configure `DATABASE_URL`; defina também `DJANGO_SECRET_KEY`, `DJANGO_DEBUG=false` e `DJANGO_ALLOWED_HOSTS` no ambiente de produção.

## Publicação

O `Dockerfile` da raiz compila o React e entrega a interface e a API pelo Django, na mesma origem. O destino inicial é uma EC2 para o app e um RDS PostgreSQL para os dados.

Em produção, configure `DATABASE_URL` para um PostgreSQL persistente, `DJANGO_SECRET_KEY` com um valor novo, `DJANGO_DEBUG=false` e `DJANGO_ALLOWED_HOSTS` com o domínio público. Gere o segredo com `python -c 'import secrets; print(secrets.token_urlsafe(50))'` e guarde-o fora do repositório. Publique o app atrás de HTTPS e use `/api/health/` para verificar se responde. O container executa as migrações antes de iniciar o Gunicorn.

Configure um alerta de cobrança na AWS e acompanhe o saldo dos créditos. Se eles acabarem, decida entre continuar pagando a AWS e migrar para a Oracle Always Free. Veja o [AWS Free Tier](https://aws.amazon.com/free/free-tier-faqs/) e os [recursos Always Free da Oracle](https://docs.oracle.com/en-us/iaas/Content/FreeTier/freetier_topic-Always_Free_Resources.htm).

## Instância de teste na AWS

A primeira publicação está em [18-231-58-118.sslip.io](https://18-231-58-118.sslip.io/), na região São Paulo. A EC2 executa a imagem Docker do app e um Caddy que fornece HTTPS; o PostgreSQL fica no RDS sem acesso público. A porta 8000 não é exposta na EC2. O arquivo de ambiente de produção está em `~/.config/couples-game/production.env` na EC2, fora do Git e com permissão `600`. Ele contém `DATABASE_URL`, a chave secreta do Django e o hostname permitido. Os containers usam `--restart unless-stopped`, e os dados dos certificados ficam em volumes Docker.

O nome `sslip.io` aponta para o IP público atual da EC2 sem exigir compra de domínio. Se a instância for parada e iniciada novamente, o IP pode mudar; nesse caso, atualize o nome no Caddy e em `DJANGO_ALLOWED_HOSTS` antes de compartilhar o novo link. Mantenha as portas 80 e 443 abertas para HTTPS e a porta 5432 do RDS restrita ao grupo de segurança da EC2.

Para verificar localmente a interface servida pelo Django como em produção, ative `.venv` e execute `npm run test:e2e`. O comando compila o React, coleta os arquivos estáticos no Django e roda o teste de navegador na aplicação de mesma origem.
