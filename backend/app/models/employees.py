from sqlalchemy import Column, Integer, String, Float, Date, Boolean, ForeignKey
from sqlalchemy.orm import relationship
from app.database import Base
import datetime

class Employee(Base):
    __tablename__ = "employees"

    id = Column(Integer, primary_key=True, index=True)
    token_no = Column(Integer, unique=True, index=True)
    
    # Personal Bio
    name = Column(String)
    father_name = Column(String, nullable=True)
    cnic = Column(String, unique=True)
    date_of_birth = Column(Date, nullable=True)
    gender = Column(String, default="Male")
    marital_status = Column(String, default="Single")
    kids_count = Column(Integer, default=0)
    
    # Contact
    address = Column(String, nullable=True)
    mobile_no = Column(String, nullable=True)
    email = Column(String, nullable=True)
    
    # Job & Service
    designation = Column(String)
    joining_date = Column(Date, nullable=True)
    contract_end_date = Column(Date, nullable=True)
    
    # Exit Info
    exit_date = Column(Date, nullable=True)
    exit_reason = Column(String, nullable=True)
    
    # IDs & Payment Info
    eobi_no = Column(String, nullable=True)
    ss_no = Column(String, nullable=True)
    
    # 🔥 NEW: Admin will set fixed EOBI amount manually here
    eobi_amount = Column(Float, default=0.0) 

    # Financials
    basic_salary = Column(Float, default=0.0)
    bank_name = Column(String, nullable=True)
    bank_account = Column(String, nullable=True)
    
    image_url = Column(String, nullable=True)
    is_active = Column(Boolean, default=True)
    
    # Relations
    salaries = relationship("SalarySlip", back_populates="employee")
    loans = relationship("Loan", back_populates="employee")
    attendance_logs = relationship("Attendance", back_populates="employee")
    cash_advances = relationship("CashAdvance", back_populates="employee")

class Loan(Base):
    __tablename__ = "loans"
    id = Column(Integer, primary_key=True, index=True)
    employee_id = Column(Integer, ForeignKey("employees.id"))
    total_amount = Column(Float)
    monthly_installment = Column(Float)
    paid_amount = Column(Float, default=0.0)
    remaining_amount = Column(Float)
    is_active = Column(Boolean, default=True)
    date_taken = Column(Date, default=datetime.date.today)
    employee = relationship("Employee", back_populates="loans")

class CashAdvance(Base):
    __tablename__ = "cash_advances"
    id = Column(Integer, primary_key=True, index=True)
    employee_id = Column(Integer, ForeignKey("employees.id"))
    amount = Column(Float)
    date_taken = Column(Date, default=datetime.date.today)
    reason = Column(String, nullable=True)
    is_deducted = Column(Boolean, default=False) 
    employee = relationship("Employee", back_populates="cash_advances")

class Attendance(Base):
    __tablename__ = "attendance"
    id = Column(Integer, primary_key=True, index=True)
    employee_id = Column(Integer, ForeignKey("employees.id"))
    date = Column(Date, default=datetime.date.today)
    status = Column(String) # Present, Absent, Short Leave, Shutdown
    is_paid_leave = Column(Boolean, default=False)
    
    # 🔥 NEW: Track Short Leave Hours (e.g., 1.5 hours)
    short_leave_hours = Column(Float, default=0.0)
    
    employee = relationship("Employee", back_populates="attendance_logs")

# 🔥 NEW: Shutdown Table
class Shutdown(Base):
    __tablename__ = "shutdowns"
    id = Column(Integer, primary_key=True, index=True)
    date = Column(Date, unique=True)
    reason = Column(String, default="Company Shutdown")

class SalarySlip(Base):
    __tablename__ = "salary_slips"
    id = Column(Integer, primary_key=True, index=True)
    employee_id = Column(Integer, ForeignKey("employees.id"))
    
    month = Column(String) 
    year = Column(Integer)
    
    # Stats
    total_days_in_month = Column(Integer, default=30)
    worked_days = Column(Float, default=30.0)
    absent_days = Column(Integer, default=0)
    short_leaves_count = Column(Integer, default=0) 
    
    # Money Fields
    gross_salary = Column(Float)
    
    bonus_amount = Column(Float, default=0.0)
    other_deductions = Column(Float, default=0.0)
    status = Column(String, default="Generated")
    
    ot_hours = Column(Float, default=0.0)
    ot_amount = Column(Float, default=0.0)
    
    # Deductions Breakdown
    loan_deduction = Column(Float, default=0.0)
    advance_deduction = Column(Float, default=0.0)
    eobi_amount = Column(Float, default=0.0)
    short_leave_deduction = Column(Float, default=0.0)
    
    net_payable = Column(Float)
    generated_on = Column(Date, default=datetime.date.today)
    
    employee = relationship("Employee", back_populates="salaries")