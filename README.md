# Right Time Inc. — Union Station, Toronto

Official website for **Right Time Inc.**, an authorized watch & jewelry boutique and Swiss-certified service atelier at Union Station (65 Front Street West, Toronto).

## Stack

- **Vite + Compiled Tailwind CSS** (`src/styles/main.css`, `tailwind.config.js`)
- **Three.js Calibre 5.2 3D Engine** (`src/watch/calibre52.js`) with scroll-driven disassembly & Night Lume mode
- **Lightspeed eCom Storefront** (`108509540`) integrated on the dedicated `/shop/` page ([shop/index.html](shop/index.html)) with interactive brand filters and matching 3D watch backdrop
- **Vercel Serverless API** (`api/appointment.js`) powered by **Resend**, plus direct **WhatsApp Business** booking links

## Vercel + GitHub Deployment

1. Push this repository to GitHub (`WestsideUnion/Right-Time-Inc-Website`).
2. Import the repository in **Vercel** (Framework Preset: **Vite**).
3. Add the following **Environment Variables** in Vercel Project Settings:
   - `RESEND_API_KEY` — Your Resend API key
   - `BOOKING_TO_EMAIL` — Store email address that receives appointment requests (defaults to `info@righttimeinc.com`)
   - `BOOKING_FROM_EMAIL` — Verified sender address in Resend (e.g. `Right Time Inc. <info@righttimeinc.com>`)
   - `VITE_WHATSAPP_NUMBER` — WhatsApp Business number with country code, digits only (defaults to `14169776565`)
4. Deploy — Vercel automatically builds `dist/` via `npm run build` and serves `/api/appointment`.

## GitHub Actions CI/CD (Optional Prebuilt Workflow)

A workflow is included at [.github/workflows/vercel.yml](.github/workflows/vercel.yml) that verifies builds and deploys `--prebuilt` artifacts on pull requests (preview) and pushes to `main` (production).

To enable it, add these three secrets under **GitHub Repository → Settings → Secrets and variables → Actions**:
- `VERCEL_TOKEN` — Personal/team token from Vercel Account Settings → Tokens
- `VERCEL_ORG_ID` — Found in `.vercel/project.json` or Vercel Team/Account Settings
- `VERCEL_PROJECT_ID` — Found in `.vercel/project.json` or Vercel Project Settings → General

> If you also enable Vercel's native Git integration on the same repository, disable automatic Git deployments in Vercel Project Settings → Git so every commit isn't deployed twice.

## Local Development

Requires Node.js >= 18:

```bash
npm install
npm run dev
```

To test `/api/appointment` locally alongside Vite, use the Vercel CLI:

```bash
npx vercel dev
```
