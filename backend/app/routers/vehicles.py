from fastapi import APIRouter, Depends, HTTPException, Form
from sqlalchemy.orm import Session
from datetime import date
from pydantic import BaseModel
from typing import List, Optional

# PDF Generation
from reportlab.lib.pagesizes import A4, landscape
from reportlab.pdfgen import canvas
from reportlab.lib.colors import HexColor

from app.database import get_db
import app.models.vehicles as models

router = APIRouter(tags=["Transport Management"])

# --- SCHEMAS ---
class VehicleCreate(BaseModel):
    make: str
    model: str
    plate_no: str
    driver: str
    current_odometer: int
    expected_avg: float

class FuelEntry(BaseModel):
    vehicle_id: int
    odometer: int
    liters: float
    price_per_liter: float

# ==========================================
# 1. STATIC ROUTES
# ==========================================

@router.post("/vehicles/add")
def add_vehicle(data: VehicleCreate, db: Session = Depends(get_db)):
    new_car = models.Vehicle(
        make=data.make, model=data.model, plate_no=data.plate_no,
        driver_name=data.driver, current_odometer=data.current_odometer,
        expected_average=data.expected_avg,
        # Default starts at current
        last_oil_change_km=data.current_odometer,
        last_tuning_km=data.current_odometer,
        last_tyre_change_km=data.current_odometer
    )
    db.add(new_car); db.commit()
    return {"message": "Vehicle Registered Successfully"}

@router.get("/vehicles/list")
def get_vehicles(db: Session = Depends(get_db)):
    return db.query(models.Vehicle).all()

# --- 🔥 SMART HEALTH CHECK (Dashboard Cards) ---
@router.get("/vehicles/health")
def get_fleet_health(db: Session = Depends(get_db)):
    cars = db.query(models.Vehicle).all()
    fleet_data = []
    
    # Hum sirf in 3 cheezon ko track kr rhy hain recurring maintenance k liye
    TRACKED_TYPES = ["Oil Change", "Tuning", "Tyre Change"]
    
    for car in cars:
        current = car.current_odometer or 0
        
        # --- Helper Function: Check Latest Status ---
        def calculate_health(work_type):
            # Sirf SAB SY AKHRI (Latest) log uthao is kaam ka
            last_log = db.query(models.MaintenanceLog).filter(
                models.MaintenanceLog.vehicle_id == car.id,
                models.MaintenanceLog.work_type == work_type
            ).order_by(models.MaintenanceLog.odometer.desc()).first() # Sort by Odometer (Latest)

            # Agar kabhi ye kaam hua hi nahi, ya target nahi dia, to 100% health show kro
            if not last_log or not last_log.target_km or last_log.target_km <= 0:
                return 100, 0 # 100% Health, 0 Due info
            
            # Calculation:
            # Gari kitna chal chuki ha us kaam k baad?
            driven_since_maint = current - last_log.odometer
            
            # Baqi kitna reh gaya?
            remaining = last_log.target_km - driven_since_maint
            
            # Percentage Health
            if last_log.target_km > 0:
                health_pct = (remaining / last_log.target_km) * 100
            else:
                health_pct = 100

            return int(max(0, health_pct)), remaining

        # Sab ka health check kro
        oil_health, oil_due = calculate_health("Oil Change")
        tuning_health, tuning_due = calculate_health("Tuning")
        tyre_health, tyre_due = calculate_health("Tyre Change")
        
        # Status Logic (Strict 10%)
        status = "Good"
        if oil_health <= 10 or tuning_health <= 10 or tyre_health <= 10:
            status = "Critical"
        elif oil_health <= 30 or tuning_health <= 30 or tyre_health <= 30:
            status = "Due Soon"

        fleet_data.append({
            "id": car.id, 
            "name": f"{car.make} {car.model} ({car.plate_no})",
            "driver": car.driver_name, 
            "odometer": current,
            "status": status,
            # Data for UI Bars
            "oil_health": oil_health,
            "tuning_health": tuning_health,
            "tyre_health": tyre_health,
            "oil_due_in": oil_due,
            "tyre_due_in": tyre_due
        })
    return fleet_data

@router.post("/vehicles/fuel")
def add_fuel(data: FuelEntry, db: Session = Depends(get_db)):
    car = db.query(models.Vehicle).filter(models.Vehicle.id == data.vehicle_id).first()
    if not car: raise HTTPException(status_code=404, detail="Vehicle not found")
    
    if data.odometer <= car.current_odometer:
        raise HTTPException(status_code=400, detail="New odometer must be greater than current reading")

    km_driven = data.odometer - car.current_odometer
    average = km_driven / data.liters
    
    log = models.FuelLog(
        vehicle_id=data.vehicle_id, odometer=data.odometer,
        liters=data.liters, price=data.price_per_liter,
        total_cost=data.liters * data.price_per_liter,
        calculated_average=round(average, 2)
    )
    car.current_odometer = data.odometer
    db.add(log); db.commit()
    return {"message": "Fuel Added", "average": average}

