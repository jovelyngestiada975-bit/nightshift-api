# NightShift.exe API

Backend API for NightShift.exe, a survival-horror tournament game for the SorSU Bulan Campus library.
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
git clone https://github.com/jovelyngestiada975-bit/nightshift-api.git
cd nightshift-api
npm install
```

## How to run the tests

Automated tests use a separate `<DB_NAME>_test` database (`nightshift_db_test`) so your development data is never wiped.

```bash
npm test
npm run test:coverage
```


## Demo accounts

| School ID | Role |
|---|---|
| `2099-9001` | `ADMIN` |
| `2099-0004` | `HOST` |
| `2099-0005` | `HOST` |
| `2099-0001` | `PLAYER` |
| `2099-0002` | `PLAYER` |
| `2099-0003` | `PLAYER` |

## Live Deployment

The NightShift.exe API is deployed on Render.

- **Live API:** https://nightshift-api-jovelyn.onrender.com/api/v1
- **Health Check:** https://nightshift-api-jovelyn.onrender.com/api/v1/health
- **Swagger UI:** https://nightshift-api-jovelyn.onrender.com/api/v1/docs/
The health-check endpoint verifies the API status and PostgreSQL database connection.

## API Documentation

This project uses OpenAPI 3.0 for API documentation and Swagger UI for interactive API exploration.

[Open NightShift.exe API Documentation](https://nightshift-api-jovelyn.onrender.com/api/v1/docs/)

Swagger UI provides the documented endpoints, request parameters, response formats, and authentication requirements.

## Deploying to Render

The application is deployed using Render Blueprint through the `render.yaml` configuration file.

Deployment configuration:

- Web Service: `nightshift-api-jovelyn`
- Database: `nightshift-api-jovelyn-db`
- Repository: `jovelyngestiada975-bit/nightshift-api`
- Branch: `main`

Deployment steps:

1. Connect the GitHub repository to Render.
2. Select the `main` branch.
3. Configure the required environment variables.
4. Apply the Render Blueprint configuration.
5. Verify that the web service is successfully deployed.
6. Test the health-check endpoint.
7. Open Swagger UI to verify the API documentation.

## Deployment Verification

- [x] Render Web Service deployed
- [x] PostgreSQL database created
- [x] API health check successful
- [x] Database connection verified
- [x] OpenAPI 3.0 documentation available
- [x] Swagger UI accessible

Deployment Status: Live