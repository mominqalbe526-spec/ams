from fastapi import APIRouter, Depends, HTTPException, UploadFile, File, Form
from sqlalchemy.orm import Session, joinedload
from sqlalchemy import extract, func
from typing import Optional
from datetime import date
import shutil
import calendar
from dateutil.relativedelta import relativedelta 

from app.database import get_db
from app.models import employees as models
from app.schemas import ActionLog, AdvanceCreate, LoanCreate

router = APIRouter(tags=["Employees & Daily Ops"])

# --- CONSTANTS: LEAVE QUOTA ---
LEAVE_QUOTA = {
    "sick_leave": 8,
    "casual_leave": 10,
    "annual_leave": 14
}

# --- HELPER FUNCTION ---
def get_status_text(action_type):
    mapping = {
        'short_leave': "Short Leave", 
        'absent': "Absent (Unpaid)", 
        'sick_leave': "Sick Leave", 
        'casual_leave': "Casual Leave",
        'annual_leave': "Annual Leave",
        'present': "Present",
        'shutdown': "Company Shutdown" # 🔥 Added Shutdown
    }
    return mapping.get(action_type, "Present")

# ==========================================
# 1. EMPLOYEE MANAGEMENT (CRUD)
# ==========================================

@router.get("/employees/")
def read_employees(db: Session = Depends(get_db)):
    return db.query(models.Employee).filter(models.Employee.is_active == True).options(joinedload(models.Employee.loans)).all()

@router.post("/employees/")
def create_employee(
    token_no: int = Form(...), name: str = Form(...), cnic: str = Form(...), designation: str = Form(...),
    father_name: Optional[str] = Form(None), gender: str = Form("Male"), 
    marital_status: str = Form("Single"), kids_count: int = Form(0),
    email: Optional[str] = Form(None), address: Optional[str] = Form(None),
    mobile_no: Optional[str] = Form(None), eobi_no: Optional[str] = Form(None), ss_no: Optional[str] = Form(None),
    # 🔥 NEW: EOBI Amount Manual Input
    eobi_amount: float = Form(0.0),
    basic_salary: float = Form(...), bank_name: Optional[str] = Form(None), bank_account: Optional[str] = Form(None),
    joining_date: Optional[date] = Form(None), date_of_birth: Optional[date] = Form(None),
    file: UploadFile = File(None), db: Session = Depends(get_db)
):
    image_path = None
    if file:
        file_location = f"uploads/{file.filename}"
        with open(file_location, "wb+") as buffer:
            shutil.copyfileobj(file.file, buffer)
        image_path = file_location

    contract_end = None
    if joining_date:
        contract_end = joining_date + relativedelta(years=10)

    new_emp = models.Employee(
        token_no=token_no, name=name, cnic=cnic, designation=designation, father_name=father_name,
        gender=gender, marital_status=marital_status, kids_count=kids_count, email=email,
        address=address, mobile_no=mobile_no, eobi_no=eobi_no, ss_no=ss_no,
        eobi_amount=eobi_amount, # Saved here
        basic_salary=basic_salary, bank_name=bank_name, bank_account=bank_account, 
        joining_date=joining_date, contract_end_date=contract_end,
        date_of_birth=date_of_birth, image_url=image_path
    )
    try:
        db.add(new_emp); db.commit(); db.refresh(new_emp)
        return new_emp
    except Exception as e: raise HTTPException(400, str(e))

@router.put("/employees/{emp_id}")
def update_employee(
    emp_id: int, 
    token_no: int = Form(...), name: str = Form(...), cnic: str = Form(...), designation: str = Form(...),
    father_name: Optional[str] = Form(None), gender: str = Form("Male"), 
    marital_status: str = Form("Single"), kids_count: int = Form(0),
    email: Optional[str] = Form(None), address: Optional[str] = Form(None),
    mobile_no: Optional[str] = Form(None), eobi_no: Optional[str] = Form(None), ss_no: Optional[str] = Form(None),
    eobi_amount: float = Form(0.0), # Update capability
    basic_salary: float = Form(...), bank_name: Optional[str] = Form(None), bank_account: Optional[str] = Form(None),
    joining_date: Optional[date] = Form(None), date_of_birth: Optional[date] = Form(None),
    file: UploadFile = File(None), db: Session = Depends(get_db)
):
    emp = db.query(models.Employee).filter(models.Employee.id == emp_id).first()
    if not emp: raise HTTPException(404, detail="Employee not found")
    
    emp.token_no = token_no; emp.name = name; emp.cnic = cnic; emp.designation = designation
    emp.father_name = father_name; emp.gender = gender; emp.marital_status = marital_status
    emp.kids_count = kids_count; emp.email = email; emp.address = address; emp.mobile_no = mobile_no
    emp.eobi_no = eobi_no; emp.ss_no = ss_no; emp.eobi_amount = eobi_amount
    emp.basic_salary = basic_salary; emp.bank_name = bank_name; emp.bank_account = bank_account
    emp.joining_date = joining_date; emp.date_of_birth = date_of_birth
    
    if joining_date:
        emp.contract_end_date = joining_date + relativedelta(years=10)

    if file:
        file_location = f"uploads/{file.filename}"
        with open(file_location, "wb+") as buffer:
            shutil.copyfileobj(file.file, buffer)
        emp.image_url = file_location

    db.commit(); db.refresh(emp)
    return emp

