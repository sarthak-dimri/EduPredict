
from pathlib import Path
import sqlite3
import io
import csv

import joblib
import pandas as pd

from fastapi import FastAPI, HTTPException, Depends
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import StreamingResponse
from pydantic import BaseModel, Field

from reportlab.lib import colors
from reportlab.lib.pagesizes import A4, landscape
from reportlab.lib.styles import getSampleStyleSheet
from reportlab.platypus import (
    SimpleDocTemplate,
    Paragraph,
    Spacer,
    Table,
    TableStyle,
)

from backend.auth import (
    router as auth_router,
    get_current_user,
    get_current_admin,
)


# ==========================================
# PROJECT CONFIGURATION
# ==========================================

BASE_DIR = Path(__file__).resolve().parent.parent
DB_PATH = BASE_DIR / "dataset" / "edupredict.db"
MODEL_PATH = BASE_DIR / "model" / "best_model.pkl"

FEATURES = [
    "Attendance",
    "Internal_Marks",
    "Study_Hours",
    "Assignment_Completion",
    "Previous_Backlogs",
]

app = FastAPI(
    title="EduPredict API",
    description="Student Academic Risk Prediction System",
    version="3.0.0",
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=[
        "http://localhost:5173",
        "http://127.0.0.1:5173",
    ],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(auth_router)


# ==========================================
# LOAD EXISTING ML MODEL
# ==========================================

try:
    model = joblib.load(MODEL_PATH)
except Exception as error:
    raise RuntimeError(f"Could not load ML model: {error}")


# ==========================================
# DATABASE CONNECTION
# ==========================================

def get_connection():
    if not DB_PATH.exists():
        raise RuntimeError(f"Database not found: {DB_PATH}")

    connection = sqlite3.connect(DB_PATH, timeout=10)
    connection.row_factory = sqlite3.Row
    return connection


# ==========================================
# INPUT VALIDATION
# ==========================================

class PredictionInput(BaseModel):
    Attendance: float = Field(ge=0, le=100)
    Internal_Marks: float = Field(ge=0, le=100)
    Study_Hours: float = Field(ge=0, le=24)
    Assignment_Completion: float = Field(ge=0, le=100)
    Previous_Backlogs: int = Field(ge=0)


class StudentInput(PredictionInput):
    Student_Name: str = Field(min_length=1, max_length=100)


# ==========================================
# RISK NORMALIZATION
# ==========================================

def normalize_risk(value):
    label = str(value).strip().lower()

    if "high" in label or label == "2":
        return "High Risk"

    if "medium" in label or label == "1":
        return "Medium Risk"

    if "low" in label or label == "0":
        return "Low Risk"

    return str(value)


# ==========================================
# ML PREDICTION
# ==========================================

def make_prediction(data):

    input_data = pd.DataFrame(
        [[
            data.Attendance,
            data.Internal_Marks,
            data.Study_Hours,
            data.Assignment_Completion,
            data.Previous_Backlogs,
        ]],
        columns=FEATURES,
    )

    prediction = model.predict(input_data)[0]
    risk = normalize_risk(prediction)

    confidence = None

    if hasattr(model, "predict_proba"):
        probabilities = model.predict_proba(input_data)[0]
        confidence = round(float(max(probabilities)) * 100, 2)

    return risk, confidence


# ==========================================
# ACADEMIC RECOMMENDATIONS
# ==========================================

def generate_recommendations(data):

    areas = []
    recommendations = []

    if data.Attendance < 75:
        areas.append("Attendance")
        recommendations.append(
            "Improve attendance and aim for at least 75%."
        )

    if data.Internal_Marks < 60:
        areas.append("Internal Marks")
        recommendations.append(
            "Revise important topics and practise weekly tests."
        )

    if data.Study_Hours < 2:
        areas.append("Study Hours")
        recommendations.append(
            "Build a consistent daily study routine."
        )

    if data.Assignment_Completion < 75:
        areas.append("Assignments")
        recommendations.append(
            "Complete pending assignments on time."
        )

    if data.Previous_Backlogs > 0:
        areas.append("Previous Backlogs")
        recommendations.append(
            "Prioritise clearing previous backlogs."
        )

    if not areas:
        areas.append("Maintain Performance")
        recommendations.append(
            "Maintain your academic routine and continue regular revision."
        )

    return areas, recommendations


# ==========================================
# HOME
# ==========================================

@app.get("/")
def home():

    return {
        "message": "EduPredict API is running",
        "status": "success",
        "version": "3.0.0",
    }


# ==========================================
# GET STUDENTS
# ADMIN: ALL STUDENTS
# STUDENT: OWN PROFILE ONLY
# ==========================================

@app.get("/students")
def get_students(user=Depends(get_current_user)):

    try:
        with get_connection() as connection:

            if user["role"] == "admin":

                rows = connection.execute("""
                    SELECT * FROM students
                    ORDER BY Student_ID
                """).fetchall()

            else:

                rows = connection.execute("""
                    SELECT * FROM students
                    WHERE Student_ID = ?
                """, (user["student_id"],)).fetchall()

        return [dict(row) for row in rows]

    except Exception as error:
        raise HTTPException(status_code=500, detail=str(error))


# ==========================================
# ANALYTICS - ADMIN ONLY
# ==========================================

@app.get("/analytics")
def get_analytics(user=Depends(get_current_admin)):

    try:
        with get_connection() as connection:

            total = connection.execute(
                "SELECT COUNT(*) FROM students"
            ).fetchone()[0]

            risk_rows = connection.execute("""
                SELECT Risk_Level, COUNT(*) AS count
                FROM students
                GROUP BY Risk_Level
            """).fetchall()

        risk_counts = {
            "Low Risk": 0,
            "Medium Risk": 0,
            "High Risk": 0,
        }

        for row in risk_rows:
            risk = normalize_risk(row["Risk_Level"])

            if risk in risk_counts:
                risk_counts[risk] = row["count"]

        return {
            "total_students": total,
            "low_risk": risk_counts["Low Risk"],
            "medium_risk": risk_counts["Medium Risk"],
            "high_risk": risk_counts["High Risk"],
        }

    except Exception as error:
        raise HTTPException(status_code=500, detail=str(error))


# ==========================================
# CSV REPORT - ADMIN ONLY
# ==========================================

@app.get("/reports/students/csv")
def export_students_csv(user=Depends(get_current_admin)):

    try:
        with get_connection() as connection:

            rows = connection.execute("""
                SELECT * FROM students
                ORDER BY Student_ID
            """).fetchall()

            columns = [
                description[0]
                for description in connection.execute(
                    "SELECT * FROM students LIMIT 0"
                ).description
            ]

        output = io.StringIO()
        writer = csv.writer(output)

        writer.writerow(columns)

        for row in rows:
            writer.writerow([row[column] for column in columns])

        csv_bytes = output.getvalue().encode("utf-8-sig")

        return StreamingResponse(
            io.BytesIO(csv_bytes),
            media_type="text/csv",
            headers={
                "Content-Disposition":
                    'attachment; filename="EduPredict_Student_Report.csv"'
            },
        )

    except Exception as error:
        raise HTTPException(status_code=500, detail=str(error))


# ==========================================
# PDF REPORT - ADMIN ONLY
# ==========================================

@app.get("/reports/students/pdf")
def export_students_pdf(user=Depends(get_current_admin)):

    try:
        with get_connection() as connection:

            rows = connection.execute("""
                SELECT * FROM students
                ORDER BY Student_ID
            """).fetchall()

            columns = [
                description[0]
                for description in connection.execute(
                    "SELECT * FROM students LIMIT 0"
                ).description
            ]

        total = len(rows)

        risk_counts = {
            "Low Risk": 0,
            "Medium Risk": 0,
            "High Risk": 0,
        }

        for row in rows:
            risk = normalize_risk(row["Risk_Level"])

            if risk in risk_counts:
                risk_counts[risk] += 1

        buffer = io.BytesIO()

        document = SimpleDocTemplate(
            buffer,
            pagesize=landscape(A4),
            rightMargin=25,
            leftMargin=25,
            topMargin=30,
            bottomMargin=30,
        )

        styles = getSampleStyleSheet()
        elements = []

        elements.append(Paragraph("EduPredict", styles["Title"]))

        elements.append(
            Paragraph(
                "Student Academic Risk Report",
                styles["Heading2"]
            )
        )

        elements.append(Spacer(1, 12))

        summary_data = [
            ["Total Students", "Low Risk", "Medium Risk", "High Risk"],
            [
                str(total),
                str(risk_counts["Low Risk"]),
                str(risk_counts["Medium Risk"]),
                str(risk_counts["High Risk"]),
            ],
        ]

        summary_table = Table(
            summary_data,
            colWidths=[180, 150, 150, 150],
        )

        summary_table.setStyle(TableStyle([
            ("BACKGROUND", (0, 0), (-1, 0), colors.HexColor("#172554")),
            ("TEXTCOLOR", (0, 0), (-1, 0), colors.white),
            ("BACKGROUND", (0, 1), (-1, 1), colors.HexColor("#EFF6FF")),
            ("GRID", (0, 0), (-1, -1), 0.5, colors.grey),
            ("ALIGN", (0, 0), (-1, -1), "CENTER"),
            ("PADDING", (0, 0), (-1, -1), 8),
        ]))

        elements.append(summary_table)
        elements.append(Spacer(1, 20))

        elements.append(
            Paragraph("Student Records", styles["Heading2"])
        )

        table_data = [columns]

        for row in rows:
            table_data.append([
                str(row[column]) if row[column] is not None else ""
                for column in columns
            ])

        available_width = landscape(A4)[0] - 50
        column_width = available_width / max(len(columns), 1)

        student_table = Table(
            table_data,
            repeatRows=1,
            colWidths=[column_width] * len(columns),
        )

        student_table.setStyle(TableStyle([
            ("BACKGROUND", (0, 0), (-1, 0), colors.HexColor("#172554")),
            ("TEXTCOLOR", (0, 0), (-1, 0), colors.white),
            ("GRID", (0, 0), (-1, -1), 0.4, colors.grey),
            ("FONTSIZE", (0, 0), (-1, -1), 7),
            ("ALIGN", (0, 0), (-1, -1), "CENTER"),
            ("VALIGN", (0, 0), (-1, -1), "MIDDLE"),
            ("ROWBACKGROUNDS", (0, 1), (-1, -1), [
                colors.white,
                colors.HexColor("#EFF6FF"),
            ]),
            ("PADDING", (0, 0), (-1, -1), 5),
        ]))

        elements.append(student_table)

        document.build(elements)
        buffer.seek(0)

        return StreamingResponse(
            buffer,
            media_type="application/pdf",
            headers={
                "Content-Disposition":
                    'attachment; filename="EduPredict_Student_Report.pdf"'
            },
        )

    except Exception as error:
        raise HTTPException(status_code=500, detail=str(error))


# ==========================================
# AI PREDICTION
# ADMIN + STUDENT
# ==========================================

@app.post("/predict")
def predict_student(
    data: PredictionInput,
    user=Depends(get_current_user)
):

    try:
        risk, confidence = make_prediction(data)
        areas, recommendations = generate_recommendations(data)

        return {
            "prediction": risk,
            "confidence": confidence,
            "areas_to_improve": areas,
            "recommendations": recommendations,
            "status": "success",
        }

    except Exception as error:
        raise HTTPException(status_code=500, detail=str(error))


# ==========================================
# ADD STUDENT - ADMIN ONLY
# ==========================================

@app.post("/students", status_code=201)
def register_student(
    data: StudentInput,
    user=Depends(get_current_admin)
):

    try:
        name = data.Student_Name.strip()

        if not name:
            raise HTTPException(
                status_code=400,
                detail="Student name cannot be empty."
            )

        risk, confidence = make_prediction(data)
        areas, recommendations = generate_recommendations(data)

        with get_connection() as connection:

            last_id = connection.execute("""
                SELECT MAX(
                    CAST(
                        REPLACE(
                            TRIM(SUBSTR(Student_ID, 4)),
                            ' ',
                            ''
                        ) AS INTEGER
                    )
                )
                FROM students
                WHERE UPPER(TRIM(Student_ID)) LIKE 'STU%'
            """).fetchone()[0]

            next_number = (last_id or 0) + 1
            student_id = f"STU{next_number:03d}"

            connection.execute("""
                INSERT INTO students (
                    Student_ID,
                    Student_Name,
                    Attendance,
                    Internal_Marks,
                    Study_Hours,
                    Assignment_Completion,
                    Previous_Backlogs,
                    Risk_Level
                )
                VALUES (?, ?, ?, ?, ?, ?, ?, ?)
            """, (
                student_id,
                name,
                data.Attendance,
                data.Internal_Marks,
                data.Study_Hours,
                data.Assignment_Completion,
                data.Previous_Backlogs,
                risk,
            ))

        return {
            "status": "success",
            "message": "Student registered successfully.",
            "student_id": student_id,
            "student_name": name,
            "prediction": risk,
            "confidence": confidence,
            "areas_to_improve": areas,
            "recommendations": recommendations,
        }

    except HTTPException:
        raise

    except sqlite3.IntegrityError:
        raise HTTPException(
            status_code=409,
            detail="Student ID already exists. Please try again."
        )

    except Exception as error:
        raise HTTPException(status_code=500, detail=str(error))


# ==========================================
# UPDATE STUDENT - ADMIN ONLY
# ==========================================

@app.put("/students/{student_id}")
def update_student(
    student_id: str,
    data: StudentInput,
    user=Depends(get_current_admin)
):

    try:
        name = data.Student_Name.strip()

        if not name:
            raise HTTPException(
                status_code=400,
                detail="Student name cannot be empty."
            )

        risk, confidence = make_prediction(data)
        areas, recommendations = generate_recommendations(data)

        with get_connection() as connection:

            existing = connection.execute(
                "SELECT Student_ID FROM students WHERE Student_ID = ?",
                (student_id,)
            ).fetchone()

            if not existing:
                raise HTTPException(
                    status_code=404,
                    detail="Student not found."
                )

            connection.execute("""
                UPDATE students
                SET
                    Student_Name = ?,
                    Attendance = ?,
                    Internal_Marks = ?,
                    Study_Hours = ?,
                    Assignment_Completion = ?,
                    Previous_Backlogs = ?,
                    Risk_Level = ?
                WHERE Student_ID = ?
            """, (
                name,
                data.Attendance,
                data.Internal_Marks,
                data.Study_Hours,
                data.Assignment_Completion,
                data.Previous_Backlogs,
                risk,
                student_id,
            ))

        return {
            "status": "success",
            "message": "Student updated successfully.",
            "student_id": student_id,
            "student_name": name,
            "prediction": risk,
            "confidence": confidence,
            "areas_to_improve": areas,
            "recommendations": recommendations,
        }

    except HTTPException:
        raise

    except Exception as error:
        raise HTTPException(status_code=500, detail=str(error))


# ==========================================
# DELETE STUDENT - ADMIN ONLY
# ==========================================

@app.delete("/students/{student_id}")
def delete_student(
    student_id: str,
    user=Depends(get_current_admin)
):

    try:
        with get_connection() as connection:

            existing = connection.execute(
                "SELECT Student_ID FROM students WHERE Student_ID = ?",
                (student_id,)
            ).fetchone()

            if not existing:
                raise HTTPException(
                    status_code=404,
                    detail="Student not found."
                )

            connection.execute(
                "DELETE FROM students WHERE Student_ID = ?",
                (student_id,)
            )

            # Also remove linked student login
            connection.execute(
                "DELETE FROM auth_users WHERE student_id = ?",
                (student_id,)
            )

        return {
            "status": "success",
            "message": "Student deleted successfully.",
            "student_id": student_id,
        }

    except HTTPException:
        raise

    except Exception as error:
        raise HTTPException(status_code=500, detail=str(error))
