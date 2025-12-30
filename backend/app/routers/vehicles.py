from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from datetime import date, datetime
from pydantic import BaseModel
from typing import List, Optional

# PDF Generation
from reportlab.lib.pagesizes import A4, landscape
from reportlab.pdfgen import canvas
from reportlab.lib.colors import HexColor

from app.database import get_db
from app.models import vehicles as models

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

class MaintenanceEntry(BaseModel):
    vehicle_id: int
    work_type: str 
    cost: float
    workshop: str
    desc: str

# ==========================================
# 1. STATIC ROUTES
# ==========================================

@router.post("/vehicles/add")
def add_vehicle(data: VehicleCreate, db: Session = Depends(get_db)):
    new_car = models.Vehicle(
        make=data.make, model=data.model, plate_no=data.plate_no,
        driver_name=data.driver, current_odometer=data.current_odometer,
        expected_average=data.expected_avg,
        last_oil_change_km=data.current_odometer,
        last_tuning_km=data.current_odometer,
        last_tyre_change_km=data.current_odometer
    )
    db.add(new_car); db.commit()
    return {"message": "Vehicle Registered Successfully"}

@router.get("/vehicles/list")
def get_vehicles(db: Session = Depends(get_db)):
    return db.query(models.Vehicle).all()

@router.get("/vehicles/health")
def get_fleet_health(db: Session = Depends(get_db)):
    cars = db.query(models.Vehicle).all()
    fleet_data = []
    
    for car in cars:
        current = car.current_odometer or 0
        last_oil = car.last_oil_change_km or 0
        last_tuning = car.last_tuning_km or 0
        last_tyre = car.last_tyre_change_km or 0
        
        # 1. Oil Life (4,000 km)
        oil_run = current - last_oil
        oil_health = max(0, 100 - (oil_run / 4000 * 100))
        
        # 2. Tuning Life (10,000 km)
        tuning_run = current - last_tuning
        tuning_health = max(0, 100 - (tuning_run / 10000 * 100))

        # 3. Tyre Life (40,000 km)
        tyre_run = current - last_tyre
        tyre_health = max(0, 100 - (tyre_run / 40000 * 100))
        
        status = "Good"
        if oil_health < 10 or tuning_health < 10 or tyre_health < 10:
            status = "Critical"
        elif oil_health < 30 or tuning_health < 30 or tyre_health < 30:
            status = "Due Soon"

        fleet_data.append({
            "id": car.id, 
            "name": f"{car.make} {car.model} ({car.plate_no})",
            "driver": car.driver_name, 
            "odometer": current,
            "status": status,
            "oil_due_in": 4000 - oil_run,
            "oil_health": int(oil_health),
            "tuning_health": int(tuning_health),
            "tyre_health": int(tyre_health),
            "tyre_due_in": 40000 - tyre_run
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

@router.post("/vehicles/maintenance")
def add_maintenance(data: MaintenanceEntry, db: Session = Depends(get_db)):
    car = db.query(models.Vehicle).filter(models.Vehicle.id == data.vehicle_id).first()
    
    log = models.MaintenanceLog(
        vehicle_id=data.vehicle_id, work_type=data.work_type,
        cost=data.cost, odometer=car.current_odometer,
        workshop_name=data.workshop, description=data.desc
    )
    
    if data.work_type == "Oil Change": car.last_oil_change_km = car.current_odometer
    elif data.work_type == "Tuning": car.last_tuning_km = car.current_odometer
    elif data.work_type == "Tyre Change": car.last_tyre_change_km = car.current_odometer
        
    db.add(log); db.commit()
    return {"message": "Maintenance Recorded"}

# --- ADVANCED REPORT GENERATION (DATE & TYPE FILTER) ---
@router.get("/vehicles/report/download")
def generate_vehicle_report(
    vehicle_id: int, 
    start_date: date, 
    end_date: date, 
    report_type: str = "all", # 'all', 'fuel', 'maintenance'
    db: Session = Depends(get_db)
):
    car = db.query(models.Vehicle).filter(models.Vehicle.id == vehicle_id).first()
    
    # 1. Filter Logs by Date
    fuel_logs = []
    if report_type in ["all", "fuel"]:
        fuel_logs = db.query(models.FuelLog).filter(
            models.FuelLog.vehicle_id == vehicle_id,
            models.FuelLog.date >= start_date,
            models.FuelLog.date <= end_date
        ).order_by(models.FuelLog.date.desc()).all()

    maint_logs = []
    if report_type in ["all", "maintenance"]:
        maint_logs = db.query(models.MaintenanceLog).filter(
            models.MaintenanceLog.vehicle_id == vehicle_id,
            models.MaintenanceLog.date >= start_date,
            models.MaintenanceLog.date <= end_date
        ).order_by(models.MaintenanceLog.date.desc()).all()

    filename = f"Report_{car.plate_no}_{start_date}_to_{end_date}.pdf"
    file_path = f"uploads/{filename}"
    
    # Use Landscape for better detailed view
    c = canvas.Canvas(file_path, pagesize=landscape(A4))
    width, height = landscape(A4)
    
    # --- HEADER ---
    c.setFillColor(HexColor('#1e3a8a'))
    c.rect(0, height - 80, width, 80, fill=1, stroke=0)
    c.setFillColor(HexColor('#ffffff'))
    c.setFont("Helvetica-Bold", 20)
    c.drawString(30, height - 50, f"Vehicle Report: {car.make} {car.model} ({car.plate_no})")
    c.setFont("Helvetica", 12)
    c.drawString(30, height - 65, f"Period: {start_date} to {end_date} | Type: {report_type.upper()}")

    y = height - 110
    
    # --- FUEL SECTION ---
    if report_type in ["all", "fuel"] and fuel_logs:
        c.setFillColor(HexColor('#000000'))
        c.setFont("Helvetica-Bold", 14)
        c.drawString(30, y, "Fuel Logs")
        y -= 25
        
        # Headers
        c.setFillColor(HexColor('#e5e7eb'))
        c.rect(30, y, width-60, 20, fill=1, stroke=0)
        c.setFillColor(HexColor('#000000'))
        c.setFont("Helvetica-Bold", 10)
        c.drawString(40, y+6, "Date")
        c.drawString(150, y+6, "Odometer")
        c.drawString(250, y+6, "Liters")
        c.drawString(350, y+6, "Rate")
        c.drawString(450, y+6, "Total Cost")
        c.drawString(600, y+6, "Average")
        y -= 20
        
        total_fuel_cost = 0
        c.setFont("Helvetica", 10)
        
        for log in fuel_logs:
            if y < 50: c.showPage(); y = height - 50
            
            c.drawString(40, y+6, str(log.date))
            c.drawString(150, y+6, str(log.odometer))
            c.drawString(250, y+6, f"{log.liters}")
            c.drawString(350, y+6, f"{log.price}")
            c.drawString(450, y+6, f"Rs. {log.total_cost:,.0f}")
            c.drawString(600, y+6, f"{log.calculated_average} km/l")
            
            c.setStrokeColor(HexColor('#e5e7eb'))
            c.line(30, y, width-30, y)
            total_fuel_cost += log.total_cost
            y -= 20
            
        c.setFont("Helvetica-Bold", 12)
        c.drawString(450, y-10, f"Total Fuel: Rs. {total_fuel_cost:,.0f}")
        y -= 40

    # --- MAINTENANCE SECTION ---
    if report_type in ["all", "maintenance"] and maint_logs:
        if y < 100: c.showPage(); y = height - 50
        
        c.setFillColor(HexColor('#000000'))
        c.setFont("Helvetica-Bold", 14)
        c.drawString(30, y, "Maintenance Logs & Details")
        y -= 25
        
        # Headers
        c.setFillColor(HexColor('#e5e7eb'))
        c.rect(30, y, width-60, 20, fill=1, stroke=0)
        c.setFillColor(HexColor('#000000'))
        c.setFont("Helvetica-Bold", 10)
        c.drawString(40, y+6, "Date")
        c.drawString(120, y+6, "Work Type")
        c.drawString(220, y+6, "Workshop")
        c.drawString(350, y+6, "Description")
        c.drawString(700, y+6, "Cost")
        y -= 20
        
        total_maint_cost = 0
        c.setFont("Helvetica", 9)
        
        for log in maint_logs:
            if y < 50: c.showPage(); y = height - 50
            
            c.drawString(40, y+6, str(log.date))
            c.drawString(120, y+6, log.work_type)
            c.drawString(220, y+6, log.workshop_name[:20]) # Truncate
            c.drawString(350, y+6, log.description[:60] if log.description else "-") # Show more details
            c.drawString(700, y+6, f"Rs. {log.cost:,.0f}")
            
            c.setStrokeColor(HexColor('#e5e7eb'))
            c.line(30, y, width-30, y)
            total_maint_cost += log.cost
            y -= 20
            
        c.setFont("Helvetica-Bold", 12)
        c.drawString(650, y-10, f"Total Maint: Rs. {total_maint_cost:,.0f}")

    c.save()
    return {"url": f"http://localhost:8000/uploads/{filename}"}

# ==========================================
# 2. DYNAMIC ROUTES
# ==========================================
@router.get("/vehicles/{vehicle_id}")
def get_vehicle_details(vehicle_id: int, db: Session = Depends(get_db)):
    car = db.query(models.Vehicle).filter(models.Vehicle.id == vehicle_id).first()
    if not car: raise HTTPException(status_code=404, detail="Vehicle not found")
    
    fuel_logs = db.query(models.FuelLog).filter(models.FuelLog.vehicle_id == vehicle_id).order_by(models.FuelLog.date.desc()).all()
    maint_logs = db.query(models.MaintenanceLog).filter(models.MaintenanceLog.vehicle_id == vehicle_id).order_by(models.MaintenanceLog.date.desc()).all()
    
    return {
        "info": car,
        "fuel_logs": fuel_logs,
        "maintenance_logs": maint_logs
    }