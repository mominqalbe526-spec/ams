from sqlalchemy import Column, Integer, String, Float, Date, DateTime
from app.database import Base
from datetime import datetime

class ClinicalItem(Base):
    __tablename__ = "clinical_items"

    id = Column(Integer, primary_key=True, index=True)
    item_name = Column(String)  # e.g. Harpic, Dettol, LED Bulb
    category = Column(String)   # New: Cleaning, Hardware, Stationary
    quantity = Column(Float)
    unit = Column(String)       # Pcs, Bottles, Kg
    price = Column(Float)
    total_price = Column(Float)
    purchase_date = Column(Date, default=datetime.now().date)
    added_by = Column(String)