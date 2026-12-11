**See [PORTAL-SETUP.md](../PORTAL-SETUP.md) for current authentication, hosting and migration steps.**

# West Ventures Backend

Express + MongoDB API for the Careers page, lead portal, and contact form.

## Setup

1. Copy `backend/.env.example` to `backend/.env`.
2. Add your MongoDB connection string and strong admin credentials.
3. Configure SMTP settings or Resend. For Gmail, enable 2-Step Verification and create an App Password; use that value for `SMTP_PASS`, not your normal Google password.
4. Install dependencies and apply the [portal migration](../PORTAL-SETUP.md) before starting the API:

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

Use a MongoDB replica set (such as Atlas) for atomic invitation creation and activation. Follow [portal setup](../PORTAL-SETUP.md) for migration, invitation email, and five-day expiry reminders. Run the migration before starting the updated service.

Portal routes include:

- `POST /api/auth/client/accept-invitation` and `POST /api/auth/client/login`
- `POST /api/auth/client/forgot-password` and `POST /api/auth/client/reset-password`
- `GET /api/auth/client/profile` and `GET /api/client/dashboard`
- `GET /api/client/invoices/:id/pdf`
- `/api/admin/portal/clients`, including access, invitations, assigned services, and workspace records
- `/api/admin/portal/services` and `/api/admin/portal/invoices/:id`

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
