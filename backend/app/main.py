import os
from fastapi import FastAPI, Depends, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from sqlalchemy.orm import Session
from sqlalchemy.exc import IntegrityError
from typing import List

from . import models, schemas
from .database import engine, get_db

models.Base.metadata.create_all(bind=engine)

app = FastAPI(title="Inventory & Order Management System")

# CORS - origins from env, comma-separated; "*" allowed for demo
origins = os.getenv("CORS_ORIGINS", "*").split(",")
app.add_middleware(
    CORSMiddleware,
    allow_origins=origins,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


@app.get("/")
def health():
    return {"status": "ok"}


# ---------------- Products ----------------
@app.post("/products", response_model=schemas.ProductOut, status_code=201)
def create_product(payload: schemas.ProductCreate, db: Session = Depends(get_db)):
    product = models.Product(**payload.model_dump())
    db.add(product)
    try:
        db.commit()
    except IntegrityError:
        db.rollback()
        raise HTTPException(400, "SKU must be unique")
    db.refresh(product)
    return product


@app.get("/products", response_model=List[schemas.ProductOut])
def list_products(db: Session = Depends(get_db)):
    return db.query(models.Product).order_by(models.Product.id).all()


@app.get("/products/{pid}", response_model=schemas.ProductOut)
def get_product(pid: int, db: Session = Depends(get_db)):
    product = db.get(models.Product, pid)
    if not product:
        raise HTTPException(404, "Product not found")
    return product


@app.put("/products/{pid}", response_model=schemas.ProductOut)
def update_product(pid: int, payload: schemas.ProductCreate,
                   db: Session = Depends(get_db)):
    product = db.get(models.Product, pid)
    if not product:
        raise HTTPException(404, "Product not found")
    for k, v in payload.model_dump().items():
        setattr(product, k, v)
    try:
        db.commit()
    except IntegrityError:
        db.rollback()
        raise HTTPException(400, "SKU must be unique")
    db.refresh(product)
    return product


@app.delete("/products/{pid}", status_code=204)
def delete_product(pid: int, db: Session = Depends(get_db)):
    product = db.get(models.Product, pid)
    if not product:
        raise HTTPException(404, "Product not found")
    db.delete(product)
    db.commit()


# ---------------- Customers ----------------
@app.post("/customers", response_model=schemas.CustomerOut, status_code=201)
def create_customer(payload: schemas.CustomerCreate, db: Session = Depends(get_db)):
    customer = models.Customer(**payload.model_dump())
    db.add(customer)
    try:
        db.commit()
    except IntegrityError:
        db.rollback()
        raise HTTPException(400, "Email must be unique")
    db.refresh(customer)
    return customer


@app.get("/customers", response_model=List[schemas.CustomerOut])
def list_customers(db: Session = Depends(get_db)):
    return db.query(models.Customer).order_by(models.Customer.id).all()


@app.delete("/customers/{cid}", status_code=204)
def delete_customer(cid: int, db: Session = Depends(get_db)):
    customer = db.get(models.Customer, cid)
    if not customer:
        raise HTTPException(404, "Customer not found")
    db.delete(customer)
    db.commit()


# ---------------- Orders ----------------
@app.post("/orders", response_model=schemas.OrderOut, status_code=201)
def create_order(payload: schemas.OrderCreate, db: Session = Depends(get_db)):
    customer = db.get(models.Customer, payload.customer_id)
    if not customer:
        raise HTTPException(404, "Customer not found")

    if not payload.items:
        raise HTTPException(400, "Order must contain at least one item")

    # Lock & validate stock BEFORE creating anything
    validated = []
    for item in payload.items:
        product = db.get(models.Product, item.product_id)
        if not product:
            raise HTTPException(404, f"Product {item.product_id} not found")
        if product.stock < item.quantity:
            raise HTTPException(
                400,
                f"Insufficient stock for '{product.name}': "
                f"have {product.stock}, requested {item.quantity}",
            )
        validated.append((product, item.quantity))

    order = models.Order(customer_id=payload.customer_id)
    db.add(order)
    db.flush()  # get order.id

    for product, qty in validated:
        product.stock -= qty  # automatic stock reduction
        db.add(models.OrderItem(
            order_id=order.id,
            product_id=product.id,
            quantity=qty,
            unit_price=product.price,
        ))

    db.commit()
    db.refresh(order)
    return order


@app.get("/orders", response_model=List[schemas.OrderOut])
def list_orders(db: Session = Depends(get_db)):
    return db.query(models.Order).order_by(models.Order.id.desc()).all()
