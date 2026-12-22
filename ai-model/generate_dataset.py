"""
Create a synthetic training dataset for the risk model.

Run:
    python generate_dataset.py

This writes dataset.csv with 900 rows. Replace it with real readings later.
"""

import csv
import os
import random

BASE_DIR = os.path.dirname(os.path.abspath(__file__))
DATASET = os.path.join(BASE_DIR, "dataset.csv")

random.seed(42)


def risk_for(cpu, ram, disk, temperature):
    score = 0
    score += 2 if cpu >= 90 else 1 if cpu >= 75 else 1 if cpu >= 65 else 0
    score += 2 if ram >= 90 else 1 if ram >= 78 else 1 if ram >= 65 else 0
    score += 2 if disk >= 90 else 1 if disk >= 82 else 1 if disk >= 72 else 0
    score += 2 if temperature >= 82 else 1 if temperature >= 72 else 1 if temperature >= 62 else 0
    if score >= 7:
        return "CRITICAL"
    if score >= 3:
        return "WARNING"
    return "HEALTHY"


def build_row(mode):
    if mode == "healthy":
        cpu = random.uniform(5, 55)
        ram = random.uniform(20, 60)
        disk = random.uniform(20, 70)
        temp = random.uniform(35, 62)
    elif mode == "warning":
        cpu = random.uniform(60, 88)
        ram = random.uniform(60, 88)
        disk = random.uniform(70, 92)
        temp = random.uniform(62, 82)
    else:
        cpu = random.uniform(80, 100)
        ram = random.uniform(80, 100)
        disk = random.uniform(80, 100)
        temp = random.uniform(72, 98)

    cpu = round(min(cpu, 100), 1)
    ram = round(min(ram, 100), 1)
    disk = round(min(disk, 100), 1)
    temp = round(min(temp, 100), 1)
    return cpu, ram, disk, temp, risk_for(cpu, ram, disk, temp)


def main():
    rows = []
    for mode, count in (("healthy", 450), ("warning", 300), ("critical", 150)):
        for _ in range(count):
            rows.append(build_row(mode))
    random.shuffle(rows)

    with open(DATASET, "w", newline="", encoding="utf-8") as handle:
        writer = csv.writer(handle)
        writer.writerow(["cpu_usage", "ram_usage", "disk_usage", "temperature", "risk"])
        writer.writerows(rows)

    print(f"Wrote {len(rows)} rows to {DATASET}")


if __name__ == "__main__":
    main()
