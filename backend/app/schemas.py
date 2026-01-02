from pydantic import BaseModel
from datetime import date
from typing import Optional

# --- DAILY OPERATIONS (Fixed) ---
class ActionLog(BaseModel):
    employee_id: int
    action_type: str 
    date: date
    is_paid: bool = False
    # 🔥 FIXED: Yeh pehly missing tha, is liye 0 aa rha tha
    short_leave_hours: float = 0.0 

class AdvanceCreate(BaseModel):
    employee_id: int
    amount: float
    reason: str = "Casual Advance"

# --- LOANS ---
class LoanCreate(BaseModel):
    employee_id: int
    total_amount: float
    monthly_installment: float

class ShutdownCreate(BaseModel):
    date: date
    reason: str = "Company Shutdown"

# --- SALARY ---
class SalaryRequest(BaseModel):
    employee_id: int
    month: str
    year: int
    ot_hours: float
    short_leave_hours: float = 0.0
    casual_advance: float = 0.0
    other_deductions: float = 0.0

# --- AUTH ---
class Token(BaseModel):
    access_token: str
    token_type: str
    role: str
    username: str