@router.delete("/employees/{emp_id}")
def terminate_employee(emp_id: int, reason: str = "Resigned", db: Session = Depends(get_db)):
    emp = db.query(models.Employee).filter(models.Employee.id == emp_id).first()
    if not emp: raise HTTPException(404, "Employee not found")
    
    emp.is_active = False 
    emp.exit_date = date.today()
    emp.exit_reason = reason
    
    db.commit()
    return {"message": f"Employee marked as {reason}"}

# ==========================================
# 2. SMART ATTENDANCE (Updated)
# ==========================================

@router.get("/attendance/stats/{emp_id}/{year}")
def get_leave_stats(emp_id: int, year: int, db: Session = Depends(get_db)):
    stats = db.query(models.Attendance.status, func.count(models.Attendance.id)).filter(
        models.Attendance.employee_id == emp_id,
        extract('year', models.Attendance.date) == year
    ).group_by(models.Attendance.status).all()

    usage = {s[0]: s[1] for s in stats}
    return {
        "sick": {"total": LEAVE_QUOTA["sick_leave"], "used": usage.get("Sick Leave", 0)},
        "casual": {"total": LEAVE_QUOTA["casual_leave"], "used": usage.get("Casual Leave", 0)},
        "annual": {"total": LEAVE_QUOTA["annual_leave"], "used": usage.get("Annual Leave", 0)}
    }

@router.post("/daily/attendance")
def mark_attendance(data: ActionLog, db: Session = Depends(get_db)):
    # 🔥 Logic: Accepts Short Leave Hours from Frontend
    exists = db.query(models.Attendance).filter(
        models.Attendance.employee_id == data.employee_id, 
        models.Attendance.date == data.date
    ).first()
    
    status_text = get_status_text(data.action_type)
    
    # Frontend se "short_leave_hours" schema k zariye aa raha hai (assuming ActionLog updated in schemas)
    # Agar schema update nahi hua to hum extra field receive krne k liye dict use kr skty hain but better to use Schema logic
    hours = getattr(data, 'short_leave_hours', 0.0)

    if exists: 
        exists.status = status_text
        exists.is_paid_leave = data.is_paid
        exists.short_leave_hours = hours # Update hours
        db.commit()
        return {"message": "Attendance Updated"}
    
    new_log = models.Attendance(
        employee_id=data.employee_id, date=data.date, 
        status=status_text, is_paid_leave=data.is_paid,
        short_leave_hours=hours # Save hours
    )
    db.add(new_log); db.commit()
    return {"message": "Attendance Saved"}

# 🔥 NEW: SHUTDOWN ENDPOINT (Bulk Attendance)
@router.post("/daily/shutdown")
def mark_company_shutdown(
    date_val: date = Form(...), reason: str = Form("Company Shutdown"), 
    db: Session = Depends(get_db)
):
    # 1. Shutdown Record
    new_shutdown = models.Shutdown(date=date_val, reason=reason)
    try:
        db.add(new_shutdown)
        db.commit()
    except:
        db.rollback()
        raise HTTPException(400, "Shutdown already marked for this date")
    
    # 2. Mark 'Shutdown' for ALL active employees
    employees = db.query(models.Employee).filter(models.Employee.is_active == True).all()
    for emp in employees:
        exists = db.query(models.Attendance).filter(models.Attendance.employee_id == emp.id, models.Attendance.date == date_val).first()
        if exists:
            exists.status = "Shutdown"
            exists.short_leave_hours = 0.0
        else:
            new_att = models.Attendance(employee_id=emp.id, date=date_val, status="Shutdown")
            db.add(new_att)
    
    db.commit()
    return {"message": "Shutdown Marked & Attendance Updated"}

@router.post("/daily/advance")
def give_casual_advance(data: AdvanceCreate, db: Session = Depends(get_db)):
    new_adv = models.CashAdvance(employee_id=data.employee_id, amount=data.amount, reason=data.reason, is_deducted=False)
    db.add(new_adv); db.commit()
    return {"message": "Advance Issued"}

# ==========================================
# 3. LOAN MANAGEMENT (Updated with Edit)
# ==========================================

@router.post("/loans/apply")
def apply_loan(loan: LoanCreate, db: Session = Depends(get_db)):
    active = db.query(models.Loan).filter(models.Loan.employee_id == loan.employee_id, models.Loan.is_active == True).first()
    if active: raise HTTPException(400, "Active loan exists")
    new_loan = models.Loan(employee_id=loan.employee_id, total_amount=loan.total_amount, monthly_installment=loan.monthly_installment, remaining_amount=loan.total_amount, is_active=True)
    db.add(new_loan); db.commit()
    return {"message": "Loan Approved"}

