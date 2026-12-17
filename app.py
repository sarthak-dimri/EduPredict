
import streamlit as st
import pandas as pd
import joblib
import sqlite3
import os
import plotly.express as px

# ================= PAGE CONFIG =================

st.set_page_config(
    page_title="EduPredict",
    page_icon="🎓",
    layout="wide"
)

DB_PATH = "dataset/edupredict.db"
CSV_PATH = "dataset/students.csv"
MODEL_PATH = "model/best_model.pkl"

FEATURES = [
    "Attendance",
    "Internal_Marks",
    "Study_Hours",
    "Assignment_Completion",
    "Previous_Backlogs"
]

# ================= STYLING =================

st.markdown("""
<style>
.stApp {
    background-color: #0b1120;
    color: #f1f5f9;
}
[data-testid="stSidebar"] {
    background-color: #111827;
}
h1, h2, h3, p, label {
    color: #f1f5f9 !important;
}
.metric-card {
    background: #172338;
    padding: 22px;
    border-radius: 12px;
    border: 1px solid #26364f;
    text-align: center;
}
.metric-card h2 {
    font-size: 30px;
}
.metric-card p {
    color: #94a3b8 !important;
}
</style>
""", unsafe_allow_html=True)


# ================= DATABASE =================

def get_connection():
    return sqlite3.connect(DB_PATH)


def initialize_database():

    os.makedirs("dataset", exist_ok=True)

    conn = get_connection()

    conn.execute("""
        CREATE TABLE IF NOT EXISTS students (
            Student_ID TEXT PRIMARY KEY,
            Student_Name TEXT NOT NULL,
            Attendance REAL NOT NULL,
            Internal_Marks REAL NOT NULL,
            Study_Hours REAL NOT NULL,
            Assignment_Completion REAL NOT NULL,
            Previous_Backlogs INTEGER NOT NULL,
            Risk_Level TEXT NOT NULL
        )
    """)

    conn.commit()

    count = conn.execute(
        "SELECT COUNT(*) FROM students"
    ).fetchone()[0]

    # Import CSV only if database is empty
    if count == 0 and os.path.exists(CSV_PATH):

        initial_data = pd.read_csv(CSV_PATH)

        required_columns = [
            "Student_ID",
            "Student_Name",
            *FEATURES,
            "Risk_Level"
        ]

        if all(col in initial_data.columns for col in required_columns):

            initial_data[required_columns].to_sql(
                "students",
                conn,
                if_exists="append",
                index=False
            )

    conn.commit()
    conn.close()


# ================= FETCH STUDENTS =================

def get_students():

    conn = get_connection()

    df = pd.read_sql_query(
        "SELECT * FROM students",
        conn
    )

    conn.close()

    # Correct numeric sorting of Student IDs
    if not df.empty:

        df["_ID_Number"] = pd.to_numeric(
            df["Student_ID"].str.extract(r"(\d+)")[0],
            errors="coerce"
        )

        df = df.sort_values(
            "_ID_Number",
            na_position="last"
        )

        df = df.drop(columns=["_ID_Number"])

    return df


# ================= AUTO ID GENERATION =================

def get_next_student_id():

    conn = get_connection()

    ids = pd.read_sql_query(
        "SELECT Student_ID FROM students",
        conn
    )

    conn.close()

    numbers = []

    for student_id in ids["Student_ID"]:

        student_id = str(student_id).strip().upper()

        if student_id.startswith("STU"):

            try:
                numbers.append(int(student_id[3:]))
            except ValueError:
                continue

    next_number = max(numbers, default=0) + 1

    return f"STU{next_number:03d}"


# ================= SAVE STUDENT =================

