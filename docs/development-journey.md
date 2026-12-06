# Development journey: NightShift.exe API

Student: Jovelyn G. Pestaño · Section: 3-2 · Group: 1

One entry per milestone, written the week you did it. Newest at the bottom.

## M1 · Accounts, passwords and tokens
- Dates worked: Nov 26 to Nov 27, 2026 · Time spent: 4 hours
- Goal: Replace the temporary X-Demo-User stand-in with real user registration, bcrypt password hashing, JWT login tokens, and admin role management.
- What I built: `db/migrations/20261127133114-add-password-to-users.js`, `db/seeders/20261127133350-demo-passwords.js`, `src/validators/auth.validator.js`, `src/services/auth.service.js`, `src/services/user.service.js`, `src/controllers/auth.controller.js`, `src/controllers/user.controller.js`, `src/routes/auth.routes.js`, `src/routes/user.routes.js`, updated `src/errors/constraint-map.js`, `src/routes/index.js`, `src/config/env.js`, and the 38-request Postman suite in `postman/nightshift-week11.postman_collection.json`.
- Evidence: https://github.com/jovelyngestiada975-bit/nightshift-api/pull/5 · `d3a97b5` (plus latest auth & Postman commits)
- Problem I hit: `password.js` read `env.bcryptRounds` which was missing from `src/config/env.js`, and all Postman logins returned 401 because the collection's `demoPassword` variable (`NightShift-2026`) did not match the seeded password (`NightShift.exe-2026`).
- How I solved it: Added `bcryptRounds: Number(process.env.BCRYPT_ROUNDS) || 10` to `env.js`, checked stored hashes against `password.matches()` using a quick Node script, and aligned `demoPassword` in the Postman collection and `README.md` (`38 requests, 47 assertions, 0 failed` in Newman).
- Decision I made and why: Excluded `role` from `registerRules` in `auth.validator.js` so `matchedData` strips any client-supplied `"role": "ADMIN"` and `auth.service.js` always assigns `PLAYER`. The cost is that hosts cannot self-register as `HOST` and must be promoted by an `ADMIN` via `PATCH /users/:id/role`.
- Changes to my design set: Added `password_hash` (`VARCHAR(60)`, nullable for migration compatibility) to `users`, and added `POST /auth/register`, `POST /auth/login`, `GET /auth/me`, `GET /users`, and `PATCH /users/:id/role` to the endpoint table.
- What I would explain to a classmate: `POST /auth/login` uses a dummy bcrypt hash when the `school_id` does not exist and returns the exact same `401 INVALID_CREDENTIALS` as a wrong password so attackers cannot use response times or error messages to guess which school IDs are registered.
- AI tools: Used an AI coding assistant to debug `EADDRINUSE` / `env.bcryptRounds` / Newman 401 mismatches and to structure step-by-step M1 files while testing and verifying every endpoint locally.

## M2 · The question bank
- Dates worked: Nov 29, 2026 · Time spent: 3 to 4 hours
- Goal: Add offset pagination, allow-listed sorting, search, transaction-safe nested questions/choices, and safe cover image uploads to shifts.
- What I built: `db/migrations/...-create-questions-and-choices.js`, `db/migrations/...-add-cover-to-shifts.js`, `db/seeders/...-demo-questions.js`, `src/models/question.js`, `src/models/choice.js`, `src/repositories/question.repository.js`, `src/services/question.service.js`, `src/validators/question.validator.js`, `src/controllers/question.controller.js`, `src/routes/question.routes.js`, updated `shift` module + `src/app.js` `/uploads` static serving, and the `"Question bank"` Postman folder (53 total requests).
- Evidence: https://github.com/jovelyngestiada975-bit/nightshift-api/pull/6 · `36f9502`, `b852da4`, `590e3fd`
- Problem I hit: Accidentally created `question.service.js` inside `src/repositories/` instead of `src/services/`, causing `MODULE_NOT_FOUND` on server startup, and running Newman without `db:reset` caused stale `409` collisions from earlier test runs.
- How I solved it: Removed the stray file with `git rm`, moved the service to `src/services/question.service.js`, generated a >1 MB PNG fixture (`postman/fixtures/too-big.png`) for the 413 upload test, and verified 53/53 passing after `npm run db:reset`.
- Decision I made and why: Made `PUT /shifts/:id/cover` store only the server-generated `/uploads/covers/...` path and reject shifts already linked to a `GameSession` with `409 SHIFT_IN_USE` when editing questions. The cost is that hosts must clone or create a new shift once a game has started using it, keeping historical game questions consistent.
- Changes to my design set: Added `questions` and `choices` tables, `shifts.cover_path`, query parameters (`page`, `limit`, `sort`, `order`, `q`, `include=questions`), and nested `/shifts/:id/questions` + `/shifts/:id/cover` endpoints.
- What I would explain to a classmate: Creating a question and its choices runs inside `sequelize.transaction(...)` with `{ transaction: t }` passed to every query so if saving choices fails, the question row rolls back and never leaves an empty question behind.
- AI tools: Used an AI coding assistant to structure the migration, Sequelize transaction service, and Postman multipart upload tests while running and verifying all 53 requests locally.

