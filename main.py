# main.py
import firebase_admin
from firebase_admin import credentials, firestore, auth
from fastapi import FastAPI, Depends, HTTPException
from fastapi.security import HTTPBearer, HTTPAuthorizationCredentials
from pydantic import BaseModel
from fastapi.middleware.cors import CORSMiddleware
from typing import Dict, Any

# --- Firebase Initialization ---
cred = credentials.Certificate("serviceAccountKey.json")
firebase_admin.initialize_app(cred)
db = firestore.client()

# --- Fetch Prices from Firestore on Startup ---
prices = {}
try:
    materials_ref = db.collection('materials')
    docs = materials_ref.stream()
    for doc in docs:
        data = doc.to_dict()
        prices[data['name']] = data['price']
    print("Successfully loaded prices from Firestore:", prices)
except Exception as e:
    print(f"Error loading prices from Firestore: {e}")
    prices = {"brick": 7, "cement": 350, "sand": 1400, "rebar": 65, "gitti": 1100}

# --- FastAPI Application ---
app = FastAPI()

origins = ["*"]
app.add_middleware(
    CORSMiddleware,
    allow_origins=origins,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# --- Pydantic Models ---
class RoomDimensions(BaseModel):
    length_ft: float
    width_ft: float
    height_ft: float

class ProjectData(BaseModel):
    projectName: str
    estimateDetails: Dict[str, Any]

# --- Security Dependency ---
token_auth_scheme = HTTPBearer()

async def get_current_user(token: HTTPAuthorizationCredentials = Depends(token_auth_scheme)):
    try:
        decoded_token = auth.verify_id_token(token.credentials)
        return decoded_token
    except Exception as e:
        raise HTTPException(
            status_code=401,
            detail=f"Invalid authentication credentials: {e}",
        )

# --- API Endpoints ---
@app.get("/")
def read_root():
    return {"message": "Welcome to the BlazeCore Backend!", "loaded_prices": prices}

@app.post("/estimate")
def calculate_cost(dimensions: RoomDimensions):
    # (Calculation logic remains the same)
    brick_price = prices.get('brick', 7)
    sand_price_per_ton = prices.get('sand', 1400)
    sariya_price_per_kg = prices.get('rebar', 65)
    cement_price_per_bag = prices.get('cement', 350)
    gitti_price_per_ton = prices.get('gitti', 1100)
    total_area_sqft = dimensions.length_ft * dimensions.width_ft
    brick_l, brick_w, brick_h = 0.19, 0.09, 0.09
    mortar_thickness = 0.010
    wall_thickness = 0.2286
    length_m = dimensions.length_ft * 0.3048
    width_m = dimensions.width_ft * 0.3048
    height_m = dimensions.height_ft * 0.3048
    wall_area_sqm = 2 * (length_m + width_m) * height_m
    wall_volume_m3 = wall_area_sqm * wall_thickness
    brick_with_mortar_volume_m3 = (brick_l + mortar_thickness) * (brick_h + mortar_thickness) * (brick_w + mortar_thickness)
    num_bricks = round((wall_volume_m3 / brick_with_mortar_volume_m3))
    scale_factor = total_area_sqft / 1000.0
    cement_bags = scale_factor * 400
    sariya_tons = scale_factor * 4
    sand_tons = scale_factor * 81.6
    gitti_tons = scale_factor * 60.8
    cost_bricks = num_bricks * brick_price
    cost_cement = cement_bags * cement_price_per_bag
    cost_sand = sand_tons * sand_price_per_ton
    cost_sariya = (sariya_tons * 1000) * sariya_price_per_kg
    cost_gitti = gitti_tons * gitti_price_per_ton
    total_cost = cost_bricks + cost_cement + cost_sand + cost_sariya + cost_gitti
    return {
        'bricks': {'quantity': num_bricks, 'cost': round(cost_bricks, 2)},
        'cement': {'quantity': round(cement_bags), 'cost': round(cost_cement, 2)},
        'sand': {'quantity': round(sand_tons, 2), 'cost': round(cost_sand, 2)},
        'sariya': {'quantity': round(sariya_tons, 2), 'cost': round(cost_sariya, 2)},
        'gitti': {'quantity': round(gitti_tons, 2), 'cost': round(cost_gitti, 2)},
        'total': round(total_cost, 2),
    }

@app.post("/projects")
def save_project(project_data: ProjectData, user: dict = Depends(get_current_user)):
    try:
        user_id = user['uid']
        data_to_save = {
            "userId": user_id,
            "projectName": project_data.projectName,
            "estimate": project_data.estimateDetails,
            "createdAt": firestore.SERVER_TIMESTAMP
        }
        project_ref = db.collection('projects').add(data_to_save)
        return {"status": "success", "project_id": project_ref[1].id}
    except Exception as e:
        raise HTTPException(
            status_code=500,
            detail=f"An error occurred while saving the project: {e}",
        )

# --- NEW: Endpoint to get all projects for a user ---
@app.get("/projects")
def get_projects(user: dict = Depends(get_current_user)):
    try:
        user_id = user['uid']
        
        # Query Firestore for projects belonging to the user, order by most recent
        projects_ref = db.collection('projects').where('userId', '==', user_id).order_by('createdAt', direction=firestore.Query.DESCENDING)
        docs = projects_ref.stream()
        
        projects_list = []
        for doc in docs:
            project_data = doc.to_dict()
            project_data['id'] = doc.id # Add the document ID to the data
            projects_list.append(project_data)
            
        return projects_list
    except Exception as e:
        raise HTTPException(
            status_code=500,
            detail=f"An error occurred while fetching projects: {e}",
        )