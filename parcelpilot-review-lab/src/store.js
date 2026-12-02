import { randomUUID } from "node:crypto";

const now = () => new Date().toISOString();

const initialShipments = [
  { id: "shp_1001", reference: "PP-1001", customer: "Northstar Foods", origin: "Ikeja", destination: "Lekki", driver: "Tunde A.", status: "in_transit", amount: 18500, createdAt: "2026-11-30T08:20:00.000Z", updatedAt: "2026-11-30T09:10:00.000Z" },
  { id: "shp_1002", reference: "PP-1002", customer: "Aster Pharmacy", origin: "Yaba", destination: "Victoria Island", driver: "Amaka O.", status: "delivered", amount: 9200, createdAt: "2026-11-30T07:05:00.000Z", updatedAt: "2026-11-30T08:42:00.000Z" },
  { id: "shp_1003", reference: "PP-1003", customer: "Kora Electronics", origin: "Surulere", destination: "Maryland", driver: "Unassigned", status: "pending", amount: 12750, createdAt: "2026-12-01T08:30:00.000Z", updatedAt: "2026-12-01T08:30:00.000Z" },
  { id: "shp_1004", reference: "PP-1004", customer: "Mosaic Living", origin: "Ajah", destination: "Ikoyi", driver: "Femi K.", status: "delayed", amount: 24000, createdAt: "2026-12-01T06:15:00.000Z", updatedAt: "2026-12-01T10:05:00.000Z" },
  { id: "shp_1005", reference: "PP-1005", customer: "Green Basket", origin: "Ogba", destination: "Magodo", driver: "Zainab M.", status: "in_transit", amount: 7800, createdAt: "2026-12-01T09:00:00.000Z", updatedAt: "2026-12-01T09:20:00.000Z" }
];

let shipments = structuredClone(initialShipments);

export function listShipments({ q = "", status = "" } = {}) {
  const query = q.trim().toLowerCase();
  return shipments.filter((shipment) => {
    const matchesQuery = !query || [shipment.reference, shipment.customer, shipment.origin, shipment.destination, shipment.driver]
      .some((value) => value.toLowerCase().includes(query));
    const matchesStatus = !status || shipment.status === status;
    return matchesQuery && matchesStatus;
  }).sort((a, b) => b.createdAt.localeCompare(a.createdAt));
}

export function getShipment(id) {
  return shipments.find((shipment) => shipment.id === id) ?? null;
}

export function createShipment(input) {
  const id = `shp_${randomUUID().slice(0, 8)}`;
  const timestamp = now();
  const shipment = {
    id,
    reference: `PP-${String(Date.now()).slice(-6)}`,
    customer: input.customer.trim(),
    origin: input.origin.trim(),
    destination: input.destination.trim(),
    driver: input.driver?.trim() || "Unassigned",
    status: "pending",
    amount: Number(input.amount),
    createdAt: timestamp,
    updatedAt: timestamp
  };
  shipments.unshift(shipment);
  return shipment;
}

export function updateShipmentStatus(id, status) {
  const shipment = getShipment(id);
  if (!shipment) return null;
  shipment.status = status;
  shipment.updatedAt = now();
  return shipment;
}

export function getMetrics() {
  const counts = { pending: 0, in_transit: 0, delivered: 0, delayed: 0 };
  for (const shipment of shipments) counts[shipment.status] += 1;
  return {
    total: shipments.length,
    active: counts.pending + counts.in_transit + counts.delayed,
    delivered: counts.delivered,
    delayed: counts.delayed,
    revenue: shipments.filter((s) => s.status === "delivered").reduce((sum, s) => sum + s.amount, 0),
    counts
  };
}

export function resetStore() {
  shipments = structuredClone(initialShipments);
}
