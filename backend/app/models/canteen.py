from sqlalchemy import Column, Integer, String, Float, Date, DateTime, JSON, Time, Text
from app.database import Base
from datetime import datetime

# 1. DAILY INSPECTION CHECKLIST
class CanteenInspection(Base):
    __tablename__ = "canteen_inspections"

    id = Column(Integer, primary_key=True, index=True)
    date_time = Column(DateTime, default=datetime.now)
    inspector_name = Column(String)
    checks_data = Column(JSON) 
    remarks = Column(String, nullable=True)
    overall_status = Column(String)

# 2. CANTEEN STOCK / INVENTORY
class CanteenItem(Base):
    __tablename__ = "canteen_items"

    id = Column(Integer, primary_key=True, index=True)
    item_name = Column(String)
    quantity = Column(Float)
    unit = Column(String)
    price_per_unit = Column(Float)
    total_price = Column(Float)
    purchase_date = Column(Date, default=datetime.now().date)
    added_by = Column(String)

# 3. TEMPERATURE & QUALITY LOG
class TemperatureLog(Base):
    __tablename__ = "canteen_temperature_logs"

    id = Column(Integer, primary_key=True, index=True)
    date = Column(Date, default=datetime.now().date)
    time = Column(Time, default=datetime.now().time)
    
    deep_freezer_temp = Column(String, nullable=True)
    fridge_upper_temp = Column(String, nullable=True)
    fridge_lower_temp = Column(String, nullable=True)
    cooking_temp = Column(String, nullable=True)
    serving_temp = Column(String, nullable=True)
    washing_temp = Column(String, nullable=True)
    
    milk_lr = Column(String, nullable=True)
    milk_quality_percentage = Column(String, nullable=True) 
    
    checked_by = Column(String)
    remarks = Column(String, nullable=True)

# 4. INSTRUCTIONS
class CanteenInstruction(Base):
    __tablename__ = "canteen_instructions"

    id = Column(Integer, primary_key=True, index=True)
    instruction_text = Column(Text)
    added_date = Column(Date, default=datetime.now().date)
    is_active = Column(Integer, default=1)

# 5. CERTIFICATES (NEW TABLE)
class CanteenCertificate(Base):
    __tablename__ = "canteen_certificates"

    id = Column(Integer, primary_key=True, index=True)
    title = Column(String) # e.g., "Medical Cert - Ali"
    file_path = Column(String) # e.g., "uploads/medical_ali.pdf"
    upload_date = Column(Date, default=datetime.now().date)