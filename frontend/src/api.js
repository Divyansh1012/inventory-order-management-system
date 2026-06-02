const BASE = import.meta.env.VITE_API_URL || "http://localhost:8000";

// FastAPI returns `detail` as a string for normal errors (e.g. "SKU already
// exists") but as an array of objects for request-validation errors (e.g. an
// invalid email). This normalizes both into a readable message instead of
// rendering "[object Object]".
function parseError(detail, fallback) {
  if (!detail) return fallback;
  if (typeof detail === "string") return detail;
  if (Array.isArray(detail)) {
    return detail
      .map((d) => {
        const field = Array.isArray(d.loc) ? d.loc[d.loc.length - 1] : null;
        const msg = d.msg || "invalid value";
        return field ? `${field}: ${msg}` : msg;
      })
      .join("; ");
  }
  if (typeof detail === "object") return detail.msg || JSON.stringify(detail);
  return String(detail);
}

async function req(path, options = {}) {
  const res = await fetch(`${BASE}${path}`, {
    headers: { "Content-Type": "application/json" },
    ...options,
  });
  if (!res.ok) {
    let detail = `Error ${res.status}`;
    try {
      const body = await res.json();
      detail = parseError(body.detail, detail);
    } catch {}
    throw new Error(detail);
  }
  if (res.status === 204) return null;
  return res.json();
}

export const api = {
  // products
  listProducts: () => req("/products"),
  createProduct: (d) => req("/products", { method: "POST", body: JSON.stringify(d) }),
  deleteProduct: (id) => req(`/products/${id}`, { method: "DELETE" }),
  // customers
  listCustomers: () => req("/customers"),
  createCustomer: (d) => req("/customers", { method: "POST", body: JSON.stringify(d) }),
  deleteCustomer: (id) => req(`/customers/${id}`, { method: "DELETE" }),
  // orders
  listOrders: () => req("/orders"),
  createOrder: (d) => req("/orders", { method: "POST", body: JSON.stringify(d) }),
};
