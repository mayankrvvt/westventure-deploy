**For the current portal, start with [PORTAL-SETUP.md](PORTAL-SETUP.md). It supersedes older login and setup instructions below.**

# West Ventures — Marketing Site

## Getting started

```bash
npm install
cp .env.example .env   # already done for you; edit values as needed
npm run dev
```

Open the printed local URL (usually http://localhost:5173).

## Structure

- `src/app` — root App component that assembles the page shell (Navbar + page + Footer)
- `src/components` — shared chrome used across pages (Navbar, Footer)
- `src/features/home` — the home page's sections (Hero, Services, Approach, About, CtaBanner)
- `src/constants` — site copy and data (nav links, services, stats, contact info)
- `src/hooks` — small reusable hooks (scroll position, on-screen detection, count-up animation)
- `src/services` — outbound calls, e.g. the contact form submission
- `src/utils` — small helpers
- `src/styles` — design tokens (`variables.css`) and global styles

## Adding the next page

When you're ready for About, Careers, etc., add a folder under `src/features/` (e.g. `src/features/about/AboutPage.jsx`) and wire it up with a router (React Router is a good fit) in `src/app/App.jsx`.


## Dynamic Careers

The Careers system now uses the Express/MongoDB backend in `backend/`.

### Local development

Terminal 1:

```bash
cd backend
npm install
npm run dev
```

Terminal 2 (project root):

```bash
npm install
npm run dev
```

Public careers page: `http://localhost:5173/careers`
Admin careers: `http://localhost:5173/admin/login`

Copy `backend/.env.example` to `backend/.env` and set MongoDB and admin credentials. Set `SMTP_HOST`, `SMTP_PORT`, `SMTP_SECURE`, `SMTP_USER`, and `SMTP_PASS` for email delivery; for Gmail, use a Google App Password. `CONTACT_TO_EMAIL` defaults to `sales@westventures.ca`. Keep all SMTP credentials only in the backend environment.

For local development, set `VITE_API_URL=http://localhost:5050` in the root `.env`. For production, set the frontend `VITE_API_URL` in Netlify to the deployed backend URL and set the backend `CLIENT_URL` to the exact production site origins. In the backend hosting dashboard (for example, Render), add the SMTP variables as private environment variables and redeploy. The contact endpoint validates fields, limits requests, and uses the visitor's address as `Reply-To`.

## Deploying the frontend to Netlify

The root `netlify.toml` configures Netlify to run `npm run build`, publish `dist`, and serve the React app for direct visits to routes such as `/careers` and `/lead-portal`.

1. Push this project to a Git provider and import the repository in Netlify. Keep the site base directory at the repository root.
2. In **Site configuration → Environment variables**, add `VITE_API_URL` with the public URL of your separately hosted backend (for example, `https://your-api.example.com`). Add any desired `VITE_SITE_URL`, `VITE_CONTACT_EMAIL`, `VITE_CONTACT_PHONE`, `VITE_WHATSAPP_NUMBER`, and `VITE_CHAT_ENDPOINT` values from `.env.example`.
3. Deploy the site. Netlify builds the frontend; the Express/MongoDB backend must remain deployed separately. In the backend host, set `CLIENT_URL` to your Netlify site origin (and custom domain origin, if applicable), along with the MongoDB, admin, and SMTP environment variables described above.

Netlify environment variables prefixed with `VITE_` are included in the public frontend build. Never put passwords, SMTP credentials, MongoDB credentials, or JWT secrets in Netlify frontend variables.


## Lead Portal Integration

The project now includes the West Ventures × Gateway Canada lead portal at `/lead-portal`. Portal submissions are stored in MongoDB through the existing Express API.

### Lead API
- `POST /api/leads` — public lead submission
- `GET /api/leads/admin/all` — authenticated admin list
- `PUT /api/leads/:id` — authenticated status/update
- `DELETE /api/leads/:id` — authenticated delete

### Lead admin
Open `/admin/leads` and sign in with the same `ADMIN_EMAIL` / `ADMIN_PASSWORD` configured for the backend.

### Local development
1. Create `backend/.env` from `backend/.env.example`.
2. Set a real `MONGODB_URI`, `ADMIN_EMAIL`, `ADMIN_PASSWORD`, and `JWT_SECRET`.
3. In the project root run `npm install` and `npm run dev`.
4. In another terminal run `cd backend && npm install && npm run dev`.
5. Open `http://localhost:5173/lead-portal`.

For production, set the frontend `VITE_API_URL` to the deployed backend URL and set the backend `CLIENT_URL` to the deployed frontend origin.

## Client onboarding portal

The client portal is available at `/client/login`; new clients can create an account at `/client/signup`. On first sign-up, clients receive a sequential client number, review and electronically sign the services agreement, and complete onboarding before reaching their private dashboard. Returning clients with a signed agreement go directly to their dashboard. Internal staff can use `/admin/portal` to review signed agreements, download contract PDFs, and manage each client's portal records. The existing careers and leads admin screens remain available.

The backend creates the portal's MongoDB collections and indexes from its Mongoose models. Before deploying the new backend, run `cd backend && npm run migrate:client-portal` with `MONGODB_URI` configured. Set `ADMIN_EMAIL`, `ADMIN_PASSWORD_HASH`, and `JWT_SECRET` in the backend environment; generate a scrypt password hash with `cd backend && node scripts/hash-admin-password.js`. Client and admin password hashes are never sent to the frontend. Password-reset emails use the existing SMTP configuration and link back to the first origin in `CLIENT_URL`.
