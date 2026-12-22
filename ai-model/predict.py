"""
Predict the health risk of one device reading.

Used by the Spring Boot backend:
    python predict.py "{\"cpu_usage\": 82, \"ram_usage\": 75, \"disk_usage\": 70, \"temperature\": 68}"

The script prints ONE line of JSON:
    {"risk": "WARNING", "health_score": 58, "confidence": 0.81, "message": "..."}
"""

import json
import os
import pickle
import sys

BASE_DIR = os.path.dirname(os.path.abspath(__file__))
MODEL_PATH = os.path.join(BASE_DIR, "model.pkl")

TIPS = {
    "HEALTHY": "The device is in a good state. Keep the current usage.",
    "WARNING": "Usage is high. Check the running programs and clean the device.",
    "CRITICAL": "The device needs service now. Create a maintenance request.",
}


def health_score(cpu, ram, disk, temperature):
    cpu_score = min(max((cpu - 40) / 55, 0), 1)
    ram_score = min(max((ram - 40) / 55, 0), 1)
    disk_score = min(max((disk - 55) / 45, 0), 1)
    temp_score = min(max((temperature - 50) / 35, 0), 1)
    load = 0.30 * cpu_score + 0.30 * ram_score + 0.20 * disk_score + 0.20 * temp_score
    return int(round(max(0, 100 - load * 100)))


def load_bundle():
    if not os.path.exists(MODEL_PATH):
        raise SystemExit("model.pkl was not found. Run: python train.py")
    with open(MODEL_PATH, "rb") as handle:
        return pickle.load(handle)


def predict(values):
    cpu = float(values.get("cpu_usage", 0))
    ram = float(values.get("ram_usage", 0))
    disk = float(values.get("disk_usage", 0))
    temperature = float(values.get("temperature", 45) or 45)

    bundle = load_bundle()
    model = bundle["model"]
    features = bundle["features"]
    row = [[cpu, ram, disk, temperature]]

    label = model.predict(row)[0]
    probabilities = model.predict_proba(row)[0]
    classes = list(model.classes_)
    confidence = float(probabilities[classes.index(label)])

    if not isinstance(label, str):
        label = str(label)

    score = health_score(cpu, ram, disk, temperature)

    # Safety net: keep the label and the score in agreement.
    if score < 40 or cpu >= 92 or ram >= 94 or temperature >= 88:
        label = "CRITICAL"
    elif score < 65 or cpu >= 75 or ram >= 78 or disk >= 88 or temperature >= 72:
        if label == "HEALTHY":
            label = "WARNING"

    return {
        "risk": label,
        "health_score": score,
        "confidence": round(confidence, 3),
        "message": TIPS.get(label, TIPS["WARNING"]),
        "features": dict(zip(features, [cpu, ram, disk, temperature])),
    }


def main():
    if len(sys.argv) > 1:
        raw = sys.argv[1]
        payload = json.loads(raw)
    else:
        raw = sys.stdin.read()
        payload = json.loads(raw) if raw.strip() else {}

    print(json.dumps(predict(payload)))


if __name__ == "__main__":
    main()
