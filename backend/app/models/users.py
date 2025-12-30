from sqlalchemy import Column, Integer, String, Boolean
from app.database import Base

class User(Base):
    __tablename__ = "users"

    id = Column(Integer, primary_key=True, index=True)
    username = Column(String, unique=True, index=True) # e.g. "admin" or "supervisor1"
    full_name = Column(String)
    hashed_password = Column(String)
    role = Column(String, default="viewer") # "admin", "supervisor", "viewer"
    is_active = Column(Boolean, default=True)