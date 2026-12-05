from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy import select
from sqlalchemy.orm import Session

from app.database import get_db
from app.models import User
from app.schemas.auth import LoginRequest, LoginResponse, UserOut
from app.security.deps import require_user
from app.security.passwords import hash_password, verify_password
from app.security.tokens import create_token

router = APIRouter(prefix="/api/auth", tags=["auth"])
_DUMMY_HASH = hash_password("not-a-real-password")


@router.post("/login", response_model=LoginResponse)
def login(body: LoginRequest, db: Session = Depends(get_db)):
    user = db.scalar(select(User).where(User.email == body.email.strip().lower()))
    ok = verify_password(body.password, user.password_hash if user else _DUMMY_HASH)
    if not user or not ok:
        raise HTTPException(status.HTTP_401_UNAUTHORIZED, "Incorrect email or password.")
    return LoginResponse(
        access_token=create_token(user.id, user.role),
        user=UserOut(id=user.id, name=user.name, email=user.email, role=user.role),
    )


@router.get("/me", response_model=UserOut)
def me(user: User = Depends(require_user)):
    return UserOut(id=user.id, name=user.name, email=user.email, role=user.role)
