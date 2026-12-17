
import os
import sqlite3
from pathlib import Path
from datetime import datetime, timedelta, timezone

import jwt
from dotenv import load_dotenv
from fastapi import APIRouter, Depends, HTTPException
from fastapi.security import HTTPBearer, HTTPAuthorizationCredentials
from pydantic import BaseModel, Field
from pwdlib import PasswordHash

router = APIRouter(prefix="/auth", tags=["Authentication"])

BASE_DIR = Path(__file__).resolve().parent.parent
DB_PATH = BASE_DIR / "dataset" / "edupredict.db"

# Load private environment variables
load_dotenv(BASE_DIR / ".env")

SECRET_KEY = os.getenv("EDUPREDICT_SECRET")
ADMIN_USERNAME = os.getenv("EDUPREDICT_ADMIN")
ADMIN_PASSWORD = os.getenv("EDUPREDICT_PASSWORD")

if not SECRET_KEY or not ADMIN_USERNAME or not ADMIN_PASSWORD:
    raise RuntimeError(
        "Missing authentication environment variables. "
        "Configure EDUPREDICT_SECRET, EDUPREDICT_ADMIN "
        "and EDUPREDICT_PASSWORD in the root .env file."
    )

if len(SECRET_KEY) < 32:
    raise RuntimeError("EDUPREDICT_SECRET must be at least 32 characters.")

ALGORITHM = "HS256"
ACCESS_TOKEN_EXPIRE_MINUTES = 60

password_hash = PasswordHash.recommended()
security = HTTPBearer()


class StudentRegister(BaseModel):
    student_id: str = Field(min_length=3, max_length=30)
    student_name: str = Field(min_length=1, max_length=100)
    email: str = Field(min_length=5, max_length=150)
    password: str = Field(min_length=6, max_length=128)


class LoginInput(BaseModel):
    username: str
    password: str


def get_db():
    connection = sqlite3.connect(DB_PATH, timeout=10)
    connection.row_factory = sqlite3.Row
    return connection


def initialize_auth_table():
    with get_db() as connection:
        connection.execute("""
            CREATE TABLE IF NOT EXISTS auth_users (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                username TEXT UNIQUE NOT NULL,
                email TEXT UNIQUE NOT NULL,
                password_hash TEXT NOT NULL,
                role TEXT NOT NULL DEFAULT 'student',
                student_id TEXT UNIQUE,
                created_at TEXT DEFAULT CURRENT_TIMESTAMP
            )
        """)


initialize_auth_table()


def create_token(username, role, student_id=None):
    expire = datetime.now(timezone.utc) + timedelta(
        minutes=ACCESS_TOKEN_EXPIRE_MINUTES
    )

    payload = {
        "sub": username,
        "role": role,
        "student_id": student_id,
        "exp": expire,
    }

    return jwt.encode(payload, SECRET_KEY, algorithm=ALGORITHM)


@router.post("/register", status_code=201)
def register_student(data: StudentRegister):
    student_id = data.student_id.strip()
    student_name = data.student_name.strip()
    email = data.email.strip().lower()

    if not student_name or not email:
        raise HTTPException(
            status_code=400,
            detail="All fields are required"
        )

    try:
        with get_db() as connection:
            student = connection.execute("""
                SELECT Student_ID, Student_Name
                FROM students
                WHERE UPPER(REPLACE(Student_ID, ' ', '')) =
                      UPPER(REPLACE(?, ' ', ''))
            """, (student_id,)).fetchone()

            if not student:
                raise HTTPException(
                    status_code=404,
                    detail="Student ID not found. Contact your college."
                )

            if student["Student_Name"].strip().lower() != student_name.lower():
                raise HTTPException(
                    status_code=400,
                    detail="Student name does not match college record."
                )

            existing = connection.execute("""
                SELECT id FROM auth_users
                WHERE student_id = ? OR email = ?
            """, (student["Student_ID"], email)).fetchone()

            if existing:
                raise HTTPException(
                    status_code=409,
                    detail="Account already exists for this Student ID or email."
                )

            hashed = password_hash.hash(data.password)

            connection.execute("""
                INSERT INTO auth_users
                (username, email, password_hash, role, student_id)
                VALUES (?, ?, ?, 'student', ?)
            """, (
                student["Student_ID"],
                email,
                hashed,
                student["Student_ID"]
            ))

        return {
            "status": "success",
            "message": "Student account created. Please log in."
        }

    except HTTPException:
        raise
    except sqlite3.IntegrityError:
        raise HTTPException(
            status_code=409,
            detail="Student account or email already exists."
        )


@router.post("/login")
def login(data: LoginInput):
    username = data.username.strip()
    password = data.password

    # Admin login
    if username == ADMIN_USERNAME and password == ADMIN_PASSWORD:
        token = create_token(username, "admin")
        return {
            "access_token": token,
            "token_type": "bearer",
            "username": username,
            "role": "admin"
        }

    # Student login
    with get_db() as connection:
        user = connection.execute("""
            SELECT username, email, password_hash, role, student_id
            FROM auth_users
            WHERE LOWER(username) = LOWER(?) OR LOWER(email) = LOWER(?)
        """, (username, username)).fetchone()

    if not user or not password_hash.verify(
        password, user["password_hash"]
    ):
        raise HTTPException(
            status_code=401,
            detail="Invalid username or password"
        )

    token = create_token(
        user["username"],
        "student",
        user["student_id"]
    )

    return {
        "access_token": token,
        "token_type": "bearer",
        "username": user["username"],
        "student_id": user["student_id"],
        "role": "student"
    }


def get_current_user(
    credentials: HTTPAuthorizationCredentials = Depends(security)
):
    try:
        payload = jwt.decode(
            credentials.credentials,
            SECRET_KEY,
            algorithms=[ALGORITHM]
        )

        username = payload.get("sub")
        role = payload.get("role")

        if not username or role not in ["admin", "student"]:
            raise HTTPException(
                status_code=401,
                detail="Invalid user"
            )

        return {
            "username": username,
            "role": role,
            "student_id": payload.get("student_id")
        }

    except jwt.InvalidTokenError:
        raise HTTPException(
            status_code=401,
            detail="Invalid or expired token"
        )


def get_current_admin(user=Depends(get_current_user)):
    if user["role"] != "admin":
        raise HTTPException(
            status_code=403,
            detail="Admin access required"
        )
    return user


def get_current_student(user=Depends(get_current_user)):
    if user["role"] != "student":
        raise HTTPException(
            status_code=403,
            detail="Student access required"
        )
    return user
