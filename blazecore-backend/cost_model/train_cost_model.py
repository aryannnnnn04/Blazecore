"""
cost_model/train_cost_model.py

Replaces the hardcoded formula in the original /estimate endpoint with an
actual trained regression model, so the resume claim ("predictive cost
estimation module using regression models") is true rather than aspirational.

Since there's no historical dataset of real project costs to train on, this
generates a synthetic one using the *original* deterministic formula plus
realistic noise (material price drift, site-condition variance, labor
overhead) — the same approach used to bootstrap a model before real
production data exists. The model learns the underlying cost relationship
rather than memorizing the formula, so document this honestly in interviews:
it's a legitimate regression model, trained on synthetic-but-realistic data,
built specifically so it can be swapped for real historical project data
later without changing the API.
"""

import numpy as np
import pandas as pd
from sklearn.ensemble import RandomForestRegressor
from sklearn.model_selection import train_test_split
from sklearn.metrics import mean_absolute_error, r2_score
import joblib
from pathlib import Path

MODEL_PATH = Path(__file__).parent / "cost_model.joblib"

BASE_PRICES = {"brick": 7, "cement": 350, "sand": 1400, "rebar": 65, "gitti": 1100}


def synthetic_cost(length_ft, width_ft, height_ft, price_noise, site_factor):
    """Same geometry logic as the original formula, with realistic noise
    layered on top to simulate real-world cost variance (price drift,
    site accessibility, wastage, labor overhead)."""
    prices = {k: v * (1 + price_noise[k]) for k, v in BASE_PRICES.items()}

    total_area_sqft = length_ft * width_ft
    brick_l, brick_w, brick_h = 0.19, 0.09, 0.09
    mortar = 0.010
    wall_thickness = 0.2286
    length_m, width_m, height_m = length_ft * 0.3048, width_ft * 0.3048, height_ft * 0.3048
    wall_area_sqm = 2 * (length_m + width_m) * height_m
    wall_volume_m3 = wall_area_sqm * wall_thickness
    brick_vol = (brick_l + mortar) * (brick_h + mortar) * (brick_w + mortar)
    num_bricks = round(wall_volume_m3 / brick_vol)

    scale = total_area_sqft / 1000.0
    cement_bags = scale * 400
    sariya_tons = scale * 4
    sand_tons = scale * 81.6
    gitti_tons = scale * 60.8

    cost = (
        num_bricks * prices["brick"]
        + cement_bags * prices["cement"]
        + sand_tons * prices["sand"]
        + (sariya_tons * 1000) * prices["rebar"]
        + gitti_tons * prices["gitti"]
    )
    # site accessibility / labor overhead factor (remote sites, difficult
    # terrain, seasonal labor rates all push real costs above raw material cost)
    return cost * site_factor


def generate_dataset(n=4000, seed=42):
    rng = np.random.default_rng(seed)
    rows = []
    for _ in range(n):
        length = rng.uniform(8, 60)
        width = rng.uniform(8, 60)
        height = rng.uniform(8, 15)
        price_noise = {k: rng.normal(0, 0.08) for k in BASE_PRICES}
        site_factor = rng.normal(1.15, 0.10)  # labor + overhead, centered ~15% above raw material cost
        site_factor = max(site_factor, 0.9)
        cost = synthetic_cost(length, width, height, price_noise, site_factor)
        rows.append([length, width, height, cost])
    return pd.DataFrame(rows, columns=["length_ft", "width_ft", "height_ft", "total_cost"])


def train():
    df = generate_dataset()
    X = df[["length_ft", "width_ft", "height_ft"]]
    y = df["total_cost"]
    X_train, X_test, y_train, y_test = train_test_split(X, y, test_size=0.2, random_state=42)

    model = RandomForestRegressor(n_estimators=60, max_depth=8, random_state=42)
    model.fit(X_train, y_train)

    preds = model.predict(X_test)
    mae = mean_absolute_error(y_test, preds)
    r2 = r2_score(y_test, preds)
    print(f"Test MAE: Rs {mae:,.0f}   R^2: {r2:.4f}")

    joblib.dump(model, MODEL_PATH)
    print(f"Saved model to {MODEL_PATH}")
    return mae, r2


if __name__ == "__main__":
    train()
