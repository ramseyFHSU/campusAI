# CampusAI Hub

CampusAI Hub is a university AI toolkit. People browse AI tools that an admin has approved, submit tools for review, share stories with an optional image or video, comment, and send contact messages. Admins review tool submissions, moderate stories and comments, read contact messages, manage users, and see dashboard figures.

## Stack

- Frontend: React 18, Vite 6, React Router 7, Tailwind CSS 3, Axios
- Backend: Node.js 22+, Express 4, MongoDB with Mongoose 8
- Auth: JWT (bearer token) with bcrypt password hashing
- Uploads: Multer to local disk, validated by type, size and file signature

```text
campusai-hub/
├── client/              React app
├── server/              Express API
│   ├── src/             app, routes, controllers, models, middleware, scripts
│   ├── test/            API tests (node:test)
│   ├── seed-assets/     sample image used by the seed script
│   └── uploads/         uploaded files in development
├── docker-compose.yml   local MongoDB only
├── LOCAL_SETUP.md       local setup, test accounts, seeding, tests
└── README.md
```

## Run locally

Short version below. `LOCAL_SETUP.md` has the full walk-through, the test accounts and troubleshooting.

```bash
docker compose up -d
```

```bash
cd server
cp .env.example .env
```

Put a value in `JWT_SECRET` (the example file shows a command that generates one), then:

```bash
npm install
npm run seed
npm run dev
```

In a second terminal:

```bash
cd client
cp .env.example .env
npm install
npm run dev
```

The app is at `http://localhost:5173`, the API at `http://localhost:5000`.

## Configuration

### Server (`server/.env`)

| Variable | Required | Default | Purpose |
| --- | --- | --- | --- |
| `MONGO_URI` | yes | | MongoDB connection string, including the database name |
| `JWT_SECRET` | yes | | Signs login tokens. In production it must be at least 32 random characters, or the server refuses to start |
| `PORT` | no | `5000` | Port the API listens on |
| `JWT_EXPIRES_IN` | no | `7d` | Token lifetime |
| `CLIENT_ORIGIN` | production | `http://localhost:5173` in development | Browser origins allowed to call the API, comma-separated. Required in production unless `SERVE_CLIENT=true` |
| `NODE_ENV` | production | | Set to `production` when deployed. Hides error details and enforces the checks above |
| `TRUST_PROXY` | behind a proxy | | Number of reverse proxies in front of the app, usually `1`. Needed so rate limits and logs see the real client address |
| `UPLOAD_DIR` | production | `server/uploads` | Directory for uploaded files. Point it at a persistent volume |
| `SERVE_CLIENT` | no | | `true` makes the API also serve the built React app |
| `CLIENT_DIST` | no | `client/dist` | Location of the built React app when `SERVE_CLIENT=true` |
| `MONGO_URI_TEST` | no | `mongodb://127.0.0.1:27017/campusai_test` | Database for `npm test`. Its name must end in `_test`. It is wiped on every run |
| `SEED_ADMIN_PASSWORD`, `SEED_USER_PASSWORD` | no | see `LOCAL_SETUP.md` | Override the passwords of the seeded test accounts |
| `SEED_CONFIRM_DB` | no | | Confirms a local database whose name does not end in `_dev` or `_test` as disposable |

The server checks its configuration when it starts and exits with a list of what is missing.

### Client (`client/.env`)

| Variable | Default | Purpose |
| --- | --- | --- |
| `VITE_API_URL` | `http://localhost:5000/api` in development, `/api` in a production build | Base URL of the API. Read at build time |

## Scripts

Server (`cd server`):

| Command | What it does |
| --- | --- |
| `npm run dev` | Start the API and restart on file changes |
| `npm start` | Start the API |
| `npm test` | Run the API tests against `MONGO_URI_TEST` |
| `npm run seed` | Create or refresh the test accounts and sample data. Refuses anything that is not a local or test database |
| `npm run seed:reset` | Remove everything the seed created, and nothing else |
| `npm run seed:admin -- person@university.edu` | Promote an existing account to admin |

Client (`cd client`):

| Command | What it does |
| --- | --- |
| `npm run dev` | Start the Vite dev server |
| `npm run build` | Build to `client/dist` |
| `npm run preview` | Serve the build locally |

## Roles and the first admin

Public sign-up always creates a regular user. A `role` sent by the client is ignored. There are two ways to get an admin:

- Local and test databases: `npm run seed` creates a test admin (see `LOCAL_SETUP.md`).
- Production: sign up through the site, then run `npm run seed:admin -- your-email@university.edu` on the server. After that, admins can promote others from Admin, Users.

The API reads the user's role from the database on every request, so a role change, a deletion or a password change takes effect immediately. An admin cannot change their own role or delete themselves, and the last admin cannot be demoted or deleted.

## Routes

Frontend:

| Path | Who | Page |
| --- | --- | --- |
| `/`, `/about`, `/tools`, `/tools/:id`, `/stories`, `/stories/:id`, `/contact` | everyone | Public pages |
| `/signin`, `/signup` | signed out | Account pages |
| `/contribute`, `/tools/new`, `/stories/new` | signed in | Submit a tool, share a story |
| `/my-contributions`, `/profile` | signed in | Dashboard and profile |
| `/admin`, `/admin/tools`, `/admin/stories`, `/admin/messages`, `/admin/users` | admin | Admin area |

API (all under `/api`):

