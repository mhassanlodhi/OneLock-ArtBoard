# Collaborative Graphics Editor

A **course-style MERN prototype** for a collaborative graphics editor with **strict file-level single-editor locking**. Multiple users can open the same design file, see presence and live canvas updates, but **only one user at a time** may hold the edit lock; everyone else is read-only until the lock is released.

## Features

- **Authentication**: Email/password (bcrypt) and **Google Sign-In** (ID token verification on the server).
- **Dashboard**: Owned projects, shared projects, create project, pending **invite accept** flow.
- **Project management**: Rename (owner), files list, create files with **templates** (blank, social post, poster, presentation slide).
- **Invites**: Owner invites by email; in-app list + accept for matching accounts.
- **Editor (React Konva)**: Shapes (rectangle, circle, line, polygon, text), selection, drag, transform, colors, typography, delete, page background.
- **Real-time**: Socket.IO rooms per file — presence, lock events, live canvas broadcasts.
- **Locking (backend-enforced)**: Atomic MongoDB acquire; only lock holder may save/patch; REST + Socket.IO stay in sync.
- **Save / autosave**: Manual save and debounced autosave while holding the lock.
- **Export**: PNG (via Konva stage) and JSON download.
- **Google Drive (OAuth link)**: On **Settings**, sign in once with Google OAuth; the server stores a **refresh token** (course-level — encrypt in production). **No** upload/import UI yet — extend with `googleapis` + `drive.files.*` using that token.

## Tech stack

| Layer    | Technologies |
|----------|----------------|
| Frontend | React (Vite), TypeScript, Tailwind CSS, React Router, Zustand, Axios, Socket.IO client, React Konva |
| Backend  | Node.js, Express, MongoDB, Mongoose, Socket.IO, JWT, bcrypt, Google token verification (`google-auth-library`), Zod |
| Tooling  | `concurrently`, `tsx`, `nodemon` (optional server script), Docker Compose for MongoDB |

## Project structure

```
.
├── client/                 # Vite + React SPA
│   ├── public/
│   └── src/
│       ├── api/            # Axios wrappers
│       ├── assets/
│       ├── components/     # layout, auth, editor, common
│       ├── hooks/          # e.g. Socket.IO file room
│       ├── lib/
│       ├── pages/          # auth, dashboard, project, editor, settings
│       ├── routes/
│       ├── store/          # Zustand (auth, editor)
│       ├── types/
│       └── utils/
├── server/                 # Express API + Socket.IO
│   └── src/
│       ├── config/
│       ├── controllers/
│       ├── middlewares/
│       ├── models/
│       ├── realtime/       # global IO reference for REST → socket broadcast
│       ├── routes/
│       ├── seed/
│       ├── services/
│       ├── sockets/
│       └── utils/
├── docker-compose.yml      # Optional local MongoDB
├── .env.example
├── package.json            # npm workspaces + scripts
└── README.md
```

## Prerequisites

- **Node.js 20+** (recommended)
- **MongoDB** reachable at `MONGODB_URI` (local install or Docker — see below)

## Environment variables

Copy `.env.example` to `.env` in the **repository root** for a single-file workflow, or maintain separate env files:

| Variable | Purpose |
|----------|---------|
| `SERVER_PORT` | API + Socket.IO port (default **`5050`** — avoids macOS AirPlay on **5000**) |
| `MONGODB_URI` | Mongo connection string |
| `JWT_SECRET` | Signing secret for access tokens |
| `JWT_EXPIRES_IN` | JWT lifetime (e.g. `7d`) |
| `CLIENT_URL` | Allowed browser origins (comma-separated). Defaults in code include `http://localhost:5173` and `http://127.0.0.1:5173`. |
| `GOOGLE_CLIENT_ID` | Google Sign-In audience (required on server for `/api/auth/google`). Often the same OAuth **Web client** ID as Drive. |
| `GOOGLE_CLIENT_SECRET` | Optional for Sign-In (**ID token** flow). **Required** for Drive OAuth **code exchange** if you use Drive connect. |
| `GOOGLE_DRIVE_CLIENT_ID` | Drive OAuth client ID (defaults to `GOOGLE_CLIENT_ID` if empty) |
| `GOOGLE_DRIVE_CLIENT_SECRET` | Drive OAuth secret (defaults to `GOOGLE_CLIENT_SECRET` if empty) |
| `GOOGLE_DRIVE_REDIRECT_URI` | Must match **Authorized redirect URI** in Google Cloud (e.g. `http://localhost:5050/api/drive/oauth/callback` when `SERVER_PORT=5050`) |

