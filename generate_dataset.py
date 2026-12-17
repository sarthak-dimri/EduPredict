
import pandas as pd
import numpy as np

np.random.seed(42)

total_students = 500

first_names = [
    "Rahul", "Priya", "Aman", "Sneha", "Arjun",
    "Anjali", "Rohit", "Neha", "Karan", "Simran",
    "Aditya", "Ishita", "Vikas", "Pooja", "Sarthak"
]

last_names = [
    "Sharma", "Verma", "Singh", "Gupta", "Joshi",
    "Kumar", "Mehta", "Rawat", "Negi", "Pandey"
]

names = [
    f"{np.random.choice(first_names)} {np.random.choice(last_names)}"
    for _ in range(total_students)
]

data = pd.DataFrame({
    "Student_ID": [f"STU{i:03d}" for i in range(1, total_students + 1)],
    "Student_Name": names,
    "Attendance": np.random.randint(35, 101, total_students),
    "Internal_Marks": np.random.randint(5, 31, total_students),
    "Study_Hours": np.round(np.random.uniform(0.5, 8, total_students), 1),
    "Assignment_Completion": np.random.randint(20, 101, total_students),
    "Previous_Backlogs": np.random.randint(0, 5, total_students)
})


def calculate_risk(row):
    score = 0

    if row["Attendance"] < 60:
        score += 2
    elif row["Attendance"] < 75:
        score += 1

    if row["Internal_Marks"] < 12:
        score += 2
    elif row["Internal_Marks"] < 18:
        score += 1

    if row["Study_Hours"] < 2:
        score += 2
    elif row["Study_Hours"] < 4:
        score += 1

    if row["Assignment_Completion"] < 50:
        score += 2
    elif row["Assignment_Completion"] < 70:
        score += 1

    if row["Previous_Backlogs"] >= 2:
        score += 2
    elif row["Previous_Backlogs"] == 1:
        score += 1

    if score >= 6:
        return "High Risk"
    elif score >= 3:
        return "Medium Risk"
    else:
        return "Low Risk"


data["Risk_Level"] = data.apply(calculate_risk, axis=1)

data.to_csv("dataset/students.csv", index=False)

print("Dataset generated successfully!")
print("Total Students:", len(data))
print(data["Risk_Level"].value_counts())
print(data.head())
