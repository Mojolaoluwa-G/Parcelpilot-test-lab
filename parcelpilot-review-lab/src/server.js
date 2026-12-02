import http from "node:http";
import { readFile } from "node:fs/promises";
import { extname, join, normalize } from "node:path";
import { fileURLToPath } from "node:url";
import {
  createShipmentService,
  getMetricsService,
  getShipmentService,
  listShipmentsService,
  updateShipmentStatusService
} from "./services/shipments.js";

const ROOT = fileURLToPath(new URL("../", import.meta.url));
const PORT = Number(process.env.PORT || 3000);
const MAX_BODY_BYTES = 1_000_000;

function sendJson(res, status, payload) {
  res.writeHead(status, { "content-type": "application/json; charset=utf-8", "cache-control": "no-store" });
  res.end(JSON.stringify(payload));
}

async function readJson(req) {
  let raw = "";
  for await (const chunk of req) {
    raw += chunk;
    if (Buffer.byteLength(raw) > MAX_BODY_BYTES) {
      const error = new Error("Request body too large");
      error.status = 413;
      throw error;
    }
  }
  if (!raw) return {};
  try {
    return JSON.parse(raw);
  } catch {
    const error = new Error("Request body must be valid JSON");
    error.status = 400;
    throw error;
  }
}

async function serveStatic(pathname, res) {
  const requested = pathname === "/" ? "/public/index.html" : `/public${normalize(pathname)}`;
  const filePath = join(ROOT, requested);
  if (!filePath.startsWith(join(ROOT, "public"))) {
    sendJson(res, 403, { error: "Forbidden" });
    return;
  }
  try {
    const content = await readFile(filePath);
    const types = { ".html": "text/html", ".css": "text/css", ".js": "text/javascript", ".svg": "image/svg+xml" };
    res.writeHead(200, { "content-type": `${types[extname(filePath)] || "application/octet-stream"}; charset=utf-8` });
    res.end(content);
  } catch {
    sendJson(res, 404, { error: "Not found" });
  }
}

export function createServer() {
  return http.createServer(async (req, res) => {
    const url = new URL(req.url, `http://${req.headers.host || "localhost"}`);
    try {
      if (url.pathname.startsWith("/api/")) {
        if (req.method === "GET" && url.pathname === "/api/health") {
          return sendJson(res, 200, { status: "ok", service: "parcelpilot-api", timestamp: new Date().toISOString() });
        }
        if (req.method === "GET" && url.pathname === "/api/metrics") {
          return sendJson(res, 200, getMetricsService());
        }
        if (req.method === "GET" && url.pathname === "/api/shipments") {
          const result = listShipmentsService({
            q: url.searchParams.get("q") || "",
            status: url.searchParams.get("status") || "",
            page: url.searchParams.get("page"),
            limit: url.searchParams.get("limit")
          });

          return sendJson(res, 200, {
            data: result.data,
            count: result.total,
            page: result.page,
            limit: result.limit,
            total: result.total
          });
        }
        const shipmentMatch = url.pathname.match(/^\/api\/shipments\/([^/]+)$/);
        if (req.method === "GET" && shipmentMatch) {
          const shipment = getShipmentService(decodeURIComponent(shipmentMatch[1]));
          return shipment ? sendJson(res, 200, { data: shipment }) : sendJson(res, 404, { error: "Shipment not found" });
        }
        if (req.method === "POST" && url.pathname === "/api/shipments") {
          const result = createShipmentService(await readJson(req));
          return result.error ? sendJson(res, result.error.status, { error: result.error.message }) : sendJson(res, 201, { data: result.data });
        }
        const statusMatch = url.pathname.match(/^\/api\/shipments\/([^/]+)\/status$/);
        if (req.method === "PATCH" && statusMatch) {
          const body = await readJson(req);
          const result = updateShipmentStatusService(decodeURIComponent(statusMatch[1]), body.status);
          return result.error ? sendJson(res, result.error.status, { error: result.error.message }) : sendJson(res, 200, { data: result.data });
        }
        return sendJson(res, 404, { error: "API route not found" });
      }
      if (req.method === "GET") return await serveStatic(url.pathname, res);
      return sendJson(res, 405, { error: "Method not allowed" });
    } catch (error) {
      return sendJson(res, error.status || 500, { error: error.status ? error.message : "Internal server error" });
    }
  });
}

if (process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1]) {
  createServer().listen(PORT, () => console.log(`ParcelPilot running at http://localhost:${PORT}`));
}