# --- 🔥 ADD MAINTENANCE (Updates Cycle) ---
@router.post("/vehicles/maintenance")
def add_maintenance(
    vehicle_id: int = Form(...),
    work_type: str = Form(...),
    cost: float = Form(...),
    current_reading: int = Form(...),
    target_km: int = Form(0), # User input
    workshop: str = Form(""),
    desc: str = Form(""),
    db: Session = Depends(get_db)
):
    car = db.query(models.Vehicle).filter(models.Vehicle.id == vehicle_id).first()
    if not car:
        raise HTTPException(status_code=404, detail="Vehicle not found")
    
    # 1. Gari ka meter update kro (Agar user ne zyada reading dali ha)
    if current_reading > car.current_odometer:
        car.current_odometer = current_reading

    # 2. Next Due (Sirf record k liye, calculation ab dynamic hogi)
    next_due = current_reading + target_km if target_km > 0 else 0

    # 3. Log Save kro
    # Hum purany logs ko 'Inactive' nahi kr rhy, balky Logic ab sirf "Latest" ko uthata ha
    log = models.MaintenanceLog(
        vehicle_id=vehicle_id, 
        work_type=work_type,
        cost=cost, 
        odometer=current_reading, # Ye Reading boht important ha calculation k liye
        target_km=target_km,
        next_due_km=next_due,
        workshop_name=workshop, 
        description=desc,
        date=date.today(),
        is_active=True 
    )
    
    # 4. Legacy pointers update (Optional backup)
    if work_type == "Oil Change": car.last_oil_change_km = current_reading
    elif work_type == "Tuning": car.last_tuning_km = current_reading
    elif work_type == "Tyre Change": car.last_tyre_change_km = current_reading
        
    db.add(log)
    db.commit()
    return {"message": "Maintenance Recorded. Alert Cycle Reset!"}

# --- 🔥 SMART ALERTS ENDPOINT (Header Bell) ---
@router.get("/vehicles/alerts/check")
def get_maintenance_alerts(db: Session = Depends(get_db)):
    vehicles = db.query(models.Vehicle).all()
    alerts = []
    
    # Sirf ye 3 types check hongi alerts k liye
    CHECK_TYPES = ["Oil Change", "Tuning", "Tyre Change"]

    for v in vehicles:
        for work_type in CHECK_TYPES:
            
            # 1. Get LATEST Log (Sab sy taza tareen kaam)
            last_log = db.query(models.MaintenanceLog).filter(
                models.MaintenanceLog.vehicle_id == v.id,
                models.MaintenanceLog.work_type == work_type
            ).order_by(models.MaintenanceLog.odometer.desc()).first()

            # Agar koi record hi nahi, ya target nahi dia, to ignore kro
            if not last_log or not last_log.target_km or last_log.target_km <= 0:
                continue
            
            # 2. Smart Calculation
            # Abhi meter kahan ha - Last kaam kis meter pr hua tha = Kitna chali?
            distance_covered = v.current_odometer - last_log.odometer
            
            # Target ma sy kitna bacha?
            remaining_km = last_log.target_km - distance_covered
            
            # Percentage nikalo
            pct_left = (remaining_km / last_log.target_km) * 100

            # 3. Alert Rule (Sirf agr 10% ya us sy kam reh jaye)
            if pct_left <= 10:
                status = "OVERDUE" if remaining_km < 0 else "DUE_SOON"
                
                alerts.append({
                    "id": f"{v.id}_{work_type}",
                    "plate_no": v.plate_no,
                    "work_type": work_type,
                    "remaining": remaining_km,
                    "status": status,
                    "percentage": int(pct_left)
                })

    return alerts

