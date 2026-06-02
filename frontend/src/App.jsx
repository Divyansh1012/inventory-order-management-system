import { useEffect, useState } from "react";
import { api } from "./api";

// Indian Rupee formatter — uses the en-IN locale so large numbers group in the
// Indian style (e.g. ₹9,00,000.00) and prefixes the ₹ symbol.
const formatINR = (value) =>
  new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(Number(value) || 0);


function Toast({ msg, type, onClose }) {
  if (!msg) return null;
  return (
    <div className={`toast toast-${type}`} onClick={onClose}>
      {msg}
    </div>
  );
}

const LOW_STOCK_THRESHOLD = 5;

function StatsBar({ refreshKey }) {
  const [stats, setStats] = useState(null);

  useEffect(() => {
    Promise.all([api.listProducts(), api.listCustomers(), api.listOrders()])
      .then(([products, customers, orders]) => {
        const lowStock = products.filter(
          (p) => p.stock > 0 && p.stock <= LOW_STOCK_THRESHOLD
        ).length;
        const outOfStock = products.filter((p) => p.stock === 0).length;
        const inventoryValue = products.reduce(
          (sum, p) => sum + Number(p.price) * p.stock,
          0
        );
        setStats({
          products: products.length,
          customers: customers.length,
          orders: orders.length,
          lowStock,
          outOfStock,
          inventoryValue,
        });
      })
      .catch(() => setStats(null));
  }, [refreshKey]);

  if (!stats) return null;

  return (
    <div className="stats">
      <Stat label="Products" value={stats.products} />
      <Stat label="Customers" value={stats.customers} />
      <Stat label="Orders" value={stats.orders} />
      <Stat
        label="Inventory Value"
        value={formatINR(stats.inventoryValue)}
      />
      {(stats.lowStock > 0 || stats.outOfStock > 0) && (
        <div className="stat alert">
          <span className="stat-value">
            {stats.outOfStock > 0 && `${stats.outOfStock} out`}
            {stats.outOfStock > 0 && stats.lowStock > 0 && " · "}
            {stats.lowStock > 0 && `${stats.lowStock} low`}
          </span>
          <span className="stat-label">Stock Alerts</span>
        </div>
      )}
    </div>
  );
}

function Stat({ label, value }) {
  return (
    <div className="stat">
      <span className="stat-value">{value}</span>
      <span className="stat-label">{label}</span>
    </div>
  );
}

export default function App() {
  const [tab, setTab] = useState("products");
  const [toast, setToast] = useState({ msg: "", type: "ok" });
  const [refreshKey, setRefreshKey] = useState(0);

  const notify = (msg, type = "ok") => {
    setToast({ msg, type });
    setTimeout(() => setToast({ msg: "", type }), 3500);
    if (type === "ok") setRefreshKey((k) => k + 1); // refresh stats on success
  };

  return (
    <div className="app">
      <header className="topbar">
        <div className="brand">
          <span className="logo">◧</span>
          <div>
            <h1>Inventory &amp; Orders</h1>
            <p>Management System</p>
          </div>
        </div>
      </header>

      <StatsBar refreshKey={refreshKey} />

      <nav className="tabs">
        {["products", "customers", "orders"].map((t) => (
          <button
            key={t}
            className={tab === t ? "tab active" : "tab"}
            onClick={() => setTab(t)}
          >
            {t}
          </button>
        ))}
      </nav>

      <main className="content">
        {tab === "products" && <Products notify={notify} />}
        {tab === "customers" && <Customers notify={notify} />}
        {tab === "orders" && <Orders notify={notify} />}
      </main>

      <Toast
        msg={toast.msg}
        type={toast.type}
        onClose={() => setToast({ msg: "", type: "ok" })}
      />
    </div>
  );
}

// ---------------- Products ----------------
function Products({ notify }) {
  const [items, setItems] = useState([]);
  const [form, setForm] = useState({ name: "", sku: "", price: "", stock: "" });

  const load = () => api.listProducts().then(setItems).catch((e) => notify(e.message, "err"));
  useEffect(() => { load(); }, []);

  const submit = async () => {
    try {
      await api.createProduct({
        name: form.name,
        sku: form.sku,
        price: parseFloat(form.price),
        stock: parseInt(form.stock, 10),
      });
      setForm({ name: "", sku: "", price: "", stock: "" });
      notify("Product created");
      load();
    } catch (e) { notify(e.message, "err"); }
  };

  const del = async (id) => {
    try { await api.deleteProduct(id); notify("Deleted"); load(); }
    catch (e) { notify(e.message, "err"); }
  };

  return (
    <section>
      <div className="card form-card">
        <h2>Add Product</h2>
        <div className="form-grid">
          <input placeholder="Name" value={form.name}
            onChange={(e) => setForm({ ...form, name: e.target.value })} />
          <input placeholder="SKU (unique)" value={form.sku}
            onChange={(e) => setForm({ ...form, sku: e.target.value })} />
          <input placeholder="Price" type="number" step="0.01" value={form.price}
            onChange={(e) => setForm({ ...form, price: e.target.value })} />
          <input placeholder="Stock" type="number" value={form.stock}
            onChange={(e) => setForm({ ...form, stock: e.target.value })} />
        </div>
        <button className="primary" onClick={submit}>Create</button>
      </div>

      <div className="card">
        <table>
          <thead>
            <tr><th>ID</th><th>Name</th><th>SKU</th><th>Price</th><th>Stock</th><th></th></tr>
          </thead>
          <tbody>
            {items.map((p) => {
              const cls = p.stock === 0 ? "row-out" : p.stock <= 5 ? "row-low" : "";
              const pill = p.stock === 0 ? "pill out" : p.stock <= 5 ? "pill low" : "pill ok";
              return (
                <tr key={p.id} className={cls}>
                  <td>{p.id}</td><td>{p.name}</td><td>{p.sku}</td>
                  <td>{formatINR(p.price)}</td>
                  <td><span className={pill}>{p.stock}</span></td>
                  <td><button className="danger" onClick={() => del(p.id)}>×</button></td>
                </tr>
              );
            })}
            {items.length === 0 && <tr><td colSpan="6" className="empty">No products yet</td></tr>}
          </tbody>
        </table>
      </div>
    </section>
  );
}

