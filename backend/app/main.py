from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from fastapi.staticfiles import StaticFiles
from sqlalchemy.orm import Session
from app.database import engine, Base, SessionLocal
from app.utils import auth as auth_utils # Utils import kiye
import os

# --- IMPORT ROUTERS ---
from app.routers import (
    auth, employees, payroll, reports, chatbot, 
    canteen, clinical, vehicles, admin
)

# --- IMPORT MODELS ---
from app.models import (
    users as user_models, 
    employees as emp_models, 
    canteen as canteen_models, 
    clinical as clinical_models, 
    vehicles as vehicle_models,
    invoices as invoice_models
)

# 1. Create Database Tables
Base.metadata.create_all(bind=engine)

# 2. Create Uploads Directory
os.makedirs("uploads", exist_ok=True)

# 3. Initialize App
app = FastAPI(title="AMS Enterprise ERP")

# --- AUTO CREATE ADMIN USER (Jadoo Code 🪄) ---
def create_default_admin():
    db = SessionLocal()
    try:
        # Check agar admin pehle se hai
        user = db.query(user_models.User).filter(user_models.User.username == "admin").first()
        if not user:
            print("Creating Default Admin User...")
            hashed_pw = auth_utils.get_password_hash("admin123")
            new_admin = user_models.User(username="admin", hashed_password=hashed_pw, role="admin")
            db.add(new_admin)
            db.commit()
            print("✅ Admin Created: (admin / admin123)")
        else:
            print("✅ Admin already exists.")
    except Exception as e:
        print(f"Error creating admin: {e}")
    finally:
        db.close()

# Run this function on startup
create_default_admin()

# 4. Mount Static Files
app.mount("/uploads", StaticFiles(directory="uploads"), name="uploads")

# 5. CORS Setup
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_methods=["*"],
    allow_headers=["*"],
)

# --- REGISTER ROUTERS ---
app.include_router(auth.router)
app.include_router(employees.router)
app.include_router(payroll.router)
app.include_router(reports.router)
app.include_router(chatbot.router)
app.include_router(canteen.router)
app.include_router(clinical.router)
app.include_router(vehicles.router)
app.include_router(admin.router)

@app.get("/")
def root():
    return {"message": "AMS ERP System Running Successfully"}