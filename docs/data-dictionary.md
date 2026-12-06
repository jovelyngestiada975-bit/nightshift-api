# Data dictionary

Generated from the database by `npm run docs:dictionary` on 2026-12-05, then described by hand.

### `camera_event_logs`

Records security camera monitoring events triggered during a game session.

| Column | Type | Null | Default | Keys and rules | Description |
|---|---|---|---|---|---|
| `log_id` | integer | no | auto number | ; PK | Unique primary key identifying each camera event log entry. |
| `session_id` | integer | no |  | ; FK REFERENCES game_sessions(session_id) ON DELETE CASCADE | Foreign key referencing the game session where the camera event occurred. |
| `camera_id` | integer | no |  | ; CHECK (ck_camera_id_range) | Identifier of the library security camera within the valid camera range. |
| `event_type` | character varying(20) | no |  | ; CHECK (ck_event_type_valid) | Type of camera event logged (constrained to allowed event types). |
| `timestamp` | timestamp with time zone | no | `now()` |  | Date and time when the camera event was recorded. |

### `choices`

Stores answer options belonging to a shift question, with at most one marked correct per question.

| Column | Type | Null | Default | Keys and rules | Description |
|---|---|---|---|---|---|
| `choice_id` | integer | no | auto number | ; PK | Unique primary key identifying each answer choice. |
| `question_id` | integer | no |  | ; FK REFERENCES questions(question_id) ON DELETE CASCADE | Foreign key referencing the question this choice belongs to. |
| `position` | integer | no |  |  | Server-assigned display order of the choice within its question. |
| `body` | character varying(255) | no |  |  | Text content of the answer choice shown to players. |
| `is_correct` | boolean | no | `false` |  | Flag indicating whether this choice is the single correct answer (hidden during gameplay). |

### `game_sessions`

Represents a hosted quiz/survival game session, including its 6-digit join PIN, lifecycle status, and current question timer.

| Column | Type | Null | Default | Keys and rules | Description |
|---|---|---|---|---|---|
| `session_id` | integer | no | auto number | ; PK; UNIQUE (uq_one_seat) | Unique primary key identifying each game session. |
| `user_id` | integer | no |  | ; FK REFERENCES users(user_id) ON DELETE CASCADE; UNIQUE (uq_one_seat) | Foreign key referencing the user account linked to the session seat constraint. |
| `night_number` | integer | no | `1` |  | Current in-game night number for the session. |
| `start_time` | timestamp with time zone | no | `now()` |  | Timestamp when the session was created or started. |
| `end_time` | timestamp with time zone | yes |  |  | Timestamp when the session ended; null while the game is not finished. |
| `result` | character varying(20) | no | `'running'` | ; CHECK (ck_game_sessions_result) | Outcome state of the session (such as running or finished). |
| `join_pin` | character(6) | yes |  | UNIQUE (game_sessions_join_pin_key) | Server-generated 6-digit code players use to look up and join the session. |
| `status` | character varying(20) | no | `'LOBBY'` |  | Current gameplay lifecycle state (`LOBBY`, `RUNNING`, or `CLOSED`). |
| `shift_id` | integer | yes |  | FK REFERENCES shifts(shift_id) ON DELETE SET NULL | Foreign key referencing the shift (question set) used in this session. |
| `host_id` | integer | yes |  | FK REFERENCES users(user_id) ON DELETE CASCADE | Foreign key referencing the host or admin user running the session. |
| `max_players` | integer | no | `10` |  | Maximum number of players allowed to join the session. |
| `current_position` | integer | no | `0` |  | Position of the currently active question (`0` while in `LOBBY`, `1`+ when `RUNNING`). |
| `question_started_at` | timestamp with time zone | yes |  |  | Server timestamp when the current question started, used to compute elapsed answer time. |

### `inspection_logs`

Tracks library inspection tasks assigned during a session, including attempts, penalties, and completion timestamps.

