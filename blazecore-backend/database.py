"""
database.py
SQLite schema + seed data for the BlazeCore AI layer.

This is deliberately a *separate* SQLite file from the existing Firestore
data. Firestore stays as-is for user accounts / auth / saved estimates.
This DB holds the structured ERP data (budgets, inventory, workforce) that
the assistant needs to answer aggregate questions like "which sites are
over budget" — the kind of query relational data is built for, and
Firestore is not.
"""

import sqlite3
import random
from pathlib import Path

DB_PATH = Path(__file__).parent / "data" / "blazecore.db"


def get_connection():
    conn = sqlite3.connect(DB_PATH)
    conn.row_factory = sqlite3.Row
    return conn


def init_db():
    DB_PATH.parent.mkdir(exist_ok=True)
    conn = get_connection()
    cur = conn.cursor()

    cur.executescript("""
    DROP TABLE IF EXISTS projects;
    DROP TABLE IF EXISTS inventory;
    DROP TABLE IF EXISTS workforce;

    CREATE TABLE projects (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        name TEXT NOT NULL,
        site TEXT NOT NULL,
        status TEXT NOT NULL,              -- 'active', 'completed', 'on_hold'
        budget REAL NOT NULL,
        spent REAL NOT NULL,
        start_date TEXT NOT NULL
    );

    CREATE TABLE inventory (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        project_id INTEGER NOT NULL,
        item TEXT NOT NULL,
        quantity REAL NOT NULL,
        unit TEXT NOT NULL,
        reorder_threshold REAL NOT NULL,
        FOREIGN KEY (project_id) REFERENCES projects (id)
    );

    CREATE TABLE workforce (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        project_id INTEGER NOT NULL,
        role TEXT NOT NULL,
        headcount INTEGER NOT NULL,
        hours_this_week REAL NOT NULL,
        FOREIGN KEY (project_id) REFERENCES projects (id)
    );
    """)

    random.seed(42)

    project_names = [
        ("Sunrise Residency Tower A", "Indore"),
        ("Sunrise Residency Tower B", "Indore"),
        ("Greenfield Commercial Plaza", "Bhopal"),
        ("Riverside Villas Phase 1", "Indore"),
        ("Riverside Villas Phase 2", "Indore"),
        ("Metro Business Park", "Ujjain"),
        ("Hilltop Bungalows", "Indore"),
        ("Central Mall Renovation", "Bhopal"),
    ]
    statuses = ["active", "active", "active", "on_hold", "completed"]

    projects = []
    for i, (name, site) in enumerate(project_names, start=1):
        budget = random.randint(4_000_000, 25_000_000)
        # deliberately make ~40% of projects overrun, so the assistant
        # actually has something interesting to find
        overrun = random.random() < 0.4
        spent = budget * random.uniform(1.05, 1.35) if overrun else budget * random.uniform(0.4, 0.98)
        status = random.choice(statuses)
        start_date = f"2025-{random.randint(1,12):02d}-{random.randint(1,28):02d}"
        cur.execute(
            "INSERT INTO projects (name, site, status, budget, spent, start_date) VALUES (?,?,?,?,?,?)",
            (name, site, status, round(budget, 2), round(spent, 2), start_date),
        )
        projects.append((i, name))

    materials = ["Cement (bags)", "Bricks (units)", "Rebar (kg)", "Sand (tons)", "Gitti/Aggregate (tons)", "Tiles (sqft)"]
    for pid, _ in projects:
        for material in random.sample(materials, k=random.randint(3, 5)):
            threshold = random.randint(50, 500)
            # ~30% chance an item is currently below its reorder threshold
            low = random.random() < 0.3
            qty = threshold * random.uniform(0.2, 0.8) if low else threshold * random.uniform(1.1, 3.0)
            cur.execute(
                "INSERT INTO inventory (project_id, item, quantity, unit, reorder_threshold) VALUES (?,?,?,?,?)",
                (pid, material, round(qty, 1), material.split("(")[-1].strip(")"), threshold),
            )

    roles = ["Site Engineer", "Mason", "Electrician", "Plumber", "Laborer", "Supervisor"]
    for pid, _ in projects:
        for role in random.sample(roles, k=random.randint(2, 4)):
            headcount = random.randint(2, 15)
            hours = headcount * random.uniform(30, 48)
            cur.execute(
                "INSERT INTO workforce (project_id, role, headcount, hours_this_week) VALUES (?,?,?,?)",
                (pid, role, headcount, round(hours, 1)),
            )

    conn.commit()
    conn.close()
    print(f"Initialized {DB_PATH} with {len(projects)} projects.")


if __name__ == "__main__":
    init_db()