# 🔥 NEW: EDIT LOAN ENDPOINT
@router.put("/loans/update/{loan_id}")
def update_loan_details(
    loan_id: int, 
    total_amount: float = Form(...), 
    monthly_installment: float = Form(...),
    db: Session = Depends(get_db)
):
    loan = db.query(models.Loan).filter(models.Loan.id == loan_id).first()
    if not loan: raise HTTPException(404, "Loan not found")
    
    # Update logic
    loan.total_amount = total_amount
    loan.monthly_installment = monthly_installment
    # Recalculate remaining based on what was already paid
    loan.remaining_amount = total_amount - loan.paid_amount
    
    if loan.remaining_amount <= 0:
        loan.is_active = False
    else:
        loan.is_active = True
        
    db.commit()
    return {"message": "Loan details updated successfully"}

# ==========================================
# 4. MONTHLY REGISTER (Auto Present Logic)
# ==========================================

@router.get("/attendance/register/{month}/{year}")
def get_monthly_attendance(month: str, year: int, db: Session = Depends(get_db)):
    from datetime import datetime
    try: month_idx = datetime.strptime(month, "%B").month
    except: return {"total_days": 30, "register": []}
    
    _, total_days = calendar.monthrange(year, month_idx)
    employees = db.query(models.Employee).filter(models.Employee.is_active == True).all()
    
    # Optimization: Fetch all logs once
    logs = db.query(models.Attendance).filter(
        extract('month', models.Attendance.date) == month_idx, 
        extract('year', models.Attendance.date) == year
    ).all()
    
    log_map = {(l.employee_id, l.date.day): l for l in logs}
    register = []

    for emp in employees:
        day_map = {}
        for d in range(1, total_days + 1):
            date_obj = date(year, month_idx, d)
            
            if (emp.id, d) in log_map:
                log = log_map[(emp.id, d)]
                if "Short" in log.status: status_code = f"SL-{int(log.short_leave_hours)}h"
                elif "Absent" in log.status: status_code = "A"
                elif "Sick" in log.status: status_code = "L"
                elif "Casual" in log.status: status_code = "CL"
                elif "Shutdown" in log.status: status_code = "OFF"
                else: status_code = "P"
            else:
                # 🔥 AUTO PRESENT LOGIC
                if date_obj.weekday() == 6: status_code = "H"
                elif date_obj > date.today(): status_code = "-"
                else: status_code = "P" # Auto Present
            
            day_map[d] = status_code
        
        register.append({
            "employee": emp, 
            "days": day_map,
            "summary": {
                "presents": list(day_map.values()).count("P"),
                "absents": list(day_map.values()).count("A"),
            }
        })
    return {"total_days": total_days, "register": register}

# --- 5. SINGLE EMPLOYEE CALENDAR (Auto Present Logic) ---
@router.get("/attendance/employee/{emp_id}/{month}/{year}")
def get_single_employee_calendar(emp_id: int, month: str, year: int, db: Session = Depends(get_db)):
    from datetime import datetime
    try: month_idx = datetime.strptime(month, "%B").month
    except: return {"error": "Invalid Month"}
    
    _, total_days = calendar.monthrange(year, month_idx)
    logs = db.query(models.Attendance).filter(
        models.Attendance.employee_id == emp_id,
        extract('month', models.Attendance.date) == month_idx,
        extract('year', models.Attendance.date) == year
    ).all()

    calendar_data = []
    summary = {"P": 0, "A": 0, "L": 0, "SL": 0}
    log_map = {log.date.day: log.status for log in logs}

    for day in range(1, total_days + 1):
        date_obj = date(year, month_idx, day)
        day_name = date_obj.strftime("%A")
        
        status = "Present"; status_code = "P"; color = "green" # Default
        
        if date_obj.weekday() == 6:
            status = "Holiday"; status_code = "H"; color = "gray"
        
        if day in log_map:
            db_status = log_map[day]
            status = db_status
            if "Absent" in db_status: status_code = "A"; color = "red"; summary["A"] += 1
            elif "Short" in db_status: status_code = "SL"; color = "yellow"; summary["SL"] += 1
            elif "Leave" in db_status: status_code = "L"; color = "purple"; summary["L"] += 1
            elif "Shutdown" in db_status: status_code = "OFF"; color = "blue"; summary["P"] += 1 # Paid
            else: summary["P"] += 1
        elif status_code == "P" and date_obj <= date.today():
            summary["P"] += 1 # Auto Present Count

        calendar_data.append({
            "day": day, "day_name": day_name[:3], "full_date": str(date_obj),
            "status": status, "code": status_code, "color": color
        })

    return {"calendar": calendar_data, "summary": summary}