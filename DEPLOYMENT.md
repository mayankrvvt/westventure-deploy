See PORTAL-SETUP.md for the current release and its integration tests. The notes below describe the earlier public website changes.

# West Ventures deployment

The original site copy, prices, photographs and brand palette are retained. The FAQ now expands by question. Careers reads open listings from the existing jobs endpoint. The small status messages cover loading, empty lists and failed requests.

## Static hosting on GoDaddy or Apache

1. Back up the current site and any custom hosting rules.
2. Extract the hosting ZIP into the domain document root, usually public_html. The project ZIP contains the same files in dist. Keep index.html at the root. Include the hidden .htaccess for direct links and refreshes. Merge its rewrite rules with any existing hosting rules.
3. If the API is on a different host, edit config.js and set window.WEST_VENTURES_API to the public HTTPS backend origin without /api. Leave it empty if the same host already routes /api to Express. Never put secrets in this file.
4. On the backend set CLIENT_URL to the allowed frontend origins. Configure MongoDB, authentication and SMTP using backend/.env.example and backend/README.md. The static ZIP does not run Express.
5. Check /api/health on the backend, refresh /services and /client/login, then verify a test enquiry, email receipt, job listing and authenticated portal session.

## Source development

Use Node 22.12+ or 24. Run npm ci and npm run dev at the project root. Install backend dependencies separately with npm ci inside backend and follow its setup guide. Development defaults to localhost port 5050. Set VITE_DEMO_MODE=true only for local form demonstrations. Production defaults to the same origin. A nonempty public/config.js setting overrides VITE_API_URL. For Vercel or Netlify set VITE_API_URL before building when using a separate API.

Run npm run build to regenerate dist. Run npm test inside backend for its test suite. The source archive excludes installed dependencies, Git metadata and operating system files.

## Verification

A clean frontend install and production build passed. Chromium layout checks covered 11 routes at 320, 390, 768, 900 and 1280 CSS pixels using fallback fonts. Interaction checks covered menu dismissal, chat, anchors, slideshow controls, FAQ and industry toggles, forms and job details. API responses in browser checks were simulated. All 10 existing backend tests passed. Live database, email, authenticated production flows and physical devices remain unverified.
