# marcomanduca.dev

Personal professional website: technical portfolio, an "About me" showcase (experience, skills, downloadable CV) and a technical knowledge base (Learning).

Public, bilingual (IT/EN), SEO-optimized, with a protected admin panel.

## Architecture

```
Browser → CloudFront ─┬─ default ────────→ S3 frontend (React SPA + pre-rendered route pages)
                      ├─ /media/images/* → S3 media (uploaded images)
                      ├─ /media/models/* → S3 media (models the project labs run in the browser)
                      └─ /api/* ─────────→ API Gateway (HTTP API) → FastAPI (Lambda)
                                                                  → DynamoDB / S3 / Cognito / SES
```

| Layer    | Technology                                      |
|----------|-------------------------------------------------|
| Frontend | React + Vite + TypeScript + Tailwind CSS         |
| State    | Redux Toolkit + RTK Query                        |
| Backend  | FastAPI (Python 3.12) on AWS Lambda (container image) |
| Database | AWS DynamoDB                                     |
| Storage  | AWS S3 (project/learning images, downloadable CV PDF) |
| Auth     | AWS Cognito (Administrators group)               |
| Hosting  | AWS Lambda + API Gateway (backend), S3 + CloudFront (SPA) |
| DNS/TLS  | Route 53 + ACM                                   |
| IaC      | Terraform (remote state in an encrypted, versioned S3 bucket) |
| Ops      | AWS Budgets + CloudWatch alarms (SNS email), Lambda/API Gateway cost caps |

## Repository structure

```
.
├── backend/     # FastAPI application (routers, services, schemas, models, utils); runs on Lambda
├── frontend/    # React SPA (components, pages, hooks, services, store, i18n)
├── infra/       # Terraform modules + deployment guide
├── tools/       # Offline tools (lab-model: Keras checkpoint to the browser's ONNX file)
└── docker-compose.yml
```

Each top-level directory has its own `README.md` with detailed instructions.

## Quickstart (local development)

Prerequisites: Docker, Node.js 24+, Python 3.12+.

```bash
# Full stack with Docker (backend + frontend + DynamoDB Local)
docker compose up --build

# Backend only
cd backend
python3.12 -m venv .venv && source .venv/bin/activate
pip install --require-hashes -r requirements-dev.lock && pip install --no-deps -e .
uvicorn src.main:app --reload

# Frontend only
cd frontend
npm install
npm run dev
```

- Frontend: http://localhost:5173
- Backend API docs: http://localhost:8000/docs
- DynamoDB Local: http://localhost:8001

## For AI assistants

- `/llms.txt` indexes the pages, each also available as Markdown at its
  address plus `.md`.
- `/api/v1/mcp` is a read-only MCP server with the profile and the projects
  (see [backend/README.md](backend/README.md)).

## Git hooks

Formatting, linting, secret scanning and the commit message format
(`<type>: <gitmoji> <description>`, max 75 characters) run at commit time via
[pre-commit](https://pre-commit.com) (`.pre-commit-config.yaml`). Install the
hooks once per clone:

```bash
pre-commit install   # pre-commit + commit-msg hooks
```

The eslint hook uses the frontend's own ESLint (`cd frontend && npm install`
first) and hadolint runs in Docker. Mark test fixtures that look like secrets
with an inline `pragma: allowlist secret` comment.

## Testing

```bash
# Backend
cd backend && pytest --cov=src --cov-report=term-missing   # CI: tests/unit + tests/integration, combined gate

# Frontend
cd frontend && npx vitest run --coverage

# Main journeys in a real browser (mocked API, production build)
cd frontend && npm run test:e2e
```

Coverage threshold: 80% (enforced in CI).

## Deployment

See [infra/README.md](infra/README.md) for the full AWS deployment guide, including:

1. Registering `marcomanduca.dev` on Route 53
2. Bootstrapping the remote Terraform state bucket (`infra/terraform/bootstrap`)
   and migrating to the S3 backend
3. Issuing the ACM certificate (us-east-1 for CloudFront)
4. Provisioning all resources with Terraform, including the `monitoring`
   module (monthly budget, SNS alerts, CloudWatch alarms)
5. Deploying backend (Lambda) and frontend (S3 + CloudFront invalidation)

CI (`.github/workflows/ci.yml`) runs lint, tests with coverage gates,
end-to-end tests,
Terraform fmt/validate, gitleaks, hadolint, shellcheck, and Trivy IaC + image
scans.
Deploys run from GitHub Actions (`.github/workflows/deploy.yml`, started by
hand, keyless AWS access via OIDC) or locally with the same scripts in
`infra/scripts`; see [infra/README.md](infra/README.md). Content changes can
rebuild the pages by themselves (`.github/workflows/publish-content.yml`, off
by default). An hourly workflow
(`.github/workflows/uptime.yml`) checks that the live site answers.

## Documentation

- [backend/README.md](backend/README.md) — API reference, env vars, testing
- [frontend/README.md](frontend/README.md) — pages, i18n, theming
- [infra/README.md](infra/README.md) — Terraform modules, provisioning + day-2 deploy runbook

## License

The **source code** is released under the [MIT License](LICENSE) — feel free to
read, learn from and reuse it.

All **personal content** is **not** covered by that license and remains
© 2026 Marco Manduca, all rights reserved. This includes the written copy,
the CV, photos, the personal branding and the portfolio/Learning content.
Please do not republish the site as your own; reuse the code, not the persona.
