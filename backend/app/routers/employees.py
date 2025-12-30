from fastapi import APIRouter, Depends, HTTPException, UploadFile, File, Form
from sqlalchemy.orm import Session, joinedload
from sqlalchemy import extract, func
from typing import Optional
from datetime import date
import shutil
import calendar
from dateutil.relativedelta import relativedelta # Date math k liye

from app.database import get_db
from app.models import employees as models
from app.schemas import ActionLog, AdvanceCreate, LoanCreate

router = APIRouter(tags=["Employees & Daily Ops"])

# --- CONSTANTS: LEAVE QUOTA ---
# Yeh company ki policy define karta hai
LEAVE_QUOTA = {
    "sick_leave": 8,
    "casual_leave": 10,
    "annual_leave": 14
}

# --- HELPER FUNCTION: Status Text Mapping ---
def get_status_text(action_type):
    mapping = {
        'short_leave': "Short Leave", 
        'absent': "Absent (Unpaid)", 
        'sick_leave': "Sick Leave", 
        'casual_leave': "Casual Leave",
        'annual_leave': "Annual Leave",
        'present': "Present"
    }
    return mapping.get(action_type, "Present")

# ==========================================
# 1. EMPLOYEE MANAGEMENT (CRUD)
# ==========================================

@router.get("/employees/")
def read_employees(db: Session = Depends(get_db)):
    # Sirf Active Employees layen aur unke LOANS bhi sath layen
    return db.query(models.Employee).filter(models.Employee.is_active == True).options(joinedload(models.Employee.loans)).all()

