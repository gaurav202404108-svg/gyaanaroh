# GYAANAROH

Admissions guidance website and enquiry service. Requires Node.js 24 or newer
(uses built-in SQLite; no npm dependencies).

## Local development

In PowerShell:

```powershell
$env:ADMIN_TOKEN = [Convert]::ToHexString([Security.Cryptography.RandomNumberGenerator]::GetBytes(32))
npm start
```

Open http://localhost:8080. Run `npm test` for API lifecycle tests.
Enquiries are stored in `data/enquiries.sqlite`, excluded from Git.
Use the admin API with an `Authorization: Bearer <ADMIN_TOKEN>` header:

- GET /api/admin/enquiries
- PATCH /api/admin/enquiries/:id with JSON status: new, contacted or closed
- DELETE /api/admin/enquiries/:id

## Deployment

GitHub Pages serves static files only. Deploy the Node server separately with
HTTPS and a persistent disk. Set PORT, DB_PATH, a strong secret ADMIN_TOKEN
(at least 24 characters), and SITE_ORIGIN to the exact frontend origin.
For a GitHub Pages frontend set the API HTTPS origin in config.js. Alternatively
serve the entire site from the Node server and leave that setting empty.
Configure GYAANAROH_PHONE in config.js with the business phone number.

Before handling real student data, configure backups, access controls, retention
and a privacy notice. Rate limiting is in-memory and uses the direct peer IP;
configure a trusted reverse proxy and shared rate limiting for production.
