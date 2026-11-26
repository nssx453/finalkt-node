# Парад улиток API

REST API для создания улиток и маршрутов, участия в соревнованиях и голосования.

## Стек
Node.js, Express, PostgreSQL, Prisma, Redis, JWT, Joi, Jest + Supertest, Docker.

## Запуск
```bash
cp .env.example .env
docker compose up --build
Приложение: http://localhost:3000/health
Swagger: http://localhost:3000/api/docs

Эндпоинты
Auth
POST /api/auth/register

POST /api/auth/login

POST /api/auth/refresh

POST /api/auth/logout

GET /api/auth/me

Snails
GET /api/snails?page=1&limit=10&search=...

POST /api/snails

GET /api/snails/:id

PATCH /api/snails/:id

DELETE /api/snails/:id

Routes
GET /api/routes?page=1&limit=10&search=...

POST /api/routes

GET /api/routes/:id

PATCH /api/routes/:id

DELETE /api/routes/:id

POST /api/routes/:id/stops

Competitions
GET /api/competitions

POST /api/competitions (ADMIN)

GET /api/competitions/:id

PATCH /api/competitions/:id (ADMIN)

DELETE /api/competitions/:id (ADMIN)

POST /api/competitions/:id/routes

POST /api/competitions/:id/votes

GET /api/competitions/:id/leaderboard

Тесты
npm test

Роли
USER — создаёт улиток/маршруты, голосует.
ADMIN — управляет соревнованиями и любыми ресурсами.
