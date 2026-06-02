"""
Seed script for the Inventory & Order Management System.

Populates the API with sample products, customers, and orders.
Talks to the running backend over HTTP, so it goes through all the
normal business rules (unique SKU/email, stock validation + reduction).

Usage:
    # backend must be running first (docker compose up)
    python seed.py
    # or point at a deployed backend:
    API_URL=https://your-backend.onrender.com python seed.py

Safe to run multiple times — existing products/customers are skipped
instead of erroring on duplicates.
"""

import os
import sys

try:
    import requests
except ImportError:
    sys.exit("Please `pip install requests` (or run inside the backend container).")

API_URL = os.environ.get("API_URL", "http://localhost:8000").rstrip("/")
TIMEOUT = 10

PRODUCTS = [
    {"name": "Wireless Mouse",       "sku": "WM-001",  "price": "1499.00",  "stock": 150},
    {"name": "Mechanical Keyboard",  "sku": "KB-100",  "price": "6999.00",  "stock": 75},
    {"name": "27\" 4K Monitor",      "sku": "MON-27K", "price": "28999.00", "stock": 40},
    {"name": "USB-C Hub",            "sku": "HUB-7",   "price": "2499.00",  "stock": 200},
    {"name": "Laptop Stand",         "sku": "LS-ALU",  "price": "1899.00",  "stock": 120},
    {"name": "Noise-Cancel Headset", "sku": "HS-NC1",  "price": "12999.00", "stock": 60},
]

CUSTOMERS = [
    {"name": "Aarav Sharma",   "email": "aarav@example.com"},
    {"name": "Diya Patel",     "email": "diya@example.com"},
    {"name": "Rohan Verma",    "email": "rohan@example.com"},
    {"name": "Ananya Iyer",    "email": "ananya@example.com"},
]

# Orders reference products/customers by their position in the lists above
# (0-indexed), so they stay valid regardless of the actual DB ids.
ORDERS = [
    {"customer_idx": 0, "items": [{"product_idx": 0, "quantity": 2},
                                  {"product_idx": 1, "quantity": 1}]},
    {"customer_idx": 1, "items": [{"product_idx": 2, "quantity": 1}]},
    {"customer_idx": 2, "items": [{"product_idx": 3, "quantity": 5},
                                  {"product_idx": 4, "quantity": 2}]},
    {"customer_idx": 3, "items": [{"product_idx": 5, "quantity": 1},
                                  {"product_idx": 0, "quantity": 3}]},
]


def check_backend():
    try:
        r = requests.get(f"{API_URL}/", timeout=TIMEOUT)
        r.raise_for_status()
    except Exception as e:
        sys.exit(f"Cannot reach backend at {API_URL} — is it running?\n  {e}")


def seed_products():
    existing = {p["sku"]: p for p in requests.get(f"{API_URL}/products", timeout=TIMEOUT).json()}
    by_index = []
    for p in PRODUCTS:
        if p["sku"] in existing:
            print(f"  - product {p['sku']} already exists, skipping")
            by_index.append(existing[p["sku"]])
            continue
        r = requests.post(f"{API_URL}/products", json=p, timeout=TIMEOUT)
        if r.status_code in (200, 201):
            created = r.json()
            print(f"  + created product {p['sku']} (id {created['id']})")
            by_index.append(created)
        else:
            print(f"  ! product {p['sku']} failed [{r.status_code}]: {r.text}")
            by_index.append(None)
    return by_index


def seed_customers():
    existing = {c["email"]: c for c in requests.get(f"{API_URL}/customers", timeout=TIMEOUT).json()}
    by_index = []
    for c in CUSTOMERS:
        if c["email"] in existing:
            print(f"  - customer {c['email']} already exists, skipping")
            by_index.append(existing[c["email"]])
            continue
        r = requests.post(f"{API_URL}/customers", json=c, timeout=TIMEOUT)
        if r.status_code in (200, 201):
            created = r.json()
            print(f"  + created customer {c['email']} (id {created['id']})")
            by_index.append(created)
        else:
            print(f"  ! customer {c['email']} failed [{r.status_code}]: {r.text}")
            by_index.append(None)
    return by_index


def seed_orders(products, customers):
    for o in ORDERS:
        customer = customers[o["customer_idx"]]
        if not customer:
            print("  ! skipping order: customer was not created")
            continue
        items = []
        ok = True
        for it in o["items"]:
            product = products[it["product_idx"]]
            if not product:
                ok = False
                break
            items.append({"product_id": product["id"], "quantity": it["quantity"]})
        if not ok:
            print("  ! skipping order: a product was not created")
            continue

        payload = {"customer_id": customer["id"], "items": items}
        r = requests.post(f"{API_URL}/orders", json=payload, timeout=TIMEOUT)
        if r.status_code in (200, 201):
            print(f"  + created order for {customer['name']} (id {r.json()['id']})")
        else:
            # likely insufficient stock if re-run after stock drained
            print(f"  ! order for {customer['name']} failed [{r.status_code}]: {r.text}")


def main():
    print(f"Seeding {API_URL} ...\n")
    check_backend()

    print("Products:")
    products = seed_products()
    print("\nCustomers:")
    customers = seed_customers()
    print("\nOrders:")
    seed_orders(products, customers)

    print("\nDone. Open the frontend to see the data.")


if __name__ == "__main__":
    main()
