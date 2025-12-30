from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session
from datetime import date
from pydantic import BaseModel
from typing import List

# PDF Imports
from reportlab.lib.pagesizes import A4
from reportlab.pdfgen import canvas
from reportlab.lib.colors import HexColor

from app.database import get_db
from app.models import clinical as models

router = APIRouter(tags=["Clinical Inventory"])

# --- SCHEMAS ---
class ItemCreate(BaseModel):
    item_name: str
    category: str # New Field
    quantity: float
    unit: str
    price: float
    added_by: str

# --- ROUTES ---

@router.post("/clinical/add")
def add_clinical_item(data: ItemCreate, db: Session = Depends(get_db)):
    total = data.quantity * data.price
    new_item = models.ClinicalItem(
        item_name=data.item_name,
        category=data.category,
        quantity=data.quantity,
        unit=data.unit,
        price=data.price,
        total_price=total,
        added_by=data.added_by
    )
    db.add(new_item)
    db.commit()
    return {"message": "Store Item Added Successfully"}

@router.get("/clinical/list")
def get_clinical_items(db: Session = Depends(get_db)):
    return db.query(models.ClinicalItem).order_by(models.ClinicalItem.purchase_date.desc()).all()

@router.get("/clinical/stats")
def get_clinical_stats(db: Session = Depends(get_db)):
    items = db.query(models.ClinicalItem).all()
    total_value = sum(i.total_price for i in items)
    total_count = len(items)
    
    # Today's Expense
    today = date.today()
    today_items = db.query(models.ClinicalItem).filter(models.ClinicalItem.purchase_date == today).all()
    today_expense = sum(i.total_price for i in today_items)
    
    return {
        "total_value": total_value,
        "total_items": total_count,
        "today_expense": today_expense
    }

# --- PRO PDF REPORT DESIGN ---
@router.get("/clinical/report")
def generate_clinical_report(start_date: date, end_date: date, db: Session = Depends(get_db)):
    items = db.query(models.ClinicalItem).filter(
        models.ClinicalItem.purchase_date >= start_date,
        models.ClinicalItem.purchase_date <= end_date
    ).order_by(models.ClinicalItem.purchase_date.desc()).all()
    
    filename = f"Store_Report_{start_date}_to_{end_date}.pdf"
    file_path = f"uploads/{filename}"
    
    c = canvas.Canvas(file_path, pagesize=A4)
    width, height = A4
    
    # 1. Stylish Header (Indigo Theme)
    c.setFillColor(HexColor('#312e81')) # Indigo-900
    c.rect(0, height - 100, width, 100, fill=1, stroke=0)
    
    c.setFillColor(HexColor('#ffffff'))
    c.setFont("Helvetica-Bold", 24)
    c.drawString(30, height - 50, "General Store & Maintenance Log")
    
    c.setFont("Helvetica", 12)
    c.drawString(30, height - 75, f"Audit Period: {start_date.strftime('%d %b %Y')} to {end_date.strftime('%d %b %Y')}")

    # 2. Summary Box on Top
    total_period_expense = sum(i.total_price for i in items)
    c.setFillColor(HexColor('#4338ca')) # Indigo-700
    c.roundRect(width - 220, height - 85, 190, 70, 10, fill=1, stroke=0)
    
    c.setFillColor(HexColor('#ffffff'))
    c.setFont("Helvetica", 10)
    c.drawString(width - 200, height - 40, "Total Expense for Period")
    c.setFont("Helvetica-Bold", 18)
    c.drawString(width - 200, height - 65, f"Rs. {total_period_expense:,.0f}")

    # 3. Table Headers
    y = height - 140
    c.setFillColor(HexColor('#e0e7ff')) # Light Indigo
    c.rect(30, y, width - 60, 25, fill=1, stroke=0)
    
    c.setFillColor(HexColor('#312e81')) # Dark Text
    c.setFont("Helvetica-Bold", 10)
    headers = ["Date", "Item Name", "Category", "Qty", "Unit Price", "Total"]
    x_positions = [40, 110, 250, 350, 400, 480]
    
    for i, h in enumerate(headers):
        c.drawString(x_positions[i], y + 8, h)

    # 4. Table Rows
    y -= 25
    c.setFont("Helvetica", 9)
    
    for i, item in enumerate(items):
        if y < 50:
            c.showPage()
            y = height - 50
        
        # Zebra Striping (Alternate Row Colors)
        if i % 2 == 0:
            c.setFillColor(HexColor('#f9fafb')) # Very Light Grey
            c.rect(30, y, width - 60, 20, fill=1, stroke=0)
            
        c.setFillColor(HexColor('#1f2937')) # Dark Grey Text
        date_str = item.purchase_date.strftime("%d/%m/%Y")
        
        c.drawString(40, y + 6, date_str)
        c.drawString(110, y + 6, item.item_name[:25]) # Truncate long names
        c.drawString(250, y + 6, item.category or "-")
        c.drawString(350, y + 6, f"{item.quantity} {item.unit}")
        c.drawString(400, y + 6, f"{item.price:,.0f}")
        
        # Total Price in Bold
        c.setFont("Helvetica-Bold", 9)
        c.drawString(480, y + 6, f"{item.total_price:,.0f}")
        c.setFont("Helvetica", 9)
        
        c.setStrokeColor(HexColor('#e5e7eb'))
        c.line(30, y, width - 30, y)
        y -= 20

    # Footer
    c.setFillColor(HexColor('#9ca3af'))
    c.setFont("Helvetica", 8)
    c.drawString(width/2 - 50, 30, "Generated by AMS System")

    c.save()
    return {"url": f"http://localhost:8000/uploads/{filename}"}