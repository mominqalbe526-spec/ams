from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session
from fastapi.security import OAuth2PasswordRequestForm
from datetime import timedelta
from typing import List
from pydantic import BaseModel

from app.database import get_db
from app.models import users as models
from app.utils import auth as utils

router = APIRouter(tags=["Authentication"])

# --- SCHEMAS ---
class UserCreate(BaseModel):
    username: str
    password: str
    role: str # 'admin', 'hr', 'canteen', 'transport'

class UserResponse(BaseModel):
    id: int
    username: str
    role: str
    class Config:
          rom_attributes = True

# --- LOGIN (Token Generation) ---
@router.post("/token")
def login(form_data: OAuth2PasswordRequestForm = Depends(), db: Session = Depends(get_db)):
    user = db.query(models.User).filter(models.User.username == form_data.username).first()
    if not user or not utils.verify_password(form_data.password, user.hashed_password):
        raise HTTPException(status_code=400, detail="Incorrect username or password")
    
    access_token = utils.create_access_token(data={"sub": user.username, "role": user.role})
    return {"access_token": access_token, "token_type": "bearer", "role": user.role}

# --- CREATE USER (For Admin Dashboard) ---
@router.post("/users/create")
def create_user(user: UserCreate, db: Session = Depends(get_db)):
    db_user = db.query(models.User).filter(models.User.username == user.username).first()
    if db_user:
        raise HTTPException(status_code=400, detail="Username already exists")
    
    hashed_pw = utils.get_password_hash(user.password)
    new_user = models.User(username=user.username, hashed_password=hashed_pw, role=user.role)
    db.add(new_user)
    db.commit()
    return {"message": "User created successfully"}

# --- LIST USERS (For Admin Dashboard) ---
@router.get("/users/list", response_model=List[UserResponse])
def get_users(db: Session = Depends(get_db)):
    return db.query(models.User).all()

# --- DELETE USER (For Admin Dashboard) ---
@router.delete("/users/{user_id}")
def delete_user(user_id: int, db: Session = Depends(get_db)):
    user = db.query(models.User).filter(models.User.id == user_id).first()
    if not user:
        raise HTTPException(status_code=404, detail="User not found")
    
    # Optional Safety: Don't allow deleting the last 'admin' if you want
    # if user.role == "admin": pass 

    db.delete(user)
    db.commit()
    return {"message": "User deleted"}