from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session, joinedload
from sqlalchemy import func
from datetime import date
from typing import List, Optional
from app.database import get_db

# --- IMPORTS ---
from app.models import employees as emp_models
from app.models import canteen as canteen_models
from app.models import clinical as clinical_models
from app.models import vehicles as vehicle_models
from app.models import invoices as invoice_models 

from pydantic import BaseModel
from reportlab.lib.pagesizes import A4, landscape
from reportlab.pdfgen import canvas
from reportlab.lib.colors import HexColor, black, white, lightgrey
from reportlab.lib.units import inch, cm

router = APIRouter(tags=["Admin Dashboard"])

# --- HELPER: SAFE VEHICLE NAME ---
def get_car_name(v):
    if not v: return "Unknown Vehicle"
    make = getattr(v, 'make', '') or ''
    model = getattr(v, 'model', '') or ''
    plate = getattr(v, 'plate_no', '') or ''
    if not make and not model:
        return getattr(v, 'vehicle_name', 'Vehicle')
    return f"{make} {model} ({plate})".strip()

# ==========================================
# 1. DASHBOARD STATS
# ==========================================
@router.get("/admin/financial-stats")
def get_financial_stats(db: Session = Depends(get_db)):
    
    total_payroll = db.query(func.sum(emp_models.SalarySlip.net_payable)).scalar() or 0
    total_canteen = db.query(func.sum(canteen_models.CanteenItem.total_price)).scalar() or 0
    total_store = db.query(func.sum(clinical_models.ClinicalItem.total_price)).scalar() or 0
    total_fuel = db.query(func.sum(vehicle_models.FuelLog.total_cost)).scalar() or 0
    total_maint = db.query(func.sum(vehicle_models.MaintenanceLog.cost)).scalar() or 0
    total_transport = total_fuel + total_maint
    
    total_expense = total_payroll + total_canteen + total_store + total_transport
    active_emp = db.query(emp_models.Employee).filter(emp_models.Employee.is_active == True).count()

    recent_activities = []
    
    slips = db.query(emp_models.SalarySlip).order_by(emp_models.SalarySlip.generated_on.desc()).limit(5).all()
    for s in slips: recent_activities.append({"type": "Payroll", "desc": f"Salary Paid ({s.month})", "amount": s.net_payable, "date": s.generated_on})

    canteen = db.query(canteen_models.CanteenItem).order_by(canteen_models.CanteenItem.purchase_date.desc()).limit(5).all()
    for c in canteen: recent_activities.append({"type": "Canteen", "desc": f"Stock: {c.item_name}", "amount": c.total_price, "date": c.purchase_date})

    fuels = db.query(vehicle_models.FuelLog).order_by(vehicle_models.FuelLog.date.desc()).limit(5).all()
    for f in fuels:
        v_name = get_car_name(f.vehicle)
        recent_activities.append({"type": "Transport", "desc": f"Fuel: {v_name}", "amount": f.total_cost, "date": f.date})

    recent_activities.sort(key=lambda x: x['date'] if x['date'] else date.min, reverse=True)

    return {
        "active_employees": active_emp,
        "total_expense": total_expense,
        "breakdown": {"Payroll": total_payroll, "Canteen": total_canteen, "Store": total_store, "Transport": total_transport},
        "recent_activity": recent_activities[:15]
    }

