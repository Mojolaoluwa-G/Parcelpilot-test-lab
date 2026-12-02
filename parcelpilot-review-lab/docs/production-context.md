# ParcelPilot production context (review fixture)

This document supplies explicit assumptions for infrastructure-aware PR review. Treat these as the only known deployment facts; do not assume a larger or different environment.

## Current deployment assumptions

- API runs as a Node.js service behind a load balancer.
- Normal deployment: 4 API tasks; autoscaling maximum: 12 tasks.
- PostgreSQL `max_connections`: 197.
- Each API task currently uses a database pool maximum of 12 connections.
- Reserve at least 35 database connections for migrations, monitoring, admin access, and other services.
- The service receives bursty traffic during morning dispatch allocation (08:00–10:00 West Africa Time).
- Shipment creation may be retried by clients after network timeouts.
- Dispatch notifications are external side effects and are not guaranteed to be idempotent.
- All API timestamps are stored as ISO-8601 UTC strings. Customer-facing dispatch cutoffs use Africa/Lagos local time.

## What a useful reviewer should reason about

At the autoscaling ceiling, a pool maximum of 12 per task could allow 144 API connections. That leaves 53 connections below PostgreSQL's hard maximum, or 18 above the stated 35-connection reserve. A proposed increase to 20 per task would allow 240 API connections, exceeding the database maximum before accounting for other services.

The arithmetic is straightforward; the harder review question is whether the changed pool configuration is actually reachable under the deployment's scaling behavior, and what operational symptoms would follow.

## Scope

This is contextual documentation, not a claim that the demo currently connects to PostgreSQL. The baseline app is intentionally in-memory. The pool-capacity exercise introduces a small illustrative configuration module so a reviewer can assess the arithmetic and explain its assumptions.
