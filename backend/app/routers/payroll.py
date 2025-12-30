from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from sqlalchemy import extract
from datetime import datetime, date
import calendar
from app.database import get_db
from app.models import employees as models
from pydantic import BaseModel

# PDF Imports
from reportlab.lib.pagesizes import A4
from reportlab.pdfgen import canvas
from reportlab.lib.colors import HexColor

router = APIRouter(tags=["Payroll"])

class SalaryRequest(BaseModel):
    employee_id: int
    month: str
    year: int
    bonus: float = 0.0
    other_deductions: float = 0.0
    status: str = "Generated"

# --- 1. HISTORY ENDPOINT (New) ---
@router.get("/payroll/history/{emp_id}/{year}")
def get_employee_salary_history(emp_id: int, year: int, db: Session = Depends(get_db)):
    slips = db.query(models.SalarySlip).filter(
        models.SalarySlip.employee_id == emp_id,
        models.SalarySlip.year == year
    ).all()
    return slips

# --- 2. LIST ENDPOINT ---
@router.get("/payroll/list/{month}/{year}")
def get_payroll_list(month: str, year: int, db: Session = Depends(get_db)):
    slips = db.query(models.SalarySlip).filter(models.SalarySlip.month == month, models.SalarySlip.year == year).all()
    return slips

# --- 3. CALCULATION LOGIC ---
@router.post("/salary/calculate/")
def calculate_salary(data: SalaryRequest, db: Session = Depends(get_db)):
    emp = db.query(models.Employee).filter(models.Employee.id == data.employee_id).first()
    if not emp: raise HTTPException(404, "Employee Not Found")

    try: month_idx = datetime.strptime(data.month, "%B").month
    except: month_idx = 1
    _, total_days_in_month = calendar.monthrange(data.year, month_idx)

    # Sundays Count
    sundays = 0
    for day in range(1, total_days_in_month + 1):
        if date(data.year, month_idx, day).weekday() == 6: sundays += 1

    # Attendance Records
    attendance_records = db.query(models.Attendance).filter(
        models.Attendance.employee_id == emp.id,
        extract('month', models.Attendance.date) == month_idx,
        extract('year', models.Attendance.date) == data.year
    ).all()

    absents = sum(1 for log in attendance_records if "Absent" in log.status)
    short_leaves = sum(1 for log in attendance_records if "Short" in log.status)
    
    # Worked Days Formula
    actual_worked_days = total_days_in_month - sundays - absents

    # Financials
    per_day_salary = emp.basic_salary / 30 
    absent_deduction = absents * per_day_salary
    short_leave_deduction = (short_leaves / 4) * per_day_salary
    
    # Loan Logic
    active_loan = db.query(models.Loan).filter(models.Loan.employee_id == emp.id, models.Loan.is_active == True).first()
    loan_cut = min(active_loan.monthly_installment, active_loan.remaining_amount) if active_loan else 0.0
    
    # Advance Logic
    pending_advs = db.query(models.CashAdvance).filter(models.CashAdvance.employee_id == emp.id, models.CashAdvance.is_deducted == False).all()
    advance_cut = sum(a.amount for a in pending_advs)

    # EOBI Logic
    eobi_ss_cut = 0.0
    if emp.eobi_no: eobi_ss_cut += 370.0 

    total_deductions = absent_deduction + short_leave_deduction + loan_cut + advance_cut + data.other_deductions + eobi_ss_cut
    gross = emp.basic_salary + data.bonus
    net_pay = gross - total_deductions

    # Save to DB
    existing = db.query(models.SalarySlip).filter(models.SalarySlip.employee_id == emp.id, models.SalarySlip.month == data.month, models.SalarySlip.year == data.year).first()
    
    slip_data = {
        "employee_id": emp.id, "month": data.month, "year": data.year,
        "total_days_in_month": total_days_in_month, 
        "worked_days": actual_worked_days, 
        "absent_days": absents,
        "short_leaves_count": short_leaves,
        "gross_salary": emp.basic_salary,
        "net_payable": round(net_pay),
        "bonus_amount": data.bonus, 
        "other_deductions": data.other_deductions,
        "loan_deduction": loan_cut,
        "advance_deduction": advance_cut,
        "short_leave_deduction": short_leave_deduction + absent_deduction,
        "eobi_amount": eobi_ss_cut,
        "status": data.status 
    }

    if existing:
        for k, v in slip_data.items(): setattr(existing, k, v)
        db.commit(); db.refresh(existing); return existing
    
    # Only deduct loan/advance if creating NEW slip
    if active_loan:
        active_loan.remaining_amount -= loan_cut
        active_loan.paid_amount += loan_cut
        if active_loan.remaining_amount <= 0: active_loan.is_active = False
    
    for a in pending_advs: a.is_deducted = True
    
    new_slip = models.SalarySlip(**slip_data)
    db.add(new_slip); db.commit(); db.refresh(new_slip); return new_slip