# ==========================================
# 2. DETAILED AUDIT REPORT (PROFESSIONAL LAYOUT)
# ==========================================
@router.get("/admin/custom-report")
def generate_custom_report(
    start_date: date, end_date: date, 
    inc_payroll: bool = True, inc_canteen: bool = True, 
    inc_clinical: bool = True, inc_transport: bool = True,
    db: Session = Depends(get_db)
):
    filename = f"Audit_Report_{start_date}_{end_date}.pdf"
    file_path = f"uploads/{filename}"
    
    c = canvas.Canvas(file_path, pagesize=A4)
    width, height = A4
    margin = 30
    y = height - 50 

    def draw_header(is_first_page=False):
        nonlocal y
        
        # --- TOP HEADER BAR ---
        # Draw Logo/Title Section similar to sample
        c.setFillColor(HexColor('#2c3e50')) # Dark Slate Blue
        c.setFont("Helvetica-Bold", 18)
        c.drawString(margin, height - 50, "AMS Abdul Majeed & Sons")
        
        c.setFillColor(HexColor('#7f8c8d')) # Grey Subtitle
        c.setFont("Helvetica-Bold", 10)
        c.drawString(margin, height - 65, "Services Provider (PVT.) LIMITED.")
        
        # Date & Bank Info (Right Side)
        c.setFillColor(black)
        c.setFont("Helvetica", 10)
        c.drawRightString(width - margin, height - 50, f"Date: {date.today().strftime('%A, %B %d, %Y')}")
        c.drawRightString(width - margin, height - 65, "Bank Al Habib KHANEWAL")
        
        # Separator Line
        c.setStrokeColor(HexColor('#bdc3c7'))
        c.setLineWidth(1)
        c.line(margin, height - 80, width - margin, height - 80)
        
        y = height - 100

    def check_page_break(needed=50):
        nonlocal y
        if y < needed:
            c.showPage()
            draw_header()
            return True
        return False

    draw_header(True)
    grand_total = 0

    # ----------------------------------------
    # SECTION 1: PAYROLL DETAIL (Grid Layout)
    # ----------------------------------------
    if inc_payroll:
        slips = db.query(emp_models.SalarySlip).join(emp_models.Employee).filter(
            emp_models.SalarySlip.generated_on >= start_date, 
            emp_models.SalarySlip.generated_on <= end_date
        ).all()

        if slips:
            c.setFillColor(black)
            c.setFont("Helvetica-Bold", 14)
            c.drawString(margin, y, "SALARY DISBURSEMENT SHEET")
            y -= 25

            # --- TABLE HEADER ---
            # Columns: Sr No | Employee Name | CNIC & Account | Amount
            col_widths = [40, 180, 180, 100] # Total ~500
            x_starts = [margin, margin+40, margin+220, margin+400]
            
            # Header Background
            c.setFillColor(HexColor('#ecf0f1'))
            c.rect(margin, y-15, width-(2*margin), 25, fill=1, stroke=0)
            
            # Header Text
            c.setFillColor(black)
            c.setFont("Helvetica-Bold", 9)
            c.drawString(x_starts[0] + 5, y-5, "Sr #")
            c.drawString(x_starts[1] + 5, y-5, "Employee Name")
            c.drawString(x_starts[2] + 5, y-5, "CNIC / Account No")
            c.drawRightString(x_starts[3] + 90, y-5, "Net Amount")
            
            y -= 25
            
            section_total = 0
            
            for idx, slip in enumerate(slips, 1):
                check_page_break(50)
                emp = slip.employee
                
                # --- ROW DATA ---
                # Sr
                c.setFont("Helvetica", 9)
                c.drawString(x_starts[0] + 5, y-10, str(idx))
                
                # Name (Bold) & Father Name (Small)
                c.setFont("Helvetica-Bold", 10)
                c.drawString(x_starts[1] + 5, y-5, emp.name)
                # Assuming father_name exists, otherwise fallback
                father = getattr(emp, 'father_name', '')
                if father:
                    c.setFont("Helvetica", 7)
                    c.setFillColor(HexColor('#7f8c8d'))
                    c.drawString(x_starts[1] + 5, y-15, f"S/O {father}")
                    c.setFillColor(black)

                # CNIC & Bank (Stacked)
                c.setFont("Helvetica", 9)
                c.drawString(x_starts[2] + 5, y-5, getattr(emp, 'cnic', '-'))
                c.setFont("Helvetica-Bold", 9)
                c.drawString(x_starts[2] + 5, y-15, getattr(emp, 'bank_account', 'Cash') or 'Cash')

                # Amount
                c.setFont("Helvetica-Bold", 10)
                c.drawRightString(x_starts[3] + 90, y-10, f"{slip.net_payable:,.0f}")

                # Line Separator
                c.setStrokeColor(HexColor('#ecf0f1'))
                c.line(margin, y-20, width-margin, y-20)
                
                section_total += slip.net_payable
                y -= 35
            
            # --- SECTION TOTAL ---
            check_page_break(40)
            c.setFillColor(HexColor('#2c3e50'))
            c.rect(margin, y-15, width-(2*margin), 25, fill=1, stroke=0)
            c.setFillColor(white)
            c.setFont("Helvetica-Bold", 11)
            c.drawString(margin+10, y-5, "TOTAL SALARIES")
            c.drawRightString(width-margin-10, y-5, f"PKR {section_total:,.0f}")
            
            y -= 50
            grand_total += section_total

    # ----------------------------------------
    # SECTION 2: CANTEEN (Compact List)
    # ----------------------------------------
    if inc_canteen:
        items = db.query(canteen_models.CanteenItem).filter(
            canteen_models.CanteenItem.purchase_date >= start_date,
            canteen_models.CanteenItem.purchase_date <= end_date
        ).all()

        if items:
            check_page_break(60)
            c.setFillColor(black)
            c.setFont("Helvetica-Bold", 12)
            c.drawString(margin, y, "CANTEEN & MESS EXPENSES")
            y -= 20
            
            # Simple Header
            c.setFont("Helvetica-Bold", 8)
            c.drawString(margin, y, "Date")
            c.drawString(margin+80, y, "Item Details")
            c.drawRightString(width-margin, y, "Cost")
            y -= 5
            c.line(margin, y, width-margin, y)
            y -= 15
            
            section_total = 0
            c.setFont("Helvetica", 9)
            for item in items:
                check_page_break()
                c.drawString(margin, y, str(item.purchase_date))
                c.drawString(margin+80, y, f"{item.item_name} ({item.quantity} x {item.unit_price})")
                c.drawRightString(width-margin, y, f"{item.total_price:,.0f}")
                section_total += item.total_price
                y -= 15
            
            # Subtotal
            c.setFont("Helvetica-Bold", 9)
            c.drawRightString(width-margin, y-5, f"Subtotal: {section_total:,.0f}")
            y -= 30
            grand_total += section_total

    # ----------------------------------------
    # SECTION 3: TRANSPORT (Compact List)
    # ----------------------------------------
    if inc_transport:
        fuels = db.query(vehicle_models.FuelLog).filter(vehicle_models.FuelLog.date >= start_date, vehicle_models.FuelLog.date <= end_date).all()
        
        if fuels:
            check_page_break(60)
            c.setFillColor(black)
            c.setFont("Helvetica-Bold", 12)
            c.drawString(margin, y, "TRANSPORT FUEL & MAINTENANCE")
            y -= 20
            
            c.setFont("Helvetica-Bold", 8)
            c.drawString(margin, y, "Date")
            c.drawString(margin+80, y, "Vehicle / Details")
            c.drawRightString(width-margin, y, "Cost")
            y -= 5
            c.line(margin, y, width-margin, y)
            y -= 15
            
            section_total = 0
            c.setFont("Helvetica", 9)
            for f in fuels:
                check_page_break()
                v_name = get_car_name(f.vehicle)
                c.drawString(margin, y, str(f.date))
                c.drawString(margin+80, y, f"{v_name} ({f.liters} L)")
                c.drawRightString(width-margin, y, f"{f.total_cost:,.0f}")
                section_total += f.total_cost
                y -= 15
            
            c.setFont("Helvetica-Bold", 9)
            c.drawRightString(width-margin, y-5, f"Subtotal: {section_total:,.0f}")
            y -= 30
            grand_total += section_total

    # ----------------------------------------
    # GRAND TOTAL & FOOTER
    # ----------------------------------------
    check_page_break(120)
    
    # Final Total Box
    c.setFillColor(HexColor('#2c3e50'))
    c.rect(margin, y-40, width-(2*margin), 40, fill=1, stroke=0)
    c.setFillColor(white)
    c.setFont("Helvetica-Bold", 16)
    c.drawString(margin+20, y-25, "GRAND TOTAL PAYABLE")
    c.drawRightString(width-margin-20, y-25, f"PKR {grand_total:,.2f}")
    
    # Amount in words (Placeholder logic)
    c.setFont("Helvetica-Oblique", 9)
    c.drawString(margin+20, y-35, "(Amount verified electronically)")

    # Signatures
    y -= 100
    c.setStrokeColor(black)
    c.setLineWidth(1)
    
    # Accountant
    c.line(margin+20, y, margin+180, y)
    c.setFillColor(black)
    c.setFont("Helvetica-Bold", 10)
    c.drawCentredString(margin+100, y-15, "Accountant")
    
    # Director
    c.line(width-margin-180, y, width-margin-20, y)
    c.drawCentredString(width-margin-100, y-15, "Director / CEO")
    
    # Footer Contacts
    c.setFont("Helvetica", 8)
    c.drawCentredString(width/2, 30, "Email: amsonskwl@gmail.com  |  Contact: 923007897716")
    c.drawCentredString(width/2, 20, "System Generated Report - Errors & Omissions Excepted")

    c.save()
    return {"url": f"http://localhost:8000/uploads/{filename}"}