// ---------------- Customers ----------------
function Customers({ notify }) {
  const [items, setItems] = useState([]);
  const [form, setForm] = useState({ name: "", email: "" });

  const load = () => api.listCustomers().then(setItems).catch((e) => notify(e.message, "err"));
  useEffect(() => { load(); }, []);

  const submit = async () => {
    try {
      await api.createCustomer(form);
      setForm({ name: "", email: "" });
      notify("Customer created");
      load();
    } catch (e) { notify(e.message, "err"); }
  };

  const del = async (id) => {
    try { await api.deleteCustomer(id); notify("Deleted"); load(); }
    catch (e) { notify(e.message, "err"); }
  };

  return (
    <section>
      <div className="card form-card">
        <h2>Add Customer</h2>
        <div className="form-grid two">
          <input placeholder="Name" value={form.name}
            onChange={(e) => setForm({ ...form, name: e.target.value })} />
          <input placeholder="Email (unique)" type="email" value={form.email}
            onChange={(e) => setForm({ ...form, email: e.target.value })} />
        </div>
        <button className="primary" onClick={submit}>Create</button>
      </div>

      <div className="card">
        <table>
          <thead><tr><th>ID</th><th>Name</th><th>Email</th><th></th></tr></thead>
          <tbody>
            {items.map((c) => (
              <tr key={c.id}>
                <td>{c.id}</td><td>{c.name}</td><td>{c.email}</td>
                <td><button className="danger" onClick={() => del(c.id)}>×</button></td>
              </tr>
            ))}
            {items.length === 0 && <tr><td colSpan="4" className="empty">No customers yet</td></tr>}
          </tbody>
        </table>
      </div>
    </section>
  );
}

// ---------------- Orders ----------------
function Orders({ notify }) {
  const [orders, setOrders] = useState([]);
  const [products, setProducts] = useState([]);
  const [customers, setCustomers] = useState([]);
  const [customerId, setCustomerId] = useState("");
  const [lines, setLines] = useState([{ product_id: "", quantity: 1 }]);

  const load = async () => {
    try {
      const [o, p, c] = await Promise.all([
        api.listOrders(), api.listProducts(), api.listCustomers(),
      ]);
      setOrders(o); setProducts(p); setCustomers(c);
    } catch (e) { notify(e.message, "err"); }
  };
  useEffect(() => { load(); }, []);

  const updateLine = (i, key, val) => {
    const copy = [...lines];
    copy[i][key] = val;
    setLines(copy);
  };
  const addLine = () => setLines([...lines, { product_id: "", quantity: 1 }]);
  const removeLine = (i) => setLines(lines.filter((_, idx) => idx !== i));

  const submit = async () => {
    try {
      const payload = {
        customer_id: parseInt(customerId, 10),
        items: lines
          .filter((l) => l.product_id)
          .map((l) => ({ product_id: parseInt(l.product_id, 10), quantity: parseInt(l.quantity, 10) })),
      };
      if (!payload.customer_id) return notify("Select a customer", "err");
      if (payload.items.length === 0) return notify("Add at least one item", "err");
      await api.createOrder(payload);
      setCustomerId(""); setLines([{ product_id: "", quantity: 1 }]);
      notify("Order placed — stock updated");
      load();
    } catch (e) { notify(e.message, "err"); }
  };

  const productName = (id) => products.find((p) => p.id === id)?.name || `#${id}`;

  return (
    <section>
      <div className="card form-card">
        <h2>New Order</h2>
        <select value={customerId} onChange={(e) => setCustomerId(e.target.value)}>
          <option value="">Select customer…</option>
          {customers.map((c) => <option key={c.id} value={c.id}>{c.name} ({c.email})</option>)}
        </select>

        <div className="lines">
          {lines.map((l, i) => (
            <div className="line" key={i}>
              <select value={l.product_id} onChange={(e) => updateLine(i, "product_id", e.target.value)}>
                <option value="">Select product…</option>
                {products.map((p) => (
                  <option key={p.id} value={p.id}>{p.name} (stock {p.stock})</option>
                ))}
              </select>
              <input type="number" min="1" value={l.quantity}
                onChange={(e) => updateLine(i, "quantity", e.target.value)} />
              {lines.length > 1 && <button className="danger" onClick={() => removeLine(i)}>×</button>}
            </div>
          ))}
        </div>
        <button className="ghost" onClick={addLine}>+ Add item</button>
        <button className="primary" onClick={submit}>Place Order</button>
      </div>

      <div className="card">
        <h2>Orders</h2>
        {orders.map((o) => (
          <div className="order" key={o.id}>
            <div className="order-head">
              <strong>Order #{o.id}</strong>
              <span>{new Date(o.created_at).toLocaleString()}</span>
            </div>
            <ul>
              {o.items.map((it, idx) => (
                <li key={idx}>{productName(it.product_id)} × {it.quantity} @ {formatINR(it.unit_price)}</li>
              ))}
            </ul>
          </div>
        ))}
        {orders.length === 0 && <p className="empty">No orders yet</p>}
      </div>
    </section>
  );
}