## M3 · Gameplay
- Dates worked: Nov 30, 2026· Time spent: more than 4 hours
- Goal: Implement server-timed gameplay (`GET /question`, `POST /answers`, `PATCH` next question, `GET /leaderboard`) and connect finished games to `GET /results`.
- What I built: `db/migrations/...-add-gameplay-answers.js`, `db/seeders/...-demo-player-answers.js`, `src/models/player-answer.js`, `src/utils/scoring.js`, `src/repositories/answer.repository.js`, `src/services/gameplay.service.js`, `src/controllers/gameplay.controller.js`, updated `session` & `results.repository.js`, and the `"Play a whole game"` Postman folder (75 requests total, 109 assertions, 0 failed).
- Evidence: https://github.com/jovelyngestiada975-bit/nightshift-api/pull/7 · `ca1df61`, `31a68cf`
- Problem I hit: Accidentally pasted the new `demo-player-answers` seeder into `demo-players.js`, had a double-dot typo (`gameplay..service.js`) causing `MODULE_NOT_FOUND`, and needed to close the Module 2 session before running `"Play a whole game"` so `player1` would not hit `409 ALREADY_IN_GAME`.
- How I solved it: Restored `demo-players.js` from `main` with `git checkout main -- ...`, created a separate `demo-player-answers` seeder, renamed `gameplay..service.js`, closed the earlier session in Module 2, and verified all 75 Postman requests pass after `npm run db:reset`.
- Decision I made and why: Defined a player as `completed` in `/results` only when their `player_answers` count in that session equals or exceeds the shift's question count (at least 1). The cost is that players who disconnect mid-game get `completed: false` and `rank: null` even if they scored points on early questions, keeping podium ranks fair.
- Changes to my design set: Added `game_sessions.question_started_at`, `player_answers` table (`uq_player_question_answer`), `GET /sessions/:code/question`, `POST /sessions/:code/answers`, `GET /sessions/:code/leaderboard`, and `current_position` support on `PATCH /sessions/:code`.
- What I would explain to a classmate: The server stores `question_started_at` and computes `pointsFor(question, isCorrect, elapsedMs)` inside `POST /answers` before inserting the answer and incrementing `players.score` in one transaction, so clients cannot fake timestamps or points and concurrent answers never lose score updates.
- AI tools: Used an AI coding assistant to structure the transaction-safe answer/scoring service, `UNION ALL` `/results` query, and 21-request gameplay Postman folder, while debugging and running all 75 tests locally.

## M4 · Automated tests and server preparation
- Dates worked: Dec 3, 2026 · Time spent: 3 hours
- Goal: Harden the server for Render deployment (`helmet`, `CORS`, `DATABASE_URL`) and build unit and HTTP test suites reaching at least 60% line coverage.
- What I built: Updated `src/app.js`, `src/config/env.js`, `src/config/database.js`, `src/models/index.js`, `package.json` (`start:render`, `test`, `test:coverage`), `render.yaml`, `tests/setup/helpers.js`, 4 new unit test files (`scoring`, `auth.service`, `gameplay.service`, `question.service`), and 3 new `supertest` HTTP test files (`auth`, `shifts`, `gameplay`) — 9 suites, 32 tests passing, 86.07% line coverage.
- Evidence: `https://github.com/jovelyngestiada975-bit/nightshift-api/pull/8`, `https://github.com/jovelyngestiada975-bit/nightshift-api/pull/9` · `48cd695`, `c788adc`
- Problem I hit: `sequelize-cli` was still listed in `devDependencies`, `models/index.js` did not read `use_env_variable`, and I accidentally pasted `package.json` over `render.yaml` before catching it.
- How I solved it: Moved `sequelize-cli` into `dependencies`, added `use_env_variable` support in `models/index.js`, restored `render.yaml` from `main` with `git checkout main -- render.yaml`, and verified all 32 Jest + Supertest cases against `nightshift_db_test`.
- Decision I made and why: Configured `CORS` to reject unlisted browser origins while permitting requests with no `Origin` header (`!origin`) so `curl`, Postman, and the Library Game Hub still work using `X-Hub-Key`. The cost is that browser frontends on new domains must be added to `CORS_ORIGINS`.
- Changes to my design set: none (added test database naming `${DB_NAME}_test` when `NODE_ENV=test`).
- What I would explain to a classmate: Unit tests mock repositories with `jest.mock(...)` so business rules run in milliseconds without touching PostgreSQL, while `supertest` HTTP tests run end-to-end through routes, validators, services, and `nightshift_db_test`.
- AI tools: Used an AI coding assistant to help write edge-case unit mocks and `supertest` suites while verifying all 32 tests and 86.07% coverage locally.

