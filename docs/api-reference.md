# API reference: NightShift.exe API 1.0.0

Generated from `src/docs/openapi.yaml` by `npm run docs:api`. Base URL: `/api/v1`. Try every endpoint in Swagger UI at `/api/v1/docs/`.

Every error answers `{ "error": { "code": "...", "message": "..." } }`. "Login" means the header `Authorization: Bearer <token>`.

## Hub Contract

| Method | Path | What it does | Needs | Answers |
|---|---|---|---|---|
| GET | `/health` | Check whether the API and PostgreSQL database are reachable | nothing | 200, 503 |
| GET | `/game-info` | Metadata card displayed by the Library Game Hub | nothing | 200 |
| GET | `/results` | Finished games, players, completion status, and podium ranks | X-Hub-Key | 200, 400, 401 |

## Accounts

| Method | Path | What it does | Needs | Answers |
|---|---|---|---|---|
| POST | `/auth/register` | Register a new PLAYER account | nothing | 201, 400, 409 |
| POST | `/auth/login` | Authenticate with school ID and password to receive a JWT token | nothing | 200, 400, 401 |
| GET | `/auth/me` | Return the authenticated user's profile | login | 200, 401 |
| GET | `/users` | List all user accounts (ADMIN only) | login | 200, 401, 403 |
| PATCH | `/users/{id}/role` | Change a user's role (ADMIN only; cannot change own role) | login | 200, 400, 401, 403, 404, 409 |

## Shifts

| Method | Path | What it does | Needs | Answers |
|---|---|---|---|---|
| GET | `/shifts` | List shifts with pagination, search, and allow-listed sorting | login | 200, 400, 401, 403 |
| POST | `/shifts` | Create a new shift owned by the caller (HOST or ADMIN) | login | 201, 400, 401, 403 |
| GET | `/shifts/{id}` | Read one shift, optionally including nested questions and choices | login | 200, 400, 401, 403, 404 |
| PATCH | `/shifts/{id}` | Update one or more fields on an owned shift | login | 200, 400, 401, 403, 404 |
| DELETE | `/shifts/{id}` | Delete an owned shift | login | 204, 400, 401, 403, 404, 409 |
| PUT | `/shifts/{id}/cover` | Upload a PNG or JPEG cover image (max 1 MB) for an owned shift | login | 200, 400, 401, 403, 404, 413 |

## Questions

| Method | Path | What it does | Needs | Answers |
|---|---|---|---|---|
| GET | `/shifts/{id}/questions` | List questions and choices of a shift | login | 200, 400, 401, 403, 404 |
| POST | `/shifts/{id}/questions` | Create a question with 2 to 6 choices (exactly one correct) in a transaction | login | 201, 400, 401, 403, 404, 409 |
| PATCH | `/shifts/{id}/questions/{questionId}` | Update a question or replace its choices on an unused shift | login | 200, 400, 401, 403, 404, 409 |
| DELETE | `/shifts/{id}/questions/{questionId}` | Delete a question from an unused shift | login | 204, 400, 401, 403, 404, 409 |

## Sessions

| Method | Path | What it does | Needs | Answers |
|---|---|---|---|---|
| POST | `/sessions` | Create a new game session with a server-generated 6-digit code | login | 201, 400, 401, 403, 404 |
| GET | `/sessions/{code}` | Read a game session by its 6-digit code | nothing | 200, 400, 404 |
| PATCH | `/sessions/{code}` | Transition game status (RUNNING/CLOSED) or advance to the next question | login | 200, 400, 401, 403, 404, 409 |
| GET | `/sessions/{code}/players` | List player nicknames and scores in a session | nothing | 200, 400, 404 |
| POST | `/sessions/{code}/players` | Join a lobby session or rejoin an existing seat | login | 200, 201, 400, 401, 404, 409 |
| GET | `/sessions/{code}/question` | Get the current active question and choices (without is_correct) | login | 200, 400, 401, 404, 409 |
| POST | `/sessions/{code}/answers` | Submit an answer to the current question and award server-timed points | login | 201, 400, 401, 403, 404, 409 |
| GET | `/sessions/{code}/leaderboard` | View ranked leaderboard for a game session (ties share rank) | nothing | 200, 400, 404 |