@router.post("/employees/")
def create_employee(
    token_no: int = Form(...), name: str = Form(...), cnic: str = Form(...), designation: str = Form(...),
    father_name: Optional[str] = Form(None), gender: str = Form("Male"), 
    marital_status: str = Form("Single"), kids_count: int = Form(0),
    email: Optional[str] = Form(None), address: Optional[str] = Form(None),
    mobile_no: Optional[str] = Form(None), eobi_no: Optional[str] = Form(None), ss_no: Optional[str] = Form(None),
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

    # 10 Saal ka Contract Auto-Calculate karein
    contract_end = None
    if joining_date:
        contract_end = joining_date + relativedelta(years=10)

    new_emp = models.Employee(
        token_no=token_no, name=name, cnic=cnic, designation=designation, father_name=father_name,
        gender=gender, marital_status=marital_status, kids_count=kids_count, email=email,
        address=address, mobile_no=mobile_no, eobi_no=eobi_no, ss_no=ss_no,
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
    basic_salary: float = Form(...), bank_name: Optional[str] = Form(None), bank_account: Optional[str] = Form(None),
    joining_date: Optional[date] = Form(None), date_of_birth: Optional[date] = Form(None),
    file: UploadFile = File(None), db: Session = Depends(get_db)
):
    emp = db.query(models.Employee).filter(models.Employee.id == emp_id).first()
    if not emp: raise HTTPException(404, detail="Employee not found")
    
    # Update Fields
    emp.token_no = token_no; emp.name = name; emp.cnic = cnic; emp.designation = designation
    emp.father_name = father_name; emp.gender = gender; emp.marital_status = marital_status
    emp.kids_count = kids_count; emp.email = email; emp.address = address; emp.mobile_no = mobile_no
    emp.eobi_no = eobi_no; emp.ss_no = ss_no; emp.basic_salary = basic_salary
    emp.bank_name = bank_name; emp.bank_account = bank_account
    emp.joining_date = joining_date; emp.date_of_birth = date_of_birth
    
    # Re-calculate expiry if joining date changed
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
    
    emp.is_active = False # Soft Delete
    emp.exit_date = date.today()
    emp.exit_reason = reason
    
    db.commit()
    return {"message": f"Employee marked as {reason}"}

# ==========================================
# 2. SMART ATTENDANCE & LEAVE QUOTA
# ==========================================

@router.get("/attendance/stats/{emp_id}/{year}")
def get_leave_stats(emp_id: int, year: int, db: Session = Depends(get_db)):
    # Database se count nikalo k is saal kitni chuttiyan li hain
    stats = db.query(
        models.Attendance.status, 
        func.count(models.Attendance.id)
    ).filter(
        models.Attendance.employee_id == emp_id,
        extract('year', models.Attendance.date) == year
    ).group_by(models.Attendance.status).all()

    # Dictionary mein convert karein
    usage = {s[0]: s[1] for s in stats}
    
    return {
        "sick": {
            "total": LEAVE_QUOTA["sick_leave"], 
            "used": usage.get("Sick Leave", 0),
            "remaining": LEAVE_QUOTA["sick_leave"] - usage.get("Sick Leave", 0)
        },
        "casual": {
            "total": LEAVE_QUOTA["casual_leave"], 
            "used": usage.get("Casual Leave", 0),
            "remaining": LEAVE_QUOTA["casual_leave"] - usage.get("Casual Leave", 0)
        },
        "annual": {
            "total": LEAVE_QUOTA["annual_leave"], 
            "used": usage.get("Annual Leave", 0),
            "remaining": LEAVE_QUOTA["annual_leave"] - usage.get("Annual Leave", 0)
        }
    }

@router.post("/daily/attendance")
def mark_attendance(data: ActionLog, db: Session = Depends(get_db)):
    # Pehle check karein agar aaj ki attendance pehle se lagi hai
    exists = db.query(models.Attendance).filter(
        models.Attendance.employee_id == data.employee_id, 
        models.Attendance.date == data.date
    ).first()
    
    status_text = get_status_text(data.action_type)

    if exists: 
        # Update existing record
        exists.status = status_text
        exists.is_paid_leave = data.is_paid
        db.commit()
        return {"message": "Attendance Updated Successfully"}
    
    # Create new record
    new_log = models.Attendance(
        employee_id=data.employee_id, 
        date=data.date, 
        status=status_text, 
        is_paid_leave=data.is_paid
    )
    db.add(new_log); db.commit()
    return {"message": "Attendance Saved"}

@router.post("/daily/advance")
def give_casual_advance(data: AdvanceCreate, db: Session = Depends(get_db)):
    new_adv = models.CashAdvance(employee_id=data.employee_id, amount=data.amount, reason=data.reason, is_deducted=False)
    db.add(new_adv); db.commit()
    return {"message": "Advance Issued"}

# ==========================================
# 3. LOAN MANAGEMENT
# ==========================================

@router.post("/loans/apply")
def apply_loan(loan: LoanCreate, db: Session = Depends(get_db)):
    active = db.query(models.Loan).filter(models.Loan.employee_id == loan.employee_id, models.Loan.is_active == True).first()
    if active: raise HTTPException(400, "Active loan exists")
    new_loan = models.Loan(employee_id=loan.employee_id, total_amount=loan.total_amount, monthly_installment=loan.monthly_installment, remaining_amount=loan.total_amount, is_active=True)
    db.add(new_loan); db.commit()
    return {"message": "Loan Approved"}

# ==========================================
# 4. MONTHLY REGISTER REPORT
# ==========================================

@router.get("/attendance/register/{month}/{year}")
def get_monthly_attendance(month: str, year: int, db: Session = Depends(get_db)):
    from datetime import datetime
    try: month_idx = datetime.strptime(month, "%B").month
    except: return {"total_days": 30, "register": []}
    
    _, total_days = calendar.monthrange(year, month_idx)
    employees = db.query(models.Employee).filter(models.Employee.is_active == True).all()
    register = []

    for emp in employees:
        logs = db.query(models.Attendance).filter(models.Attendance.employee_id == emp.id, extract('month', models.Attendance.date) == month_idx, extract('year', models.Attendance.date) == year).all()
        day_map = {}
        
        # Default sabko Present (P) ya Holiday (H) mark karein
        for d in range(1, total_days + 1):
            date_obj = date(year, month_idx, d)
            day_map[d] = "H" if date_obj.weekday() == 6 else "P"
            
        # Asli logs se overwrite karein
        for log in logs:
            status_code = "P"
            if "Short" in log.status: status_code = "SL"
            elif "Absent" in log.status: status_code = "A"
            elif "Sick" in log.status: status_code = "L"
            elif "Casual" in log.status: status_code = "CL"
            elif "Annual" in log.status: status_code = "AL"
            
            day_map[log.date.day] = status_code
        
        register.append({
            "employee": emp, 
            "days": day_map, 
            "summary": {
                "presents": list(day_map.values()).count("P"),
                "absents": list(day_map.values()).count("A"),
                "short_leaves": list(day_map.values()).count("SL")
            }
        })
    return {"total_days": total_days, "register": register}
    # ... (Upar wala code same rahega) ...

# --- 5. SINGLE EMPLOYEE MONTHLY CALENDAR (NEW) ---
@router.get("/attendance/employee/{emp_id}/{month}/{year}")
def get_single_employee_calendar(emp_id: int, month: str, year: int, db: Session = Depends(get_db)):
    from datetime import datetime
    try: month_idx = datetime.strptime(month, "%B").month
    except: return {"error": "Invalid Month"}
    
    # 1. Mahine ke din nikalo
    _, total_days = calendar.monthrange(year, month_idx)
    
    # 2. Sirf us employee ke logs nikalo
    logs = db.query(models.Attendance).filter(
        models.Attendance.employee_id == emp_id,
        extract('month', models.Attendance.date) == month_idx,
        extract('year', models.Attendance.date) == year
    ).all()

    # 3. Calendar Data Banao
    calendar_data = []
    summary = {"P": 0, "A": 0, "L": 0, "SL": 0}

    # Map existing logs
    log_map = {log.date.day: log.status for log in logs}

    for day in range(1, total_days + 1):
        date_obj = date(year, month_idx, day)
        day_name = date_obj.strftime("%A") # Monday, Tuesday...
        
        # Default Status
        status = "Present" # Assume present logic or Empty
        status_code = "P"
        color = "green"
        
        # Weekend Logic
        if date_obj.weekday() == 6: # Sunday
            status = "Holiday"
            status_code = "H"
            color = "gray"
        
        # Override if log exists
        if day in log_map:
            db_status = log_map[day]
            status = db_status
            if "Absent" in db_status: 
                status_code = "A"; color = "red"; summary["A"] += 1
            elif "Short" in db_status: 
                status_code = "SL"; color = "yellow"; summary["SL"] += 1
            elif "Leave" in db_status: 
                status_code = "L"; color = "purple"; summary["L"] += 1
            else:
                summary["P"] += 1 # Present
        elif status_code == "P" and date_obj <= date.today():
             # Agar log nahi hai aur din guzar chuka hai to Present maano
             summary["P"] += 1

        calendar_data.append({
            "day": day,
            "day_name": day_name[:3], # Mon, Tue
            "full_date": str(date_obj),
            "status": status,
            "code": status_code,
            "color": color
        })

    return {"calendar": calendar_data, "summary": summary}