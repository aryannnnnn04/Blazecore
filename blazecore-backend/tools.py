"""
tools.py

These are the functions exposed to the Gemini agent as tools. This is the
tool-calling / function-calling pattern, deliberately chosen over raw
text-to-SQL: the model can only ever call one of these five well-defined,
parameterized functions — it can never generate and execute arbitrary SQL
against the database. That's a real safety boundary you can explain in an
interview, not just a design preference.

The google-genai SDK reads each function's type hints and docstring to
build the tool schema automatically (that's why the docstrings below are
written for the model to read, not just for humans).
"""

from database import get_connection
from cost_model.train_cost_model import BASE_PRICES
import joblib
from pathlib import Path

_MODEL_PATH = Path(__file__).parent / "cost_model" / "cost_model.joblib"
_model = None


def _get_model():
    global _model
    if _model is None:
        _model = joblib.load(_MODEL_PATH)
    return _model


def get_overbudget_projects(threshold_percent: float = 0.0) -> list[dict]:
    """Get all construction projects whose spending has exceeded their budget.

    Args:
        threshold_percent: Only include projects that are over budget by at
            least this percentage. Use 0 to list every project currently
            over budget at all.

    Returns:
        A list of projects with name, site, budget, spent, and how far over
        budget each one is, sorted worst-first.
    """
    conn = get_connection()
    rows = conn.execute("SELECT name, site, status, budget, spent FROM projects").fetchall()
    conn.close()

    results = []
    for r in rows:
        if r["budget"] <= 0:
            continue
        overrun_pct = ((r["spent"] - r["budget"]) / r["budget"]) * 100
        if overrun_pct >= threshold_percent and overrun_pct > 0:
            results.append({
                "name": r["name"],
                "site": r["site"],
                "status": r["status"],
                "budget": round(r["budget"], 2),
                "spent": round(r["spent"], 2),
                "overrun_percent": round(overrun_pct, 1),
            })
    results.sort(key=lambda x: x["overrun_percent"], reverse=True)
    return results


def get_inventory_shortages() -> list[dict]:
    """Get all inventory items across every project that are currently
    below their reorder threshold and need restocking.

    Returns:
        A list of shortages with project name, item, current quantity,
        unit, and reorder threshold.
    """
    conn = get_connection()
    rows = conn.execute("""
        SELECT p.name AS project_name, i.item, i.quantity, i.unit, i.reorder_threshold
        FROM inventory i JOIN projects p ON i.project_id = p.id
        WHERE i.quantity < i.reorder_threshold
        ORDER BY (i.reorder_threshold - i.quantity) DESC
    """).fetchall()
    conn.close()
    return [dict(r) for r in rows]


def get_workforce_summary(project_name: str = "") -> list[dict]:
    """Get workforce headcount and hours logged this week, broken down by
    role, for a specific project or for all projects if none is given.

    Args:
        project_name: Exact or partial project name to filter by. Leave
            empty to get workforce data across all projects.

    Returns:
        A list of role-level workforce records with headcount and hours.
    """
    conn = get_connection()
    if project_name:
        rows = conn.execute("""
            SELECT p.name AS project_name, w.role, w.headcount, w.hours_this_week
            FROM workforce w JOIN projects p ON w.project_id = p.id
            WHERE p.name LIKE ?
        """, (f"%{project_name}%",)).fetchall()
    else:
        rows = conn.execute("""
            SELECT p.name AS project_name, w.role, w.headcount, w.hours_this_week
            FROM workforce w JOIN projects p ON w.project_id = p.id
        """).fetchall()
    conn.close()
    return [dict(r) for r in rows]


def get_project_status(project_name: str) -> dict:
    """Get full status details for one specific construction project by name.

    Args:
        project_name: Exact or partial name of the project to look up.

    Returns:
        Project details including budget, spent, status, and site, or an
        error message if no matching project is found.
    """
    conn = get_connection()
    row = conn.execute(
        "SELECT name, site, status, budget, spent, start_date FROM projects WHERE name LIKE ?",
        (f"%{project_name}%",),
    ).fetchone()
    conn.close()
    if row is None:
        return {"error": f"No project found matching '{project_name}'"}
    return dict(row)


def estimate_project_cost(length_ft: float, width_ft: float, height_ft: float) -> dict:
    """Estimate the construction cost for a room or structure of the given
    dimensions, using the trained cost prediction model.

    Args:
        length_ft: Length of the structure in feet.
        width_ft: Width of the structure in feet.
        height_ft: Height of the structure in feet.

    Returns:
        The predicted total cost in rupees.
    """
    model = _get_model()
    import pandas as pd
    X = pd.DataFrame([[length_ft, width_ft, height_ft]], columns=["length_ft", "width_ft", "height_ft"])
    pred = model.predict(X)[0]
    return {"estimated_cost_inr": round(float(pred), 2)}


ALL_TOOLS = [
    get_overbudget_projects,
    get_inventory_shortages,
    get_workforce_summary,
    get_project_status,
    estimate_project_cost,
]
