from fastapi import APIRouter, Depends, HTTPException, File, UploadFile, Form
from sqlalchemy.orm import Session
from datetime import date, datetime, time
from pydantic import BaseModel
from typing import Dict, Optional, List
import os
import shutil

# PDF Imports
from reportlab.lib.pagesizes import A4, landscape
from reportlab.pdfgen import canvas
from reportlab.lib.colors import HexColor

from app.database import get_db
from app.models import canteen as models

router = APIRouter(tags=["Canteen Management"])

# --- MAPPING ---
CHECKLIST_MAP = {
    '1': 'Hair net worn', '2': 'Beard mask used', '3': 'Uniform clean', '4': 'Nails short/clean',
    '5': 'Hands wound-free', '6': 'Hand washing followed', '7': 'Utensils/Knives clean', '8': 'Dishes clean/dry',
    '9': 'Dishes stored safely', '10': 'Workplaces clean', '11': 'Thermometers working', '12': 'Drawers/Racks clean',
    '13': 'Floor/Drainage schedule followed', '14': 'Deep cleaning done', '15': 'Mops/Brushes condition good',
    '16': 'Canteen area clean', '17': 'Walls/Switchboards clean', '18': 'Dustbins cleaned', '19': 'Garbage disposed outside',
    '20': 'Pest control active', '21': 'Holes/Cracks sealed', '22': 'Records maintained', '23': 'Expiry dates checked',
    '24': 'Food protected from contamination', '25': 'Temp/Cleaning monitoring recorded', '26': 'Food stored above floor',
    '27': 'Food/Chemicals separated', '28': 'FIFO / 5S followed', '29': 'Raw/Cooked food separated',
    '30': 'Fridge/Bain-marie clean', '31': 'Food heated to 75C', '32': 'Hot food > 63C', '33': 'Cold food < 4C',
    '34': 'Medical certificates updated'
}

# --- SCHEMAS ---
class InspectionCreate(BaseModel):
    inspector_name: str
    checks: Dict[str, bool]
    remarks: str
    status: str

class ItemCreate(BaseModel):
    item_name: str
    quantity: float
    unit: str
    price_per_unit: float
    added_by: str

class TempLogCreate(BaseModel):
    deep_freezer: str
    fridge_upper: str
    fridge_lower: str
    cooking: str
    serving: str
    washing: str
    milk_lr: str               # 🔥 Manual Input
    milk_quality_percentage: str # 🔥 Manual Input
    remarks: str
    inspector: str

class InstructionCreate(BaseModel):
    text: str

# --- ROUTES ---

# 1. INSPECTION
@router.post("/canteen/inspect")
def save_inspection(data: InspectionCreate, db: Session = Depends(get_db)):
    new_insp = models.CanteenInspection(
        inspector_name=data.inspector_name, checks_data=data.checks,
        remarks=data.remarks, overall_status=data.status
    )
    db.add(new_insp); db.commit()
    return {"message": "Inspection Report Saved!"}

# 2. STOCK
@router.post("/canteen/stock")
def add_stock(data: ItemCreate, db: Session = Depends(get_db)):
    total = data.quantity * data.price_per_unit
    new_item = models.CanteenItem(
        item_name=data.item_name, quantity=data.quantity, unit=data.unit,
        price_per_unit=data.price_per_unit, total_price=total, added_by=data.added_by
    )
    db.add(new_item); db.commit()
    return {"message": "Stock Added Successfully"}

@router.delete("/canteen/stock/{item_id}")
def delete_stock(item_id: int, db: Session = Depends(get_db)):
    item = db.query(models.CanteenItem).filter(models.CanteenItem.id == item_id).first()
    if not item: raise HTTPException(status_code=404, detail="Item not found")
    db.delete(item); db.commit()
    return {"message": "Item Deleted"}

@router.get("/canteen/stock")
def get_stock(db: Session = Depends(get_db)):
    return db.query(models.CanteenItem).order_by(models.CanteenItem.purchase_date.desc()).all()

# 3. TEMPERATURE
@router.post("/canteen/temperature")
def save_temperature(data: TempLogCreate, db: Session = Depends(get_db)):
    # 🔥 Saving Manual Inputs directly (No Calculation)
    new_log = models.TemperatureLog(
        deep_freezer_temp=data.deep_freezer, fridge_upper_temp=data.fridge_upper,
        fridge_lower_temp=data.fridge_lower, cooking_temp=data.cooking,
        serving_temp=data.serving, washing_temp=data.washing,
        milk_lr=data.milk_lr, milk_quality_percentage=data.milk_quality_percentage,
        remarks=data.remarks, checked_by=data.inspector,
        date=date.today(), time=datetime.now().time()
    )
    db.add(new_log); db.commit()
    return {"message": "Temperature Log Saved!"}

