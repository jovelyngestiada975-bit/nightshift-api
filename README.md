# NightShift.exe API

Backend API for **NightShift.exe**, a survival-horror tournament game for the SorSU Bulan Campus library.
CS 313 Software Engineering 1, A.Y. 2026-2027.

- Developer: Jovelyn Pestaño (jovelyngestiada975-bit), BSCS 3-1
- Group and game concept: Group 1 (NightShift.exe)

This is my own build of my group's game concept. Every commit in this repository was made by me, with Git, on my own computer or in my own Codespace.

## Tech stack

| Layer | Tool |
|---|---|
| Runtime | Node.js 22 LTS or newer |
| Web framework | Express 5 |
| Database | PostgreSQL 16 or newer |
| ORM and migrations | Sequelize 6 with sequelize-cli |
| Validation | express-validator |
| Logger | morgan |

## Setup

```bash
git clone [repository-url]
cd cs313-game-api-template-main
npm install

```

## How to run the tests

Automated tests use a separate `<DB_NAME>_test` database (`nightshift_db_test`) so your development data is never wiped.

```bash
npm test
npm run test:coverage


## Demo accounts

All seeded accounts share the demo password: `NightShift.exe-2026`

| School ID | Role |
|---|---|
| `2099-9001` | `ADMIN` |
| `2099-0004` | `HOST` |
| `2099-0005` | `HOST` |
| `2099-0001` | `PLAYER` |
| `2099-0002` | `PLAYER` |
| `2099-0003` | `PLAYER` |
