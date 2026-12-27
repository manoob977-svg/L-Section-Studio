# Auto L-Section Studio — Unified Canal & Drain Engineering Suite

Unified Next.js 15 + Supabase + Vercel engineering platform combining:
1. **Auto L-Section CAD Console** (`Canal` & `Drain` — `New` & `Revised` L-Sections, SVG multi-sheet drafting, AutoCAD `.DXF` layer export, A3 PDF print, Excel Copy-Paste Engine, Title Block Stamps & Seals).
2. **Interval Calculation & AI OCR Workbench** (`100 / 250 / 500 / 1000` ft & custom RD snapping, multimodal Gemini/OpenAI Vision OCR extraction, `.XLSX` / `.PDF` export, and direct push to CAD Drawing Studio).

## Quick Start (Local)

```bash
npm install
npm run dev
```

- **Temporary Admin Login:** Username `Admin`, Password `123`
- **Gmail / Google Sign-In:** Enabled via Supabase Auth (Google OAuth provider + Email/Password).

## Supabase Setup

1. Create a Supabase project.
2. Run `supabase/migrations/001_unified_l_section_schema.sql` in the **Supabase SQL Editor**.
3. Enable **Google** provider under **Authentication → Providers** and add your Vercel/local callback URL (`https://<your-domain>/auth/callback`).
4. Copy `.env.example` to `.env.local` and fill in `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY`, and optionally `GEMINI_API_KEY`.

## Vercel Deployment

1. Push the `l-section-studio` folder to GitHub (or set Vercel Root Directory to `l-section-studio`).
2. Add the environment variables from `.env.example` in Vercel Project Settings.
3. Deploy!