@router.get("/canteen/temperature/list")
def get_temperature_logs(db: Session = Depends(get_db)):
    return db.query(models.TemperatureLog).order_by(models.TemperatureLog.date.desc(), models.TemperatureLog.time.desc()).limit(20).all()

# 4. INSTRUCTIONS
@router.post("/canteen/instructions")
def add_instruction(data: InstructionCreate, db: Session = Depends(get_db)):
    new_ins = models.CanteenInstruction(instruction_text=data.text)
    db.add(new_ins); db.commit()
    return {"message": "Instruction Added"}

@router.get("/canteen/instructions")
def get_instructions(db: Session = Depends(get_db)):
    return db.query(models.CanteenInstruction).order_by(models.CanteenInstruction.id.desc()).all()

@router.delete("/canteen/instructions/{id}")
def delete_instruction(id: int, db: Session = Depends(get_db)):
    ins = db.query(models.CanteenInstruction).filter(models.CanteenInstruction.id == id).first()
    if ins: db.delete(ins); db.commit()
    return {"message": "Deleted"}

# 5. CERTIFICATES
@router.post("/canteen/certificates")
def upload_certificate(title: str = Form(...), file: UploadFile = File(...), db: Session = Depends(get_db)):
    file_location = f"uploads/{file.filename}"
    with open(file_location, "wb+") as file_object:
        shutil.copyfileobj(file.file, file_object)
    
    new_cert = models.CanteenCertificate(title=title, file_path=file_location)
    db.add(new_cert); db.commit()
    return {"message": "Certificate Uploaded"}

@router.get("/canteen/certificates")
def get_certificates(db: Session = Depends(get_db)):
    return db.query(models.CanteenCertificate).order_by(models.CanteenCertificate.upload_date.desc()).all()

@router.delete("/canteen/certificates/{id}")
def delete_certificate(id: int, db: Session = Depends(get_db)):
    cert = db.query(models.CanteenCertificate).filter(models.CanteenCertificate.id == id).first()
    if cert:
        db.delete(cert); db.commit()
    return {"message": "Certificate Deleted"}

# 6. STATS & REPORTS
@router.get("/canteen/stats")
def get_canteen_stats(db: Session = Depends(get_db)):
    today = date.today()
    today_items = db.query(models.CanteenItem).filter(models.CanteenItem.purchase_date == today).all()
    daily_expense = sum(i.total_price for i in today_items)
    last_insp = db.query(models.CanteenInspection).order_by(models.CanteenInspection.id.desc()).first()
    return {"daily_expense": daily_expense, "last_inspection": last_insp.overall_status if last_insp else "Pending"}

# --- PDF HELPERS ---
def draw_pdf_header(c, width, height, title, subtitle_date=""):
    c.setFillColor(HexColor('#1e3a8a'))
    c.rect(0, height - 90, width, 90, fill=1, stroke=0)
    
    # Updated Company Name
    c.setFillColor(HexColor('#ffffff'))
    c.setFont("Helvetica-Bold", 22)
    c.drawString(30, height - 40, "AMS Abdul Majeed & Sons")
    
    # Subtitle
    c.setFont("Helvetica", 10)
    c.drawString(30, height - 58, "Services Provider (PVT.) LIMITED.")
    
    # Report Title
    c.setFont("Helvetica-Bold", 16)
    c.drawRightString(width - 30, height - 40, title.upper())
    c.setFont("Helvetica", 10)
    c.drawRightString(width - 30, height - 60, subtitle_date)

# --- REPORT 1: STOCK ---
@router.get("/canteen/report/stock")
def generate_stock_report(start_date: date, end_date: date, db: Session = Depends(get_db)):
    items = db.query(models.CanteenItem).filter(models.CanteenItem.purchase_date >= start_date, models.CanteenItem.purchase_date <= end_date).all()
    filename = f"Stock_Report_{start_date}.pdf"; file_path = f"uploads/{filename}"
    
    c = canvas.Canvas(file_path, pagesize=A4); width, height = A4
    draw_pdf_header(c, width, height, "Inventory Report", f"{start_date} to {end_date}")
    
    y = height-120; c.setFillColor(HexColor('#e5e7eb')); c.rect(30, y, width-60, 20, fill=1, stroke=0)
    c.setFillColor(HexColor('#000000')); c.setFont("Helvetica-Bold", 10)
    c.drawString(40, y+6, "Date"); c.drawString(120, y+6, "Item"); c.drawString(280, y+6, "Qty"); c.drawString(350, y+6, "Price"); c.drawString(450, y+6, "Total")
    y-=20; c.setFont("Helvetica", 9); total=0
    
    for i in items:
        if y<50: c.showPage(); draw_pdf_header(c, width, height, "Inventory Report (Contd.)"); y=height-120
        c.drawString(40, y+6, i.purchase_date.strftime("%d/%m/%Y"))
        c.drawString(120, y+6, i.item_name)
        c.drawString(280, y+6, f"{i.quantity} {i.unit}")
        c.drawString(350, y+6, str(i.price_per_unit))
        c.drawString(450, y+6, f"{i.total_price:,.2f}")
        c.setStrokeColor(HexColor('#e5e7eb')); c.line(30, y, width-30, y); total+=i.total_price; y-=20
    
    c.setFont("Helvetica-Bold", 12); c.drawString(350, y-20, "Total Expense:"); c.drawString(450, y-20, f"{total:,.2f}"); c.save()
    return {"url": f"http://localhost:8000/uploads/{filename}"}

