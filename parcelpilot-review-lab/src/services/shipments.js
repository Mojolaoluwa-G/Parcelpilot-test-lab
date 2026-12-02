import {
  createShipment,
  getShipment,
  getMetrics,
  listShipments,
  updateShipmentStatus
} from "../store.js";

const VALID_STATUSES = new Set(["pending", "in_transit", "delivered", "delayed"]);

export function listShipmentsService(filters) {
  const all = listShipments(filters);
  const page = Number(filters.page || 1);
  const limit = Number(filters.limit || all.length);
  const start = (page - 1) * limit;

  return {
    data: all.slice(start, start + limit),
    page,
    limit,
    total: all.length
  };
}

export function getShipmentService(id) {
  return getShipment(id);
}

export function createShipmentService(body) {
  const required = ["customer", "origin", "destination"];
  const missing = required.filter((key) => typeof body?.[key] !== "string" || !body[key].trim());
  if (missing.length) {
    return { error: { status: 400, message: `Missing required fields: ${missing.join(", ")}` } };
  }
  const amount = Number(body.amount);
  if (!Number.isFinite(amount) || amount < 0) {
    return { error: { status: 400, message: "Amount must be a valid non-negative number" } };
  }
  return { data: createShipment({ ...body, amount }) };
}

export function updateShipmentStatusService(id, status) {
  if (!VALID_STATUSES.has(status)) {
    return { error: { status: 400, message: "Status must be pending, in_transit, delivered, or delayed" } };
  }
  const shipment = updateShipmentStatus(id, status);
  return shipment ? { data: shipment } : { error: { status: 404, message: "Shipment not found" } };
}

export function getMetricsService() {
  return getMetrics();
}
