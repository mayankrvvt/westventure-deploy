**See [PORTAL-SETUP.md](../PORTAL-SETUP.md) for current authentication, hosting and migration steps.**

# West Ventures Backend

Express + MongoDB API for the Careers page, lead portal, and contact form.

## Setup

1. Copy `backend/.env.example` to `backend/.env`.
2. Add your MongoDB connection string and strong admin credentials.
3. Configure SMTP settings. For Gmail, enable 2-Step Verification and create an App Password; use that value for `SMTP_PASS`, not your normal Google password.
4. Install dependencies and start the API:

```bash
cd backend
npm install
npm run dev
```

The API runs on `http://localhost:5050`. The root `.env` file should set:

```bash
VITE_API_URL=http://localhost:5050
```

Contact submissions are validated, limited to five per IP per 15 minutes, and sent to `CONTACT_TO_EMAIL` (defaults to `sales@westventures.ca`). `SMTP_FROM_EMAIL` is optional and defaults to `SMTP_USER`. The submitted address is used as `Reply-To`. Contact form messages are not stored in MongoDB.

## Client portal setup

Configure `ADMIN_EMAIL`, `ADMIN_PASSWORD_HASH`, `JWT_SECRET`, `MONGODB_URI`, `CLIENT_URL`, and SMTP settings. Generate the admin password hash with:

```bash
node scripts/hash-admin-password.js
```

Before deploying, initialize the portal indexes and sequential client-number counter:

```bash
npm run migrate:client-portal
```

The migration is safe to rerun. Client passwords and one-time password-reset tokens are hashed with Node's built-in scrypt and SHA-256 implementations. Reset links are valid for 30 minutes and sent using the configured SMTP account.

Portal routes:

- `POST /api/auth/client/signup`, `POST /api/auth/client/login`
- `POST /api/auth/client/forgot-password`, `POST /api/auth/client/reset-password`
- `GET /api/auth/client/profile`
- `GET /api/client/dashboard`, `POST /api/client/contract`, `POST /api/client/staffing-requests`
- `GET /api/admin/portal/contracts`, `GET /api/admin/portal/contracts/:id/pdf`
- `GET /api/admin/portal/clients`, `/api/admin/portal/clients/:id`, and `/api/admin/portal/records/:id` for protected admin workspace management

## Contact email settings

Required backend environment variables:

- `SMTP_HOST` — for Gmail, `smtp.gmail.com`
- `SMTP_PORT` — `587` for STARTTLS or `465` for implicit TLS
- `SMTP_SECURE` — `false` for port 587; `true` for port 465
- `SMTP_USER` — the authenticated mailbox
- `SMTP_PASS` — SMTP password or provider-specific app password

Optional:

- `SMTP_FROM_EMAIL` — authorized sender address; defaults to `SMTP_USER`
- `CONTACT_TO_EMAIL` — recipient; defaults to `sales@westventures.ca`

Never add SMTP credentials to the frontend `.env` or any `VITE_*` variable. In production, add SMTP values as private environment variables in the backend hosting dashboard. Set frontend `VITE_API_URL` to the deployed backend URL and backend `CLIENT_URL` to the exact allowed website origins (comma-separated if more than one), then redeploy both services. For a Netlify frontend, include the assigned Netlify site origin and any custom domain origins in `CLIENT_URL`.

The current rate limiter is in-memory per backend process. If deploying multiple backend instances, use a shared rate-limit store to keep the limit consistent across instances.

## Endpoints

- `GET /api/health`
- `POST /api/contact` — validated contact inquiry; sends email to sales
- `GET /api/jobs` — public open positions
- `GET /api/jobs/:id` — public open position
- `POST /api/admin/login` — admin login
- `GET /api/jobs/admin/all` — authenticated admin
- `POST /api/jobs` — authenticated admin
- `PUT /api/jobs/:id` — authenticated admin
- `DELETE /api/jobs/:id` — authenticated admin

## Tests

```bash
npm test
```

Contact route and mail formatting tests use a mocked SMTP transport and do not send real email. Verify live delivery separately with configured SMTP credentials.
