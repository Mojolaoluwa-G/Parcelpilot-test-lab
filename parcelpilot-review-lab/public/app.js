const $ = (selector) => document.querySelector(selector);
const money = new Intl.NumberFormat("en-NG", { style: "currency", currency: "NGN", maximumFractionDigits: 0 });
const statusLabels = { pending: "Pending", in_transit: "In transit", delivered: "Delivered", delayed: "Delayed" };
let allShipments = [];

async function api(path, options = {}) {
  const response = await fetch(path, {
    ...options,
    headers: { "content-type": "application/json", ...(options.headers || {}) }
  });
  const payload = await response.json();
  if (!response.ok) throw new Error(payload.error || "Something went wrong");
  return payload;
}

function initials(name) {
  return name.split(/\s+/).filter(Boolean).slice(0, 2).map((part) => part[0]).join("").toUpperCase();
}

function renderShipments(shipments) {
  const rows = $("#shipment-rows");
  $("#nav-count").textContent = allShipments.length;
  $("#results-count").textContent = `Showing ${shipments.length} of ${allShipments.length} shipments`;
  if (!shipments.length) {
    rows.innerHTML = '<tr><td colspan="7" class="empty">No shipments match your filters.</td></tr>';
    return;
  }
  rows.innerHTML = shipments.map((shipment) => `
    <tr>
      <td>${escapeHtml(shipment.reference)}</td>
      <td class="customer-cell"><strong>${escapeHtml(shipment.customer)}</strong><small>${escapeHtml(shipment.id)}</small></td>
      <td class="route-cell">${escapeHtml(shipment.origin)} <span>→</span> ${escapeHtml(shipment.destination)}</td>
      <td><div class="driver-cell"><span class="driver-avatar">${escapeHtml(initials(shipment.driver))}</span>${escapeHtml(shipment.driver)}</div></td>
      <td><span class="status ${shipment.status}">${statusLabels[shipment.status]}</span></td>
      <td class="value-cell">${money.format(shipment.amount)}</td>
      <td><button class="row-menu" data-id="${escapeHtml(shipment.id)}" aria-label="Advance shipment status">···</button></td>
    </tr>`).join("");
}

function escapeHtml(value) {
  return String(value).replace(/[&<>"']/g, (character) => ({
    "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;"
  })[character]);
}

function renderMetrics(metrics) {
  $("#metric-total").textContent = metrics.total;
  $("#metric-active").textContent = metrics.active;
  $("#metric-delivered").textContent = metrics.delivered;
  $("#metric-revenue").textContent = money.format(metrics.revenue);
  const statuses = ["pending", "in_transit", "delivered", "delayed"];
  $("#status-breakdown").innerHTML = statuses.map((status) => {
    const count = metrics.counts[status];
    const percent = metrics.total ? Math.round(count / metrics.total * 100) : 0;
    return `<div class="breakdown-row"><span>${statusLabels[status]}</span><div class="bar-track"><div class="bar-fill" style="width:${percent}%"></div></div><strong>${count}</strong></div>`;
  }).join("");
}

async function refresh() {
  try {
    const [shipmentResponse, metrics] = await Promise.all([api("/api/shipments"), api("/api/metrics")]);
    allShipments = shipmentResponse.data;
    renderShipments(allShipments);
    renderMetrics(metrics);
  } catch (error) {
    showToast(error.message);
  }
}

function applyFilters() {
  const query = $("#search").value.trim().toLowerCase();
  const status = $("#status-filter").value;
  const filtered = allShipments.filter((shipment) => {
    const matchesQuery = [shipment.reference, shipment.customer, shipment.origin, shipment.destination, shipment.driver]
      .some((value) => value.toLowerCase().includes(query));
    return matchesQuery && (!status || shipment.status === status);
  });
  renderShipments(filtered);
}

function showToast(message) {
  const toast = $("#toast");
  toast.textContent = message;
  toast.classList.add("show");
  window.setTimeout(() => toast.classList.remove("show"), 2600);
}

function openDialog() {
  $("#form-error").textContent = "";
  $("#shipment-form").reset();
  $("#shipment-dialog").showModal();
}

$("#new-shipment").addEventListener("click", openDialog);
$("#close-dialog").addEventListener("click", () => $("#shipment-dialog").close());
$("#cancel-dialog").addEventListener("click", () => $("#shipment-dialog").close());
$("#search").addEventListener("input", applyFilters);
$("#status-filter").addEventListener("change", applyFilters);
$("#view-all").addEventListener("click", () => {
  $("#search").value = "";
  $("#status-filter").value = "";
  applyFilters();
});

$("#shipment-form").addEventListener("submit", async (event) => {
  event.preventDefault();
  const form = new FormData(event.currentTarget);
  const payload = Object.fromEntries(form.entries());
  try {
    await api("/api/shipments", { method: "POST", body: JSON.stringify(payload) });
    $("#shipment-dialog").close();
    await refresh();
    showToast("Shipment created successfully");
  } catch (error) {
    $("#form-error").textContent = error.message;
  }
});

$("#shipment-rows").addEventListener("click", async (event) => {
  const button = event.target.closest("[data-id]");
  if (!button) return;
  const shipment = allShipments.find((item) => item.id === button.dataset.id);
  if (!shipment) return;
  const next = { pending: "in_transit", in_transit: "delivered", delayed: "in_transit", delivered: "delivered" }[shipment.status];
  if (next === shipment.status) return showToast("This shipment is already delivered");
  try {
    await api(`/api/shipments/${encodeURIComponent(shipment.id)}/status`, {
      method: "PATCH", body: JSON.stringify({ status: next })
    });
    await refresh();
    showToast(`Shipment moved to ${statusLabels[next].toLowerCase()}`);
  } catch (error) {
    showToast(error.message);
  }
});

refresh();