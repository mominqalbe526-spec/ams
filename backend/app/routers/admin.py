from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session
from sqlalchemy import func
from datetime import date
from typing import List, Optional
from app.database import get_db

# --- IMPORTS ---
from app.models import employees as emp_models
from app.models import canteen as canteen_models
from app.models import clinical as clinical_models
from app.models import vehicles as vehicle_models

# PDF Generation
from reportlab.lib.pagesizes import A4
from reportlab.pdfgen import canvas
from reportlab.lib.colors import HexColor

router = APIRouter(tags=["Admin Dashboard"])

@router.get("/admin/financial-stats")
def get_financial_stats(db: Session = Depends(get_db)):
    
    # --- 1. CALCULATE TOTAL EXPENSES (ALL TIME) ---
    total_payroll = db.query(func.sum(emp_models.SalarySlip.net_payable)).scalar() or 0
    total_canteen = db.query(func.sum(canteen_models.CanteenItem.total_price)).scalar() or 0
    total_store = db.query(func.sum(clinical_models.ClinicalItem.total_price)).scalar() or 0
    
    total_fuel = db.query(func.sum(vehicle_models.FuelLog.total_cost)).scalar() or 0
    total_maint = db.query(func.sum(vehicle_models.MaintenanceLog.cost)).scalar() or 0
    total_transport = total_fuel + total_maint
    
    total_expense = total_payroll + total_canteen + total_store + total_transport
    
    active_emp = db.query(emp_models.Employee).filter(emp_models.Employee.is_active == True).count()

    # --- 2. RECENT ACTIVITY ---
    recent_activities = []

    # Payroll
    slips = db.query(emp_models.SalarySlip).order_by(emp_models.SalarySlip.generated_on.desc()).limit(5).all()
    for s in slips:
        recent_activities.append({
            "type": "Payroll", 
            "desc": f"Salary Paid ({s.month})", 
            "amount": s.net_payable, 
            "date": s.generated_on
        })

    # Canteen
    canteen = db.query(canteen_models.CanteenItem).order_by(canteen_models.CanteenItem.purchase_date.desc()).limit(5).all()
    for c in canteen:
        recent_activities.append({
            "type": "Canteen", 
            "desc": f"Stock: {c.item_name}", 
            "amount": c.total_price, 
            "date": c.purchase_date
        })

    # Clinical
    clinical = db.query(clinical_models.ClinicalItem).order_by(clinical_models.ClinicalItem.purchase_date.desc()).limit(5).all()
    for c in clinical:
        recent_activities.append({
            "type": "Clinical", 
            "desc": f"Med: {c.item_name}", 
            "amount": c.total_price, 
            "date": c.purchase_date
        })

    # Fuel Logs (FIXED ATTRIBUTE ERROR)
    fuels = db.query(vehicle_models.FuelLog).order_by(vehicle_models.FuelLog.date.desc()).limit(5).all()
    for f in fuels:
        # Check attribute existence safely
        if f.vehicle:
            # Try different possible column names
            v_name = getattr(f.vehicle, 'vehicle_name', getattr(f.vehicle, 'name', getattr(f.vehicle, 'model', 'Vehicle')))
        else:
            v_name = "Unknown Vehicle"
            
        recent_activities.append({
            "type": "Transport", 
            "desc": f"Fuel: {v_name}", 
            "amount": f.total_cost, 
            "date": f.date
        })

    # Maintenance Logs (FIXED ATTRIBUTE ERROR)
    maints = db.query(vehicle_models.MaintenanceLog).order_by(vehicle_models.MaintenanceLog.date.desc()).limit(5).all()
    for m in maints:
        if m.vehicle:
            v_name = getattr(m.vehicle, 'vehicle_name', getattr(m.vehicle, 'name', getattr(m.vehicle, 'model', 'Vehicle')))
        else:
            v_name = "Unknown Vehicle"

        recent_activities.append({
            "type": "Transport", 
            "desc": f"Repair: {v_name}", 
            "amount": m.cost, 
            "date": m.date
        })

    # Sort
    recent_activities.sort(key=lambda x: x['date'] if x['date'] else date.min, reverse=True)

    return {
        "active_employees": active_emp,
        "total_expense": total_expense,
        "breakdown": {
            "Payroll": total_payroll,
            "Canteen": total_canteen,
            "Store": total_store,
            "Transport": total_transport
        },
        "recent_activity": recent_activities[:15]
    }

