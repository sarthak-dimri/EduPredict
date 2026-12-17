
import { useEffect, useMemo, useState } from "react";
import axios from "axios";
import {
  LayoutDashboard, Users, BrainCircuit, ChartNoAxesCombined,
  Settings, Search, GraduationCap, AlertTriangle,
  Activity, RefreshCw, Plus, Save, Sparkles, Eye,
  Pencil, Trash2, ArrowLeft, X, BookOpen, Target,
  FileSpreadsheet, FileText, LogOut, Lock, User
} from "lucide-react";
import {
  ResponsiveContainer, PieChart, Pie, Cell, Tooltip,
  BarChart, Bar, XAxis, YAxis, CartesianGrid
} from "recharts";

const API = import.meta.env.VITE_API_URL || "http://127.0.0.1:8000";const TOKEN_KEY = "edupredict_token";
const ROLE_KEY = "edupredict_role";
const USER_KEY = "edupredict_user";

const api = axios.create({ baseURL: API });

api.interceptors.request.use((config) => {
  const token = localStorage.getItem(TOKEN_KEY);
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});

type Role = "admin" | "student";

type Student = {
  Student_ID: string;
  Student_Name: string;
  Attendance: number;
  Internal_Marks: number;
  Study_Hours: number;
  Assignment_Completion: number;
  Previous_Backlogs: number;
  Risk_Level: string;
};

type FormData = {
  Student_Name: string;
  Attendance: number;
  Internal_Marks: number;
  Study_Hours: number;
  Assignment_Completion: number;
  Previous_Backlogs: number;
};

type Prediction = {
  prediction?: string;
  confidence?: number;
  areas_to_improve?: string[];
  recommendations?: string[];
  Student_ID?: string;
  Student_Name?: string;
};

const initialForm: FormData = {
  Student_Name: "",
  Attendance: 75,
  Internal_Marks: 65,
  Study_Hours: 3,
  Assignment_Completion: 80,
  Previous_Backlogs: 0,
};

const COLORS = ["#10b981", "#f59e0b", "#f43f5e"];

const inputClass =
  "mt-2 w-full rounded-xl border border-white/10 bg-[#0c1424] px-4 py-3 text-white outline-none focus:border-indigo-400";

function normalizeRisk(value: string) {
  const risk = String(value).toLowerCase();
  if (risk.includes("low") || risk === "0") return "Low";
  if (risk.includes("medium") || risk === "1") return "Medium";
  if (risk.includes("high") || risk === "2") return "High";
  return value;
}

function RiskBadge({ risk }: { risk: string }) {
  const value = normalizeRisk(risk);
  const color =
    value === "Low"
      ? "bg-emerald-500/10 text-emerald-400"
      : value === "Medium"
      ? "bg-amber-500/10 text-amber-400"
      : "bg-rose-500/10 text-rose-400";

  return (
    <span className={`rounded-full px-3 py-1 text-xs font-semibold ${color}`}>
      {value} Risk
    </span>
  );
}

// ==========================================
// LOGIN + STUDENT SIGNUP
// ==========================================

