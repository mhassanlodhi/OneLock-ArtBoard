# OneLock Artboard

A course-style MERN prototype for a collaborative graphics editor with backend-enforced, **file-level single-editor locking**. Multiple users can view presence and live canvas updates, but **only the lock holder** can save/modify a design file.

**Repository:** [github.com/mhassanlodhi/OneLock-ArtBoard](https://github.com/mhassanlodhi/OneLock-ArtBoard)

## Project Summary

- Collaborative canvas with backend-enforced, file-level **single-editor locking**.
- Realtime presence and updates over **Socket.IO**.
- Authentication via **email/password** and **Google Sign-In**; optional **Google Drive OAuth connect** (stores refresh token; no Drive file UI yet).

## Tech stack

| Layer    | Technologies |
|----------|----------------|
| Frontend | React (Vite), TypeScript, Tailwind CSS, React Router, Zustand, Axios, Socket.IO client, React Konva |
| Backend  | Node.js, Express, MongoDB, Mongoose, Socket.IO, JWT, bcrypt, Google token verification (`google-auth-library`), Zod |
| Tooling  | `concurrently`, `tsx`, `nodemon` (optional server script), Docker Compose for MongoDB |

## Project Setup (Quick Start)

1. Install dependencies (workspaces):

```bash
npm install
```

2. Configure environment variables:

```bash
cp .env.example .env
cp client/.env.example client/.env
```

Never commit `.env` or `client/.env` — they are gitignored. Only edit the local copies; keep placeholders in `*.env.example`.

At minimum, set: `SERVER_PORT`, `MONGODB_URI`, `JWT_SECRET`. For Google sign-in/Drive connect, also set `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET`, and the client-side `VITE_GOOGLE_CLIENT_ID` in `client/.env`.

3. Start MongoDB (recommended for local demos):

```bash
docker compose up -d
```

4. Seed demo data:

```bash
npm run seed
```

5. Run the app in development:

```bash
npm run dev
```

Tip: `SERVER_PORT` defaults to `5050` to avoid macOS AirPlay Receiver issues on `5000`.

## NPM scripts

| Script | Description |
|--------|-------------|
| `npm run dev` | Start server and client concurrently |
| `npm run dev:client` | Start Vite dev server only |
| `npm run dev:server` | Start Express API only |
| `npm run build` | Build client and server for production |
| `npm run start` | Run production server |
| `npm run seed` | Seed demo users and projects |
| `npm run test` | Run server integration tests |

## Environment (minimum)

Copy `.env.example` to `.env` in the repository root, and `client/.env.example` to `client/.env`. Do not commit either file.

- `SERVER_PORT` (default: `5050`)
- `MONGODB_URI`
- `JWT_SECRET`

Optional:
- `GOOGLE_CLIENT_ID` (server) and `VITE_GOOGLE_CLIENT_ID` (client) for Google Sign-In
- Drive connect:
  - `GOOGLE_DRIVE_REDIRECT_URI`
  - `GOOGLE_DRIVE_CLIENT_ID` / `GOOGLE_DRIVE_CLIENT_SECRET` (or reuse `GOOGLE_*` defaults)

## Demo accounts (after seed)

| Email | Password | Role |
|-------|----------|------|
| `alice@demo.local` | `demo123` | Project owner |
| `bob@demo.local` | `demo123` | Collaborator |

## Architecture notes

- **File lock:** Only one user holds the edit lock per design file; others receive read-only canvas updates.
- **Realtime:** Socket.IO rooms are scoped per file; presence and canvas patches broadcast to viewers.
- **Auth:** JWT in `Authorization` header for REST; socket handshake passes the same token.