# --- REPORT GENERATION (Unchanged) ---
@router.get("/vehicles/report/download")
def generate_vehicle_report(
    vehicle_id: int, start_date: date, end_date: date, report_type: str = "all", 
    db: Session = Depends(get_db)
):
    car = db.query(models.Vehicle).filter(models.Vehicle.id == vehicle_id).first()
    
    fuel_logs = []
    if report_type in ["all", "fuel"]:
        fuel_logs = db.query(models.FuelLog).filter(
            models.FuelLog.vehicle_id == vehicle_id,
            models.FuelLog.date >= start_date, models.FuelLog.date <= end_date
        ).order_by(models.FuelLog.date.desc()).all()

    maint_logs = []
    if report_type in ["all", "maintenance"]:
        maint_logs = db.query(models.MaintenanceLog).filter(
            models.MaintenanceLog.vehicle_id == vehicle_id,
            models.MaintenanceLog.date >= start_date, models.MaintenanceLog.date <= end_date
        ).order_by(models.MaintenanceLog.date.desc()).all()

    filename = f"Report_{car.plate_no}_{start_date}_to_{end_date}.pdf"
    file_path = f"uploads/{filename}"
    
    c = canvas.Canvas(file_path, pagesize=landscape(A4))
    width, height = landscape(A4)
    
    c.setFillColor(HexColor('#1e3a8a'))
    c.rect(0, height - 80, width, 80, fill=1, stroke=0)
    c.setFillColor(HexColor('#ffffff'))
    c.setFont("Helvetica-Bold", 20)
    c.drawString(30, height - 50, f"Vehicle Report: {car.make} {car.model} ({car.plate_no})")
    c.setFont("Helvetica", 12)
    c.drawString(30, height - 65, f"Period: {start_date} to {end_date} | Type: {report_type.upper()}")

    y = height - 110
    
    if report_type in ["all", "fuel"] and fuel_logs:
        c.setFillColor(HexColor('#000000')); c.setFont("Helvetica-Bold", 14)
        c.drawString(30, y, "Fuel Logs"); y -= 25
        c.setFillColor(HexColor('#e5e7eb')); c.rect(30, y, width-60, 20, fill=1, stroke=0)
        c.setFillColor(HexColor('#000000')); c.setFont("Helvetica-Bold", 10)
        headers = ["Date", "Odometer", "Liters", "Rate", "Total Cost", "Average"]
        positions = [40, 150, 250, 350, 450, 600]
        for i, h in enumerate(headers): c.drawString(positions[i], y+6, h)
        y -= 20
        total = 0
        c.setFont("Helvetica", 10)
        for log in fuel_logs:
            if y < 50: c.showPage(); y = height - 50
            c.drawString(40, y+6, str(log.date))
            c.drawString(150, y+6, str(log.odometer))
            c.drawString(250, y+6, str(log.liters))
            c.drawString(350, y+6, str(log.price))
            c.drawString(450, y+6, f"{log.total_cost:,.0f}")
            c.drawString(600, y+6, f"{log.calculated_average}")
            c.line(30, y, width-30, y); total += log.total_cost; y -= 20
        c.setFont("Helvetica-Bold", 12); c.drawString(450, y-10, f"Total: Rs. {total:,.0f}"); y -= 40

    if report_type in ["all", "maintenance"] and maint_logs:
        if y < 100: c.showPage(); y = height - 50
        c.setFillColor(HexColor('#000000')); c.setFont("Helvetica-Bold", 14)
        c.drawString(30, y, "Maintenance Logs"); y -= 25
        c.setFillColor(HexColor('#e5e7eb')); c.rect(30, y, width-60, 20, fill=1, stroke=0)
        c.setFillColor(HexColor('#000000')); c.setFont("Helvetica-Bold", 10)
        headers = ["Date", "Type", "Workshop", "Description", "Cost"]
        positions = [40, 120, 220, 350, 700]
        for i, h in enumerate(headers): c.drawString(positions[i], y+6, h)
        y -= 20
        total = 0
        c.setFont("Helvetica", 9)
        for log in maint_logs:
            if y < 50: c.showPage(); y = height - 50
            c.drawString(40, y+6, str(log.date))
            c.drawString(120, y+6, log.work_type)
            c.drawString(220, y+6, log.workshop_name[:20])
            c.drawString(350, y+6, log.description[:60] if log.description else "-")
            c.drawString(700, y+6, f"{log.cost:,.0f}")
            c.line(30, y, width-30, y); total += log.cost; y -= 20
        c.setFont("Helvetica-Bold", 12); c.drawString(650, y-10, f"Total: Rs. {total:,.0f}")

    c.save()
    return {"url": f"http://localhost:8000/uploads/{filename}"}

# --- DYNAMIC ROUTES ---
@router.get("/vehicles/{vehicle_id}")
def get_vehicle_details(vehicle_id: int, db: Session = Depends(get_db)):
    car = db.query(models.Vehicle).filter(models.Vehicle.id == vehicle_id).first()
    if not car: raise HTTPException(status_code=404, detail="Vehicle not found")
    fuel_logs = db.query(models.FuelLog).filter(models.FuelLog.vehicle_id == vehicle_id).order_by(models.FuelLog.date.desc()).all()
    maint_logs = db.query(models.MaintenanceLog).filter(models.MaintenanceLog.vehicle_id == vehicle_id).order_by(models.MaintenanceLog.date.desc()).all()
    return {"info": car, "fuel_logs": fuel_logs, "maintenance_logs": maint_logs}