# --- PDF REPORT (Same as before) ---
@router.get("/admin/custom-report")
def generate_custom_report(
    start_date: date, end_date: date, 
    inc_payroll: bool = True, inc_canteen: bool = True, 
    inc_clinical: bool = True, inc_transport: bool = True,
    db: Session = Depends(get_db)
):
    filename = f"Audit_Report_{start_date}_to_{end_date}.pdf"
    file_path = f"uploads/{filename}"
    c = canvas.Canvas(file_path, pagesize=A4)
    width, height = A4

    c.setFillColor(HexColor('#1e3a8a'))
    c.rect(0, height - 120, width, 120, fill=1, stroke=0)
    c.setFillColor(HexColor('#ffffff'))
    c.setFont("Helvetica-Bold", 24)
    c.drawString(40, height - 50, "AMS FINANCIAL AUDIT")
    c.setFont("Helvetica", 12)
    c.drawString(40, height - 80, f"Generated: {date.today()}")
    c.drawString(40, height - 95, f"Period: {start_date} to {end_date}")

    y = height - 160
    grand_total = 0

    # Header Row
    c.setFillColor(HexColor('#f3f4f6'))
    c.rect(40, y, width - 80, 30, fill=1, stroke=0)
    c.setFillColor(HexColor('#000000'))
    c.setFont("Helvetica-Bold", 12)
    c.drawString(50, y + 10, "Expense Category")
    c.drawString(400, y + 10, "Amount (PKR)")
    y -= 40

    def draw_row(name, amount):
        nonlocal y, grand_total
        c.setFillColor(HexColor('#000000'))
        c.setFont("Helvetica", 11)
        c.drawString(50, y, name)
        c.setFont("Helvetica-Bold", 11)
        c.drawString(400, y, f"{amount:,.2f}")
        c.setStrokeColor(HexColor('#e5e7eb'))
        c.line(40, y - 10, width - 40, y - 10)
        y -= 30
        grand_total += amount

    if inc_payroll:
        total = db.query(func.sum(emp_models.SalarySlip.net_payable)).filter(emp_models.SalarySlip.generated_on >= start_date, emp_models.SalarySlip.generated_on <= end_date).scalar() or 0
        if total > 0: draw_row("Staff Salaries", total)

    if inc_canteen:
        total = db.query(func.sum(canteen_models.CanteenItem.total_price)).filter(canteen_models.CanteenItem.purchase_date >= start_date, canteen_models.CanteenItem.purchase_date <= end_date).scalar() or 0
        if total > 0: draw_row("Canteen Expenses", total)

    if inc_clinical:
        total = db.query(func.sum(clinical_models.ClinicalItem.total_price)).filter(clinical_models.ClinicalItem.purchase_date >= start_date, clinical_models.ClinicalItem.purchase_date <= end_date).scalar() or 0
        if total > 0: draw_row("Clinical Expenses", total)

    if inc_transport:
        fuel = db.query(func.sum(vehicle_models.FuelLog.total_cost)).filter(vehicle_models.FuelLog.date >= start_date, vehicle_models.FuelLog.date <= end_date).scalar() or 0
        maint = db.query(func.sum(vehicle_models.MaintenanceLog.cost)).filter(vehicle_models.MaintenanceLog.date >= start_date, vehicle_models.MaintenanceLog.date <= end_date).scalar() or 0
        if fuel > 0: draw_row("Vehicle Fuel", fuel)
        if maint > 0: draw_row("Vehicle Repairs", maint)

    y -= 20
    c.setFillColor(HexColor('#111827'))
    c.rect(40, y - 40, width - 80, 50, fill=1, stroke=0)
    c.setFillColor(HexColor('#ffffff'))
    c.setFont("Helvetica-Bold", 16)
    c.drawString(60, y - 20, "NET TOTAL")
    c.drawString(400, y - 20, f"PKR {grand_total:,.2f}")

    c.save()
    return {"url": f"http://localhost:8000/uploads/{filename}"}
# ==========================================
#     NEW INVOICE SYSTEM (REVENUE LEDGER)
# ==========================================
from app.models import invoices as invoice_models
from pydantic import BaseModel
from reportlab.lib.pagesizes import landscape, A4
from reportlab.pdfgen import canvas
from reportlab.lib.colors import HexColor

class InvoiceCreate(BaseModel):
    po_number: str
    date: date
    invoice_number: str
    description: str
    base_amount: float
    tax_type: str       # GST or PRL
    tax_amount: float
    wht_amount: float   # Deduction
    status: str

