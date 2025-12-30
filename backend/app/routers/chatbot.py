from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session
from sqlalchemy import extract, func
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
GEMINI_API_KEY = "AIzaSyCddKChsA_LOY2IRJfHO5cdTDjvMqYgpTk"  # <--- APNI KEY YAHAN LAGA LEIN

# Initialize Client
try:
    client = genai.Client(api_key=GEMINI_API_KEY)
except Exception as e:
    print(f"Gemini Client Error: {e}")
    client = None

router = APIRouter(tags=["AI Assistant"])

class ChatRequest(BaseModel):
    question: str 

@router.post("/ai/ask")
def ask_ai(data: ChatRequest, db: Session = Depends(get_db)):
    q = data.question

    # --- STEP 1: FETCH DATA ---
    
    # 1. Employees Data
    emps = db.query(emp_models.Employee).filter(emp_models.Employee.is_active == True).all()
    df_emp = pd.DataFrame([{
        "name": e.name, "role": e.designation, 
        "salary": e.basic_salary, "phone": e.mobile_no
    } for e in emps])

    # 2. Active Loans
    loans = db.query(emp_models.Loan).filter(emp_models.Loan.is_active == True).all()
    df_loan = pd.DataFrame([{
        "name": l.employee.name, "loan_taken": l.total_amount, 
        "remaining": l.remaining_amount
    } for l in loans])

    # 3. Canteen
    canteen = db.query(canteen_models.CanteenItem).limit(20).all()
    df_canteen = pd.DataFrame([{
        "item": c.item_name, "qty": c.quantity, "total_cost": c.total_price
    } for c in canteen])

    # 4. Clinical
    clinical = db.query(clinical_models.ClinicalItem).limit(20).all()
    df_clinical = pd.DataFrame([{
        "item": c.item_name, "qty": c.quantity, "cost": c.total_price
    } for c in clinical])

    # ---------------------------------------------------------
    # 5. TRANSPORT SYSTEM (FULLY SAFE MODE) 🚗
    # ---------------------------------------------------------
    
    # A. Fleet Overview (Safe Attributes)
    all_vehicles = db.query(vehicle_models.Vehicle).all()
    fleet_data = []
    for v in all_vehicles:
        # Use getattr to avoid 'AttributeError' if column is missing
        v_name = getattr(v, 'vehicle_name', getattr(v, 'name', getattr(v, 'model', 'Vehicle')))
        v_plate = getattr(v, 'number_plate', getattr(v, 'plate', 'No-Plate'))
        
        # ERROR FIX: Status attribute check added here
        v_status = getattr(v, 'status', 'Active') 

        fleet_data.append({
            "Vehicle": f"{v_name} ({v_plate})",
            "Status": v_status
        })
    df_fleet = pd.DataFrame(fleet_data)

    # B. Fuel Logs (Petrol)
    fuel = db.query(vehicle_models.FuelLog).order_by(vehicle_models.FuelLog.date.desc()).limit(5).all()
    fuel_data = []
    for f in fuel:
        v_name = "Unknown"
        if f.vehicle:
            # Safe check again
            name = getattr(f.vehicle, 'vehicle_name', getattr(f.vehicle, 'name', 'Car'))
            plate = getattr(f.vehicle, 'number_plate', getattr(f.vehicle, 'plate', ''))
            v_name = f"{name} ({plate})"
        
        fuel_data.append({
            "Car": v_name, 
            "Liters": f.liters, 
            "Cost": f.total_cost,
            "Date": str(f.date)
        })
    df_fuel = pd.DataFrame(fuel_data)

    # C. Maintenance Logs (Repair)
    maint = db.query(vehicle_models.MaintenanceLog).order_by(vehicle_models.MaintenanceLog.date.desc()).limit(5).all()
    maint_data = []
    for m in maint:
        v_name = "Unknown"
        if m.vehicle:
            # Safe check again
            name = getattr(m.vehicle, 'vehicle_name', getattr(m.vehicle, 'name', 'Car'))
            plate = getattr(m.vehicle, 'number_plate', getattr(m.vehicle, 'plate', ''))
            v_name = f"{name} ({plate})"
            
        maint_data.append({
            "Car": v_name,
            "Work": m.description,
            "Cost": m.cost,
            "Date": str(m.date)
        })
    df_maint = pd.DataFrame(maint_data)
    # ---------------------------------------------------------

    # 6. Attendance
    current_year = datetime.date.today().year
    att_stats = db.query(
        emp_models.Employee.name,
        extract('month', emp_models.Attendance.date).label('month'),
        emp_models.Attendance.status,
        func.count(emp_models.Attendance.id)
    ).join(emp_models.Employee).filter(
        extract('year', emp_models.Attendance.date) == current_year,
        emp_models.Attendance.status.in_(['Absent', 'Sick', 'Casual', 'Short', 'Annual'])
    ).group_by(emp_models.Employee.name, 'month', emp_models.Attendance.status).all()

    att_list = []
    month_map = {1:'Jan', 2:'Feb', 3:'Mar', 4:'Apr', 5:'May', 6:'Jun', 7:'Jul', 8:'Aug', 9:'Sep', 10:'Oct', 11:'Nov', 12:'Dec'}
    
    if att_stats:
        for name, month_num, status, count in att_stats:
            att_list.append(f"- {name} in {month_map.get(int(month_num), 'Unknown')}: {count} x {status}")
    else:
        att_list.append("No leaves recorded.")
    att_text = "\n".join(att_list)

    # --- STEP 2: CONTEXT ---
    context_text = f"""
    You are the Manager AI for 'AMS ERP'. 
    You have REAL-TIME access to all tables.

    --- STAFF ---
    {df_emp.to_string(index=False) if not df_emp.empty else "No staff found."}

    --- LOANS ---
    {df_loan.to_string(index=False) if not df_loan.empty else "No active loans."}

    --- LEAVES/ABSENTS ---
    {att_text}

    --- CANTEEN ---
    {df_canteen.to_string(index=False) if not df_canteen.empty else "No canteen data."}

    --- CLINICAL ---
    {df_clinical.to_string(index=False) if not df_clinical.empty else "No clinical data."}

    --- TRANSPORT FLEET ---
    {df_fleet.to_string(index=False) if not df_fleet.empty else "No vehicles registered."}

    --- RECENT FUEL EXPENSES ---
    {df_fuel.to_string(index=False) if not df_fuel.empty else "No fuel logs."}

    --- RECENT MAINTENANCE ---
    {df_maint.to_string(index=False) if not df_maint.empty else "No maintenance logs."}

    --- QUESTION ---
    "{q}"
    
    --- INSTRUCTIONS ---
    - Answer in Roman Urdu or English.
    - Be precise with numbers.
    - If specific car details are missing, just summarize the costs.
    """

    # --- STEP 3: GENERATE ---
    if not client:
        return {"answer": "API Key Error."}

    try:
        response = client.models.generate_content(
            model='gemini-2.0-flash', 
            contents=context_text
        )
        return {"answer": response.text}
        
    except Exception as e:
        try:
            response = client.models.generate_content(
                model='gemini-flash-latest', 
                contents=context_text
            )
            return {"answer": response.text}
        except:
            return {"answer": "AI Error. Try again."}