from pydantic import BaseModel
from datetime import date
from typing import Optional

# --- DAILY OPERATIONS ---
class ActionLog(BaseModel):
    employee_id: int
    action_type: str 
    date: date
    is_paid: bool = False

class AdvanceCreate(BaseModel):
    employee_id: int
    amount: float
    reason: str = "Casual Advance"

# --- LOANS ---
class LoanCreate(BaseModel):
    employee_id: int
    total_amount: float
    monthly_installment: float

# --- SALARY ---
class SalaryRequest(BaseModel):
    employee_id: int
    month: str
    year: int
    ot_hours: float
    short_leaves: int = 0
    casual_advance: float = 0.0
    other_deductions: float = 0.0

# --- AUTH ---
class Token(BaseModel):
    access_token: str
    token_type: str
    role: str
    username: str