# Local setup and test accounts

This guide is for running CampusAI Hub on your own machine or against a dedicated test database. Nothing here applies to production. The accounts below are fake, use a reserved email domain that cannot receive mail, and exist only in databases you seed yourself.

## What you need

- Node.js 22 or newer
- MongoDB 6 or newer. The included compose file starts one with Docker.

## 1. Start MongoDB

```bash
docker compose up -d
```

It listens on `127.0.0.1:27017` only and keeps its data in a Docker volume. If you already run MongoDB locally, skip this step.

## 2. Configure and start the API

```bash
cd server
cp .env.example .env
```

Generate a secret and paste it after `JWT_SECRET=` in `server/.env`:

```bash
node -e "console.log(require('crypto').randomBytes(48).toString('hex'))"
```

```bash
npm install
npm run seed
npm run dev
```

The example file points at a database called `campusai_dev`. The name matters: the seed script only writes to databases it can confirm are local or test databases (see "Safety checks" below).

## 3. Start the app

In a second terminal:

```bash
cd client
cp .env.example .env
npm install
npm run dev
```

Open `http://localhost:5173`.

## Test accounts

`npm run seed` creates these. The passwords are placeholders for local use.

| Role | Email | Password | Use it to check |
| --- | --- | --- | --- |
| Admin | `admin@campusai.test` | `CampusAI-Admin-Test-1!` | Admin dashboard, tool review, story and comment moderation, messages, user management |
| Regular user | `user@campusai.test` | `CampusAI-User-Test-1!` | Submitting tools, sharing stories, commenting, profile, dashboard. Must not be able to open `/admin` |
| Regular user | `faculty@campusai.test` | `CampusAI-User-Test-1!` | A second member, for checking that people cannot edit each other's content |

To use different passwords, set `SEED_ADMIN_PASSWORD` and `SEED_USER_PASSWORD` in `server/.env` before seeding. Running the seed again resets the passwords to whatever is configured.

Admin rights come only from the seed script (local and test) or from `npm run seed:admin` (any environment, needs shell and database access). Sign-up cannot create an admin.

## What the seed creates

Everything is labelled so it cannot be mistaken for real content.

- 3 users with names ending in "(seed)"
- 9 fictional tools with names ending in "(Sample)" and links to `example.com`: 6 approved, 2 pending, 1 rejected with reviewer notes
- 4 stories with titles starting "[Sample]", one with an image, two with comments
- 3 contact messages from `@campusai.test` senders

## Running it again, and removing it

The seed is safe to run as often as you like. It matches existing records and updates them, so nothing is duplicated.

```bash
npm run seed
```

To remove the test data:

```bash
npm run seed:reset
```

Reset deletes the `@campusai.test` users, the tools and stories they own, their comments on other stories, the sample contact messages and the sample image. It leaves everything else alone. Anything created by an account that was deleted before the reset is no longer linked to a seed user, so it stays.

To start from nothing, drop the local database and seed again:

```bash
docker compose exec mongo mongosh --quiet --eval "db.getSiblingDB('campusai_dev').dropDatabase()"
```

```bash
npm run seed
```

To delete the local MongoDB and its data completely:

```bash
docker compose down -v
```

## Safety checks in the seed script

The script stops before writing anything unless the target is clearly local or test:

1. `NODE_ENV=production` is always refused.
2. A database whose name ends in `_dev` or `_test` (also `-dev`, `-test`) is accepted on any host. This is how you seed a dedicated test database on a shared cluster.
3. Any other database is accepted only if it is on this machine and you set `SEED_CONFIRM_DB` to its exact name.

When it refuses, it prints the database and host it was pointed at and what to change. Never point `MONGO_URI` at a production database on a development machine.

## Running the API tests

```bash
cd server
npm test
```

The tests use `mongodb://127.0.0.1:27017/campusai_test` unless `MONGO_URI_TEST` says otherwise. That database must have a name ending in `_test`. It is wiped before and after each test file. Uploads made by the tests go to a temporary folder, not to `server/uploads`.

## Things worth checking by hand

- Sign in as the regular user, open `/admin` directly: you are sent to the home page.
- Sign out on a protected page: you land on the home page, and the Back button leads to the sign-in page instead of the protected one.
- Submit a tool as the regular user, approve or reject it as the admin, and confirm the user's dashboard shows the result and the reviewer notes.
- Share a story with an image, then one with a video. Try a file over the size limit and a file of the wrong type.
- As the admin, delete a comment on someone else's story.
- Stop MongoDB (`docker compose stop`) and reload a page: the app shows an error with a retry, and `GET /api/health` returns 503.

## Troubleshooting

| Symptom | Cause and fix |
| --- | --- |
| `Cannot start: ... JWT_SECRET is missing` | `server/.env` has no secret. Generate one as shown above |
| `Failed to start server` with a connection error | MongoDB is not running. `docker compose up -d` |
| `Seed stopped before writing anything` | The database is not recognisably local or test. Read the message, it says what to change |
| Requests fail with a CORS error | The app is not on `http://localhost:5173`. Set `CLIENT_ORIGIN` in `server/.env` to the origin you are using |
| `Too many sign-in attempts` | Rate limits are per process. Restart the API to clear them |
