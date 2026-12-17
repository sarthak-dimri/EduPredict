# EduPredict 🎓
### AI-Powered Student Academic Risk Prediction System

EduPredict is a machine learning-based web application that predicts students' academic risk using academic performance and study-related factors.

It helps administrators identify students who may need academic support through data-driven predictions and analytics.

## 📸 Project Screenshots

### 1. Login Page
![Login Page](screenshots/login.png)

### 2. Admin Dashboard
![Dashboard](screenshots/dashboard.png)

### 3. Student Records
![Student Records](screenshots/student-records.png)

### 4. AI Risk Prediction
![AI Prediction](screenshots/ai-prediction.png)

### 5. Analytics Dashboard
![Analytics](screenshots/analytics.png)

## 🚀 Key Features

- AI-based academic risk prediction (Low, Medium, High).
- Admin and Student authentication.
- Student registration and login.
- Student records management.
- Interactive analytics dashboard.
- CSV and PDF report exports.
- Role-based access control.
- Academic recommendations based on prediction results.

## 🛠️ Tech Stack

**Frontend:** React, TypeScript, Vite, Tailwind CSS, Recharts, Axios.

**Backend:** Python, FastAPI, SQLite.

**Machine Learning:** Scikit-learn, SVM, Pandas, NumPy, Joblib.

**Authentication:** JWT and Argon2 password hashing.

## 📁 Project Structure

```text
EduPredict/
├── backend/
│   ├── auth.py
│   └── main.py
├── frontend/
│   └── src/
├── dataset/
├── model/
│   └── best_model.pkl
├── screenshots/
├── utils/
├── app.py
├── requirements.txt
└── README.md
```

## ⚙️ Local Setup

### 1. Clone Repository

```bash
git clone https://github.com/sarthak-dimri/EduPredict.git
cd EduPredict
```

### 2. Backend Setup

```bash
python -m venv backend/venv
```

Activate on Windows:

```powershell
.\backend\venv\Scripts\Activate.ps1
```

Install dependencies:

```bash
pip install -r requirements.txt
```

Create a `.env` file in the root directory:

```env
EDUPREDICT_SECRET=your_secure_secret
EDUPREDICT_ADMIN=your_admin_username
EDUPREDICT_PASSWORD=your_admin_password
```

### 3. Run Backend

```bash
python -m uvicorn backend.main:app --reload --port 8000
```

API Documentation: http://127.0.0.1:8000/docs

### 4. Run Frontend

Open another terminal:

```bash
cd frontend
npm install
npm run dev
```

Application: http://localhost:5173

## 🔐 Security

- Secure password hashing using Argon2.
- JWT-based authentication.
- Role-based authorization.
- Environment-based secret management.

## 👨‍💻 Developer

**Sarthak Dimri**  
BCA (Artificial Intelligence & Data Science)  
Graphic Era Hill University

---

*EduPredict aims to support early identification of academic difficulties through machine learning and data-driven insights.*