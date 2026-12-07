# KomaWall

**KomaWall** is a clean anime & animation-movie live wallpaper platform. Hovering any frame plays 60 FPS motion and cursor parallax, and copying a single scene URL lets users apply it directly to their laptop or PC wallpaper from CMD/Terminal.

## Project Structure (Standalone `pnpm` Packages — Option A)

```text
komawall/
├── frontend/   # Next.js 16 (App Router, src/, TypeScript, Tailwind CSS, @/* aliases, pnpm-lock.yaml)
├── backend/    # NestJS 12 (src/, TypeScript, Zod validation, @/* aliases, pnpm-lock.yaml)
└── cli/        # TypeScript CLI (src/, @/* aliases, pnpm-lock.yaml) to set desktop wallpapers from a URL in CMD
```

## Path Aliases

- **Frontend (`frontend/tsconfig.json`)**: `@/*`, `@components/*`, `@lib/*`
- **Backend (`backend/tsconfig.json`)**: `@/*`, `@common/*`, `@config/*`, `@modules/*`
- **CLI (`cli/tsconfig.json`)**: `@/*`, `@core/*`, `@platform/*`

## Quick Start (Development with `pnpm`)

Open separate terminals inside `komawall/`:

1. **Run Backend (NestJS API on port `4000`)**
   ```bash
   cd backend
   pnpm run start:dev
   ```
   *(Or from root: `pnpm run dev:backend`)*  
   API runs at `http://localhost:4000/api/v1` (health check: `GET /api/v1/health`).

2. **Run Frontend (Next.js UI on port `3000`)**
   ```bash
   cd frontend
   pnpm run dev
   ```
   *(Or from root: `pnpm run dev:frontend`)*  
   Website runs at `http://localhost:3000`.

3. **Build & Run Wallpaper CLI (`cli/`)**
   ```bash
   cd cli
   pnpm run build
   node dist/index.js set http://localhost:3000/w/sakura-twilight-express
   ```
   - On **Windows**, this downloads the 1080p wallpaper PNG and sets it via Windows `SystemParametersInfo`.
   - Pass `--live` (`node dist/index.js set <url> --live`) to apply the 60 FPS HTML5 canvas live scene when **Lively Wallpaper** (free/open-source) is installed.

## Environment Files ($0 Local Defaults Included)

Copy `.env.example` to `.env` when deploying:
- `backend/.env.example`
- `frontend/.env.example`

## Free ($0) Deployment Path

- **Frontend**: Deploy `frontend/` to **Vercel (Hobby)** or **Cloudflare Pages** (`$0`, Root Directory: `frontend`).
- **Backend**: Deploy `backend/` to **Render** or **Koyeb** free tier (`$0`, Root Directory: `backend`).
- **CLI**: Publish `cli/` to **npm** (`$0`) so users anywhere can run `npx komawall set <url>` or `pnpm dlx komawall set <url>`.
