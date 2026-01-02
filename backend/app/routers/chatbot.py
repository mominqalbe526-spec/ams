from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session
from sqlalchemy import extract, func, desc
from pydantic import BaseModel
import pandas as pd
from google import genai
import os
import datetime

from app.database import get_db
# --- IMPORT ALL MODELS ---
from app.models import employees as emp_models
from app.models import canteen as canteen_models
from app.models import clinical as clinical_models
from app.models import vehicles as vehicle_models

# --- CONFIGURATION ---
GEMINI_API_KEY = ""  # <--- APNI KEY YAHAN LAGA LEIN

# Initialize Client
try:
    client = genai.Client(api_key=GEMINI_API_KEY)
except Exception as e:
    print(f"Gemini Client Error: {e}")
    client = None

router = APIRouter(tags=["AI Assistant"])

class ChatRequest(BaseModel):
    question: str 

# --- HELPER: CONSTRUCT VEHICLE NAME ---
def get_car_label(v):
    if not v: return "Unknown"
    # Use exact column names from your provided vehicles.py
    make = getattr(v, 'make', '') or ''
    model = getattr(v, 'model', '') or ''
    plate = getattr(v, 'plate_no', '') or ''
    return f"{make} {model} ({plate})".strip()

# 🔥 NEW: CHECK FOR WARNINGS (Silent Check)
@router.get("/ai/check-warnings")
def check_vehicle_warnings(db: Session = Depends(get_db)):
    warnings = []
    
    # Check Active Maintenance Targets
    active_maints = db.query(vehicle_models.MaintenanceLog).filter(
        vehicle_models.MaintenanceLog.target_km > 0
    ).all()

    for m in active_maints:
        vehicle = m.vehicle
        if not vehicle: continue
        
        current_odo = vehicle.current_odometer
        target = m.target_km
        remaining = target - current_odo
        
        car_name = get_car_label(vehicle)

        # Logic: If Overdue (Negative) or Due Soon (< 500km)
        if remaining < 0:
            warnings.append(f"⚠️ **CRITICAL ALERT:** {car_name} ki {m.work_type} {abs(remaining):,} km pehlay ho jani chahiye thi! Overdue hai.")
        elif remaining < 500:
            warnings.append(f"⚠️ **Warning:** {car_name} ki {m.work_type} sirf {remaining:,} km baad due hai.")

    if not warnings:
        return {"status": "clean", "message": ""}
    
    # If warnings found, return them
    return {"status": "warning", "message": "\n".join(warnings)}

