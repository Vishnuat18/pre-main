"""
Train the device health risk model.

Run:
    pip install -r requirements.txt
    python generate_dataset.py
    python train.py

Output:
    model.pkl  (RandomForestClassifier + metadata)
"""

import json
import os
import pickle

import pandas as pd
from sklearn.ensemble import RandomForestClassifier
from sklearn.metrics import accuracy_score, classification_report
from sklearn.model_selection import train_test_split

BASE_DIR = os.path.dirname(os.path.abspath(__file__))
DATASET = os.path.join(BASE_DIR, "dataset.csv")
MODEL_PATH = os.path.join(BASE_DIR, "model.pkl")

FEATURES = ["cpu_usage", "ram_usage", "disk_usage", "temperature"]
LABELS = ["HEALTHY", "WARNING", "CRITICAL"]


def main():
    if not os.path.exists(DATASET):
        raise SystemExit("dataset.csv was not found. Run generate_dataset.py first.")

    data = pd.read_csv(DATASET)
    missing = [c for c in FEATURES + ["risk"] if c not in data.columns]
    if missing:
        raise SystemExit(f"dataset.csv is missing these columns: {missing}")

    X = data[FEATURES].to_numpy()
    y = data["risk"].to_numpy()

    X_train, X_test, y_train, y_test = train_test_split(
        X, y, test_size=0.2, random_state=42, stratify=y
    )

    model = RandomForestClassifier(
        n_estimators=200,
        max_depth=12,
        min_samples_leaf=3,
        random_state=42,
        class_weight="balanced",
    )
    model.fit(X_train, y_train)

    predictions = model.predict(X_test)
    accuracy = accuracy_score(y_test, predictions)

    print(f"Rows: {len(data)}")
    print(f"Accuracy: {accuracy:.4f}")
    print(classification_report(y_test, predictions, labels=LABELS, zero_division=0))
    print("Feature importance:", dict(zip(FEATURES, model.feature_importances_.round(4))))

    with open(MODEL_PATH, "wb") as handle:
        pickle.dump(
            {
                "model": model,
                "features": FEATURES,
                "labels": LABELS,
                "accuracy": float(accuracy),
            },
            handle,
        )

    print(f"Model saved to {MODEL_PATH}")
    print(json.dumps({"accuracy": round(float(accuracy), 4), "rows": len(data)}))


if __name__ == "__main__":
    main()
