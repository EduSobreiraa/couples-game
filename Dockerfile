FROM node:22-slim AS frontend

WORKDIR /app
COPY package.json package-lock.json ./
RUN npm ci
COPY index.html vite.config.js ./
COPY src ./src
COPY public ./public
RUN npm run build

FROM python:3.15-slim

ENV PYTHONDONTWRITEBYTECODE=1 PYTHONUNBUFFERED=1
WORKDIR /app
COPY requirements.txt ./
RUN python -m pip install --no-cache-dir -r requirements.txt
COPY backend ./backend
COPY --from=frontend /app/dist ./dist
RUN python backend/manage.py collectstatic --no-input

EXPOSE 8000
CMD ["sh", "-c", "python backend/manage.py migrate && exec python -m gunicorn config.wsgi:application --chdir backend --bind 0.0.0.0:${PORT:-8000} --access-logfile -"]