# --- 1. ADD / UPDATE INVOICE ---
@router.post("/admin/invoices/save")
def save_invoice(data: InvoiceCreate, id: Optional[int] = None, db: Session = Depends(get_db)):
    
    # CALCULATION FORMULA
    # 1. Gross = Base + Tax (GST/PRL)
    gross = data.base_amount + data.tax_amount
    # 2. Net = Gross - WHT (Deduction)
    net = gross - data.wht_amount

    if id:
        # UPDATE EXISTING
        inv = db.query(invoice_models.Invoice).filter(invoice_models.Invoice.id == id).first()
        if not inv: return {"error": "Invoice not found"}
        
        inv.po_number = data.po_number
        inv.date = data.date
        inv.invoice_number = data.invoice_number
        inv.description = data.description
        inv.base_amount = data.base_amount
        inv.tax_type = data.tax_type
        inv.tax_amount = data.tax_amount
        inv.gross_amount = gross
        inv.wht_amount = data.wht_amount
        inv.net_total = net
        inv.status = data.status
        msg = "Invoice Updated"
    else:
        # CREATE NEW
        new_inv = invoice_models.Invoice(
            po_number=data.po_number,
            date=data.date,
            invoice_number=data.invoice_number,
            description=data.description,
            base_amount=data.base_amount,
            tax_type=data.tax_type,
            tax_amount=data.tax_amount,
            gross_amount=gross,
            wht_amount=data.wht_amount,
            net_total=net,
            status=data.status
        )
        db.add(new_inv)
        msg = "Invoice Created"
    
    db.commit()
    return {"msg": msg}

# --- 2. DELETE INVOICE ---
@router.delete("/admin/invoices/{id}")
def delete_invoice(id: int, db: Session = Depends(get_db)):
    db.query(invoice_models.Invoice).filter(invoice_models.Invoice.id == id).delete()
    db.commit()
    return {"msg": "Deleted Successfully"}

# --- 3. LIST INVOICES ---
@router.get("/admin/invoices/list")
def get_invoices(db: Session = Depends(get_db)):
    return db.query(invoice_models.Invoice).order_by(invoice_models.Invoice.date.desc()).all()

# --- 4. PDF REPORT (UPDATED) ---
@router.get("/admin/invoices/pdf")
def generate_invoice_ledger_pdf(db: Session = Depends(get_db)):
    invoices = db.query(invoice_models.Invoice).order_by(invoice_models.Invoice.date.desc()).all()
    
    filename = f"Revenue_Ledger_{date.today()}.pdf"
    file_path = f"uploads/{filename}"
    
    c = canvas.Canvas(file_path, pagesize=landscape(A4))
    width, height = landscape(A4)
    
    # Header
    c.setFillColor(HexColor('#1e3a8a'))
    c.rect(0, height - 80, width, 80, fill=1, stroke=0)
    c.setFillColor(HexColor('#ffffff'))
    c.setFont("Helvetica-Bold", 20)
    c.drawString(40, height - 40, "AMS REVENUE & TAX LEDGER")
    c.setFont("Helvetica", 10)
    c.drawString(40, height - 60, f"Generated On: {date.today()}")

    # Table Headers (Adjusted positions for more columns)
    y = height - 120
    # Cols: Date | Inv# | PO | Base | Tax(Type) | Gross | WHT | Net | Status
    headers = ["Date", "Inv #", "PO #", "Base Amt", "Tax (+)", "Gross", "WHT (-)", "Net Total", "Status"]
    x_pos = [30, 90, 140, 200, 350, 420, 500, 580, 660, 740]
    
    c.setFillColor(HexColor('#f3f4f6'))
    c.rect(20, y-5, width-40, 20, fill=1, stroke=0)
    c.setFillColor(HexColor('#000000'))
    c.setFont("Helvetica-Bold", 8)
    
    for i, h in enumerate(headers):
        c.drawString(x_pos[i], y, h)
        
    y -= 30
    total_net = 0
    
    c.setFont("Helvetica", 8)
    for inv in invoices:
        if y < 50:
            c.showPage()
            y = height - 50
        
        c.drawString(x_pos[0], y, str(inv.date))
        c.drawString(x_pos[1], y, inv.invoice_number)
        c.drawString(x_pos[2], y, inv.po_number)
        c.drawString(x_pos[3], y, f"{inv.base_amount:,.0f}")
        
        # Tax Column (e.g. "5000 (GST)")
        c.drawString(x_pos[4], y, f"{inv.tax_amount:,.0f} ({inv.tax_type})")
        
        c.setFont("Helvetica-Bold", 8)
        c.drawString(x_pos[5], y, f"{inv.gross_amount:,.0f}") # Gross
        
        c.setFillColor(HexColor('#dc2626')) # Red for WHT
        c.drawString(x_pos[6], y, f"-{inv.wht_amount:,.0f}")
        
        c.setFillColor(HexColor('#16a34a')) # Green for Net
        c.drawString(x_pos[7], y, f"{inv.net_total:,.0f}")
        
        c.setFillColor(HexColor('#000000'))
        c.drawString(x_pos[8], y, inv.status)
        
        c.setStrokeColor(HexColor('#e5e7eb'))
        c.line(20, y-10, width-20, y-10)
        
        total_net += inv.net_total
        y -= 25

    c.setFont("Helvetica-Bold", 12)
    c.drawString(550, y-20, "TOTAL NET REVENUE:")
    c.drawString(700, y-20, f"PKR {total_net:,.0f}")
    
    c.save()
    return {"url": f"http://localhost:8000/uploads/{filename}"}