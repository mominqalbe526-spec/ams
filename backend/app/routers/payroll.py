from fastapi import APIRouter, Depends, HTTPException, BackgroundTasks
from sqlalchemy.orm import Session
from sqlalchemy import extract
from datetime import datetime, date
import calendar
from typing import List
from pydantic import BaseModel, EmailStr

# DB Imports
from app.database import get_db
from app.models import employees as models

# PDF Imports
from reportlab.lib.pagesizes import A4
from reportlab.pdfgen import canvas
from reportlab.lib.colors import HexColor

# Email Imports
from fastapi_mail import FastMail, MessageSchema, ConnectionConfig, MessageType

router = APIRouter(tags=["Payroll"])

# --- EMAIL CONFIGURATION (Gmail) ---
conf = ConnectionConfig(
    MAIL_USERNAME = "amsakmal7@gmail.com",  # 🔴 Replace with your Gmail
    MAIL_PASSWORD = "itcz tfzz ayhh cynm",      # 🔴 Replace with App Password
    MAIL_FROM = "amsakmal7@gmail.com",
    MAIL_PORT = 587,
    MAIL_SERVER = "smtp.gmail.com",
    MAIL_STARTTLS = True,
    MAIL_SSL_TLS = False,
    USE_CREDENTIALS = True,
    VALIDATE_CERTS = True
)

class SalaryRequest(BaseModel):
    employee_id: int
    month: str
    year: int
    bonus: float = 0.0
    other_deductions: float = 0.0
    status: str = "Generated"

