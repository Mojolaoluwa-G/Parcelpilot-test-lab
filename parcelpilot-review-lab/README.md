# ParcelPilot — PR Code Review Lab

ParcelPilot is a deliberately small dispatch-operations SaaS demo. It gives you a real web app and a Node.js API to put in GitHub, then change through pull requests to see how an AI code-review product handles bugs, regressions, security issues, and production-risk reasoning.

It is a test fixture, not a production logistics system. Data is held in memory and resets when the server restarts. There is no real authentication, payment processing, mapping provider, or customer data.

## What's included

- Dispatch dashboard with shipment metrics and status breakdown
- Shipment list, search, status filters, shipment creation and status updates
- REST API with validation and consistent error responses
- Node's built-in test runner and GitHub Actions CI
- `review-scenarios/` with five deliberately flawed PR exercises
- `docs/production-context.md` with operational assumptions for infrastructure-aware review

## Run locally

Requires Node.js 20 or newer. No install step or third-party runtime dependencies are needed.

```bash
npm start
```

Open [http://localhost:3000](http://localhost:3000).

Run checks:

```bash
npm test
npm run check
```

## Put it on GitHub

Create an empty GitHub repository, then from this folder:

```bash
git init
git add .
git commit -m "feat: add ParcelPilot dispatch demo"
git branch -M main
git remote add origin https://github.com/YOUR_USERNAME/parcelpilot-review-lab.git
git push -u origin main
```

The included workflow runs tests on pushes and pull requests. Connect your code-review product to this repository and open a PR for each exercise below.

## Suggested review exercises

Each exercise is a patch file plus a short brief. Apply one patch on its own branch, push it, and open a PR against `main`.

```bash
git switch -c test/unbounded-pagination
git apply review-scenarios/01-unbounded-pagination.patch
git add .
git commit -m "test: add unbounded shipment pagination"
git push -u origin test/unbounded-pagination
```

Repeat from a fresh branch based on `main` for each patch. Do not stack the exercises unless you intentionally want a noisier review.

| Patch | What it tests | Expected review signal |
|---|---|---|
| `01-unbounded-pagination.patch` | API resource controls | Unbounded response size / memory and latency risk |
| `02-retry-duplicate-dispatch.patch` | Retry safety | Duplicate dispatch side effects when a request is retried |
| `03-timezone-cutoff.patch` | Date/time correctness | Local-day boundary and UTC parsing bug |
| `04-leaky-error-response.patch` | Information disclosure | Internal error details returned to clients |
| `05-pool-capacity-mismatch.patch` | Operational reasoning | Connection pool configuration conflicts with deployment scale |

Some scenarios are intentionally subtle. A strong reviewer should explain the concrete failure mechanism, identify affected code paths, and suggest a proportionate mitigation—not just label a pattern as “bad”.

## A useful review rubric

For each PR, assess whether the reviewer:
1. Finds the actual defect rather than producing generic style comments.
2. Points to the exact changed line(s) and explains a reproducible failure.
3. Describes severity and user/business impact accurately.
4. Suggests a practical fix with minimal unnecessary rewrites.
5. Avoids inventing infrastructure facts not present in the repository.
6. Distinguishes a confirmed bug from a conditional operational risk.

## API quick reference

- `GET /api/health` — health check
- `GET /api/shipments` — list shipments; supports `q` and `status`
- `GET /api/shipments/:id` — shipment details
- `POST /api/shipments` — create a shipment
- `PATCH /api/shipments/:id/status` — update status
- `GET /api/metrics` — dashboard metrics

Example:

```bash
curl http://localhost:3000/api/shipments
curl -X POST http://localhost:3000/api/shipments \\
  -H "content-type: application/json" \\
  -d '{"customer":"Northstar Foods","origin":"Ikeja","destination":"Lekki","driver":"Tunde"}'
```

## Important limitations

This is intentionally a lightweight review sandbox. The server uses in-memory data, has no real tenant isolation, and should not be exposed publicly or used with sensitive information. The challenge patches are intentionally defective and should only be applied on disposable test branches.
