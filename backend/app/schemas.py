from pydantic import BaseModel, EmailStr, Field, condecimal
from typing import List
from datetime import datetime


# ---------- Product ----------
class ProductBase(BaseModel):
    name: str
    sku: str
    price: condecimal(max_digits=10, decimal_places=2)
    stock: int = Field(ge=0)


class ProductCreate(ProductBase):
    pass


class ProductOut(ProductBase):
    id: int
    created_at: datetime

    class Config:
        from_attributes = True


# ---------- Customer ----------
class CustomerBase(BaseModel):
    name: str
    email: EmailStr


class CustomerCreate(CustomerBase):
    pass


class CustomerOut(CustomerBase):
    id: int
    created_at: datetime

    class Config:
        from_attributes = True


# ---------- Order ----------
class OrderItemCreate(BaseModel):
    product_id: int
    quantity: int = Field(gt=0)


class OrderCreate(BaseModel):
    customer_id: int
    items: List[OrderItemCreate]


class OrderItemOut(BaseModel):
    product_id: int
    quantity: int
    unit_price: condecimal(max_digits=10, decimal_places=2)

    class Config:
        from_attributes = True


class OrderOut(BaseModel):
    id: int
    customer_id: int
    created_at: datetime
    items: List[OrderItemOut]

    class Config:
        from_attributes = True