## M5 · API documentation and deployment
- Dates worked: Dec 3 to Dec 5, 2026 · Time spent: 4 hours
- Goal: Document all 26 API operations in OpenAPI 3.0 with Swagger UI and deploy the live API and PostgreSQL database on Render.
- What I built: Mounted `src/routes/docs.routes.js` before `currentUser` in `src/routes/index.js`, documented schemas and all 26 endpoints in `src/docs/openapi.yaml`, enabled `tests/api/docs.api.test.js`, deployed `nightshift-api-jovelyn` and `nightshift-api-jovelyn-db` via `render.yaml`, and updated `README.md`, `.env.example`, and `tests/api/gameplay.api.test.js`.
- Evidence: `https://github.com/jovelyngestiada975-bit/nightshift-api/pull/10`, `https://github.com/jovelyngestiada975-bit/nightshift-api/pull/11` · `6f18cdc`, `730d904`, `313afac`
- Problem I hit: GitHub Actions check Line N failed even after deploying to Render because `README.md` wrapped `Live API:` inside markdown bold/bullet formatting (`- **Live API:** ...`), and `tests/api/gameplay.api.test.js` exceeded Jest's default 5000 ms `beforeAll` hook timeout locally.
- How I solved it: Changed the README line to plain `Live API: https://nightshift-api-jovelyn.onrender.com/api/v1` on its own line, woke the Render service via `/api/v1/health` before pushing `feature/deploy`, replaced the local password in `.env.example` with a placeholder, and added a 30000 ms timeout to the `beforeAll` hook in `gameplay.api.test.js` (line 62).
- Decision I made and why: Kept `docs.routes` mounted before the `currentUser` middleware and configured `create-admin.js` on Render startup without running demo seeders. The cost is that `/docs/` is publicly viewable and live testing requires registering accounts or logging in as the environment-configured admin.
- Changes to my design set: none (documented all existing Week 12–13 endpoints in OpenAPI 3.0).
- What I would explain to a classmate: Render's `render.yaml` Blueprint keeps secrets like `HUB_API_KEY`, `CORS_ORIGINS`, and `ADMIN_PASSWORD` out of Git using `sync: false`, while the free web service sleeps after 15 minutes of inactivity and must be woken before timed checks.
- AI tools: Used an AI assistant to diagnose the `Live API:` check failure, locate the correct closing brace for the `beforeAll` timeout, and organize the `feature/deploy` PR workflow.

## M6 · The SE1 portfolio and the release
- Dates worked: Dec 5, 2026 · Time spent: 2 hours
- Goal: Complete the five SE1 portfolio documents, update the six system diagrams to match the final API, finalize `CHANGELOG.md`, and publish the `v1.0.0` GitHub release.
- What I built: Generated and filled `docs/data-dictionary.md`, generated `docs/api-reference.md`, wrote `docs/technical-spec.md`, `docs/user-guide.md`, `docs/se2-handoff.md`, updated `CHANGELOG.md` for `1.0.0`, and exported the six diagrams into `docs/diagrams/`.
- Evidence: PR link after opening `feature/portfolio` PR · commit hash after committing portfolio
- Problem I hit: Generated `docs/data-dictionary.md` and starter docs contained template placeholders and missing table/column descriptions that failed check Line O, while `CHANGELOG.md` still had unfinished version entries.
- How I solved it: Ran `npm run docs:dictionary` and `npm run docs:api`, documented all 11 tables and every column, aligned `CHANGELOG.md` versions (`0.1.0` to `1.0.0`) with `package.json`, and updated all portfolio documents and diagrams to reflect the as-built SE1 code.
- Decision I made and why: Documented six architectural trade-offs and a prioritized P1–P5 SE2 backlog (including migrating `/uploads` to cloud storage and adding WebSockets) in `technical-spec.md` and `se2-handoff.md`. The cost is maintaining these docs alongside future SE2 changes (`npm run docs:dictionary` and `npm run docs:api`).
- Changes to my design set: none (portfolio documents describe the as-built SE1 schema and endpoints).
- What I would explain to a classmate: `docs/api-reference.md` and `docs/data-dictionary.md` are generated from `openapi.yaml` and the live PostgreSQL schema so documentation stays synchronized with the code rather than drifting from early Week 6 plans.
- AI tools: Used an AI assistant to draft clear column descriptions, align `CHANGELOG.md` versioning, and verify that no placeholders remained in `docs/`.

## M7 · The Test Report