**Client** (`client/.env.example`):

- `VITE_API_URL` — Leave empty in development to use the Vite dev proxy (`/api` → `http://localhost:5050`). Set to your API origin in production.
- `VITE_PROXY_TARGET` — Optional; override proxy target if the API is not on port **5050**.
- `VITE_GOOGLE_CLIENT_ID` — Must match `GOOGLE_CLIENT_ID` for the Google button.

### Google Cloud setup (Sign-In + Drive)

1. In [Google Cloud Console](https://console.cloud.google.com/), create or pick a project.
2. **APIs**: Enable **Google Identity Services** (Sign-In uses the GIS script). Enable **Google Drive API** if you connect Drive from Settings.
3. **Credentials** → **Create credentials** → **OAuth client ID** → type **Web application**.
4. **Authorized JavaScript origins**: your Vite origin, e.g. `http://localhost:5173` (and production URL later).
5. **Authorized redirect URIs**: exactly the value of `GOOGLE_DRIVE_REDIRECT_URI` (e.g. `http://localhost:5050/api/drive/oauth/callback`). The **API** host/port must match how you run the server (`SERVER_PORT`).
6. Copy the **Client ID** into **`GOOGLE_CLIENT_ID`** (server) and **`VITE_GOOGLE_CLIENT_ID`** (client). Copy the **Client secret** into **`GOOGLE_CLIENT_SECRET`** and **`GOOGLE_DRIVE_CLIENT_SECRET`** (or set `GOOGLE_DRIVE_*` overrides if you use a second OAuth client).

After OAuth, Google redirects to your app with `?drive=connected` or `?drive=error`. **Production:** treat refresh tokens as secrets (encryption at rest, least-privilege scopes).

## MongoDB options

### Local MongoDB

Install MongoDB locally and ensure it listens on `127.0.0.1:27017`, or point `MONGODB_URI` at your instance.

### Docker (recommended for class demos)

```bash
docker compose up -d
```

This starts **MongoDB 7** on port **27017** with a named volume. Use:

`MONGODB_URI=mongodb://127.0.0.1:27017/collab_graphics_editor`

## Install

From the repository root:

```bash
npm install
```

Workspaces install dependencies for `client` and `server`.

## Seed demo data

```bash
npm run seed
```

Creates (and **resets** prior demo rows for):

- **alice@demo.local** / password **`demo123`** (project owner)
- **bob@demo.local** / password **`demo123`** (collaborator)
- One shared project with **two** starter design files

## Development

Terminal 1 (or use the combined command):

```bash
npm run dev
```

This runs **server** (`tsx watch`) and **client** (`vite`) together.

Individual processes:

```bash
npm run dev:server
npm run dev:client
```

Optional server with **nodemon** (instead of `tsx watch`):

```bash
npm run dev:nodemon -w server
```

## Automated tests

Uses **Vitest** + **Supertest** + **mongodb-memory-server** (no local MongoDB or Docker needed for the test run):

```bash
npm run test
```

Covers signup, duplicate email rejection, **project creation** (works on a standalone `mongod` without replica-set transactions), and **edit-lock** denial for a second collaborator.

## Production build

```bash
npm run build
npm run start
```

`npm run start` runs the compiled server from `server/dist`; serve the Vite `client/dist` with any static file host, or preview locally:

```bash
npm run preview -w client
```

## Demo workflow (locking)

1. Run MongoDB, `npm install`, `npm run seed`, `npm run dev`.
2. Log in as **Alice**, open the demo project, open a file, click **Start editing** — Alice holds the lock.
3. In another browser (or incognito), log in as **Bob**, open the **same** file — Bob is **read-only** and sees who is editing.
4. Alice draws or edits; Bob sees **live canvas updates** over Socket.IO.
5. Alice clicks **Stop editing** (or closes the tab — disconnect releases the lock **best effort**).
6. Bob clicks **Start editing** — lock transfers; Bob can save.

**Assignment rule:** Only one editor per file; enforcement is in **MongoDB** (atomic `findOneAndUpdate` when lock is `null`) and on **save/patch** routes (`assertLockHolder`). The UI mirrors that state but is not authoritative.

## REST API overview

- `POST /api/auth/signup` · `POST /api/auth/login` · `POST /api/auth/google` · `GET /api/auth/me`
- `GET|POST /api/projects` · `GET|PATCH /api/projects/:projectId` · `GET /api/projects/:projectId/members` · `POST /api/projects/:projectId/invite`
- `GET|POST /api/projects/:projectId/files`
- `GET|PATCH /api/files/:fileId` · `POST /api/files/:fileId/save`
- `POST /api/files/:fileId/lock/acquire` · `POST /api/files/:fileId/lock/release`
- `GET /api/invites` · `POST /api/invites/:inviteId/accept`
- `GET /api/drive/status` · `POST /api/drive/oauth/url` · `GET /api/drive/oauth/callback` · `DELETE /api/drive/disconnect`
- `GET /api/health`

## Socket.IO events (summary)

**Client → server:** `file:join`, `file:leave`, `lock:request`, `lock:release`, `canvas:update`  

**Server → client:** `presence:update`, `user:joined`, `user:left`, `lock:acquired`, `lock:released`, `lock:denied`, `canvas:updated`  

REST lock/save actions also broadcast via the realtime hub so clients stay aligned even if they only use HTTP.

## Troubleshooting

| Issue | What to check |
|-------|----------------|
| `ECONNREFUSED` to MongoDB | Mongo running? URI correct? Try `docker compose up -d`. |
| **500** creating a project (older builds) | Was caused by Mongo **multi-document transactions** on a non–replica-set `mongod`. Current code avoids that; run `npm test` to verify locally. |
| CORS errors | Use the same host you opened in the browser (`localhost` vs `127.0.0.1`). Both are allowed by default; extend with comma-separated `CLIENT_URL`. |
| **403** on `/api/*` (signup/login) while the API is “running” | On macOS, **port 5000** is often **AirPlay Receiver**, which answers HTTP with **403**. Use **`SERVER_PORT=5050`** (the project default) and restart `npm run dev:server`. Ensure your root `.env` is not still forcing `5000`. |
| Google sign-in fails | Same client ID on **server** (`GOOGLE_CLIENT_ID`) and **client** (`VITE_GOOGLE_CLIENT_ID`); authorized JavaScript origins in Google Cloud console. |
| Drive connect fails / redirect error | **`GOOGLE_DRIVE_REDIRECT_URI`** must equal a registered **Authorized redirect URI** (scheme, host, port, path). Use the **backend** URL (same as `/api`). |
| Socket cannot connect | In dev, with empty `VITE_API_URL`, the client uses **same origin** as the Vite app; `/socket.io` is proxied to the API (see `client/vite.config.ts`, port from root `.env` **`SERVER_PORT`** or default **5050**). |
| 401 on API | Log in again; token stored in `localStorage` under `cge_token`. |

## Known limitations

- Not a Figma/Canva production product: no OT/CRDT, no versioning, no comments, no production deployment story.
- **Google Drive**: OAuth **link** + stored refresh token only; no in-app Drive file browser or import/export UI.
- Line/polygon transform handles are basic; undo/redo is omitted.
- Invite email is **in-app only** (no real email delivery).

## Future improvements

- Richer vector tools, grouped objects, image uploads.
- Drive export/import using the stored refresh token + `googleapis` (`drive.files.create`, etc.).
- Activity log UI for the existing `ActivityLog` model.
- More integration tests (e.g. Drive routes when OAuth is unset) and CI.

## License

Educational prototype — use and modify for your course submission as needed.
