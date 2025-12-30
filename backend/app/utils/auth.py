from passlib.context import CryptContext
from datetime import datetime, timedelta
from jose import JWTError, jwt
from typing import Optional
from pydantic import BaseModel

# SECRET SETTINGS (Production ma env file use krni chahye)
SECRET_KEY = "YOUR_SUPER_SECRET_KEY_12345" # Isy change kr skty hain
ALGORITHM = "HS256"
ACCESS_TOKEN_EXPIRE_MINUTES = 300 # Token 5 ghanty chaly ga

# Password Hashing Setup
pwd_context = CryptContext(schemes=["bcrypt"], deprecated="auto")

# Schema for Token Data
class BaseModel(BaseModel):
    pass

def verify_password(plain_password, hashed_password):
    """Check if entered password matches the hash"""
    return pwd_context.verify(plain_password, hashed_password)

def get_password_hash(password):
    """Convert password to hash"""
    return pwd_context.hash(password)

def create_access_token(data: dict, expires_delta: Optional[timedelta] = None):
    """Generate JWT Token"""
    to_encode = data.copy()
    if expires_delta:
        expire = datetime.utcnow() + expires_delta
    else:
        expire = datetime.utcnow() + timedelta(minutes=ACCESS_TOKEN_EXPIRE_MINUTES)
    
    to_encode.update({"exp": expire})
    encoded_jwt = jwt.encode(to_encode, SECRET_KEY, algorithm=ALGORITHM)
    return encoded_jwt