# --- HELPER: GENERATE PDF (Internal Function) ---
def create_payslip_pdf(slip, emp, filename):
    file_path = f"uploads/{filename}"
    c = canvas.Canvas(file_path, pagesize=A4)
    width, height = A4
    
    # Colors
    BRAND = HexColor('#1e3a8a'); BG_LIGHT = HexColor('#f8fafc'); TEXT = HexColor('#1e293b'); BORDER = HexColor('#cbd5e1')
    
    # Header
    c.setFillColor(BRAND); c.rect(0, height - 90, width, 90, fill=1, stroke=0)
    c.setFillColor(HexColor('#ffffff')); c.setFont("Helvetica-Bold", 22)
    c.drawString(40, height - 40, "AMS Abdul Majeed & Sons")
    c.setFont("Helvetica", 10); c.drawString(40, height - 58, "Services Provider (PVT.) LIMITED.")
    c.setFont("Helvetica-Bold", 16); c.drawRightString(width - 40, height - 40, "SALARY SLIP")
    c.setFont("Helvetica", 12); c.drawRightString(width - 40, height - 60, f"{slip.month}, {slip.year}")

    # Info Box
    y_start = height - 130
    c.setFillColor(BG_LIGHT); c.roundRect(40, y_start - 70, width - 80, 70, 8, fill=1, stroke=0)
    c.setFillColor(TEXT); c.setFont("Helvetica-Bold", 9)
    c.drawString(60, y_start - 25, "EMPLOYEE NAME"); c.drawString(320, y_start - 25, "TOKEN ID")
    c.drawString(60, y_start - 55, "DESIGNATION"); c.drawString(320, y_start - 55, "BANK ACCOUNT")
    c.setFont("Helvetica", 10)
    c.drawString(160, y_start - 25, emp.name.upper()); c.drawString(420, y_start - 25, f"#{emp.token_no}")
    c.drawString(160, y_start - 55, emp.designation); c.drawString(420, y_start - 55, emp.bank_account or "Cash Payment")

    # Table
    y_grid = y_start - 110
    c.setFillColor(BRAND); c.rect(40, y_grid, (width-80)/2, 25, fill=1, stroke=0); c.rect(40 + (width-80)/2, y_grid, (width-80)/2, 25, fill=1, stroke=0)
    c.setFillColor(HexColor('#ffffff')); c.setFont("Helvetica-Bold", 10)
    c.drawString(50, y_grid + 8, "EARNINGS"); c.drawRightString(width/2, y_grid + 8, "AMOUNT (PKR)")
    c.drawString(width/2 + 20, y_grid + 8, "DEDUCTIONS"); c.drawRightString(width - 50, y_grid + 8, "AMOUNT (PKR)")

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

    # --- CALCULATE SUNDAYS/HOLIDAYS FOR FOOTER ---
    try:
        month_map = {name: i for i, name in enumerate(calendar.month_name) if name}
        m_idx = month_map.get(slip.month, 1)
        matrix = calendar.monthcalendar(slip.year, m_idx)
        sundays_count = sum(1 for week in matrix if week[6] != 0)
    except:
        sundays_count = 4

    shutdowns_count = slip.total_days_in_month - slip.worked_days - slip.absent_days - sundays_count
    if shutdowns_count < 0: shutdowns_count = 0 # Safety check

    total_off_days = sundays_count + shutdowns_count
    actual_duty_days = max(0, slip.worked_days - total_off_days)

    # --- FOOTER SECTION ---
    y_footer = y_row - 40
    
    # Left Side: Stats
    c.setFillColor(HexColor('#334155'))
    c.setFont("Helvetica-Bold", 9)
    c.drawString(40, y_footer - 10, f"Paid Days: {slip.worked_days}   |   Actual Duty: {actual_duty_days}")
    c.drawString(40, y_footer - 25, f"Sundays/Shutdowns: {total_off_days}   |   Absents: {slip.absent_days}")

    # Right Side: Net Pay Box
    c.setFillColor(HexColor('#f0fdf4')); c.roundRect(width - 230, y_footer - 35, 190, 50, 8, fill=1, stroke=1)
    c.setFillColor(HexColor('#166534')); c.setFont("Helvetica-Bold", 10); c.drawString(width - 220, y_footer - 10, "NET PAYABLE")
    c.setFont("Helvetica-Bold", 18); c.drawRightString(width - 50, y_footer - 30, f"PKR {slip.net_payable:,.2f}")

    # Signatures
    y_sign = 80
    c.setStrokeColor(TEXT); c.line(50, y_sign, 150, y_sign); c.line(width - 150, y_sign, width - 50, y_sign)
    c.setFont("Helvetica-Bold", 9); c.drawCentredString(100, y_sign - 15, "Employer Signature"); c.drawCentredString(width - 100, y_sign - 15, "Employee Signature")

    # Bottom Line
    c.setFont("Helvetica", 8)
    c.drawCentredString(width / 2, 30, "System Generated Slip - Errors & Omissions Excepted")

    c.save()
    return file_path

# --- HELPER: SEND EMAIL TASK ---
async def send_salary_email(email_to: str, emp_name: str, month: str, file_path: str):
    try:
        message = MessageSchema(
            subject=f"Salary Slip - {month}",
            recipients=[email_to],
            body=f"""
            Dear {emp_name},
            
            Your salary slip for the month of {month} has been generated.
            Please find the attached PDF for details.
            
            Regards,
            HR Department
            AMS Abdul Majeed & Sons
            """,
            subtype=MessageType.plain,
            attachments=[file_path]
        )
        fm = FastMail(conf)
        await fm.send_message(message)
        print(f"Email sent to {email_to}")
    except Exception as e:
        print(f"Email Failed: {e}")

# --- 1. HISTORY ENDPOINT ---
@router.get("/payroll/history/{emp_id}/{year}")
def get_employee_salary_history(emp_id: int, year: int, db: Session = Depends(get_db)):
    return db.query(models.SalarySlip).filter(models.SalarySlip.employee_id == emp_id, models.SalarySlip.year == year).all()

# --- 2. LIST ENDPOINT ---
@router.get("/payroll/list/{month}/{year}")
def get_payroll_list(month: str, year: int, db: Session = Depends(get_db)):
    return db.query(models.SalarySlip).filter(models.SalarySlip.month == month, models.SalarySlip.year == year).all()

