# West Ventures portal setup

Start at /lead-portal. Client login opens /client/login, registration opens /client/signup and internal login opens /admin/portal. The existing /admin/login also opens the portal. Staff can reach enquiries and careers from the admin header.

## Selected setup — hosted database and API, local frontend

The included render.yaml targets the existing mayankrvvt/westventure-deploy repository. Use the west-ventures-portal branch to leave main unchanged. The blueprint selects a free Node web service, runs the migration on startup, generates a JWT secret and limits browser access to http://localhost:5173. This is a deployment configuration. It contains no cloud credentials.

1. Create a free MongoDB Atlas cluster. Add a database user with readWrite on west_ventures. Use the Drivers connection string with /west_ventures before the query string. Percent-encode special characters in the password.
2. In Render, create a Blueprint from the portal branch and render.yaml. Set MONGODB_URI privately. Run node backend/scripts/hash-admin-password.js twice from the extracted project using different passwords. Set ADMIN_PASSWORD_HASH for sales@westventures.ca and ADMIN_PASSWORD_HASH_2 for kc@westventures.ca. Keep the full hashes including dollar signs private. Never put database credentials in a VITE variable.
3. Add the Render service's outbound IP ranges to the Atlas network access list. Restart the deployment if its first connection timed out. Check the trusted proxy count for your hosting path. The health endpoint should return database connected.
4. For email on free Render, configure RESEND_API_KEY and SMTP_FROM_EMAIL with a verified sender. Set CONTACT_TO_EMAIL for enquiries. HTTPS delivery is used only when the key is configured. Standard SMTP remains available on hosts that permit it. Verify delivery to both admin mailboxes.
5. In the extracted project root run the following with the actual public Render URL.

```sh
npm ci
npm run connect-api -- https://YOUR-SERVICE.onrender.com
npm run dev -- --port 5173 --strictPort
```

Open http://localhost:5173/lead-portal. The connection command checks MongoDB health and the allowed browser origin before writing the public API URL to .env.development.local. Restart Vite after changing it. Local reset links must be opened on the computer running Vite. Change CLIENT_URL to the public HTTPS frontend before inviting external clients.

If you use the included Git change bundle, run these commands from your existing local repository, substituting its extracted path. They create and push a separate branch without modifying your working files. Skip this if the branch is already on GitHub.

```sh
git fetch /path/to/portal.bundle refs/heads/west-ventures-portal:refs/heads/west-ventures-portal
git push origin west-ventures-portal
```

## Alternative — run the complete project locally

Use Node 22.12+ or 24 and a MongoDB database. Back up existing production data before migration. From the extracted project directory run

```sh
npm ci
npm run build
cd backend
npm ci
cp -n .env.example .env
node scripts/hash-admin-password.js
```

Edit backend/.env locally. Never commit this file or upload it to a public web directory.

- Set MONGODB_URI, ADMIN_EMAIL and ADMIN_PASSWORD_HASH. Paste the generated scrypt hash unchanged. Use a strong initial admin password. The first successful admin email reset replaces the initial hash with a database hash.
- Set JWT_SECRET to a fresh random secret, for example the output of `openssl rand -hex 48`. Existing sessions must sign in again after this upgrade.
- For local single-server use set PORT=5050, SERVE_FRONTEND=true, CLIENT_URL=http://localhost:5050 and NODE_ENV=development. Leave public/config.js and VITE_API_URL empty for same-origin production builds.
- Set SMTP_HOST, SMTP_PORT, SMTP_SECURE, SMTP_USER, SMTP_PASS, SMTP_FROM_EMAIL and CONTACT_TO_EMAIL for reset links and enquiries. Reset links use the first CLIENT_URL origin. Use HTTPS for hosted frontends. Explicit localhost origins are allowed for local development. The generic reset response protects account privacy. Check delivery and backend logs.
- TRUST_PROXY_HOPS defaults to 0 for direct connections. Configure the actual trusted proxy count on managed hosting and restrict direct access before relying on the recorded IP.

From backend run

```sh
npm run migrate:client-portal
npm start
```

Open http://localhost:5050/lead-portal. For separate development servers run npm run dev from the project root and include http://localhost:5173 in CLIENT_URL.

## GoDaddy static hosting with a separate API

Deploy the backend to a Node host with the settings above. Set SERVE_FRONTEND=false and CLIENT_URL to the permitted HTTPS frontend origins, comma separated. Run the migration against that database. Check /api/health on the API host.

Extract the hosting ZIP into the domain document root. Keep .htaccess for direct navigation, merging existing rewrite rules if needed. Set window.WEST_VENTURES_API in config.js to the HTTPS backend origin without /api. Also update public/config.js for future builds. Only public frontend files belong in the web root.

## What changed

- LeadPortal.jsx and App.jsx expose both roles. ImageSlideshow.jsx removes the pause button. The existing arrows, dots, rotation and reduced-motion preference remain.
- ClientPortal.jsx handles registration, typed signing, welcome and returning login. Optional selections are listed on the agreement. With no selections, services remain to be confirmed. Only accounts with Staffing can submit staffing requests.
- ClientAdmin.jsx manages the five workspace sections. Use Refresh to load new signatures. New means signed within seven days. PDFs are generated on demand from stored agreements. The existing agreement wording is in backend/services/agreement.js. Have the business approve it before accepting real signatures. Earlier contracts without a company snapshot use the existing client record for that field.
- backend/routes, middleware and models enforce role and account ownership. Signed JWTs last eight hours and are held in tab session storage. Sign-out removes the local token. Password resets invalidate earlier sessions and expire after 30 minutes. Each internal account uses its own configured mailbox.
- Client numbers use an atomic counter. Failed registrations may leave gaps. The repeatable migration creates indexes, advances the counter without renumbering, initializes session versions and reconciles signed accounts. Services are stored on clients and signed agreements. ClientRecord stores the five categories.
- Dashboard responses omit account identity fields and replace registered names in free text. Staff should use client numbers and avoid identifying details, aliases or misspellings in notes. This is not a general personal-data detector.

## Checks before launch

Run npm test from backend. For the database integration test, run `PORTAL_TEST_MONGO=mongodb://127.0.0.1:27017 npm test` with a local MongoDB server and port 51687 free. It creates and removes a random test database. It checks reset token consumption without sending email.

Verify actual reset email delivery for both roles, proxy IP recording, the approved agreement text, PDF rendering for your clients' names and layouts on your target devices. The separate private walkthrough uses fictional data only. These ZIPs contain the real API integration.

## Optional persistent local database with Docker Compose

With Docker Desktop running, configure backend/.env as above, including the admin hash and JWT secret. From the project root run `docker compose up --build`. It uses the included dist build, starts MongoDB on a private container network, runs the migration and serves the portal at http://localhost:5050/lead-portal. Rebuild dist with npm run build after frontend edits. This local option overrides MONGODB_URI and uses a named volume that survives ordinary docker compose down and restarts. Do not remove the volume if you need its records. The Compose configuration is for local development only. Docker was unavailable in the test environment.

## Connecting a hosted MongoDB database

Use a dedicated Atlas database user scoped to the intended database. Allow network access from the backend host. Put the full connection URI, including the database name, into MONGODB_URI in the backend host's private environment settings. Keep credentials out of frontend files, chat and Git. Deploy the backend, run the migration and open its /api/health endpoint. It now pings MongoDB and reports database connected only after a successful response. Check SMTP separately. Do not use the local Compose configuration to deploy to Atlas.
