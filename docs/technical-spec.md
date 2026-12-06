# Technical specification: NightShift.exe API

Version 1.0.0, SE1 final build. Developer: Jovelyn Pestaño (jovelyngestiada975-bit), BSCS 3-2. Group: Group 1 (NightShift.exe).

## 1. Purpose and scope

NightShift.exe is a survival-horror tournament game themed around surviving night shifts in the SorSU Bulan Campus library. Players register and join hosted game sessions using a 6-digit join PIN, answer timed questions one at a time, and compete on a ranked leaderboard; Hosts create and manage shifts (question banks), run live sessions, and advance questions; Admins manage user roles; and the Library Game Hub reads finished match results via the Hub Contract endpoints.

SE1 covers the complete backend REST API, PostgreSQL database schema, authentication and RBAC security, automated unit/HTTP/Postman testing, OpenAPI 3.0 documentation, and Render deployment. SE2 will build the client frontend application that consumes these endpoints.

## 2. Architecture

![Architecture](diagrams/architecture.png)

Every HTTP request enters `src/app.js`, passes `trust proxy`, `helmet` security headers, `cors` origin allow-list checks, `morgan` logging (outside `test`), `express.json()` body parsing, and static file serving for `/uploads`. Requests under `/api/v1` then flow through `src/routes/index.js`: public endpoints (`/health`, `/game-info`, `/results`, `/openapi.json`, `/docs`) run first, followed by the `currentUser` JWT middleware, and then protected module routes (`/auth`, `/users`, `/shifts`, `/sessions`) where role guards (`requireUser`) run before input validation (`express-validator` + `validate`). Validated fields extracted via `matchedData` are passed by thin controllers to services (business rules and transactions), which call repositories (Sequelize queries) and models, while errors flow to `notFound` and the centralized `errorHandler`.

| Layer | Folder | Responsibility | Never |
|---|---|---|---|
| Routes | `src/routes` | Map HTTP methods and paths, attach `requireUser` role guards, validators, upload middleware, and controllers. | Contain business rules, database queries, or `req`/`res` response logic. |
| Validators | `src/validators` | Define `express-validator` schemas, pagination/sorting allow-lists, and param rules matching the data dictionary. | Access models directly or mutate application state. |
| Controllers | `src/controllers` | Extract `matchedData(req)` and caller identity (`req.user`), call services, and send JSON status/envelopes. | Contain SQL/ORM queries, scoring formulas, or business branching. |
| Services | `src/services` | Enforce business rules, ownership/status checks, scoring calculations, and Sequelize transactions. | Touch `req` or `res` objects or build raw SQL queries outside repositories. |
| Repositories | `src/repositories` | Execute Sequelize queries (`findAndCountAll`, eager `include`, `increment`, transactional inserts/updates). | Format HTTP responses or decide HTTP status codes. |
| Models | `src/models` | Define Sequelize table mappings, column types, hidden default attributes (`password_hash`), and associations. | Handle HTTP routing, authentication tokens, or business workflows. |

## 3. Data

The database contains 11 PostgreSQL tables managed via Sequelize migrations and seeders. Full column-by-column definitions are in [data-dictionary.md](data-dictionary.md).

![ERD](diagrams/erd.png)

The database enforces data integrity directly at the schema level so invalid state cannot be saved even under concurrent requests:
- **Primary and foreign keys:** Every table uses an integer primary key with `ON DELETE CASCADE` on dependent records (such as choices, questions, players, answers, and logs) and `ON DELETE SET NULL` for `game_sessions.shift_id`.
- **Unique constraints:** `users.school_id` (`users_school_id_key`), `users.email` (`users_email_key`), `game_sessions.join_pin` (`game_sessions_join_pin_key`), `scores.user_id` (`scores_user_id_key`), `uq_one_seat` on `game_sessions(session_id, user_id)`, `uq_player_session_user` on `players(session_id, user_id)`, `uq_player_nickname` on `players(session_id, nickname)`, and `uq_player_question_answer` on `player_answers(player_id, question_id)`.
- **Check constraints:** `ck_users_role`, `ck_game_sessions_result`, `ck_camera_id_range`, `ck_event_type_valid`, `ck_inspection_logs_status`, and `ck_scores_time_non_negative`.

In `src/middlewares/constraint-map.js` (and `error-handler.js`), PostgreSQL unique constraint violations (`23505`) are mapped to HTTP `409 Conflict` with specific `{ error: { code, message } }` payloads (for duplicate school ID, email, nickname, or duplicate answer submissions), while foreign-key and check constraint errors are translated into consistent JSON client errors (`400`, `404`, or `409`) so no request produces an unhandled `500` or leaks SQL details.

## 4. Security

