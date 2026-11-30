# Development journey: NightShift.exe API

Student: Jovelyn G. Pestaño · Section: 3-2 · Group: 1

One entry per milestone, written the week you did it. Newest at the bottom.

## M1 · Accounts, passwords and tokens
- Dates worked: [e.g. Nov 26 to Nov 27, 2026] · Time spent: [e.g. 4 hours]
- Goal: Replace the temporary X-Demo-User stand-in with real user registration, bcrypt password hashing, JWT login tokens, and admin role management.
- What I built: `db/migrations/20261127133114-add-password-to-users.js`, `db/seeders/20261127133350-demo-passwords.js`, `src/validators/auth.validator.js`, `src/services/auth.service.js`, `src/services/user.service.js`, `src/controllers/auth.controller.js`, `src/controllers/user.controller.js`, `src/routes/auth.routes.js`, `src/routes/user.routes.js`, updated `src/errors/constraint-map.js`, `src/routes/index.js`, `src/config/env.js`, and the 38-request Postman suite in `postman/nightshift-week11.postman_collection.json`.
- Evidence: [PR # link after opening PR] · `d3a97b5` (plus latest auth & Postman commits)
- Problem I hit: `password.js` read `env.bcryptRounds` which was missing from `src/config/env.js`, and all Postman logins returned 401 because the collection's `demoPassword` variable (`NightShift-2026`) did not match the seeded password (`NightShift.exe-2026`).
- How I solved it: Added `bcryptRounds: Number(process.env.BCRYPT_ROUNDS) || 10` to `env.js`, checked stored hashes against `password.matches()` using a quick Node script, and aligned `demoPassword` in the Postman collection and `README.md` (`38 requests, 47 assertions, 0 failed` in Newman).
- Decision I made and why: Excluded `role` from `registerRules` in `auth.validator.js` so `matchedData` strips any client-supplied `"role": "ADMIN"` and `auth.service.js` always assigns `PLAYER`. The cost is that hosts cannot self-register as `HOST` and must be promoted by an `ADMIN` via `PATCH /users/:id/role`.
- Changes to my design set: Added `password_hash` (`VARCHAR(60)`, nullable for migration compatibility) to `users`, and added `POST /auth/register`, `POST /auth/login`, `GET /auth/me`, `GET /users`, and `PATCH /users/:id/role` to the endpoint table.
- What I would explain to a classmate: `POST /auth/login` uses a dummy bcrypt hash when the `school_id` does not exist and returns the exact same `401 INVALID_CREDENTIALS` as a wrong password so attackers cannot use response times or error messages to guess which school IDs are registered.
- AI tools: Used an AI coding assistant to debug `EADDRINUSE` / `env.bcryptRounds` / Newman 401 mismatches and to structure step-by-step M1 files while testing and verifying every endpoint locally.

## M2 · The question bank
- Dates worked: [e.g. Nov 29, 2026] · Time spent: [e.g. 4 hours]
- Goal: Add offset pagination, allow-listed sorting, search, transaction-safe nested questions/choices, and safe cover image uploads to shifts.
- What I built: `db/migrations/...-create-questions-and-choices.js`, `db/migrations/...-add-cover-to-shifts.js`, `db/seeders/...-demo-questions.js`, `src/models/question.js`, `src/models/choice.js`, `src/repositories/question.repository.js`, `src/services/question.service.js`, `src/validators/question.validator.js`, `src/controllers/question.controller.js`, `src/routes/question.routes.js`, updated `shift` module + `src/app.js` `/uploads` static serving, and the `"Question bank"` Postman folder (53 total requests).
- Evidence: [PR # link after opening PR] · `36f9502`, `b852da4`, `590e3fd`
- Problem I hit: Accidentally created `question.service.js` inside `src/repositories/` instead of `src/services/`, causing `MODULE_NOT_FOUND` on server startup, and running Newman without `db:reset` caused stale `409` collisions from earlier test runs.
- How I solved it: Removed the stray file with `git rm`, moved the service to `src/services/question.service.js`, generated a >1 MB PNG fixture (`postman/fixtures/too-big.png`) for the 413 upload test, and verified 53/53 passing after `npm run db:reset`.
- Decision I made and why: Made `PUT /shifts/:id/cover` store only the server-generated `/uploads/covers/...` path and reject shifts already linked to a `GameSession` with `409 SHIFT_IN_USE` when editing questions. The cost is that hosts must clone or create a new shift once a game has started using it, keeping historical game questions consistent.
- Changes to my design set: Added `questions` and `choices` tables, `shifts.cover_path`, query parameters (`page`, `limit`, `sort`, `order`, `q`, `include=questions`), and nested `/shifts/:id/questions` + `/shifts/:id/cover` endpoints.
- What I would explain to a classmate: Creating a question and its choices runs inside `sequelize.transaction(...)` with `{ transaction: t }` passed to every query so if saving choices fails, the question row rolls back and never leaves an empty question behind.
- AI tools: Used an AI coding assistant to structure the migration, Sequelize transaction service, and Postman multipart upload tests while running and verifying all 53 requests locally.

## M3 · Gameplay
- Dates worked: [e.g. Nov 30, 2026] · Time spent: [e.g. 4 hours]
- Goal: Implement server-timed gameplay (`GET /question`, `POST /answers`, `PATCH` next question, `GET /leaderboard`) and connect finished games to `GET /results`.
- What I built: `db/migrations/...-add-gameplay-answers.js`, `db/seeders/...-demo-player-answers.js`, `src/models/player-answer.js`, `src/utils/scoring.js`, `src/repositories/answer.repository.js`, `src/services/gameplay.service.js`, `src/controllers/gameplay.controller.js`, updated `session` & `results.repository.js`, and the `"Play a whole game"` Postman folder (75 requests total, 109 assertions, 0 failed).
- Evidence: [PR # link after opening PR] · `ca1df61`, `31a68cf`
- Problem I hit: Accidentally pasted the new `demo-player-answers` seeder into `demo-players.js`, had a double-dot typo (`gameplay..service.js`) causing `MODULE_NOT_FOUND`, and needed to close the Module 2 session before running `"Play a whole game"` so `player1` would not hit `409 ALREADY_IN_GAME`.
- How I solved it: Restored `demo-players.js` from `main` with `git checkout main -- ...`, created a separate `demo-player-answers` seeder, renamed `gameplay..service.js`, closed the earlier session in Module 2, and verified all 75 Postman requests pass after `npm run db:reset`.
- Decision I made and why: Defined a player as `completed` in `/results` only when their `player_answers` count in that session equals or exceeds the shift's question count (at least 1). The cost is that players who disconnect mid-game get `completed: false` and `rank: null` even if they scored points on early questions, keeping podium ranks fair.
- Changes to my design set: Added `game_sessions.question_started_at`, `player_answers` table (`uq_player_question_answer`), `GET /sessions/:code/question`, `POST /sessions/:code/answers`, `GET /sessions/:code/leaderboard`, and `current_position` support on `PATCH /sessions/:code`.
- What I would explain to a classmate: The server stores `question_started_at` and computes `pointsFor(question, isCorrect, elapsedMs)` inside `POST /answers` before inserting the answer and incrementing `players.score` in one transaction, so clients cannot fake timestamps or points and concurrent answers never lose score updates.
- AI tools: Used an AI coding assistant to structure the transaction-safe answer/scoring service, `UNION ALL` `/results` query, and 21-request gameplay Postman folder, while debugging and running all 75 tests locally.

## M4 · Automated tests and server preparation

## M5 · API documentation and deployment

## M6 · The SE1 portfolio and the release

## M7 · The Test Report