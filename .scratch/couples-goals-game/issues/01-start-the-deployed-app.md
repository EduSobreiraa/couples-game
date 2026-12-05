# 01: Start the deployed app

**What to build:** A minimal Django API and React app that run locally and deploy to a free or very low-cost host, with persistent PostgreSQL in production and a basic Brazilian Portuguese page.

**Blocked by:** None (can start immediately)

**Category:** enhancement

**Status:** ready-for-human

- [ ] App loads from the selected public host.
- [x] A simple API health check responds successfully.
- [x] SQLite is configured for local development and PostgreSQL for production.
- [x] The local development setup is documented with the commands needed to run the app.
- [x] Explain the framework, database, and deployment choices; record durable architecture decisions.

## Comments

Deployment code is host-independent: a root Dockerfile builds the React client, collects Django static files, runs migrations, and starts Gunicorn. Public hosting and PostgreSQL deployment are still pending. No repository was pushed and no service was created from this environment.

The production Vite build, Django system check, migration check, and syntax checks pass. API and browser tests still need a local run after installing the added `gunicorn` and `whitenoise` requirements; package installation was blocked here by unavailable PyPI DNS, and Docker is not installed in this environment.

AWS is the selected initial provider using the project owner's credits through October 2027. Use EC2 for the app and RDS PostgreSQL for the database, with a billing alert. If the credits run out, decide whether to pay AWS or migrate to Oracle.
