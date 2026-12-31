# Hosting & Deployment Guide (NIHY Yoga Portal)

This app serves both the React frontend (`dist/`) and the MongoDB API (`/api/*`) from a single Node.js server (`npm start`).

## 1. Set up MongoDB Atlas (online database)

1. Create a free cluster at https://www.mongodb.com/atlas.
2. Under **Database Access**, create a database user with read/write privileges.
3. Under **Network Access**, allow your host's IP (or `0.0.0.0/0` for dynamic cloud IPs).
4. Copy the connection string:
   ```text
   mongodb+srv://<username>:<password>@<cluster-url>/nihy?retryWrites=true&w=majority
   ```

## 2. Environment variables to configure on your host

| Variable | Required | Description |
| --- | --- | --- |
| `MONGODB_URI` | Yes | MongoDB Atlas connection string |
| `NODE_ENV` | Yes | Set to `production` |
| `PORT` | Auto | Provided automatically by Render/Railway/Fly.io (defaults to `3001`) |
| `ADMIN_EMAIL` | Recommended | Your real administrator email (ensured on startup) |
| `ADMIN_PASSWORD` | Recommended | Strong password (minimum 8 characters) |
| `ADMIN_NAME` | Optional | Administrator display name |
| `ADMIN_PHONE` | Optional | Administrator phone number |
| `FORCE_SECURE_COOKIE` | Optional | Set to `1` only if your HTTPS proxy doesn't pass `X-Forwarded-Proto: https` |

> Never commit `.env` to Git (it is already in `.gitignore`). Set secrets directly in your hosting dashboard.

## 3. Deploy options

### Option A — Render (fastest, using `render.yaml`)
1. Push this repo to GitHub.
2. In Render: **New → Blueprint** → select your repo (reads `render.yaml`).
3. Fill in `MONGODB_URI`, `ADMIN_EMAIL`, `ADMIN_PASSWORD`, `ADMIN_NAME`, and `ADMIN_PHONE`.
4. Deploy. Render checks `/api/health` and serves HTTPS automatically.

### Option B — Railway / Nixpacks / Node host
- **Build command:** `npm ci && npm run build`
- **Start command:** `npm start`
- **Node version:** `>=22.24.0` (Node 24 recommended)
- Add the environment variables above.

### Option C — Docker / VPS
```bash
docker build -t nihy-yoga-portal .
docker run -d -p 3001:3001 \
  -e MONGODB_URI="mongodb+srv://..." \
  -e ADMIN_EMAIL="your-admin@example.com" \
  -e ADMIN_PASSWORD="YourStrongPassword" \
  --name nihy-portal \
  nihy-yoga-portal
```

## 4. Going-live checklist

- [ ] Replace any temporary admin password with your real `ADMIN_EMAIL` and a strong `ADMIN_PASSWORD`.
- [ ] Verify `GET /api/health` returns `{ "ok": true, "database": "mongodb", ... }`.
- [ ] Test registering a member at `/signup`.
- [ ] Sign in at `/admin` and confirm the member appears under **Registered Members**.
- [ ] Upload a member certificate and confirm the member can preview & download it at `/portal`.
- [ ] Test certificate verification on `/login` and confirm email and mobile are partially masked.
- [ ] Attach your custom domain and verify HTTPS is enabled (cookies automatically get the `Secure` flag over HTTPS).