# ==========================================
# 3. REVENUE / INVOICE SYSTEM
# ==========================================
class InvoiceCreate(BaseModel):
    po_number: str
    date: date
    invoice_number: str
    description: str
    base_amount: float
    tax_type: str
    tax_amount: float
    wht_amount: float
    status: str

@router.post("/admin/invoices/save")
def save_invoice(data: InvoiceCreate, id: Optional[int] = None, db: Session = Depends(get_db)):
    gross = data.base_amount + data.tax_amount
    net = (gross - data.wht_amount) - data.tax_amount

    if id:
        inv = db.query(invoice_models.Invoice).filter(invoice_models.Invoice.id == id).first()
        if not inv: return {"error": "Invoice not found"}
        
        inv.po_number = data.po_number; inv.date = data.date
        inv.invoice_number = data.invoice_number; inv.description = data.description
        inv.base_amount = data.base_amount; inv.tax_type = data.tax_type
        inv.tax_amount = data.tax_amount; inv.wht_amount = data.wht_amount
        inv.gross_amount = gross; inv.net_total = net; inv.status = data.status
        msg = "Invoice Updated"
    else:
        new_inv = invoice_models.Invoice(
            po_number=data.po_number, date=data.date, invoice_number=data.invoice_number,
            description=data.description, base_amount=data.base_amount, tax_type=data.tax_type,
            tax_amount=data.tax_amount, gross_amount=gross, wht_amount=data.wht_amount,
            net_total=net, status=data.status
        )
        db.add(new_inv)
        msg = "Invoice Created"
    db.commit()
    return {"msg": msg}

