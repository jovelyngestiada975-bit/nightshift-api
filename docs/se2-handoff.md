# SE2 handoff: building the NightShift.exe frontend

## Connection

| Item | Value |
|---|---|
| Base URL (production) | `https://nightshift-api-jovelyn.onrender.com/api/v1` |
| Base URL (local) | `http://localhost:3001/api/v1` |
| Contract | Hub Contract v1.3; Swagger UI at `https://nightshift-api-jovelyn.onrender.com/api/v1/docs/`, `src/docs/openapi.yaml` |
| CORS | Add each frontend origin (for example `http://localhost:5173` for local Vite dev and the deployed SE2 frontend origin) to `CORS_ORIGINS` (comma-separated, no trailing slash) in Render's Environment tab. |
| Login | Call `POST /auth/login` to obtain `{ token, token_type, expires_in, user }`. Store the JWT in client state and send `Authorization: Bearer <token>` on every protected request; validate the active session on app load with `GET /auth/me`. On any `401` (expired after `1h` or invalid token), clear the token and redirect to the login screen. |
| First request | Render's free web service sleeps after 15 minutes of inactivity and takes ~30–60 seconds to wake. Call `GET /health` on startup and show a "Waking up server..." loading state instead of failing early on short request timeouts. |

## Screens and the endpoints they use

| Screen | Endpoints |
|---|---|
| Login and Register | `POST /auth/login`, `POST /auth/register`, `GET /auth/me` |
| Admin Accounts and Role Management (`ADMIN`) | `GET /users`, `PATCH /users/{id}/role` |
| Host Shift Library and Cover Upload (`HOST` / `ADMIN`) | `GET /shifts`, `POST /shifts`, `GET /shifts/{id}?include=questions`, `PATCH /shifts/{id}`, `DELETE /shifts/{id}`, `PUT /shifts/{id}/cover` |
| Host Question and Choice Editor (`HOST` / `ADMIN`) | `GET /shifts/{id}/questions`, `POST /shifts/{id}/questions`, `PATCH /shifts/{id}/questions/{questionId}`, `DELETE /shifts/{id}/questions/{questionId}` |
| Host Session Lobby and Live Control (`HOST` / `ADMIN`) | `POST /sessions`, `GET /sessions/{code}`, `GET /sessions/{code}/players`, `PATCH /sessions/{code}`, `GET /sessions/{code}/leaderboard` |
| Player Join, Live Question, and Leaderboard (`PLAYER`) | `GET /sessions/{code}`, `POST /sessions/{code}/players`, `GET /sessions/{code}/question`, `POST /sessions/{code}/answers`, `GET /sessions/{code}/leaderboard` |
| System Status and Library Game Hub | `GET /health`, `GET /game-info`, `GET /results` (with `X-Hub-Key`) |

## Known limits and the SE2 backlog

### Known limits in the SE1 build

- **Render free-tier cold starts:** The API sleeps after 15 minutes without traffic (~30–60 seconds to wake).
- **Ephemeral `/uploads` disk:** Uploaded shift cover PNG/JPEG files stored under local `/uploads` are wiped whenever Render restarts or redeploys the container.
- **30-day free database expiry:** Render's free PostgreSQL instance (`nightshift-api-jovelyn-db`) expires 30 days after creation unless replaced or upgraded.
- **Polling required for live gameplay:** The SE1 API is strictly REST HTTP (no WebSockets/SSE yet), so clients must poll session state, active questions, and leaderboards.
- **1-hour fixed JWT lifetime:** There is no refresh-token endpoint yet; users must log in again after 1 hour (`401`).
- **Schema-ready survival tables:** Tables `nights`, `inspection_logs`, `camera_event_logs`, and `scores` exist in PostgreSQL with migrations and seed data, while SE1 HTTP endpoints expose the core tournament quiz loop (`shifts`, `questions`, `choices`, `sessions`, `players`, `answers`, `leaderboard`).

### Prioritized SE2 backlog

1. **[P1 - Critical] Build the SE2 frontend client:** Implement login/registration, Host shift/question builder, Host session controller, Player PIN join/rejoin, live timed question screen, leaderboard, and a `GET /health` warm-up indicator.
2. **[P2 - High] Migrate cover image uploads to cloud object storage:** Replace local disk `/uploads` storage with S3 or Cloudinary so uploaded shift covers persist across Render restarts.
3. **[P3 - Medium] Add real-time gameplay events (WebSockets / SSE):** Push question transitions, player joins, and score updates in real time instead of polling `GET /sessions/{code}` and `GET /sessions/{code}/question`.
4. **[P4 - Medium] Expose survival-horror mechanic endpoints:** Add REST endpoints and rules for `nights`, `inspection_logs`, `camera_event_logs`, and career `scores` if included in the SE2 gameplay loop.
5. **[P5 - Low] Add refresh tokens and automated DB backup plan:** Support seamless token renewal without forcing re-login every hour and schedule PostgreSQL backups before the 30-day free DB expiry.