| Column | Type | Null | Default | Keys and rules | Description |
|---|---|---|---|---|---|
| `inspection_id` | integer | no | auto number | ; PK | Unique primary key identifying each inspection log entry. |
| `session_id` | integer | no |  | ; FK REFERENCES game_sessions(session_id) ON DELETE CASCADE | Foreign key referencing the game session for this inspection task. |
| `task_type` | character varying(20) | no |  |  | Category or type of inspection task performed. |
| `status` | character varying(12) | no |  | ; CHECK (ck_inspection_logs_status) | Current state of the inspection task (validated against allowed statuses). |
| `wrong_attempts` | integer | no | `0` |  | Count of incorrect attempts made on the inspection task. |
| `penalty_points` | integer | no | `0` |  | Penalty points deducted for mistakes during the inspection. |
| `issued_at` | timestamp with time zone | no | `now()` |  | Timestamp when the inspection task was issued. |
| `completed_at` | timestamp with time zone | yes |  |  | Timestamp when the inspection task was completed; null if incomplete. |

### `nights`

Stores per-night difficulty, route, and hazard records associated with a game session.

| Column | Type | Null | Default | Keys and rules | Description |
|---|---|---|---|---|---|
| `night_id` | integer | no | auto number | ; PK | Unique primary key identifying each night record. |
| `session_id` | integer | no |  | ; FK REFERENCES game_sessions(session_id) ON DELETE CASCADE | Foreign key referencing the parent game session. |
| `difficulty_level` | integer | no | `1` |  | Numeric difficulty tier for that night. |
| `route_taken` | character varying(10) | no |  |  | Identifier of the route selected during the night. |
| `hazards_triggered` | character varying(100) | yes |  |  | Optional summary of hazards triggered during the night. |

### `player_answers`

Records each player's submitted answer per question, enforcing one answer per player per question and storing server-calculated points.

| Column | Type | Null | Default | Keys and rules | Description |
|---|---|---|---|---|---|
| `answer_id` | integer | no | auto number | ; PK | Unique primary key identifying each submitted answer. |
| `session_id` | integer | no |  | ; FK REFERENCES game_sessions(session_id) ON DELETE CASCADE | Foreign key referencing the game session in which the answer was submitted. |
| `player_id` | integer | no |  | ; FK REFERENCES players(player_id) ON DELETE CASCADE; UNIQUE (uq_player_question_answer) | Foreign key referencing the seated player; paired with `question_id` to prevent duplicate answers. |
| `question_id` | integer | no |  | ; FK REFERENCES questions(question_id) ON DELETE CASCADE; UNIQUE (uq_player_question_answer) | Foreign key referencing the question answered; unique per player. |
| `choice_id` | integer | no |  | ; FK REFERENCES choices(choice_id) ON DELETE CASCADE | Foreign key referencing the choice selected by the player. |
| `is_correct` | boolean | no |  |  | Whether the selected choice was the correct answer. |
| `points_awarded` | integer | no | `0` |  | Server-computed score awarded for the answer based on correctness and elapsed time. |
| `answered_at` | timestamp with time zone | no | `now()` |  | Server timestamp when the answer was recorded. |

### `players`

Represents a user's seated participation in a specific game session, including their unique session nickname and running score.

| Column | Type | Null | Default | Keys and rules | Description |
|---|---|---|---|---|---|
| `player_id` | integer | no | auto number | ; PK | Unique primary key identifying a player's seat in a session. |
| `session_id` | integer | no |  | ; FK REFERENCES game_sessions(session_id) ON DELETE CASCADE; UNIQUE (uq_player_session_user); UNIQUE (uq_player_nickname) | Foreign key referencing the game session the player joined. |
| `user_id` | integer | no |  | ; FK REFERENCES users(user_id) ON DELETE CASCADE; UNIQUE (uq_player_session_user) | Foreign key referencing the authenticated user account; enforces one seat per account per session. |
| `nickname` | character varying(24) | no |  | ; UNIQUE (uq_player_nickname) | Display name chosen by the player, unique within the session. |
| `score` | integer | no | `0` |  | Cumulative points earned by the player in the session. |
| `last_seen_at` | timestamp with time zone | no | `now()` |  | Timestamp of the player's most recent join or rejoin activity in the session. |