@router.post("/ai/ask")
def ask_ai(data: ChatRequest, db: Session = Depends(get_db)):
    q = data.question

    # =========================================================
    # STEP 1: FETCH DATA (EXACT MODEL MAPPING) 🚗
    # =========================================================
    
    # --- 1. EMPLOYEES ---
    emps = db.query(emp_models.Employee).filter(emp_models.Employee.is_active == True).all()
    emp_list = []
    for e in emps:
        emp_list.append({
            "Name": e.name, "Designation": e.designation, "Mobile": e.mobile_no,
            "CNIC": getattr(e, 'cnic', '-'), "Address": getattr(e, 'address', '-'),
            "Salary": f"{e.basic_salary:,}", "Join Date": str(getattr(e, 'joining_date', '-')),
            "Bank": getattr(e, 'bank_account', 'Cash')
        })
    df_emp = pd.DataFrame(emp_list)

    # --- 2. LOANS ---
    loans = db.query(emp_models.Loan).filter(emp_models.Loan.is_active == True).all()
    df_loan = pd.DataFrame([{
        "Name": l.employee.name, "Total": f"{l.total_amount:,}", "Remaining": f"{l.remaining_amount:,}"
    } for l in loans])

    # --- 3. TRANSPORT FLEET (SMART MILEAGE & ALERTS) ---
    all_vehicles = db.query(vehicle_models.Vehicle).all()
    fleet_data = []
    
    for v in all_vehicles:
        car_name = get_car_label(v)
        
        # A. Find Current Meter (Max of Vehicle Table vs Fuel Log vs Maint Log)
        meter_db = v.current_odometer or 0
        
        # Max from Fuel
        last_fuel = db.query(vehicle_models.FuelLog).filter(
            vehicle_models.FuelLog.vehicle_id == v.id
        ).order_by(desc(vehicle_models.FuelLog.odometer)).first()
        meter_fuel = last_fuel.odometer if last_fuel else 0
        
        # Max from Maint
        last_maint_log = db.query(vehicle_models.MaintenanceLog).filter(
            vehicle_models.MaintenanceLog.vehicle_id == v.id
        ).order_by(desc(vehicle_models.MaintenanceLog.odometer)).first()
        meter_maint = last_maint_log.odometer if last_maint_log else 0
        
        # 🔥 FINAL READING
        curr_meter = max(meter_db, meter_fuel, meter_maint)
        
        # B. Calculate Remaining Limits (Oil, Tuning, Tyre)
        # We look for the latest ACTIVE maintenance log for each type
        def get_remaining(work_type_keyword):
            log = db.query(vehicle_models.MaintenanceLog).filter(
                vehicle_models.MaintenanceLog.vehicle_id == v.id,
                vehicle_models.MaintenanceLog.work_type.ilike(f"%{work_type_keyword}%"),
                vehicle_models.MaintenanceLog.target_km > 0 # Only if target exists
            ).order_by(desc(vehicle_models.MaintenanceLog.date)).first()
            
            if log and log.target_km:
                rem = log.target_km - curr_meter
                return f"{rem:,} km"
            return "N/A" # No target set

        oil_rem = get_remaining("Oil")
        tuning_rem = get_remaining("Tuning")
        tyre_rem = get_remaining("Tyre")
        
        fleet_data.append({
            "Vehicle": car_name,
            "Driver": v.driver or "Pool",
            "Current Meter": f"{curr_meter:,} km",
            "Oil Remaining": oil_rem,
            "Tuning Remaining": tuning_rem,
            "Tyre Remaining": tyre_rem
        })
    df_fleet = pd.DataFrame(fleet_data)

    # --- 4. RECENT EXPENSES ---
    # Fuel
    fuel = db.query(vehicle_models.FuelLog).order_by(vehicle_models.FuelLog.date.desc()).limit(5).all()
    df_fuel = pd.DataFrame([{
        "Vehicle": get_car_label(f.vehicle), 
        "Date": str(f.date), "Liters": f.liters, "Cost": f"{f.total_cost:,}"
    } for f in fuel])

    # Maintenance
    maint = db.query(vehicle_models.MaintenanceLog).order_by(vehicle_models.MaintenanceLog.date.desc()).limit(5).all()
    df_maint = pd.DataFrame([{
        "Vehicle": get_car_label(m.vehicle), 
        "Work": m.work_type, "Desc": m.description, 
        "Cost": f"{m.cost:,}", "Date": str(m.date)
    } for m in maint])

    # --- 5. ATTENDANCE & CANTEEN ---
    canteen = db.query(canteen_models.CanteenItem).limit(10).all()
    df_canteen = pd.DataFrame([{"Item": c.item_name, "Qty": c.quantity} for c in canteen])

    current_month = datetime.date.today().month
    att_logs = db.query(emp_models.Attendance).join(emp_models.Employee).filter(
        extract('month', emp_models.Attendance.date) == current_month,
        emp_models.Attendance.status.in_(['Absent', 'Sick Leave', 'Short Leave'])
    ).all()
    att_text = "\n".join([f"{a.employee.name}: {a.status} ({a.date})" for a in att_logs]) if att_logs else "All Present."

    # =========================================================
    # STEP 2: BUILD CONTEXT 🧠
    # =========================================================
    context_text = f"""
    You are the 'AMS Smart Assistant'. 
    
    Here is the LIVE DATA (Synced with Database):

    === 🚗 FLEET HEALTH (Meter & Service) ===
    {df_fleet.to_string(index=False) if not df_fleet.empty else "No vehicles."}
    *NOTE: If 'Remaining' is negative, it means Service is OVERDUE!*

    === 👨‍💼 STAFF BIO-DATA ===
    {df_emp.to_string(index=False) if not df_emp.empty else "No staff data."}

    === 💰 LOANS ===
    {df_loan.to_string(index=False) if not df_loan.empty else "No active loans."}

    === ⛽ RECENT FUEL ===
    {df_fuel.to_string(index=False)}

    === 🛠️ RECENT WORKSHOP ===
    {df_maint.to_string(index=False)}

    === 📅 ATTENDANCE (This Month) ===
    {att_text}

    --- USER QUESTION ---
    "{q}"
    
    --- INSTRUCTIONS ---
    1. **Vehicle Status:** Use the 'Current Meter' and 'Remaining' columns from the Fleet table. They are 100% accurate now.
    2. **Tone:** Friendly, Professional (Roman Urdu/English).
    3. **Example:** "Sir, Toyota Corolla (LEA-123) ka meter 50,000 km hai. Oil service mein abhi 2,000 km baqi hain."
    4. **Alerts:** If any remaining KM is negative, warn the user immediately!
    """

    # =========================================================
    # STEP 3: ASK GEMINI 🚀
    # =========================================================
    if not client: return {"answer": "API Key Error."}

    try:
        response = client.models.generate_content(model='gemini-2.0-flash', contents=context_text)
        return {"answer": response.text}
    except Exception as e:
        return {"answer": f"AI Error: {str(e)}"}