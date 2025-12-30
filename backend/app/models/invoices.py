from sqlalchemy import Column, Integer, String, Float, Date, Boolean
from app.database import Base

class Invoice(Base):
    __tablename__ = "invoices"

    id = Column(Integer, primary_key=True, index=True)
    po_number = Column(String, default="")
    date = Column(Date)
    invoice_number = Column(String, unique=True, index=True)
    description = Column(String)
    
    # Financials
    base_amount = Column(Float, default=0.0)
    
    # Tax Addition (GST or PRL)
    tax_type = Column(String, default="GST") # 'GST' or 'PRL'
    tax_amount = Column(Float, default=0.0)
    
    # Gross Total (Base + Tax)
    gross_amount = Column(Float, default=0.0) 
    
    # Tax Deduction (WHT)
    wht_amount = Column(Float, default=0.0) # Ye minus hoga
    
    # Final Net (Gross - WHT)
    net_total = Column(Float, default=0.0)
    
    status = Column(String, default="Pending") # Received or Pending