import test from "node:test";
import assert from "node:assert/strict";
import { createServer } from "../src/server.js";
import { resetStore } from "../src/store.js";

let server;
let baseUrl;

test.before(async () => {
  server = createServer();
  await new Promise((resolve) => server.listen(0, "127.0.0.1", resolve));
  baseUrl = `http://127.0.0.1:${server.address().port}`;
});

test.after(async () => {
  await new Promise((resolve) => server.close(resolve));
});

test.beforeEach(() => resetStore());

test("health endpoint returns service status", async () => {
  const response = await fetch(`${baseUrl}/api/health`);
  assert.equal(response.status, 200);
  assert.equal((await response.json()).status, "ok");
});

test("lists seeded shipments", async () => {
  const response = await fetch(`${baseUrl}/api/shipments`);
  const payload = await response.json();
  assert.equal(response.status, 200);
  assert.equal(payload.count, 5);
});

test("filters shipments by status", async () => {
  const response = await fetch(`${baseUrl}/api/shipments?status=delivered`);
  const payload = await response.json();
  assert.equal(payload.count, 1);
  assert.equal(payload.data[0].status, "delivered");
});

test("creates a shipment with valid input", async () => {
  const response = await fetch(`${baseUrl}/api/shipments`, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ customer: "Test Store", origin: "Ikeja", destination: "Yaba", amount: 12000 })
  });
  const payload = await response.json();
  assert.equal(response.status, 201);
  assert.equal(payload.data.customer, "Test Store");
  assert.equal(payload.data.status, "pending");
});

test("rejects a shipment with missing fields", async () => {
  const response = await fetch(`${baseUrl}/api/shipments`, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ customer: "Test Store" })
  });
  assert.equal(response.status, 400);
});

test("updates shipment status and rejects unknown statuses", async () => {
  const valid = await fetch(`${baseUrl}/api/shipments/shp_1003/status`, {
    method: "PATCH", headers: { "content-type": "application/json" },
    body: JSON.stringify({ status: "in_transit" })
  });
  assert.equal(valid.status, 200);
  const invalid = await fetch(`${baseUrl}/api/shipments/shp_1003/status`, {
    method: "PATCH", headers: { "content-type": "application/json" },
    body: JSON.stringify({ status: "teleported" })
  });
  assert.equal(invalid.status, 400);
});

test("returns 404 for unknown shipment", async () => {
  const response = await fetch(`${baseUrl}/api/shipments/missing`);
  assert.equal(response.status, 404);
});