def save_student(record):

    conn = get_connection()

    try:

        conn.execute("""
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
            record["Student_ID"],
            record["Student_Name"],
            record["Attendance"],
            record["Internal_Marks"],
            record["Study_Hours"],
            record["Assignment_Completion"],
            record["Previous_Backlogs"],
            record["Risk_Level"]
        ))

        conn.commit()

        return True

    except sqlite3.IntegrityError:

        return False

    finally:

        conn.close()


# ================= INITIALIZE APP =================

if not os.path.exists(MODEL_PATH):
    st.error("Model not found. Please train the model first.")
    st.stop()

initialize_database()

model = joblib.load(MODEL_PATH)


# ================= SIDEBAR =================

st.sidebar.title("🎓 EduPredict")

st.sidebar.caption(
    "Student Academic Risk Prediction System"
)

page = st.sidebar.radio(
    "Navigation",
    [
        "Dashboard",
        "Add New Student",
        "Risk Prediction",
        "Student Records",
        "About Project"
    ]
)

st.sidebar.markdown("---")
st.sidebar.caption("Machine Learning Based Academic Analysis")


# ================= DASHBOARD =================

if page == "Dashboard":

    st.title("📊 Dashboard")

    st.write(
        "Overview of student academic performance and risk levels."
    )

    data = get_students()

    total = len(data)

    high = len(data[data["Risk_Level"] == "High Risk"])
    medium = len(data[data["Risk_Level"] == "Medium Risk"])
    low = len(data[data["Risk_Level"] == "Low Risk"])

    c1, c2, c3, c4 = st.columns(4)

    metrics = [
        (c1, "Total Students", total),
        (c2, "High Risk", high),
        (c3, "Medium Risk", medium),
        (c4, "Low Risk", low)
    ]

    for col, label, value in metrics:

        with col:

            st.markdown(
                f"""
                <div class="metric-card">
                    <p>{label}</p>
                    <h2>{value}</h2>
                </div>
                """,
                unsafe_allow_html=True
            )

    st.markdown("---")

    if not data.empty:

        col1, col2 = st.columns(2)

        with col1:

            st.subheader("Risk Distribution")

            risk_counts = (
                data["Risk_Level"]
                .value_counts()
                .reindex(
                    ["Low Risk", "Medium Risk", "High Risk"],
                    fill_value=0
                )
                .rename_axis("Risk Level")
                .reset_index(name="Students")
            )

            fig = px.pie(
                risk_counts,
                names="Risk Level",
                values="Students",
                hole=0.5,
                color="Risk Level",
                color_discrete_map={
                    "Low Risk": "#22c55e",
                    "Medium Risk": "#f59e0b",
                    "High Risk": "#ef4444"
                }
            )

            fig.update_layout(
                template="plotly_dark",
                paper_bgcolor="#0b1120"
            )

            st.plotly_chart(fig, use_container_width=True)

        with col2:

            st.subheader("Attendance vs Internal Marks")

            fig2 = px.scatter(
                data,
                x="Attendance",
                y="Internal_Marks",
                color="Risk_Level",
                hover_data=["Student_Name", "Student_ID"],
                color_discrete_map={
                    "Low Risk": "#22c55e",
                    "Medium Risk": "#f59e0b",
                    "High Risk": "#ef4444"
                }
            )

            fig2.update_layout(
                template="plotly_dark",
                paper_bgcolor="#0b1120"
            )

            st.plotly_chart(fig2, use_container_width=True)

        st.subheader("Recent Student Records")

        st.dataframe(
            data.tail(10).iloc[::-1],
            use_container_width=True,
            hide_index=True
        )

    else:

        st.info("No student records available yet.")


# ================= ADD NEW STUDENT =================

elif page == "Add New Student":

    st.title("➕ Add New Student")

    st.write(
        "Enter student details. Student ID is generated automatically."
    )

    next_id = get_next_student_id()

    st.text_input(
        "Next Available Student ID",
        value=next_id,
        disabled=True
    )

    with st.form("add_student_form"):

        student_name = st.text_input(
            "Student Name",
            placeholder="Enter full name"
        )

        col1, col2 = st.columns(2)

        with col1:

            attendance = st.number_input(
                "Attendance (%)",
                min_value=0,
                max_value=100,
                value=80
            )

            internal_marks = st.number_input(
                "Internal Marks (out of 30)",
                min_value=0,
                max_value=30,
                value=20
            )

            study_hours = st.number_input(
                "Daily Study Hours",
                min_value=0.0,
                max_value=12.0,
                value=4.0,
                step=0.5
            )

        with col2:

            assignment = st.number_input(
                "Assignment Completion (%)",
                min_value=0,
                max_value=100,
                value=80
            )

            backlogs = st.number_input(
                "Previous Backlogs",
                min_value=0,
                max_value=4,
                value=0
            )

        submitted = st.form_submit_button(
            "Predict & Save Student",
            use_container_width=True
        )

    if submitted:

        if not student_name.strip():

            st.error("Please enter Student Name.")

        else:

            student_id = get_next_student_id()

            input_data = pd.DataFrame([{
                "Attendance": attendance,
                "Internal_Marks": internal_marks,
                "Study_Hours": study_hours,
                "Assignment_Completion": assignment,
                "Previous_Backlogs": backlogs
            }], columns=FEATURES)

            prediction = model.predict(input_data)[0]

            record = {
                "Student_ID": student_id,
                "Student_Name": student_name.strip(),
                "Attendance": attendance,
                "Internal_Marks": internal_marks,
                "Study_Hours": study_hours,
                "Assignment_Completion": assignment,
                "Previous_Backlogs": backlogs,
                "Risk_Level": prediction
            }

            if save_student(record):

                st.success(
                    f"{student_name} successfully registered!"
                )

                st.write("Student ID:", student_id)

                if prediction == "Low Risk":
                    st.success("🟢 LOW RISK")

                elif prediction == "Medium Risk":
                    st.warning("🟡 MEDIUM RISK")

                else:
                    st.error("🔴 HIGH RISK")

                st.info(
                    f"Next available ID: {get_next_student_id()}"
                )

            else:

                st.error(
                    f"Student ID {student_id} already exists."
                )


# ================= RISK PREDICTION =================

elif page == "Risk Prediction":

    st.title("🤖 Risk Prediction")

    st.write(
        "Predict academic risk without saving a student record."
    )

    with st.form("prediction_form"):

        attendance = st.number_input(
            "Attendance (%)", 0, 100, 80
        )

        internal_marks = st.number_input(
            "Internal Marks (out of 30)", 0, 30, 20
        )

        study_hours = st.number_input(
            "Daily Study Hours", 0.0, 12.0, 4.0, step=0.5
        )

        assignment = st.number_input(
            "Assignment Completion (%)", 0, 100, 80
        )

        backlogs = st.number_input(
            "Previous Backlogs", 0, 4, 0
        )

        predict = st.form_submit_button(
            "Predict Risk",
            use_container_width=True
        )

    if predict:

        input_data = pd.DataFrame([{
            "Attendance": attendance,
            "Internal_Marks": internal_marks,
            "Study_Hours": study_hours,
            "Assignment_Completion": assignment,
            "Previous_Backlogs": backlogs
        }], columns=FEATURES)

        prediction = model.predict(input_data)[0]

        st.subheader("Prediction Result")

        if prediction == "Low Risk":
            st.success("🟢 LOW RISK")

        elif prediction == "Medium Risk":
            st.warning("🟡 MEDIUM RISK")

        else:
            st.error("🔴 HIGH RISK")

        st.info(
            "This is only a prediction. To save a student, "
            "use Add New Student."
        )


# ================= STUDENT RECORDS =================

elif page == "Student Records":

    st.title("👨‍🎓 Student Records")

    st.write(
        "Search and view all registered student records."
    )

    data = get_students()

    search = st.text_input(
        "Search by Name or Student ID",
        placeholder="Enter student name or ID..."
    )

    filtered_data = data.copy()

    if search.strip():

        search_value = search.strip().lower()

        filtered_data = data[
            data["Student_Name"].str.lower().str.contains(
                search_value, na=False
            )
            |
            data["Student_ID"].str.lower().str.contains(
                search_value, na=False
            )
        ]

    st.write(f"Total Students: **{len(data)}**")
    st.write(f"Students Found: **{len(filtered_data)}**")

    st.dataframe(
        filtered_data,
        use_container_width=True,
        hide_index=True
    )

    if not filtered_data.empty:

        csv = filtered_data.to_csv(
            index=False
        ).encode("utf-8")

        st.download_button(
            "⬇️ Download Student Records",
            data=csv,
            file_name="EduPredict_Student_Records.csv",
            mime="text/csv"
        )

    else:

        st.warning("No student found.")


# ================= ABOUT PROJECT =================

elif page == "About Project":

    st.title("📚 About EduPredict")

    st.write("""
    EduPredict is a Machine Learning based Student Academic
    Risk Prediction System.

    It analyzes academic performance and classifies students
    into Low Risk, Medium Risk and High Risk categories.
    """)

    st.subheader("Technology Stack")

    st.markdown("""
    - Python
    - Streamlit
    - Pandas
    - NumPy
    - Scikit-learn
    - Plotly
    - SQLite
    - Joblib
    """)

    st.subheader("Machine Learning Algorithms")

    st.markdown("""
    1. Logistic Regression
    2. Random Forest
    3. Support Vector Machine (SVM)
    """)

    st.subheader("Project Features")

    st.markdown("""
    - Student Academic Risk Prediction
    - Automatic Student ID Generation
    - Student Registration
    - SQLite Database Storage
    - Duplicate ID Protection
    - Student Search
    - Dashboard and Data Visualization
    - CSV Export
    """)

    st.info(
        "The project uses synthetic student data. "
        "Model performance on this dataset does not establish "
        "real-world prediction accuracy."
    )

    st.caption(
        "EduPredict | Student Academic Risk Prediction System"
    )