### `questions`

Stores quiz questions belonging to a shift, including prompt text, time limit, and base point value.

| Column | Type | Null | Default | Keys and rules | Description |
|---|---|---|---|---|---|
| `question_id` | integer | no | auto number | ; PK | Unique primary key identifying each question. |
| `shift_id` | integer | no |  | ; FK REFERENCES shifts(shift_id) ON DELETE CASCADE | Foreign key referencing the shift that owns this question. |
| `position` | integer | no |  |  | Server-assigned sequential order of the question inside its shift. |
| `prompt` | character varying(500) | no |  |  | Question text presented to players during gameplay. |
| `time_limit_sec` | integer | no | `20` |  | Maximum allowed answer window in seconds for the question. |
| `base_points` | integer | no | `1000` |  | Maximum base points awarded for an instant correct answer. |
| `created_at` | timestamp with time zone | no | `now()` |  | Timestamp when the question was created. |

### `scores`

Stores aggregated career survival statistics for each user account.

| Column | Type | Null | Default | Keys and rules | Description |
|---|---|---|---|---|---|
| `score_id` | integer | no | auto number | ; PK | Unique primary key identifying each user summary score record. |
| `user_id` | integer | no |  | ; UNIQUE (scores_user_id_key); FK REFERENCES users(user_id) ON DELETE CASCADE | Foreign key referencing the user account (one summary record per user). |
| `best_night_reached` | integer | no | `0` |  | Highest night number achieved by the user. |
| `total_survival_time` | integer | no | `0` | ; CHECK (ck_scores_time_non_negative) | Cumulative survival time in seconds (must be non-negative). |
| `inspections_completed` | integer | no | `0` |  | Total number of inspection tasks completed by the user. |

### `shifts`

Represents a host-owned question bank (shift) with metadata, visibility, and optional uploaded cover image.

| Column | Type | Null | Default | Keys and rules | Description |
|---|---|---|---|---|---|
| `shift_id` | integer | no | auto number | ; PK | Unique primary key identifying each shift. |
| `host_id` | integer | no |  | ; FK REFERENCES users(user_id) ON DELETE CASCADE | Foreign key referencing the user who created and owns the shift. |
| `title` | character varying(150) | no |  |  | Title of the shift displayed to hosts and players. |
| `difficulty` | character varying(60) | yes | `'Standard'` |  | Difficulty label for the shift (defaults to `Standard`). |
| `is_public` | boolean | no | `false` |  | Flag indicating whether the shift is publicly visible to other hosts/players. |
| `created_at` | timestamp with time zone | no | `now()` |  | Timestamp when the shift was created. |
| `cover_path` | character varying(255) | yes |  |  | Relative server path to the uploaded PNG or JPEG cover image; null if none uploaded. |

### `users`

Stores registered user accounts, authentication credentials (bcrypt hashes), and RBAC roles.

| Column | Type | Null | Default | Keys and rules | Description |
|---|---|---|---|---|---|
| `user_id` | integer | no | auto number | ; PK | Unique primary key identifying each user account. |
| `school_id` | character varying(20) | no |  | ; UNIQUE (users_school_id_key) | Unique institutional ID used for login and identification. |
| `full_name` | character varying(100) | no |  |  | Full display name of the user. |
| `email` | character varying(120) | no |  | ; UNIQUE (users_email_key) | Unique email address of the user. |
| `role` | character varying(20) | no | `'PLAYER'` | ; CHECK (ck_users_role) | Authorization role controlling route access (`PLAYER`, `HOST`, or `ADMIN`). |
| `created_at` | timestamp with time zone | no | `now()` |  | Timestamp when the account was registered. |
| `password_hash` | character varying(60) | yes |  |  | 60-character bcrypt hash of the user's password (hidden by default and never returned in responses). |