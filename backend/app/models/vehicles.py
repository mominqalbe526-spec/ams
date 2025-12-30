from sqlalchemy import Column, Integer, String, Float, Date, ForeignKey
from sqlalchemy.orm import relationship
from app.database import Base
from datetime import datetime

class Vehicle(Base):
    __tablename__ = "vehicles"

    id = Column(Integer, primary_key=True, index=True)
    make = Column(String)       # Toyota
    model = Column(String)      # Corolla
    plate_no = Column(String, unique=True)   # LEA-123
    driver_name = Column(String)
    
    current_odometer = Column(Integer, default=0) # Abhi meter kahan hai
    expected_average = Column(Float, default=12.0) # Company standard
    
    # Tracking for Alerts
    last_oil_change_km = Column(Integer, default=0)
    last_tuning_km = Column(Integer, default=0)
    last_tyre_change_km = Column(Integer, default=0)

    fuel_logs = relationship("FuelLog", back_populates="vehicle")
    maintenance_logs = relationship("MaintenanceLog", back_populates="vehicle")

class FuelLog(Base):
    __tablename__ = "vehicle_fuel_logs"

    id = Column(Integer, primary_key=True, index=True)
    vehicle_id = Column(Integer, ForeignKey("vehicles.id"))
    date = Column(Date, default=datetime.now().date)
    odometer = Column(Integer)  # Meter reading at pump
    liters = Column(Float)
    price = Column(Float)
    total_cost = Column(Float)
    calculated_average = Column(Float) # System khud nikalega
    
    vehicle = relationship("Vehicle", back_populates="fuel_logs")

class MaintenanceLog(Base):
    __tablename__ = "vehicle_maintenance_logs"

    id = Column(Integer, primary_key=True, index=True)
    vehicle_id = Column(Integer, ForeignKey("vehicles.id"))
    date = Column(Date, default=datetime.now().date)
    work_type = Column(String) # Oil Change, Tuning, Tyre, Repair
    cost = Column(Float)
    odometer = Column(Integer)
    workshop_name = Column(String)
    description = Column(String)
    
    vehicle = relationship("Vehicle", back_populates="maintenance_logs")