# --- REPORT 2: INSPECTION ---
@router.get("/canteen/report/inspection")
def generate_inspection_report(start_date: date, end_date: date, db: Session = Depends(get_db)):
    start_dt = datetime.combine(start_date, time.min); end_dt = datetime.combine(end_date, time.max)
    inspections = db.query(models.CanteenInspection).filter(models.CanteenInspection.date_time >= start_dt, models.CanteenInspection.date_time <= end_dt).all()
    filename = f"Inspection_Report_{start_date}.pdf"; file_path = f"uploads/{filename}"
    
    c = canvas.Canvas(file_path, pagesize=A4); width, height = A4
    draw_pdf_header(c, width, height, "Hygiene Inspection Log", f"{start_date} to {end_date}")
    
    y=height-120
    for insp in inspections:
        if y<100: c.showPage(); draw_pdf_header(c, width, height, "Hygiene Log (Contd.)"); y=height-120
        
        c.setFillColor(HexColor('#f3f4f6')); c.roundRect(30, y-60, width-60, 60, 5, fill=1, stroke=0)
        c.setFillColor(HexColor('#000000')); c.setFont("Helvetica-Bold", 10)
        c.drawString(40, y-20, f"Date: {insp.date_time.strftime('%d/%m/%Y %H:%M')}"); c.drawString(200, y-20, f"Inspector: {insp.inspector_name}")
        
        status_color = HexColor('#16a34a') if insp.overall_status == "Pass" else HexColor('#dc2626')
        c.setFillColor(status_color); c.drawString(400, y-20, f"STATUS: {insp.overall_status}")
        
        failed = [CHECKLIST_MAP.get(k, k) for k, v in insp.checks_data.items() if v is False]
        c.setFillColor(HexColor('#dc2626') if failed else HexColor('#16a34a')); c.setFont("Helvetica", 8)
        msg = "ISSUES FOUND: " + ", ".join(failed)[:90] if failed else "All checks passed successfully."
        c.drawString(40, y-50, msg); y-=80
    
    c.save(); return {"url": f"http://localhost:8000/uploads/{filename}"}

# --- REPORT 3: TEMPERATURE ---
@router.get("/canteen/report/temperature")
def generate_temp_report(start_date: date, end_date: date, db: Session = Depends(get_db)):
    logs = db.query(models.TemperatureLog).filter(models.TemperatureLog.date >= start_date, models.TemperatureLog.date <= end_date).all()
    filename = f"Temp_Log_{start_date}.pdf"; file_path = f"uploads/{filename}"
    
    c = canvas.Canvas(file_path, pagesize=landscape(A4)); width, height = landscape(A4)
    draw_pdf_header(c, width, height, "Temperature & Milk Log", f"{start_date} to {end_date}")
    
    y = height-110
    # Added Milk Columns
    headers = ["Date", "Time", "Freezer", "Fridge U", "Fridge L", "Cooking", "Serving", "Washing", "Milk LR", "Milk %"]
    x_positions = [30, 90, 140, 200, 270, 340, 410, 480, 550, 620]
    
    c.setFillColor(HexColor('#e5e7eb')); c.rect(20, y, width-40, 20, fill=1, stroke=0)
    c.setFillColor(HexColor('#000000')); c.setFont("Helvetica-Bold", 9)
    for i, h in enumerate(headers): c.drawString(x_positions[i], y+6, h)
    
    y-=20; c.setFont("Helvetica", 8)
    for log in logs:
        if y<50: c.showPage(); draw_pdf_header(c, width, height, "Temp Log (Contd.)"); y=height-110
        
        row_data = [
            log.date.strftime("%d/%m/%Y"), log.time.strftime("%H:%M"),
            log.deep_freezer_temp or "-", log.fridge_upper_temp or "-", log.fridge_lower_temp or "-",
            log.cooking_temp or "-", log.serving_temp or "-", log.washing_temp or "-",
            log.milk_lr or "-", log.milk_quality_percentage or "-" # 🔥 Manual Data Display
        ]
        
        for i, val in enumerate(row_data): c.drawString(x_positions[i], y+6, str(val)[:15])
        c.setStrokeColor(HexColor('#e5e7eb')); c.line(20, y, width-20, y); y-=20
    
    c.save(); return {"url": f"http://localhost:8000/uploads/{filename}"}