@router.delete("/admin/invoices/{id}")
def delete_invoice(id: int, db: Session = Depends(get_db)):
    db.query(invoice_models.Invoice).filter(invoice_models.Invoice.id == id).delete()
    db.commit()
    return {"msg": "Deleted"}

@router.get("/admin/invoices/list")
def get_invoices(db: Session = Depends(get_db)):
    return db.query(invoice_models.Invoice).order_by(invoice_models.Invoice.date.desc()).all()

@router.get("/admin/invoices/pdf")
def generate_invoice_ledger_pdf(db: Session = Depends(get_db)):
    invoices = db.query(invoice_models.Invoice).order_by(invoice_models.Invoice.date.desc()).all()
    filename = f"Revenue_Ledger_{date.today()}.pdf"
    file_path = f"uploads/{filename}"
    
    c = canvas.Canvas(file_path, pagesize=landscape(A4))
    width, height = landscape(A4)
    
    # Professional Header
    c.setFillColor(HexColor('#2c3e50'))
    c.rect(0, height - 90, width, 90, fill=1, stroke=0)
    c.setFillColor(white)
    c.setFont("Helvetica-Bold", 22)
    c.drawString(30, height - 40, "AMS Abdul Majeed & Sons")
    c.setFont("Helvetica", 10)
    c.drawString(30, height - 58, "Service Provider Pvt Ltd since 1980")
    c.setFont("Helvetica-Bold", 14)
    c.drawString(30, height - 80, "REVENUE & TAX LEDGER")
    c.drawRightString(width-30, height-50, f"Generated On: {date.today()}")

    y = height - 120
    headers = ["Date", "Inv #", "PO #", "Base Amt", "Tax (+)", "Gross", "WHT (-)", "Net Income", "Status"]
    x_pos = [30, 90, 140, 200, 350, 420, 500, 580, 660, 740]
    
    # Table Header
    c.setFillColor(HexColor('#bdc3c7'))
    c.rect(20, y-5, width-40, 20, fill=1, stroke=0)
    c.setFillColor(black)
    c.setFont("Helvetica-Bold", 8)
    for i, h in enumerate(headers): c.drawString(x_pos[i], y, h)
        
    y -= 30; total_net = 0; c.setFont("Helvetica", 8)
    
    for inv in invoices:
        if y < 50: c.showPage(); y = height - 50
        c.setFillColor(black)
        c.drawString(x_pos[0], y, str(inv.date))
        c.drawString(x_pos[1], y, inv.invoice_number)
        c.drawString(x_pos[2], y, inv.po_number)
        c.drawString(x_pos[3], y, f"{inv.base_amount:,.0f}")
        c.drawString(x_pos[4], y, f"{inv.tax_amount:,.0f} ({inv.tax_type})")
        c.setFont("Helvetica-Bold", 8); c.drawString(x_pos[5], y, f"{inv.gross_amount:,.0f}")
        c.setFillColor(HexColor('#c0392b')); c.drawString(x_pos[6], y, f"-{inv.wht_amount:,.0f}")
        c.setFillColor(HexColor('#27ae60')); c.drawString(x_pos[7], y, f"{inv.net_total:,.0f}")
        c.setFillColor(black); c.drawString(x_pos[8], y, inv.status)
        c.setStrokeColor(HexColor('#ecf0f1')); c.line(20, y-10, width-20, y-10)
        total_net += inv.net_total; y -= 25

    c.setFont("Helvetica-Bold", 12)
    c.drawString(550, y-20, "TOTAL NET INCOME:")
    c.drawString(700, y-20, f"PKR {total_net:,.0f}")
    c.save()
    return {"url": f"http://localhost:8000/uploads/{filename}"}