| Concern | Decision |
|---|---|
| Passwords | Hashed with `bcryptjs` (cost factor 10). Only the 60-character `password_hash` is stored, excluded by default scope and `toJson()`, and passwords require 8–72 characters with at least one letter and one number. |
| Login and tokens | `POST /auth/login` verifies credentials using `password.matches` with a dummy hash when no user is found, returning an identical `401 INVALID_CREDENTIALS` for wrong passwords and unknown school IDs. Successful login issues a 1-hour JWT signed with `JWT_SECRET`, sent as `Authorization: Bearer <token>`. Missing, tampered, or `X-Demo-User` auth attempts all answer `401`. |
| Roles | Role-based access control (`PLAYER`, `HOST`, `ADMIN`) is enforced by `requireUser(...)` middleware running before validators (returning `403` to unauthorized roles). `POST /auth/register` strips any `role` field and always creates a `PLAYER`; `PATCH /users/:id/role` blocks an admin from changing their own role (`409`). |
| Input | Every endpoint validates parameters, query strings, and bodies using `express-validator` and `matchedData`. List sorting uses strict column allow-lists (`400` otherwise). Cover uploads accept only one PNG or JPEG up to 1 MB (`400`/`413`) with server-generated filenames. |
| Your game's trust boundary | The server generates 6-digit `join_pin` codes, assigns question/choice `position`, freezes shifts already used by a session (`409`), sets `question_started_at`, calculates elapsed time and `pointsFor(...)` server-side inside a transaction, omits `is_correct` from `GET /sessions/:code/question`, and prevents answering twice (`409`). |
| Browsers (CORS) | `cors` restricts browser origins to those listed in `CORS_ORIGINS`; unlisted origins do not receive `access-control-allow-origin`. `helmet` sets safe HTTP headers with `crossOriginResourcePolicy: 'cross-origin'` for `/uploads`. |
| The Hub | `GET /api/v1/results` is protected by the `X-Hub-Key` header verified against `HUB_API_KEY` (`401` when missing or wrong), rather than relying on CORS. |

## 5. Quality

The build is verified at three levels of automated testing plus CI verification:
- **Jest automated tests:** 35 tests across 10 test suites (`tests/unit/` using `jest.mock(...)` for isolated scoring, auth, question, gameplay, and results service edge cases; `tests/api/` using `supertest` against a dedicated `<DB_NAME>_test` database `nightshift_db_test`).
- **Code coverage:** 87.54% line coverage reported by `npm run test:coverage` in CI across `src/**/*.js` (excluding `src/server.js`).
- **Postman and Newman:** 75 requests and 109 test assertions in `postman/nightshift-week11.postman_collection.json`, passing on a freshly reset database (`npm run db:reset`) and playing a complete game reported by `/results`.
- **CI check (`CS 313 check`):** Automatically verifies migrations (up/down/redo), seed idempotency, Hub Contract, auth/RBAC rules, Postman game flow, Jest coverage, CORS, OpenAPI 3 (26 documented operations), live Render `/health`, and portfolio completeness on every push.

## 6. Deployment

- **Platform:** Render Blueprint (`render.yaml`) in the Singapore region, running web service `nightshift-api-jovelyn` (Node.js) and managed PostgreSQL 18 `nightshift-api-jovelyn-db`.
- **Start command:** `npm run start:render`, which runs `sequelize-cli db:migrate`, creates the initial admin account from `ADMIN_SCHOOL_ID` and `ADMIN_PASSWORD` via `scripts/create-admin.js`, and starts `node src/server.js`. Demo seeders are never run in production.
- **Live URL:** `https://nightshift-api-jovelyn.onrender.com/api/v1` (Swagger UI at `/api/v1/docs/`, health check at `/api/v1/health`).
- **Free-plan limits:** The web service spins down after 15 minutes of inactivity (taking ~30–60 seconds to wake on the first request), local filesystem storage is ephemeral (uploaded `/uploads` cover images reset on restart/redeploy), and the free PostgreSQL instance expires 30 days after creation.

## 7. Decisions and their reasons

| Decision | Reason | Alternative not taken |
|---|---|---|
| Use a separate `<DB_NAME>_test` database (`nightshift_db_test`) when `NODE_ENV=test`. | Prevents `supertest` integration runs from wiping or polluting local development and seeded data. | Running HTTP tests against the development database, which risks accidental data loss. |
| Store `question_started_at` and calculate points server-side inside a Sequelize transaction with `increment()`. | Prevents clients from forging elapsed times or scores and prevents lost score updates under concurrent answers. | Accepting elapsed time or points from the client request body, which breaks game integrity. |
| Freeze shifts (`409`) once referenced by any `game_session`. | Guarantees that editing or deleting questions cannot corrupt an ongoing or completed session's answers and scores. | Allowing unrestricted edits on active shifts, which would break question positions and scoring history. |
| Store uploaded shift cover images on local disk under `/uploads` with server-generated filenames. | Simple to implement with `multer` and `express.static` without paid third-party cloud storage credentials during SE1. | Integrating S3 or Cloudinary now; accepted cost is that uploaded images vanish on Render free-tier restarts and must be migrated to object storage in SE2. |
| Use stateless 1-hour JWTs plus a dummy bcrypt comparison for missing accounts. | Avoids server-side session storage overhead and prevents timing-based user enumeration on login. | Stateful server sessions or returning early when `user` is null; accepted cost is that issued tokens remain valid until the 1-hour expiry. |
| Boot production via `create-admin.js` without running demo seeders. | Prevents predictable demo passwords and test accounts from existing on the live public API. | Running `db:seed:all` on Render startup, which would expose known demo credentials publicly. |