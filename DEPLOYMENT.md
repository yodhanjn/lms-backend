# Deployment: Render (backend) + Vercel (frontend)

For the deployed app to work, both sides must be configured.

---

## Render (this backend)

**Environment** variables:

- **`MONGODB_URI`** — Full Atlas URI including database name, e.g. `...mongodb.net/lms?retryWrites=true&w=majority`
- **`JWT_SECRET`** — Long random string (e.g. `node -e "console.log(require('crypto').randomBytes(64).toString('hex'))"`)
- **`FRONTEND_URL`** — Exact Vercel app URL, no trailing slash (e.g. `https://your-app.vercel.app`). Comma-separated for multiple origins.

Save; Render redeploys automatically.

---

## Vercel (frontend)

The frontend **must** set **`VITE_API_URL`** to your Render API URL ending with **`/api`** (e.g. `https://your-backend.onrender.com/api`). If it is not set, the built app will request `/api` on the Vercel domain and get 404. After adding or changing env vars on Vercel, trigger a **Redeploy** so the new build picks them up.