| Method and path | Access | Purpose |
| --- | --- | --- |
| `GET /health` | public | `200` when the database is connected, `503` when it is not |
| `POST /auth/register`, `POST /auth/login` | public, rate limited | Create an account, sign in |
| `GET /auth/me`, `PUT /auth/me` | signed in | Read and update name and email |
| `PUT /auth/me/avatar`, `DELETE /auth/me/avatar` | signed in | Upload or remove the profile picture |
| `PUT /auth/me/password` | signed in | Change password. Signs out other sessions and returns a new token |
| `GET /tools`, `GET /tools/categories`, `GET /tools/:id` | public | Approved tools. Owners and admins can also read their unapproved ones |
| `POST /tools` | signed in | Submit a tool. Always created as `pending` |
| `PUT /tools/:id`, `DELETE /tools/:id` | owner while pending, or admin | Edit or withdraw |
| `GET /tools/mine/list` | signed in | The caller's submissions |
| `GET /tools/admin/all`, `PATCH /tools/:id/status` | admin | Review queue, approve or reject with notes |
| `GET /stories`, `GET /stories/:id` | public | Stories |
| `POST /stories`, `PUT /stories/:id`, `DELETE /stories/:id` | signed in. Author or admin for edit and delete | Create, edit, delete |
| `POST /stories/:id/comments` | signed in | Comment |
| `DELETE /stories/:id/comments/:commentId` | comment author or admin | Remove a comment |
| `POST /contact` | public, rate limited | Send a message |
| `GET /contact`, `DELETE /contact/:id` | admin | Read and delete messages |
| `GET /users`, `GET /users/:id`, `PUT /users/:id`, `DELETE /users/:id` | admin | User management |
| `GET /admin/stats` | admin | Dashboard figures |

Errors are JSON: `{ "message": "..." }`, plus an `errors` list for validation failures.

## Rules the API enforces

- Passwords: at least 8 characters for new passwords. Existing shorter passwords still work until changed.
- Tool links must start with `http://` or `https://`.
- Images: JPG, PNG, GIF or WebP, up to 5 MB. Videos (stories only): MP4, WebM or MOV, up to 50 MB. SVG is not accepted because it can carry scripts.
- The server checks each file's first bytes against its declared type, names the stored file itself, and serves uploads with `nosniff` and a sandboxing policy.
- Tools appear publicly only after an admin approves them. Stories are published immediately and moderated afterwards.
- Rate limits per address: 10 failed sign-ins per account and 100 overall per 15 minutes, 20 sign-ups per hour, 10 contact messages per hour, 60 submissions, uploads or comments per 15 minutes.

## Tests

```bash
cd server
npm test
```

43 tests cover sign-up and sign-in, sessions, role checks on every protected route, tool submission and review, stories, comments, upload validation, the contact form, error handling, and the seed script's safety checks. They need a MongoDB at `MONGO_URI_TEST` and only touch that database.

## Deploying

The app assumes HTTPS is terminated by a reverse proxy, load balancer or platform in front of it, and that the proxy redirects HTTP to HTTPS. The API sends HSTS and the other security headers itself.

### Option A: one origin (simplest)

The API serves the built React app. No CORS setup is needed and direct links such as `/stories/123` load correctly.

```bash
cd client
npm ci
npm run build
```

```bash
cd server
npm ci --omit=dev
NODE_ENV=production SERVE_CLIENT=true npm start
```

Leave `VITE_API_URL` unset for the build so the app calls `/api` on its own origin.

### Option B: static host for the app, separate API

1. Build the client with `VITE_API_URL=https://api.example.edu/api`.
2. Configure the static host to return `index.html` for unknown paths. Without that rewrite, direct links and page refreshes return 404.
3. Add security headers at the static host. A policy matching the one the API sends: `default-src 'self'; script-src 'self'; style-src 'self'; font-src 'self'; img-src 'self' data: blob: https:; media-src 'self' blob: https://api.example.edu; connect-src 'self' https://api.example.edu; frame-ancestors 'none'; object-src 'none'; base-uri 'self'`.
4. Run the API with `NODE_ENV=production` and `CLIENT_ORIGIN=https://app.example.edu`.

### Production checklist

- `NODE_ENV=production`, a long random `JWT_SECRET`, and a `MONGO_URI` for a database that requires authentication and TLS. Keep secrets in the host's secret store. Never commit `.env`.
- `TRUST_PROXY` set to the number of proxies in front of the app.
- `UPLOAD_DIR` on a persistent, backed-up volume. Most platforms wipe the local disk on every deploy, which would delete every uploaded picture and video.
- One API instance, or a shared volume plus a shared rate-limit store. Uploads on local disk and in-memory rate limits both assume a single process. To move uploads to object storage, replace the storage engine in `server/src/middleware/upload.js`.
- Database backups, and a monitor on `GET /api/health`.
- Create the first admin with `npm run seed:admin`. Do not run `npm run seed` against production. It refuses, by design.

## Upgrading an existing deployment

- Tokens issued before this version stay valid until they expire.
- Categories are now stored in lower case. Older mixed-case values still match the filters.
- Search no longer uses the MongoDB text index on tools. You can drop it (`name_text_description_text_tags_text`).
- Tools saved earlier with a link that lacks `http(s)://` are flagged in the admin list and must be corrected when edited.
- `server/seed.js` and `server/seeders/toolSeeder.js` were removed. Both deleted every tool in a hard-coded database. `npm run seed` replaces them.

## Known gaps

These need a decision or an outside service, so they are not built:

- Password reset and email verification. There is no email provider configured. The sign-in page points people to the contact form.
- Terms of Service and Privacy Policy. Sign-up asks people to agree to them, but the documents do not exist yet.
- Stories publish without review. If the university wants review before publishing, stories need a status like tools have.
- The login token is kept in `localStorage`. Moving to an HTTP-only cookie is safer against script injection but needs CSRF protection and a server change.
- Uploads are not scanned for malware, and videos are stored as uploaded. MOV files do not play in every browser.
