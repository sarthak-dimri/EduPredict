
import pandas as pd
import joblib
import os

from sklearn.model_selection import train_test_split
from sklearn.preprocessing import StandardScaler
from sklearn.pipeline import Pipeline
from sklearn.linear_model import LogisticRegression
from sklearn.ensemble import RandomForestClassifier
from sklearn.svm import SVC
from sklearn.metrics import accuracy_score, classification_report

data = pd.read_csv("dataset/students.csv")

# Name and ID are not used for prediction
X = data.drop(
    ["Student_ID", "Student_Name", "Risk_Level"],
    axis=1
)

y = data["Risk_Level"]

X_train, X_test, y_train, y_test = train_test_split(
    X,
    y,
    test_size=0.2,
    random_state=42,
    stratify=y
)

models = {
    "Logistic Regression": Pipeline([
        ("scaler", StandardScaler()),
        ("model", LogisticRegression(max_iter=1000))
    ]),

    "Random Forest": RandomForestClassifier(
        n_estimators=100,
        random_state=42
    ),

    "SVM": Pipeline([
        ("scaler", StandardScaler()),
        ("model", SVC())
    ])
}

best_model = None
best_accuracy = 0
best_name = ""

for name, model in models.items():

    model.fit(X_train, y_train)

    predictions = model.predict(X_test)

    accuracy = accuracy_score(y_test, predictions)

    print(f"\n{name}")
    print(f"Accuracy: {accuracy * 100:.2f}%")

    print(classification_report(
        y_test,
        predictions,
        zero_division=0
    ))

    if accuracy > best_accuracy:
        best_accuracy = accuracy
        best_model = model
        best_name = name

os.makedirs("model", exist_ok=True)

joblib.dump(best_model, "model/best_model.pkl")

print("\nMODEL TRAINING COMPLETED!")
print("Best Model:", best_name)
print(f"Best Accuracy: {best_accuracy * 100:.2f}%")
print("Model saved successfully!")