# --- 4. PDF GENERATION (Premium Layout) ---
@router.get("/salary/pdf/{slip_id}")
def generate_pdf(slip_id: int, db: Session = Depends(get_db)):
    slip = db.query(models.SalarySlip).filter(models.SalarySlip.id == slip_id).first()
    if not slip: raise HTTPException(404, "Slip not found")
    emp = slip.employee
    
    filename = f"Payslip_{emp.name}_{slip.month}_{slip.year}.pdf"
    file_path = f"uploads/{filename}"
    
    c = canvas.Canvas(file_path, pagesize=A4)
    width, height = A4
    
    # Colors
    BRAND = HexColor('#1e40af'); BG_LIGHT = HexColor('#f8fafc'); TEXT = HexColor('#1e293b'); BORDER = HexColor('#cbd5e1')
    
    # Header
    c.setFillColor(BRAND); c.rect(0, height - 80, width, 80, fill=1, stroke=0)
    c.setFillColor(HexColor('#ffffff')); c.setFont("Helvetica-Bold", 20); c.drawString(40, height - 50, "AMS ENTERPRISES")
    c.setFont("Helvetica", 10); c.drawString(40, height - 65, "Excellence in Service | Since 2000")
    c.setFont("Helvetica-Bold", 16); c.drawRightString(width - 40, height - 50, "PAYSLIP")
    c.setFont("Helvetica", 12); c.drawRightString(width - 40, height - 65, f"{slip.month} {slip.year}")

    # Watermark
    c.saveState(); c.translate(width/2, height/2); c.rotate(45); c.setFillColor(HexColor('#f1f5f9')); c.setFont("Helvetica-Bold", 60); c.drawCentredString(0, 0, "CONFIDENTIAL"); c.restoreState()

    # Info Box
    y_start = height - 120
    c.setFillColor(BG_LIGHT); c.roundRect(40, y_start - 70, width - 80, 70, 8, fill=1, stroke=0)
    c.setFillColor(TEXT); c.setFont("Helvetica-Bold", 9)
    c.drawString(60, y_start - 25, "EMPLOYEE NAME"); c.drawString(320, y_start - 25, "TOKEN ID")
    c.drawString(60, y_start - 55, "DESIGNATION"); c.drawString(320, y_start - 55, "BANK ACCOUNT")
    c.setFont("Helvetica", 10)
    c.drawString(160, y_start - 25, emp.name.upper()); c.drawString(420, y_start - 25, f"#{emp.token_no}")
    c.drawString(160, y_start - 55, emp.designation); c.drawString(420, y_start - 55, emp.bank_account or "Cash Payment")

    # Table Header
    y_grid = y_start - 110
    c.setFillColor(BRAND); c.rect(40, y_grid, (width-80)/2, 25, fill=1, stroke=0); c.rect(40 + (width-80)/2, y_grid, (width-80)/2, 25, fill=1, stroke=0)
    c.setFillColor(HexColor('#ffffff')); c.setFont("Helvetica-Bold", 10)
    c.drawString(50, y_grid + 8, "EARNINGS"); c.drawRightString(width/2, y_grid + 8, "AMOUNT (PKR)")
    c.drawString(width/2 + 20, y_grid + 8, "DEDUCTIONS"); c.drawRightString(width - 50, y_grid + 8, "AMOUNT (PKR)")

    # Rows
    y_row = y_grid - 20
    c.setFillColor(TEXT)
    
    def draw_row(label1, val1, label2, val2, y):
        c.setFont("Helvetica", 10); c.drawString(50, y, label1); c.setFont("Helvetica-Bold", 10); c.drawRightString(width/2, y, f"{val1:,.2f}")
        c.setFont("Helvetica", 10); c.drawString(width/2 + 20, y, label2); c.setFont("Helvetica-Bold", 10)
        if val2 > 0: c.setFillColor(HexColor('#ef4444'))
        c.drawRightString(width - 50, y, f"{val2:,.2f}"); c.setFillColor(TEXT)
        c.setStrokeColor(BORDER); c.line(40, y - 8, width - 40, y - 8)
        return y - 25

    y_row = draw_row("Basic Salary", emp.basic_salary, "Absent/Short Leaves", slip.short_leave_deduction or 0, y_row)
    y_row = draw_row("Bonus", getattr(slip, 'bonus_amount', 0), "Loan Installment", slip.loan_deduction or 0, y_row)
    y_row = draw_row("Overtime", getattr(slip, 'ot_amount', 0), "Cash Advance", slip.advance_deduction or 0, y_row)
    y_row = draw_row("", 0, "Other Deductions", slip.other_deductions or 0, y_row)
    y_row = draw_row("", 0, "EOBI/SS", slip.eobi_amount or 0, y_row)

    # Net Pay
    y_total = y_row - 30
    c.setFillColor(HexColor('#f0fdf4')); c.roundRect(width - 250, y_total - 40, 210, 50, 8, fill=1, stroke=1)
    c.setFillColor(HexColor('#166534')); c.setFont("Helvetica-Bold", 10); c.drawString(width - 240, y_total - 15, "NET PAYABLE")
    c.setFont("Helvetica-Bold", 18); c.drawRightString(width - 55, y_total - 35, f"PKR {slip.net_payable:,.2f}")

    c.setFont("Helvetica", 8); c.setFillColor(HexColor('#64748b'))
    c.drawString(40, y_total - 25, f"Worked Days: {slip.worked_days} (Excl. Sundays) | Absents: {slip.absent_days}")

    # Signatures
    y_sign = 80
    c.setStrokeColor(TEXT); c.line(50, y_sign, 150, y_sign); c.line(width - 150, y_sign, width - 50, y_sign)
    c.setFont("Helvetica-Bold", 9); c.drawCentredString(100, y_sign - 15, "Employer Signature"); c.drawCentredString(width - 100, y_sign - 15, "Employee Signature")
    
    c.save()
    return {"url": f"http://localhost:8000/uploads/{filename}"}