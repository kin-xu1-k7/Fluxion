# FLUXION Frontend

Interactive React + Vite + Tailwind CSS frontend for the **FLUXION** Java 21 / Spring Boot distributed rate limiter.

The frontend communicates exclusively with the Spring Boot REST API (`GET /api/v1/health` and `POST /api/v1/ratelimit/check`) through Axios in `src/services/rateLimitApi.js`. It does not include any mock backend, simulated API responses, or direct Redis connection logic.

## Stack

- React 18 & Vite 6
- Tailwind CSS v4
- Axios
- Framer Motion, GSAP & Lenis
- Three.js (interactive 3D CRT showcase)
- Lucide React

## Local Development (with Spring Boot Backend)

1. Start the authoritative Java/Spring Boot backend from `backend/` on port `8081`:

   ```bash
   cd backend
   mvn spring-boot:run
   ```

   Or with Redis/Memurai storage enabled:

   ```bash
   export RATE_LIMITER_STORAGE=redis
   mvn spring-boot:run
   ```

2. In a second terminal, install dependencies and start the Vite dev server from `frontend/`:

   ```bash
   cd frontend
   npm install
   npm run dev
   ```

3. Open the local Vite URL printed in the terminal (default `http://localhost:5173`).

During local development, `vite.config.js` automatically proxies `/api/*` requests to `http://localhost:8081` so no backend CORS changes are required.

## Environment Configuration

Copy `.env.example` to `.env.local` if you need to override the API origin:

| Variable | Default | Purpose |
| --- | --- | --- |
| `VITE_API_BASE_URL` | `""` (empty) | Optional Spring Boot backend origin for production builds (e.g. `https://api.example.com`). Leave empty to use relative `/api/*` requests via Vite dev proxy or a same-origin reverse proxy. |

No `localhost` URL is hardcoded in production builds. If `VITE_API_BASE_URL` points to a separate origin in production, configure CORS on the Spring Boot backend (or place both behind the same reverse proxy).

## Production Build

```bash
cd frontend
npm run build
npm run preview
```

To build against a separate deployed Spring Boot origin:

```bash
VITE_API_BASE_URL=https://api.example.com npm run build
```

The static output is generated in `frontend/dist/`.

## Notes

- Playground request history is stored only in browser session state and resets on page reload.
- In Redis mode, all rate-limit state is managed by the Spring Boot backend in Redis/Memurai. The frontend never exposes Redis credentials or connects to Redis directly.
- Repository verification screenshots remain in the root `evidence/screenshots/` directory.