# --- 3. CALCULATION & EMAIL ---
@router.post("/salary/calculate/")
def calculate_salary(data: SalaryRequest, background_tasks: BackgroundTasks, db: Session = Depends(get_db)):
    emp = db.query(models.Employee).filter(models.Employee.id == data.employee_id).first()
    if not emp: raise HTTPException(404, "Employee Not Found")

    # [Calculation Logic - Same as before]
    try: month_idx = datetime.strptime(data.month, "%B").month
    except: month_idx = 1
    _, total_days_in_month = calendar.monthrange(data.year, month_idx)

    attendance_records = db.query(models.Attendance).filter(
        models.Attendance.employee_id == emp.id,
        extract('month', models.Attendance.date) == month_idx,
        extract('year', models.Attendance.date) == data.year
    ).all()

    absents = sum(1 for log in attendance_records if "Absent" in log.status)
    total_short_leave_hours = sum(log.short_leave_hours for log in attendance_records if "Short" in log.status)

    per_day_salary = emp.basic_salary / 30 
    per_hour_salary = per_day_salary / 8 
    
    absent_deduction = absents * per_day_salary
    short_leave_deduction = total_short_leave_hours * per_hour_salary
    
    active_loan = db.query(models.Loan).filter(models.Loan.employee_id == emp.id, models.Loan.is_active == True).first()
    loan_cut = min(active_loan.monthly_installment, active_loan.remaining_amount) if active_loan else 0.0
    
    pending_advs = db.query(models.CashAdvance).filter(models.CashAdvance.employee_id == emp.id, models.CashAdvance.is_deducted == False).all()
    advance_cut = sum(a.amount for a in pending_advs)

    eobi_ss_cut = emp.eobi_amount or 0.0

    total_deductions = absent_deduction + short_leave_deduction + loan_cut + advance_cut + data.other_deductions + eobi_ss_cut
    gross = emp.basic_salary + data.bonus
    net_pay = gross - total_deductions

    # Save to DB
    existing = db.query(models.SalarySlip).filter(models.SalarySlip.employee_id == emp.id, models.SalarySlip.month == data.month, models.SalarySlip.year == data.year).first()
    
    slip_data = {
        "employee_id": emp.id, "month": data.month, "year": data.year,
        "total_days_in_month": total_days_in_month, 
        "worked_days": total_days_in_month - absents, 
        "absent_days": absents,
        "short_leaves_count": total_short_leave_hours, 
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
        final_slip = existing
    else:
        if active_loan:
            active_loan.remaining_amount -= loan_cut
            active_loan.paid_amount += loan_cut
            if active_loan.remaining_amount <= 0: active_loan.is_active = False
        for a in pending_advs: a.is_deducted = True
        
        final_slip = models.SalarySlip(**slip_data)
        db.add(final_slip)
    
    db.commit()
    db.refresh(final_slip)

    # 🔥 GENERATE PDF & SEND EMAIL (Background)
    if emp.email:
        filename = f"Payslip_{emp.name}_{final_slip.month}_{final_slip.year}.pdf"
        file_path = create_payslip_pdf(final_slip, emp, filename) # Generate
        background_tasks.add_task(send_salary_email, emp.email, emp.name, f"{data.month} {data.year}", file_path) # Send

    return final_slip

# --- 4. PDF DOWNLOAD (Manual) ---
@router.get("/salary/pdf/{slip_id}")
def generate_pdf_endpoint(slip_id: int, db: Session = Depends(get_db)):
    slip = db.query(models.SalarySlip).filter(models.SalarySlip.id == slip_id).first()
    if not slip: raise HTTPException(404, "Slip not found")
    emp = slip.employee
    
    filename = f"Payslip_{emp.name}_{slip.month}_{slip.year}.pdf"
    file_path = create_payslip_pdf(slip, emp, filename)
    
    return {"url": f"http://localhost:8000/{file_path}"}