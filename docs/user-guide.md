# User guide: NightShift.exe API

How each kind of user works with the API. Base URL: `https://nightshift-api-jovelyn.onrender.com/api/v1`. Every endpoint can be tried in Swagger UI at `https://nightshift-api-jovelyn.onrender.com/api/v1/docs/`.

All protected endpoints require the header `Authorization: Bearer <token>`.

## Players

1. **Create an account:** Send `POST /auth/register` with `school_id`, `full_name`, `email`, and `password` (8–72 characters with at least one letter and one number). The server always assigns the `PLAYER` role (`201`). Duplicate school IDs or emails return `409`, and invalid fields return `400`.
2. **Log in and keep the token:** Send `POST /auth/login` with `school_id` and `password`. Copy the `token` from the `200` response and include it as `Authorization: Bearer <token>` on subsequent requests. You can verify your active account anytime with `GET /auth/me` (`200`, or `401` if missing/invalid).
3. **Join or rejoin a game:** Look up a session with `GET /sessions/{code}` (`200`, or `404` if unknown) and join with `POST /sessions/{code}/players` and your `nickname` while the session is in `LOBBY` (`201`). If your account disconnects and calls `POST /sessions/{code}/players` again on the same session, the API rejoins your existing seat (`200`) instead of creating a duplicate seat; choosing a nickname already used in that session returns `409`.
4. **Play the game:** Once the host starts the session (`RUNNING`), fetch the active question with `GET /sessions/{code}/question` (`200`, omitting `is_correct`; `409` if the game is not running). Submit your answer with `POST /sessions/{code}/answers` (`question_id` and `choice_id`): the server grades it, calculates speed-based points from `question_started_at`, and returns `201`. Answering the same question twice returns `409 ALREADY_ANSWERED`, choosing a choice from another question returns `400`, and answering without a seat returns `403`.
5. **View the leaderboard:** Call `GET /sessions/{code}/leaderboard` (`200`) or `GET /sessions/{code}/players` (`200`) to see player scores and shared ranks (for example, `1, 2, 2, 4` on ties).

A player counts as having completed a game when they are seated in a session that has been closed (`CLOSED` / finished) by the host.

## Hosts

1. **Prepare a shift (question bank):** Log in as a `HOST` (or `ADMIN`) and create a shift with `POST /shifts` (`201`, `403` for `PLAYER`). Add questions with `POST /shifts/{id}/questions` containing 2 to 6 choices where **exactly one** choice has `is_correct: true` (`201`, or `400` if zero or multiple choices are marked correct). Optionally upload a PNG or JPEG cover image (up to 1 MB) via `PUT /shifts/{id}/cover` (`200`, `400` for invalid file type, `413` if over 1 MB). You can review your shifts via `GET /shifts` (with `?page=`, `?limit=`, `?q=`, and allow-listed `?sort=`) and `GET /shifts/{id}?include=questions`, or edit/delete unused shifts and questions (`409` once a shift has been used in a session).
2. **Start a game and share the code:** Create a new session with `POST /sessions` referencing your `shift_id` (`201`). The server generates a unique 6-digit `join_pin` (`code`) and places the session in `LOBBY`. Share that 6-digit code with players so they can join. When ready, call `PATCH /sessions/{code}` with `status: "RUNNING"` (`200`) to move to question `1` and start the server timer (`question_started_at`).
3. **Run the game to the end:** Advance one question at a time using `PATCH /sessions/{code}` with the next `current_position` (`200`; skipping questions returns `409 NOT_NEXT_QUESTION`, and advancing past the last question returns `409 NO_MORE_QUESTIONS`). After the final question, call `PATCH /sessions/{code}` with `status: "CLOSED"` (`200`) to finalize the session and publish final standings to `GET /sessions/{code}/leaderboard` and `/results`.

## Admins

On a fresh production server (Render), the first `ADMIN` account is automatically created on startup by `scripts/create-admin.js` using the `ADMIN_SCHOOL_ID` and `ADMIN_PASSWORD` environment variables (no demo seed data is loaded).

An admin can view all registered accounts with `GET /users` (`200`, `403` if called by a `PLAYER` or `HOST`) and promote or demote accounts with `PATCH /users/{id}/role` (`PLAYER`, `HOST`, or `ADMIN`, returning `200`, `400` for invalid roles, or `404` if the user does not exist). To prevent accidental lockout, an admin cannot change their own role (`409`). Admins also have permission to manage shifts and sessions.

## The Library Game Hub

- `GET /health` returns `200` with `"database": "up"` when the API and PostgreSQL are healthy (`503` otherwise).
- `GET /game-info` returns the public game metadata card (title, developer username, version).
- `GET /results` requires the `X-Hub-Key` header matching `HUB_API_KEY` (`401 HUB_KEY_REQUIRED` or invalid key if missing/wrong). It accepts an optional `?since=<ISO-8601 timestamp>` query parameter (`400` if malformed) to return only games finished after that time. Each listed game includes its session code, timestamps, and completed players with their scores and podium ranks.

## When something goes wrong

Every error response uses the standard JSON format:

```json
{
  "error": {
    "code": "ERROR_CODE",
    "message": "Human-readable explanation."
  }
}
```

Common status codes users may encounter:
- **`400` (Validation / Bad Request):** Missing or invalid input fields, weak password, invalid `?sort=` column, invalid `?since=` timestamp, zero/multiple correct choices on a question, submitting a choice that does not belong to the active question, or uploading a non-PNG/JPEG cover.
- **`401` (Unauthorized):** Missing, expired, or tampered JWT (`INVALID_TOKEN`), using `X-Demo-User`, wrong login credentials (`INVALID_CREDENTIALS`), or missing/invalid `X-Hub-Key` (`HUB_KEY_REQUIRED`).
- **`403` (Forbidden):** Calling an admin-only (`/users`), host/admin-only (`/shifts`), or non-owned resource route without permission, or submitting an answer when not seated in the session.
- **`404` (Not Found):** Unknown endpoint (`NOT_FOUND`), or non-existent user, shift, question, or session code.
- **`409` (Conflict):** Duplicate `school_id`, `email`, or session `nickname`; answering the same question twice (`ALREADY_ANSWERED`); modifying a shift already used in a session; skipping questions (`NOT_NEXT_QUESTION`) or going past the end (`NO_MORE_QUESTIONS`); calling gameplay endpoints when the session is not `RUNNING`; or an admin changing their own role.
- **`413` (Payload Too Large):** Cover image file exceeds the 1 MB upload limit.