# Buy

A bilingual (English / Arabic) product ordering website built with **HTML, CSS, JavaScript**, and a small **Node.js** server.

## Features

- Product catalog with **Buy** button
- Order form: phone, optional second phone, location, unlimited notes
- **English / Arabic** toggle (logo, header, product names)
- Admin login & sign up (only authorized emails)
- Admin dashboard: stats, orders, add/remove/hide products, update order status
- Email notifications to admins on new orders

## Quick start (local)

```bash
cd buy
npm install
cp .env.example .env
npm start
```

Open **http://localhost:3000**

## Admin setup

1. Edit `.env` and set your admin emails:
   ```
   ADMIN_EMAILS=kokomina946@gmail.com,admin2@buy.com,admin3@buy.com
   ```
2. Go to **http://localhost:3000/admin/signup.html**
3. Sign up with **kokomina946@gmail.com**
4. Log in at **http://localhost:3000/admin/login.html**

## Email setup (Gmail)

1. Enable 2FA on your Gmail account
2. Create an [App Password](https://myaccount.google.com/apppasswords)
3. Update `.env`:
   ```
   SMTP_USER=kokomina946@gmail.com
   SMTP_PASS=your-16-char-app-password
   SMTP_FROM=Buy <kokomina946@gmail.com>
   ```

## Deploy live + connect your .com domain

### Option A — Render (recommended, free tier)

1. Push this project to GitHub
2. Go to [render.com](https://render.com) → **New** → **Blueprint** or **Web Service**
3. Connect your GitHub repo
4. Render reads `render.yaml` automatically
5. Set these environment variables in Render:
   - `ADMIN_EMAILS` = your 3 admin emails
   - `SMTP_USER`, `SMTP_PASS`, `SMTP_FROM`
6. Deploy — you'll get a URL like `https://buy-xxxx.onrender.com`
7. Buy your `.com` domain (Namecheap, Cloudflare, GoDaddy)
8. In Render → **Settings** → **Custom Domains** → add `yourdomain.com`
9. At your domain registrar, add the DNS records Render shows you (usually a CNAME)

### Option B — Railway

1. Push to GitHub
2. Go to [railway.app](https://railway.app) → **New Project** → **Deploy from GitHub**
3. Add the same env variables from `.env.example`
4. Add a custom domain in Railway settings

### Before going live

- Set a strong `JWT_SECRET` (long random string)
- Set real admin emails in `ADMIN_EMAILS`
- Configure Gmail SMTP for order emails
- Sign up your admin account on the live site

## Project structure

```
buy/
├── server.js          # API + serves static files
├── render.yaml        # One-click deploy config
├── public/
│   ├── index.html     # Storefront
│   ├── css/styles.css
│   ├── js/            # i18n, API, shop logic
│   └── admin/         # Login, signup, dashboard
└── data/              # JSON storage (created at runtime)
```

## API endpoints

| Route | Description |
|-------|-------------|
| `GET /api/health` | Health check |
| `GET /api/products` | Public product list |
| `POST /api/orders` | Place an order |
| `POST /api/auth/signup` | Admin sign up |
| `POST /api/auth/login` | Admin login |
| `GET /api/admin/orders` | All orders (auth) |
| `GET /api/admin/stats` | Dashboard stats (auth) |

## Notes

- Data is stored in JSON files under `data/` — fine for a startup MVP. For high traffic, migrate to PostgreSQL later.
- On free hosting, the server may sleep when idle; first visit can take a few seconds.
