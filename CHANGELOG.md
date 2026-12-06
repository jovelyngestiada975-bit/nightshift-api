# Changelog

All notable changes, newest first.

## 1.0.0 (Weeks 15 to 16): API documentation, Render deployment, and SE1 portfolio
- Mounted OpenAPI 3.0 spec and Swagger UI at `/api/v1/docs/` with all 26 operations documented (`src/docs/openapi.yaml`).
- Deployed live API and managed PostgreSQL 18 database to Render via `render.yaml` Blueprint.
- Updated `README.md` with the `Live API:` URL, GitHub Actions check badge, Swagger link, demo password, and Render deployment steps.
- Generated and completed the SE1 portfolio in `docs/` (`technical-spec.md`, `data-dictionary.md`, `api-reference.md`, `user-guide.md`, `se2-handoff.md`, `development-journey.md`, and 6 architecture/design diagrams).

## 0.4.0 (Week 14): automated tests and server preparation
- Configured `trust proxy`, `helmet`, `cors` origin allow-list, and `DATABASE_URL` SSL support for production deployment.
- Added `start:render` script and `render.yaml` blueprint without committing any secrets.
- Added Jest unit tests (`jest.mock`) and Supertest HTTP integration suites against `<DB_NAME>_test`, reaching 35 tests across 10 files and 87.54% line coverage.

## 0.3.0 (Week 13): question bank and server-timed gameplay
- Added shift pagination, search (`?q=`), allow-listed sorting (`?sort=`), nested transactional question/choice creation, and safe PNG/JPEG cover uploads (1 MB limit).
- Implemented server-timed gameplay (`GET /question`, `POST /answers`, `PATCH` next question, `GET /leaderboard`) and connected completed sessions to `GET /results`.
- Expanded Postman collection to 75 requests (109 assertions) playing a complete game from lobby to results.

## 0.2.0 (Week 12): accounts, bcrypt passwords, JWT, and RBAC
- Added `password_hash` migration and `demo-passwords` seeder for user accounts.
- Implemented `POST /auth/register`, `POST /auth/login`, `GET /auth/me`, and admin-only `GET /users` and `PATCH /users/:id/role`.
- Replaced `X-Demo-User` with JWT Bearer authentication and uniform `401 INVALID_CREDENTIALS` responses.

## 0.1.0 (Weeks 10 to 11): foundation
- Initialized PostgreSQL schema with Sequelize migrations and idempotent seeders for all 11 tables.
- Implemented Hub Contract endpoints (`/health`, `/game-info`, `/results`), Shift CRUD, Session join/rejoin, centralized error handling, and `constraint-map.js`.