function LoginScreen({ onLogin }: { onLogin: (data: any) => void }) {
  const [mode, setMode] = useState<"login" | "register">("login");
  const [role, setRole] = useState<Role>("admin");
  const [username, setUsername] = useState("");
  const [studentId, setStudentId] = useState("");
  const [studentName, setStudentName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError("");
    setSuccess("");

    try {
      if (mode === "register") {
        await axios.post(`${API}/auth/register`, {
          student_id: studentId.trim(),
          student_name: studentName.trim(),
          email: email.trim(),
          password,
        });

        setSuccess("Account created successfully! Please login.");
        setMode("login");
        setRole("student");
        setUsername(email.trim());
        setPassword("");
      } else {
        const response = await axios.post(`${API}/auth/login`, {
          username: role === "admin" ? username.trim() : username.trim(),
          password,
        });

        if (response.data.role !== role) {
          throw new Error("Please select the correct account type.");
        }

        onLogin(response.data);
      }
    } catch (err: any) {
      setError(
        err.response?.data?.detail ||
        err.message ||
        "Something went wrong."
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="flex min-h-screen items-center justify-center bg-[#080d19] px-5 py-8 text-white">
      <div className="w-full max-w-md rounded-3xl border border-white/10 bg-[#111b2d] p-8 shadow-2xl">
        <div className="mb-7 text-center">
          <div className="mx-auto mb-4 flex h-16 w-16 items-center justify-center rounded-2xl bg-indigo-500">
            <BrainCircuit size={32} />
          </div>
          <h1 className="text-3xl font-bold">EduPredict</h1>
          <p className="mt-2 text-sm text-slate-400">
            Student Academic Risk Prediction System
          </p>
        </div>

        <div className="mb-6 grid grid-cols-2 gap-2 rounded-xl bg-[#0c1424] p-1">
          <button
            type="button"
            onClick={() => { setMode("login"); setError(""); setSuccess(""); }}
            className={`rounded-lg py-2 text-sm ${mode === "login" ? "bg-indigo-500" : "text-slate-400"}`}
          >
            Login
          </button>
          <button
            type="button"
            onClick={() => { setMode("register"); setRole("student"); setError(""); setSuccess(""); }}
            className={`rounded-lg py-2 text-sm ${mode === "register" ? "bg-indigo-500" : "text-slate-400"}`}
          >
            Student Signup
          </button>
        </div>

        {mode === "login" && (
          <div className="mb-5">
            <h2 className="mb-3 font-semibold">Select Portal</h2>
            <div className="grid grid-cols-2 gap-2">
              {(["admin", "student"] as const).map((r) => (
                <button
                  type="button"
                  key={r}
                  onClick={() => { setRole(r); setError(""); }}
                  className={`rounded-xl border py-3 text-sm font-semibold capitalize ${
                    role === r
                      ? "border-indigo-400 bg-indigo-500/15 text-indigo-300"
                      : "border-white/10 text-slate-400"
                  }`}
                >
                  {r === "admin" ? "Admin Login" : "Student Login"}
                </button>
              ))}
            </div>
          </div>
        )}

        <form onSubmit={submit} className="space-y-4">
          {mode === "register" ? (
            <>
              <label className="block text-sm text-slate-300">
                College Student ID
                <input
                  required
                  value={studentId}
                  onChange={(e) => setStudentId(e.target.value)}
                  placeholder="e.g. STU496"
                  className={inputClass}
                />
              </label>

              <label className="block text-sm text-slate-300">
                Full Name
                <input
                  required
                  value={studentName}
                  onChange={(e) => setStudentName(e.target.value)}
                  placeholder="College registered name"
                  className={inputClass}
                />
              </label>

              <label className="block text-sm text-slate-300">
                Email
                <input
                  required
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="Enter email"
                  className={inputClass}
                />
              </label>
            </>
          ) : (
            <label className="block text-sm text-slate-300">
              {role === "admin" ? "Admin Username" : "Email or Student ID"}
              <div className="relative">
                <User className="absolute left-4 top-5 text-slate-500" size={18} />
                <input
                  required
                  value={username}
                  onChange={(e) => setUsername(e.target.value)}
                  placeholder={role === "admin" ? "Enter admin username" : "Enter email or STU496"}
                  className={`${inputClass} pl-11`}
                />
              </div>
            </label>
          )}

          <label className="block text-sm text-slate-300">
            Password
            <div className="relative">
              <Lock className="absolute left-4 top-5 text-slate-500" size={18} />
              <input
                required
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Enter password"
                className={`${inputClass} pl-11`}
              />
            </div>
          </label>

          {error && (
            <div className="rounded-xl border border-rose-500/30 bg-rose-500/10 p-3 text-sm text-rose-300">
              {error}
            </div>
          )}

          {success && (
            <div className="rounded-xl border border-emerald-500/30 bg-emerald-500/10 p-3 text-sm text-emerald-300">
              {success}
            </div>
          )}

          <button
            type="submit"
            disabled={loading}
            className="w-full rounded-xl bg-indigo-500 py-3 font-semibold hover:bg-indigo-400 disabled:opacity-50"
          >
            {loading
              ? "Please wait..."
              : mode === "register"
              ? "Create Student Account"
              : "Login to EduPredict"}
          </button>
        </form>

        <p className="mt-7 text-center text-xs text-slate-500">
          EduPredict AI · Secure Portal
        </p>
      </div>
    </div>
  );
}

// ==========================================
// MAIN APPLICATION
// ==========================================

function App() {
  const [token, setToken] = useState(
    () => localStorage.getItem(TOKEN_KEY) || ""
  );

  const [role, setRole] = useState(
    () => localStorage.getItem(ROLE_KEY) || ""
  );

  const [loggedUser, setLoggedUser] = useState(
    () => localStorage.getItem(USER_KEY) || ""
  );

  const [students, setStudents] = useState<Student[]>([]);
  const [analytics, setAnalytics] = useState({
    total_students: 0,
    low_risk: 0,
    medium_risk: 0,
    high_risk: 0,
  });

  const [page, setPage] = useState("Dashboard");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");
  const [search, setSearch] = useState("");

  const [form, setForm] = useState<FormData>(initialForm);
  const [prediction, setPrediction] = useState<Prediction | null>(null);
  const [saving, setSaving] = useState(false);

  const [selectedStudent, setSelectedStudent] = useState<Student | null>(null);
  const [editing, setEditing] = useState(false);
  const [editForm, setEditForm] = useState<FormData>(initialForm);
  const [deleting, setDeleting] = useState(false);
  const [exporting, setExporting] = useState("");

  const isAdmin = role === "admin";
  const isStudent = role === "student";

  const myStudent = students[0] || null;

  const handleLogin = (data: any) => {
    localStorage.setItem(TOKEN_KEY, data.access_token);
    localStorage.setItem(ROLE_KEY, data.role);
    localStorage.setItem(USER_KEY, data.username || "");

    setToken(data.access_token);
    setRole(data.role);
    setLoggedUser(data.username || "");
    setPage("Dashboard");
    setMessage("");
    setError("");
  };

  const handleLogout = () => {
    localStorage.removeItem(TOKEN_KEY);
    localStorage.removeItem(ROLE_KEY);
    localStorage.removeItem(USER_KEY);

    setToken("");
    setRole("");
    setLoggedUser("");
    setStudents([]);
    setSelectedStudent(null);
    setPrediction(null);
    setPage("Dashboard");
    setMessage("");
    setError("");
  };

  const fetchData = async () => {
    if (!token) return;

    setLoading(true);
    setError("");

    try {
      const s = await api.get("/students");
      setStudents(s.data);

      if (role === "admin") {
        const a = await api.get("/analytics");
        setAnalytics(a.data);
      } else if (role === "student" && s.data[0]) {
        const student = s.data[0];
        setForm({
          Student_Name: student.Student_Name,
          Attendance: Number(student.Attendance),
          Internal_Marks: Number(student.Internal_Marks),
          Study_Hours: Number(student.Study_Hours),
          Assignment_Completion: Number(student.Assignment_Completion),
          Previous_Backlogs: Number(student.Previous_Backlogs),
        });
      }
    } catch (e: any) {
      if (e.response?.status === 401) {
        handleLogout();
      } else {
        setError(
          e.response?.data?.detail ||
          "Backend connection failed. Please check the server."
        );
      }
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (token) fetchData();
  }, [token, role]);

  const exportReport = async (format: "csv" | "pdf") => {
    if (!isAdmin) return;

    setExporting(format);
    setMessage("");

    try {
      const response = await api.get(
        `/reports/students/${format}`,
        { responseType: "blob" }
      );

      const mimeType = format === "pdf" ? "application/pdf" : "text/csv";
      const blob = new Blob([response.data], { type: mimeType });
      const url = window.URL.createObjectURL(blob);
      const link = document.createElement("a");

      link.href = url;
      link.download = `EduPredict_Student_Report.${format}`;
      document.body.appendChild(link);
      link.click();
      link.remove();
      window.URL.revokeObjectURL(url);

      setMessage(`${format.toUpperCase()} report downloaded successfully!`);
    } catch {
      setMessage(`Unable to download ${format.toUpperCase()} report.`);
    } finally {
      setExporting("");
    }
  };

  const riskData = [
    { name: "Low Risk", value: analytics.low_risk },
    { name: "Medium Risk", value: analytics.medium_risk },
    { name: "High Risk", value: analytics.high_risk },
  ];

  const attendanceData = useMemo(() => {
    const groups = [
      { range: "0-40%", students: 0 },
      { range: "41-60%", students: 0 },
      { range: "61-80%", students: 0 },
      { range: "81-100%", students: 0 },
    ];

    students.forEach((s) => {
      const n = Number(s.Attendance);
      if (n <= 40) groups[0].students++;
      else if (n <= 60) groups[1].students++;
      else if (n <= 80) groups[2].students++;
      else groups[3].students++;
    });

    return groups;
  }, [students]);

  const filteredStudents = useMemo(() => {
    const q = search.toLowerCase();

    return students.filter((s) =>
      [s.Student_ID, s.Student_Name, normalizeRisk(s.Risk_Level)]
        .some((v) => String(v).toLowerCase().includes(q))
    );
  }, [students, search]);

  const updateForm = (
    key: keyof FormData,
    value: string,
    isEdit = false
  ) => {
    const setter = isEdit ? setEditForm : setForm;

    setter((old) => ({
      ...old,
      [key]: key === "Student_Name" ? value : Number(value),
    }));
  };

  const getPayload = (data: FormData) => ({
    Student_Name: data.Student_Name.trim(),
    Attendance: data.Attendance,
    Internal_Marks: data.Internal_Marks,
    Study_Hours: data.Study_Hours,
    Assignment_Completion: data.Assignment_Completion,
    Previous_Backlogs: data.Previous_Backlogs,
  });

  const runPrediction = async () => {
    setMessage("");
    setPrediction(null);

    try {
      const response = await api.post("/predict", {
        Attendance: form.Attendance,
        Internal_Marks: form.Internal_Marks,
        Study_Hours: form.Study_Hours,
        Assignment_Completion: form.Assignment_Completion,
        Previous_Backlogs: form.Previous_Backlogs,
      });

      setPrediction(response.data);
    } catch (e: any) {
      setMessage(e.response?.data?.detail || "Prediction failed.");
    }
  };

  const saveStudent = async () => {
    if (!isAdmin) return;

    if (!form.Student_Name.trim()) {
      setMessage("Please enter the student's name.");
      return;
    }

    setSaving(true);
    setMessage("");

    try {
      const response = await api.post("/students", getPayload(form));
      setMessage(`Student saved successfully! ID: ${response.data.student_id}`);
      setPrediction(response.data);
      await fetchData();
    } catch (e: any) {
      setMessage(e.response?.data?.detail || "Unable to save student.");
    } finally {
      setSaving(false);
    }
  };

  const openProfile = (student: Student) => {
    if (!isAdmin) return;
    setSelectedStudent(student);
    setEditing(false);
    setPage("Student Profile");
    setMessage("");
  };

  const startEditing = () => {
    if (!isAdmin || !selectedStudent) return;

    setEditForm({
      Student_Name: selectedStudent.Student_Name,
      Attendance: selectedStudent.Attendance,
      Internal_Marks: selectedStudent.Internal_Marks,
      Study_Hours: selectedStudent.Study_Hours,
      Assignment_Completion: selectedStudent.Assignment_Completion,
      Previous_Backlogs: selectedStudent.Previous_Backlogs,
    });

    setEditing(true);
    setMessage("");
  };

  const updateStudent = async () => {
    if (!isAdmin || !selectedStudent) return;

    if (!editForm.Student_Name.trim()) {
      setMessage("Student name cannot be empty.");
      return;
    }

    setSaving(true);
    setMessage("");

    try {
      const response = await api.put(
        `/students/${encodeURIComponent(selectedStudent.Student_ID)}`,
        getPayload(editForm)
      );

      setMessage("Student updated successfully!");

      const updatedStudent = {
        ...selectedStudent,
        ...getPayload(editForm),
        Risk_Level: response.data.prediction,
      };

      setSelectedStudent(updatedStudent);
      setEditing(false);
      await fetchData();
    } catch (e: any) {
      setMessage(e.response?.data?.detail || "Unable to update student.");
    } finally {
      setSaving(false);
    }
  };

  const deleteStudent = async () => {
    if (!isAdmin || !selectedStudent) return;

    const confirmed = window.confirm(
      `Are you sure you want to delete ${selectedStudent.Student_Name} (${selectedStudent.Student_ID})?`
    );

    if (!confirmed) return;

    setDeleting(true);
    setMessage("");

    try {
      await api.delete(
        `/students/${encodeURIComponent(selectedStudent.Student_ID)}`
      );

      setSelectedStudent(null);
      setEditing(false);
      setPage("Students");
      setMessage("Student deleted successfully.");
      await fetchData();
    } catch (e: any) {
      setMessage(e.response?.data?.detail || "Unable to delete student.");
    } finally {
      setDeleting(false);
    }
  };

  const metrics = [
    {
      title: "Total Students",
      value: analytics.total_students,
      icon: GraduationCap,
      color: "text-indigo-400",
    },
    {
      title: "Low Risk",
      value: analytics.low_risk,
      icon: Activity,
      color: "text-emerald-400",
    },
    {
      title: "Medium Risk",
      value: analytics.medium_risk,
      icon: ChartNoAxesCombined,
      color: "text-amber-400",
    },
    {
      title: "High Risk",
      value: analytics.high_risk,
      icon: AlertTriangle,
      color: "text-rose-400",
    },
  ];

  const navItems = isAdmin
    ? [
        { name: "Dashboard", icon: LayoutDashboard },
        { name: "Students", icon: Users },
        { name: "AI Prediction", icon: BrainCircuit },
        { name: "Analytics", icon: ChartNoAxesCombined },
      ]
    : [
        { name: "Dashboard", icon: LayoutDashboard },
        { name: "AI Prediction", icon: BrainCircuit },
      ];

  const renderFields = (
    data: FormData,
    isEdit = false,
    nameReadOnly = false
  ) => (
    <div className="grid gap-5 sm:grid-cols-2">
      <label className="text-sm text-slate-300 sm:col-span-2">
        Student Name
        <input
          className={`${inputClass} ${nameReadOnly ? "opacity-70" : ""}`}
          value={data.Student_Name}
          readOnly={nameReadOnly}
          onChange={(e) => updateForm("Student_Name", e.target.value, isEdit)}
        />
      </label>

      {([
        ["Attendance", "Attendance (%)", 0, 100, 1],
        ["Internal_Marks", "Internal Marks", 0, 100, 1],
        ["Study_Hours", "Daily Study Hours", 0, 24, 0.5],
        ["Assignment_Completion", "Assignment Completion (%)", 0, 100, 1],
        ["Previous_Backlogs", "Previous Backlogs", 0, 20, 1],
      ] as const).map(([key, label, min, max, step]) => (
        <label key={key} className="text-sm text-slate-300">
          {label}
          <input
            type="number"
            min={min}
            max={max}
            step={step}
            className={inputClass}
            value={data[key]}
            onChange={(e) => updateForm(key, e.target.value, isEdit)}
          />
        </label>
      ))}
    </div>
  );

  const renderRecommendations = (
    data: FormData,
    result?: Prediction | null
  ) => {
    const fallbackAreas: string[] = [];
    const fallbackAdvice: string[] = [];

    if (data.Attendance < 75) {
      fallbackAreas.push("Attendance");
      fallbackAdvice.push("Improve attendance and aim for at least 75%.");
    }

    if (data.Internal_Marks < 60) {
      fallbackAreas.push("Internal Marks");
      fallbackAdvice.push("Revise important topics and practise weekly tests.");
    }

    if (data.Study_Hours < 2) {
      fallbackAreas.push("Study Hours");
      fallbackAdvice.push("Build a consistent daily study routine.");
    }

    if (data.Assignment_Completion < 75) {
      fallbackAreas.push("Assignments");
      fallbackAdvice.push("Complete pending assignments on time.");
    }

    if (data.Previous_Backlogs > 0) {
      fallbackAreas.push("Previous Backlogs");
      fallbackAdvice.push("Prioritise clearing previous backlogs.");
    }

    const areas = result?.areas_to_improve?.length
      ? result.areas_to_improve
      : fallbackAreas.length
      ? fallbackAreas
      : ["Maintain Performance"];

    const advice = result?.recommendations?.length
      ? result.recommendations
      : fallbackAdvice.length
      ? fallbackAdvice
      : ["Maintain your academic routine and continue regular revision."];

    return (
      <div className="space-y-5">
        <div className="rounded-xl border border-white/10 bg-[#0c1424] p-5">
          <h4 className="mb-3 flex items-center gap-2 font-semibold">
            <Target size={18} className="text-amber-400" />
            Areas to Improve
          </h4>
          {areas.map((area, index) => (
            <div key={index} className="mb-2 flex items-center gap-2 text-sm text-slate-300">
              <span className="h-2 w-2 rounded-full bg-amber-400" />
              {area}
            </div>
          ))}
        </div>

        <div className="rounded-xl border border-white/10 bg-[#0c1424] p-5">
          <h4 className="mb-3 flex items-center gap-2 font-semibold">
            <BookOpen size={18} className="text-indigo-400" />
            Academic Recommendations
          </h4>
          {advice.map((item, index) => (
            <div key={index} className="mb-3 flex gap-3 text-sm leading-6 text-slate-300">
              <span className="font-bold text-indigo-400">{index + 1}.</span>
              {item}
            </div>
          ))}
        </div>
      </div>
    );
  };

  // ==========================================
  // LOGIN SCREEN
  // ==========================================

  if (!token || !role) {
    return <LoginScreen onLogin={handleLogin} />;
  }

  // ==========================================
  // SHARED LAYOUT
  // ==========================================

  return (
    <div className="min-h-screen bg-[#080d19] text-slate-100">
      <div className="flex min-h-screen">

        <aside className="hidden w-64 shrink-0 border-r border-white/10 bg-[#0c1424] p-5 lg:flex lg:flex-col">
          <div className="mb-10 flex items-center gap-3">
            <div className="rounded-xl bg-indigo-500 p-2.5">
              <BrainCircuit size={25} />
            </div>
            <div>
              <h1 className="text-xl font-bold">EduPredict</h1>
              <p className="text-xs text-slate-400">AI Student Analytics</p>
            </div>
          </div>

          <p className="mb-3 text-xs font-semibold uppercase tracking-widest text-slate-500">
            {isAdmin ? "Admin Menu" : "Student Menu"}
          </p>

          <nav className="space-y-2">
            {navItems.map((item) => (
              <button
                key={item.name}
                onClick={() => {
                  setPage(item.name);
                  setSelectedStudent(null);
                  setEditing(false);
                  setMessage("");
                  setPrediction(null);
                }}
                className={`flex w-full items-center gap-3 rounded-xl px-4 py-3 text-left ${
                  page === item.name || (page === "Student Profile" && item.name === "Students")
                    ? "bg-indigo-500/15 text-indigo-300"
                    : "text-slate-400 hover:bg-white/5"
                }`}
              >
                <item.icon size={19} />
                <span className="text-sm font-medium">{item.name}</span>
              </button>
            ))}
          </nav>

          <div className="mt-auto rounded-2xl border border-indigo-400/20 bg-indigo-500/10 p-4">
            <BrainCircuit className="mb-3 text-indigo-300" size={25} />
            <p className="font-semibold">AI Insights</p>
            <p className="mt-1 text-xs leading-5 text-slate-400">
              {isAdmin
                ? "Identify students who may need academic support."
                : "Understand your academic performance and risk level."}
            </p>
          </div>

          <div className="mt-5 flex items-center gap-3 px-2 text-slate-400">
            <Settings size={18} />
            <span className="text-sm">EduPredict Portal</span>
          </div>
        </aside>

        <main className="min-w-0 flex-1 p-5 md:p-8">

          <header className="mb-8 flex flex-wrap items-center justify-between gap-4">
            <div>
              <p className="text-sm text-slate-400">
                EduPredict / {isAdmin ? "Admin Portal" : "Student Portal"}
              </p>
              <h2 className="text-2xl font-bold">{page}</h2>
            </div>

            <div className="flex items-center gap-3">
              <button
                onClick={fetchData}
                disabled={loading}
                className="rounded-xl border border-white/10 p-3 text-slate-400 hover:bg-white/5"
                title="Refresh"
              >
                <RefreshCw size={19} className={loading ? "animate-spin" : ""} />
              </button>

              <div className="flex h-10 w-10 items-center justify-center rounded-full bg-indigo-500 font-bold">
                {isAdmin ? "A" : "S"}
              </div>

              <div className="hidden sm:block">
                <p className="text-sm font-medium">{loggedUser}</p>
                <p className="text-xs capitalize text-slate-400">{role}</p>
              </div>

              <button
                onClick={handleLogout}
                className="flex items-center gap-2 rounded-xl border border-rose-400/30 px-3 py-2 text-sm text-rose-300 hover:bg-rose-500/10"
              >
                <LogOut size={17} />
                Logout
              </button>
            </div>
          </header>

          {error && (
            <div className="mb-5 rounded-xl border border-rose-500/30 bg-rose-500/10 p-4 text-rose-300">
              {error}
            </div>
          )}

          {message && page !== "AI Prediction" && page !== "Student Profile" && (
            <div className="mb-5 rounded-xl border border-indigo-400/20 bg-indigo-500/10 p-4 text-indigo-200">
              {message}
            </div>
          )}

          {/* ======================================
              ADMIN DASHBOARD
          ====================================== */}

          {isAdmin && page === "Dashboard" && (
            <>
              <section className="mb-7">
                <div className="mb-5">
                  <h3 className="text-lg font-semibold">Academic Performance</h3>
                  <p className="text-sm text-slate-400">
                    Live overview from the student database.
                  </p>
                </div>

                <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
                  {metrics.map((item) => (
                    <div key={item.title} className="rounded-2xl border border-white/10 bg-[#111b2d] p-5">
                      <div className="flex items-center justify-between">
                        <p className="text-sm text-slate-400">{item.title}</p>
                        <item.icon className={item.color} size={21} />
                      </div>
                      <h3 className="mt-4 text-3xl font-bold">
                        {loading ? "..." : item.value}
                      </h3>
                    </div>
                  ))}
                </div>
              </section>

              <section className="mb-7 grid gap-5 xl:grid-cols-3">
                <div className="rounded-2xl border border-white/10 bg-[#111b2d] p-5 xl:col-span-2">
                  <h3 className="font-semibold">Attendance Distribution</h3>
                  <p className="mb-5 text-sm text-slate-400">
                    Students grouped by attendance percentage
                  </p>
                  <div className="h-64">
                    <ResponsiveContainer width="100%" height="100%">
                      <BarChart data={attendanceData}>
                        <CartesianGrid stroke="#263449" strokeDasharray="3 3" />
                        <XAxis dataKey="range" stroke="#94a3b8" />
                        <YAxis stroke="#94a3b8" allowDecimals={false} />
                        <Tooltip />
                        <Bar dataKey="students" name="Students" fill="#818cf8" radius={[6, 6, 0, 0]} />
                      </BarChart>
                    </ResponsiveContainer>
                  </div>
                </div>

                <div className="rounded-2xl border border-white/10 bg-[#111b2d] p-5">
                  <h3 className="font-semibold">Risk Distribution</h3>
                  <p className="text-sm text-slate-400">Actual student risk categories</p>
                  <div className="h-56">
                    <ResponsiveContainer width="100%" height="100%">
                      <PieChart>
                        <Pie data={riskData} dataKey="value" nameKey="name" innerRadius={58} outerRadius={85} paddingAngle={4}>
                          {riskData.map((entry, i) => (
                            <Cell key={entry.name} fill={COLORS[i]} />
                          ))}
                        </Pie>
                        <Tooltip />
                      </PieChart>
                    </ResponsiveContainer>
                  </div>
                  {riskData.map((item, i) => (
                    <div key={item.name} className="flex justify-between py-1 text-sm">
                      <span style={{ color: COLORS[i] }}>{item.name}</span>
                      <b>{item.value}</b>
                    </div>
                  ))}
                </div>
              </section>

              <button
                onClick={() => {
                  setForm(initialForm);
                  setPrediction(null);
                  setMessage("");
                  setPage("AI Prediction");
                }}
                className="rounded-xl bg-indigo-500 px-5 py-3 font-semibold hover:bg-indigo-400"
              >
                <span className="flex items-center gap-2">
                  <Sparkles size={18} /> Make New Prediction
                </span>
              </button>
            </>
          )}

          {/* ======================================
              STUDENT DASHBOARD
          ====================================== */}

          {isStudent && page === "Dashboard" && (
            <>
              {myStudent ? (
                <>
                  <section className="mb-7 rounded-2xl border border-indigo-400/20 bg-gradient-to-r from-indigo-500/15 to-[#111b2d] p-6">
                    <p className="text-sm text-indigo-300">Welcome to your dashboard</p>
                    <h3 className="mt-2 text-2xl font-bold">{myStudent.Student_Name}</h3>
                    <p className="mt-1 text-sm text-slate-400">
                      Student ID: {myStudent.Student_ID}
                    </p>
                    <div className="mt-5 flex flex-wrap items-center gap-3">
                      <span className="text-sm text-slate-300">Your Academic Risk:</span>
                      <RiskBadge risk={myStudent.Risk_Level} />
                    </div>
                  </section>

                  <section className="mb-7 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
                    {[
                      { title: "Attendance", value: `${myStudent.Attendance}%`, icon: Activity },
                      { title: "Internal Marks", value: myStudent.Internal_Marks, icon: BookOpen },
                      { title: "Study Hours", value: `${myStudent.Study_Hours}h`, icon: BrainCircuit },
                      { title: "Assignments", value: `${myStudent.Assignment_Completion}%`, icon: Target },
                    ].map((item) => (
                      <div key={item.title} className="rounded-2xl border border-white/10 bg-[#111b2d] p-5">
                        <item.icon className="text-indigo-400" size={22} />
                        <p className="mt-4 text-sm text-slate-400">{item.title}</p>
                        <p className="mt-2 text-2xl font-bold">{item.value}</p>
                      </div>
                    ))}
                  </section>

                  <section className="mb-7 rounded-2xl border border-white/10 bg-[#111b2d] p-6">
                    <h3 className="mb-4 text-lg font-semibold">Academic Overview</h3>
                    <div className="grid gap-4 sm:grid-cols-2">
                      <div className="rounded-xl bg-[#0c1424] p-5">
                        <p className="text-sm text-slate-400">Previous Backlogs</p>
                        <p className="mt-2 text-2xl font-bold">{myStudent.Previous_Backlogs}</p>
                      </div>
                      <div className="rounded-xl bg-[#0c1424] p-5">
                        <p className="text-sm text-slate-400">Current Risk Status</p>
                        <div className="mt-3"><RiskBadge risk={myStudent.Risk_Level} /></div>
                      </div>
                    </div>
                  </section>

                  <section className="mb-7 rounded-2xl border border-white/10 bg-[#111b2d] p-6">
                    <h3 className="mb-5 flex items-center gap-2 text-lg font-semibold">
                      <Sparkles className="text-indigo-400" />
                      Your Academic Improvement Plan
                    </h3>
                    {renderRecommendations({
                      Student_Name: myStudent.Student_Name,
                      Attendance: myStudent.Attendance,
                      Internal_Marks: myStudent.Internal_Marks,
                      Study_Hours: myStudent.Study_Hours,
                      Assignment_Completion: myStudent.Assignment_Completion,
                      Previous_Backlogs: myStudent.Previous_Backlogs,
                    })}
                  </section>

                  <button
                    onClick={() => {
                      setForm({
                        Student_Name: myStudent.Student_Name,
                        Attendance: myStudent.Attendance,
                        Internal_Marks: myStudent.Internal_Marks,
                        Study_Hours: myStudent.Study_Hours,
                        Assignment_Completion: myStudent.Assignment_Completion,
                        Previous_Backlogs: myStudent.Previous_Backlogs,
                      });
                      setPrediction(null);
                      setMessage("");
                      setPage("AI Prediction");
                    }}
                    className="flex items-center gap-2 rounded-xl bg-indigo-500 px-5 py-3 font-semibold hover:bg-indigo-400"
                  >
                    <Sparkles size={18} /> Check My Academic Risk
                  </button>
                </>
              ) : (
                <div className="rounded-2xl border border-white/10 bg-[#111b2d] p-8 text-center">
                  <GraduationCap className="mx-auto mb-4 text-indigo-400" size={45} />
                  <h3 className="text-xl font-semibold">Student record not found</h3>
                  <p className="mt-2 text-sm text-slate-400">
                    Your account is active, but your college record could not be loaded. Contact the administrator.
                  </p>
                </div>
              )}
            </>
          )}

          {/* ======================================
              ADMIN STUDENTS
          ====================================== */}

          {isAdmin && page === "Students" && (
            <section className="rounded-2xl border border-white/10 bg-[#111b2d] p-5">
              <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h3 className="font-semibold">All Student Records</h3>
                  <p className="text-sm text-slate-400">
                    {students.length} registered records
                  </p>
                </div>

                <button
                  onClick={() => {
                    setForm(initialForm);
                    setPrediction(null);
                    setMessage("");
                    setPage("AI Prediction");
                  }}
                  className="flex items-center gap-2 rounded-xl bg-indigo-500 px-4 py-2 text-sm font-semibold"
                >
                  <Plus size={17} /> Add Student
                </button>
              </div>

              <div className="mb-5 flex flex-wrap gap-3">
                <button
                  onClick={() => exportReport("csv")}
                  disabled={!!exporting}
                  className="flex items-center gap-2 rounded-xl border border-emerald-400/30 px-4 py-3 text-sm font-semibold text-emerald-300 hover:bg-emerald-500/10 disabled:opacity-50"
                >
                  <FileSpreadsheet size={17} />
                  {exporting === "csv" ? "Exporting..." : "Export CSV"}
                </button>

                <button
                  onClick={() => exportReport("pdf")}
                  disabled={!!exporting}
                  className="flex items-center gap-2 rounded-xl border border-rose-400/30 px-4 py-3 text-sm font-semibold text-rose-300 hover:bg-rose-500/10 disabled:opacity-50"
                >
                  <FileText size={17} />
                  {exporting === "pdf" ? "Generating..." : "Download PDF"}
                </button>
              </div>

              <div className="mb-5 flex items-center gap-2 rounded-xl border border-white/10 px-3 py-3">
                <Search size={17} className="text-slate-400" />
                <input
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder="Search by ID, name or risk..."
                  className="w-full bg-transparent text-sm outline-none"
                />
              </div>

              <div className="overflow-x-auto">
                <table className="w-full min-w-[850px] text-left text-sm">
                  <thead className="border-b border-white/10 text-slate-400">
                    <tr>
                      {["Student ID", "Name", "Attendance", "Marks", "Study Hours", "Risk", "Action"].map((h) => (
                        <th key={h} className="pb-3 font-medium">{h}</th>
                      ))}
                    </tr>
                  </thead>

                  <tbody>
                    {filteredStudents.map((s, i) => (
                      <tr key={`${s.Student_ID}-${i}`} className="border-b border-white/5 hover:bg-white/[0.02]">
                        <td className="py-4 text-slate-400">{s.Student_ID}</td>
                        <td className="py-4 font-medium">
                          <button
                            onClick={() => openProfile(s)}
                            className="text-indigo-300 hover:underline"
                          >
                            {s.Student_Name}
                          </button>
                        </td>
                        <td className="py-4">{s.Attendance}%</td>
                        <td className="py-4">{s.Internal_Marks}</td>
                        <td className="py-4">{s.Study_Hours}h</td>
                        <td className="py-4"><RiskBadge risk={s.Risk_Level} /></td>
                        <td className="py-4">
                          <button
                            onClick={() => openProfile(s)}
                            className="rounded-lg border border-white/10 p-2 text-indigo-300 hover:bg-indigo-500/10"
                          >
                            <Eye size={16} />
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>

                {!loading && filteredStudents.length === 0 && (
                  <p className="py-8 text-center text-slate-400">No records found.</p>
                )}
              </div>
            </section>
          )}

          {/* ======================================
              ADMIN STUDENT PROFILE
          ====================================== */}

          {isAdmin && page === "Student Profile" && selectedStudent && (
            <section className="space-y-6">
              <button
                onClick={() => {
                  setPage("Students");
                  setEditing(false);
                  setMessage("");
                }}
                className="flex items-center gap-2 text-sm text-indigo-300"
              >
                <ArrowLeft size={17} /> Back to Students
              </button>

              <div className="rounded-2xl border border-white/10 bg-[#111b2d] p-6">
                <div className="flex flex-wrap items-center justify-between gap-4">
                  <div>
                    <p className="text-sm text-slate-400">Student Profile</p>
                    <h3 className="mt-1 text-2xl font-bold">{selectedStudent.Student_Name}</h3>
                    <p className="mt-1 text-sm text-slate-400">
                      Student ID: {selectedStudent.Student_ID}
                    </p>
                    <div className="mt-3"><RiskBadge risk={selectedStudent.Risk_Level} /></div>
                  </div>

                  <div className="flex flex-wrap gap-2">
                    <button
                      onClick={startEditing}
                      className="flex items-center gap-2 rounded-xl border border-indigo-400/30 px-4 py-3 text-sm text-indigo-300"
                    >
                      <Pencil size={16} /> Edit
                    </button>
                    <button
                      onClick={deleteStudent}
                      disabled={deleting}
                      className="flex items-center gap-2 rounded-xl border border-rose-400/30 px-4 py-3 text-sm text-rose-300 disabled:opacity-50"
                    >
                      <Trash2 size={16} />
                      {deleting ? "Deleting..." : "Delete"}
                    </button>
                  </div>
                </div>
              </div>

              {message && (
                <div className="rounded-xl border border-indigo-400/20 bg-indigo-500/10 p-4 text-sm text-indigo-200">
                  {message}
                </div>
              )}

              {editing ? (
                <div className="rounded-2xl border border-white/10 bg-[#111b2d] p-6">
                  <div className="mb-6 flex items-center justify-between">
                    <h3 className="text-lg font-semibold">Edit Student Details</h3>
                    <button onClick={() => setEditing(false)} className="text-slate-400">
                      <X size={20} />
                    </button>
                  </div>

                  {renderFields(editForm, true)}

                  <div className="mt-6 flex flex-wrap gap-3">
                    <button
                      onClick={updateStudent}
                      disabled={saving}
                      className="flex items-center gap-2 rounded-xl bg-indigo-500 px-5 py-3 font-semibold disabled:opacity-50"
                    >
                      <Save size={17} />
                      {saving ? "Updating..." : "Save Changes"}
                    </button>
                    <button
                      onClick={() => setEditing(false)}
                      className="rounded-xl border border-white/10 px-5 py-3 text-slate-300"
                    >
                      Cancel
                    </button>
                  </div>
                </div>
              ) : (
                <div className="rounded-2xl border border-white/10 bg-[#111b2d] p-6">
                  <h3 className="mb-5 text-lg font-semibold">Academic Details</h3>
                  <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
                    {[
                      ["Attendance", `${selectedStudent.Attendance}%`],
                      ["Internal Marks", selectedStudent.Internal_Marks],
                      ["Daily Study Hours", `${selectedStudent.Study_Hours} hours`],
                      ["Assignment Completion", `${selectedStudent.Assignment_Completion}%`],
                      ["Previous Backlogs", selectedStudent.Previous_Backlogs],
                      ["Academic Risk", normalizeRisk(selectedStudent.Risk_Level)],
                    ].map(([label, value]) => (
                      <div key={String(label)} className="rounded-xl border border-white/10 bg-[#0c1424] p-5">
                        <p className="text-sm text-slate-400">{label}</p>
                        <p className="mt-2 text-xl font-bold">{value}</p>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              <div className="rounded-2xl border border-white/10 bg-[#111b2d] p-6">
                <h3 className="mb-5 flex items-center gap-2 text-lg font-semibold">
                  <Sparkles className="text-indigo-400" /> Academic Improvement Plan
                </h3>
                {renderRecommendations({
                  Student_Name: selectedStudent.Student_Name,
                  Attendance: selectedStudent.Attendance,
                  Internal_Marks: selectedStudent.Internal_Marks,
                  Study_Hours: selectedStudent.Study_Hours,
                  Assignment_Completion: selectedStudent.Assignment_Completion,
                  Previous_Backlogs: selectedStudent.Previous_Backlogs,
                })}
              </div>
            </section>
          )}

          {/* ======================================
              AI PREDICTION
          ====================================== */}

          {page === "AI Prediction" && (
            <section className="grid gap-6 xl:grid-cols-3">
              <div className="rounded-2xl border border-white/10 bg-[#111b2d] p-6 xl:col-span-2">
                <div className="mb-6">
                  <h3 className="flex items-center gap-2 text-lg font-semibold">
                    <BrainCircuit className="text-indigo-400" />
                    {isStudent ? "My Academic Risk Prediction" : "Student Risk Prediction"}
                  </h3>
                  <p className="mt-1 text-sm text-slate-400">
                    Enter academic details to predict the student's risk level.
                  </p>
                </div>

                {renderFields(form, false, isStudent)}

                <div className="mt-7 flex flex-wrap gap-3">
                  <button
                    onClick={runPrediction}
                    className="flex items-center gap-2 rounded-xl border border-indigo-400/40 px-5 py-3 font-semibold text-indigo-300 hover:bg-indigo-500/10"
                  >
                    <Sparkles size={18} /> Predict Risk
                  </button>

                  {isAdmin && (
                    <button
                      onClick={saveStudent}
                      disabled={saving}
                      className="flex items-center gap-2 rounded-xl bg-indigo-500 px-5 py-3 font-semibold hover:bg-indigo-400 disabled:opacity-50"
                    >
                      <Save size={18} />
                      {saving ? "Saving..." : "Save Student"}
                    </button>
                  )}
                </div>

                {message && (
                  <p className="mt-5 rounded-xl bg-white/5 p-4 text-sm text-slate-300">
                    {message}
                  </p>
                )}
              </div>

              <div className="space-y-5 rounded-2xl border border-white/10 bg-[#111b2d] p-6">
                <h3 className="font-semibold">AI Prediction Result</h3>

                {prediction ? (
                  <>
                    <div className="rounded-xl bg-white/5 p-5 text-center">
                      <p className="mb-3 text-sm text-slate-400">
                        Predicted Academic Risk
                      </p>
                      <RiskBadge risk={prediction.prediction || "Unknown"} />
                      <p className="mt-4 text-3xl font-bold">
                        {prediction.confidence !== undefined
                          ? `${prediction.confidence}%`
                          : "N/A"}
                      </p>
                      <p className="mt-1 text-xs text-slate-400">
                        Model confidence score
                      </p>
                    </div>

                    {renderRecommendations(form, prediction)}

                    <p className="text-xs leading-5 text-slate-500">
                      This prediction is an academic support indicator. Consider teacher review and student circumstances.
                    </p>
                  </>
                ) : (
                  <div className="py-12 text-center">
                    <BrainCircuit className="mx-auto mb-4 text-indigo-400" size={45} />
                    <p className="font-medium">Waiting for student data</p>
                    <p className="mt-2 text-sm text-slate-400">
                      Enter the details and click Predict Risk.
                    </p>
                  </div>
                )}
              </div>
            </section>
          )}

          {/* ======================================
              ADMIN ANALYTICS
          ====================================== */}

          {isAdmin && page === "Analytics" && (
            <>
              <div className="mb-6 grid gap-4 sm:grid-cols-3">
                {metrics.slice(1).map((m) => (
                  <div key={m.title} className="rounded-2xl border border-white/10 bg-[#111b2d] p-5">
                    <m.icon className={m.color} size={23} />
                    <p className="mt-3 text-sm text-slate-400">{m.title}</p>
                    <p className="mt-2 text-3xl font-bold">{m.value}</p>
                  </div>
                ))}
              </div>

              <div className="grid gap-5 xl:grid-cols-2">
                <div className="rounded-2xl border border-white/10 bg-[#111b2d] p-5">
                  <h3 className="mb-5 font-semibold">Attendance Analysis</h3>
                  <div className="h-72">
                    <ResponsiveContainer width="100%" height="100%">
                      <BarChart data={attendanceData}>
                        <CartesianGrid stroke="#263449" strokeDasharray="3 3" />
                        <XAxis dataKey="range" stroke="#94a3b8" />
                        <YAxis stroke="#94a3b8" allowDecimals={false} />
                        <Tooltip />
                        <Bar dataKey="students" fill="#818cf8" radius={[6, 6, 0, 0]} />
                      </BarChart>
                    </ResponsiveContainer>
                  </div>
                </div>

                <div className="rounded-2xl border border-white/10 bg-[#111b2d] p-5">
                  <h3 className="mb-5 font-semibold">Academic Risk Analysis</h3>
                  <div className="h-72">
                    <ResponsiveContainer width="100%" height="100%">
                      <PieChart>
                        <Pie data={riskData} dataKey="value" nameKey="name" outerRadius={100} label>
                          {riskData.map((r, i) => (
                            <Cell key={r.name} fill={COLORS[i]} />
                          ))}
                        </Pie>
                        <Tooltip />
                      </PieChart>
                    </ResponsiveContainer>
                  </div>
                </div>
              </div>
            </>
          )}

          <p className="mt-8 text-center text-xs text-slate-500">
            EduPredict AI · Student Academic Risk Prediction System
          </p>
        </main>
      </div>
    </div>
  );
}

export default App;
