# main.py - Simplified Working Version
import sys

# The endpoints below log with emoji (✅ ❌ 🔵). On Windows the default console
# encoding is cp1252, which cannot encode those characters, so a bare print()
# raises UnicodeEncodeError. When that happens inside an except block it masks
# the real error and turns otherwise-healthy endpoints into HTTP 500s. Force
# UTF-8 on the standard streams so logging can never break request handling.
for _stream in (sys.stdout, sys.stderr):
    try:
        _stream.reconfigure(encoding="utf-8")
    except (AttributeError, ValueError):
        pass

from fastapi import FastAPI, HTTPException
from assistant_router import router as assistant_router
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import FileResponse
from pydantic import BaseModel, Field
from datetime import datetime
from typing import Dict, Any, Optional
import firebase_admin
from firebase_admin import credentials, firestore
import os
from fpdf import FPDF
from io import BytesIO

# --- Material Price Constants ---
LIVE_RATLAM_PRICES = {
    "A_Class": {
        "brick": 7.50,
        "cement": 350.00,
        "sand": 2800.00,
        "rebar": 65.00,
        "gitti": 1800.00,
        "labor": 450.00,
        "finishing": 1.2
    },
    "B_Class": {
        "brick": 7.00,
        "cement": 350.00,
        "sand": 2800.00,
        "rebar": 65.00,
        "gitti": 1800.00,
        "labor": 400.00,
        "finishing": 1.0
    },
    "C_Class": {
        "brick": 6.50,
        "cement": 350.00,
        "sand": 2800.00,
        "rebar": 65.00,
        "gitti": 1800.00,
        "labor": 350.00,
        "finishing": 0.9
    },
    "Premium": {
        "brick": 8.00,
        "cement": 380.00,
        "sand": 3000.00,
        "rebar": 68.00,
        "gitti": 2000.00,
        "labor": 500.00,
        "finishing": 1.4
    },
    "Luxury": {
        "brick": 9.00,
        "cement": 400.00,
        "sand": 3200.00,
        "rebar": 70.00,
        "gitti": 2200.00,
        "labor": 600.00,
        "finishing": 1.6
    }
}

FLOORING_PRICES = {
    "Basic": 35.00,
    "Standard": 65.00,
    "Premium": 120.00,
    "Marble": 180.00,
    "Granite": 250.00
}

ROOF_PRICES = {
    "RCC": 1.0,
    "Pitched": 1.35,
    "Flat": 0.9
}

ADDITIONAL_COSTS = {
    "plumbing": 45.00,
    "electrical": 35.00,
    "premium_plumbing": 75.00,
    "premium_electrical": 60.00
}

# --- Firebase Initialization ---
import json

try:
    raw_cred = os.environ.get("FIREBASE_SERVICE_ACCOUNT_JSON")
    if raw_cred:
        cred = credentials.Certificate(json.loads(raw_cred))
    else:
        cred = credentials.Certificate("serviceAccountKey.json")
    firebase_admin.initialize_app(cred)
    db = firestore.client()
    print("INFO: Firebase Admin SDK initialized successfully.")
except Exception as e:
    print(f"ERROR initializing Firebase: {e}")
    db = None

# --- FastAPI App Initialization ---
app = FastAPI(
    title="BlazeCore API",
    description="Cost Estimation Platform Backend",
    version="1.0.0"
)

app.include_router(assistant_router)

# --- CORS Configuration ---
app.add_middleware(
    CORSMiddleware,
    allow_origins=[
        "http://localhost:3000",
        "http://localhost:8081",
        "http://127.0.0.1:8081",
        "http://10.0.2.2:8000",
        "exp://192.168.1.2:19000",
        "http://localhost:19006",
        "capacitor://localhost",
        "ionic://localhost",
        "*"
    ],
    allow_credentials=True,
    allow_methods=["GET", "POST", "PUT", "DELETE", "OPTIONS"],
    allow_headers=[
        "Content-Type",
        "Authorization",
        "Accept",
        "Origin",
        "X-Requested-With"
    ],
)

# --- Pydantic Models ---
from enum import Enum

class ConstructionType(str, Enum):
    A_CLASS = "A_Class"
    B_CLASS = "B_Class"
    C_CLASS = "C_Class"
    PREMIUM = "Premium"
    LUXURY = "Luxury"

class FlooringType(str, Enum):
    BASIC = "Basic"
    STANDARD = "Standard"
    PREMIUM = "Premium"
    MARBLE = "Marble"
    GRANITE = "Granite"

class RoofType(str, Enum):
    RCC = "RCC"
    PITCHED = "Pitched"
    FLAT = "Flat"

class EstimateRequest(BaseModel):
    length: float = Field(..., gt=0, le=100)
    width: float = Field(..., gt=0, le=100)
    height: float = Field(..., gt=0, le=20)
    construction_type: ConstructionType = Field(...)
    flooring_type: Optional[FlooringType] = Field(default=FlooringType.STANDARD)
    roof_type: Optional[RoofType] = Field(default=RoofType.RCC)
    include_plumbing: bool = Field(default=True)
    include_electrical: bool = Field(default=True)
    location: str = Field(default="Ratlam, Madhya Pradesh")
    use_simple_scaling: bool = Field(default=False)

class ProjectSaveRequest(BaseModel):
    user_id: str = Field(default="default_user")
    project_name: str = Field(..., min_length=1, max_length=100)
    estimated_cost: float = Field(default=0)
    estimate_parameters: Dict[str, Any] = Field(default_factory=dict)

class ProjectResponse(BaseModel):
    id: str
    project_name: str
    estimated_cost: float
    created_at: str
    user_id: str
    estimate_parameters: Dict[str, Any]

class InsuranceRequest(BaseModel):
    total_cost: float = Field(..., gt=0, description="Total estimated project cost")

class InsuranceResponse(BaseModel):
    total_cost: float
    min_premium: float
    max_premium: float
    min_premium_formatted: str
    max_premium_formatted: str
    percentage_min: float
    percentage_max: float

# --- API Endpoints ---
@app.get("/")
def read_root():
    """API Status Check"""
    return {
        "status": "online",
        "service": "BlazeCore API",
        "version": "1.0.0"
    }

@app.post("/estimate")
async def get_estimate(request: EstimateRequest):
    """Calculate construction cost estimate"""
    try:
        length_m = request.length * 0.3048
        width_m = request.width * 0.3048
        height_m = request.height * 0.3048
        
        floor_area_sqft = request.length * request.width
        
        wall_area_m2 = 2 * (length_m + width_m) * height_m
        wall_volume_m3 = wall_area_m2 * 0.228
        brick_volume_m3 = 0.002
        bricks_required = wall_volume_m3 / brick_volume_m3
        
        per_1000_sqft = {
            "cement_bags": 400,
            "sand_tons": 81.6,
            "rebar_kg": 4000,
            "aggregate_tons": 60.8,
        }
        
        scaling_factor = floor_area_sqft / 1000
        
        cement_bags = per_1000_sqft["cement_bags"] * scaling_factor
        sand_tons = per_1000_sqft["sand_tons"] * scaling_factor
        rebar_kg = per_1000_sqft["rebar_kg"] * scaling_factor
        aggregate_tons = per_1000_sqft["aggregate_tons"] * scaling_factor
        
        prices = {
            "brick_per_unit": 7.00,
            "cement_per_bag": 350.00,
            "sand_per_ton": 1400.00,
            "rebar_per_kg": 65.00,
            "aggregate_per_ton": 1100.00,
        }
        
        materials = {
            "Brick": {
                "quantity": round(bricks_required, 0),
                "unit": "units",
                "rate": prices["brick_per_unit"],
                "cost": round(bricks_required * prices["brick_per_unit"], 2),
                "name_hindi": "ईंट"
            },
            "Cement": {
                "quantity": round(cement_bags, 0),
                "unit": "bags",
                "rate": prices["cement_per_bag"],
                "cost": round(cement_bags * prices["cement_per_bag"], 2),
                "name_hindi": "सीमेंट"
            },
            "Sand": {
                "quantity": round(sand_tons, 2),
                "unit": "tons",
                "rate": prices["sand_per_ton"],
                "cost": round(sand_tons * prices["sand_per_ton"], 2),
                "name_hindi": "बालू"
            },
            "Rebar (Sariyaa)": {
                "quantity": round(rebar_kg, 0),
                "unit": "kg",
                "rate": prices["rebar_per_kg"],
                "cost": round(rebar_kg * prices["rebar_per_kg"], 2),
                "name_hindi": "स्टीलल (रीबार)"
            },
            "Aggregate (Gitti)": {
                "quantity": round(aggregate_tons, 2),
                "unit": "tons",
                "rate": prices["aggregate_per_ton"],
                "cost": round(aggregate_tons * prices["aggregate_per_ton"], 2),
                "name_hindi": "एग्रीगेट"
            }
        }
        
        total_material_cost = sum(material["cost"] for material in materials.values())
        
        return {
            "success": True,
            "materials": materials,
            "summary": {
                "total_cost": round(total_material_cost, 2),
                "area_sqft": round(floor_area_sqft, 2),
                "cost_per_sqft": round(total_material_cost / floor_area_sqft if floor_area_sqft > 0 else 0, 2),
            },
            "total_material_cost": round(total_material_cost, 2),
        }

    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Error calculating estimate: {str(e)}")

@app.post("/generate_pdf")
async def generate_pdf(data: Dict[str, Any]):
    """Generate a PDF report for the project estimate"""
    try:
        project_name = data.get("project_name", "Estimate").strip()
        dimensions = data.get("dimensions", {})
        materials = data.get("materials", {})
        total_cost = data.get("total_cost", 0)
        summary = data.get("summary", {})
        
        # Debug: Log incoming data
        print(f"🔴 RAW DATA RECEIVED:")
        print(f"  project_name: {repr(project_name)}")
        print(f"  total_cost: {repr(total_cost)}")
        print(f"  summary: {repr(summary)}")
        
        # Ensure we have valid data
        if not project_name or project_name == "Estimate":
            project_name = "Project Estimate"
        
        print(f"🔵 PDF Generation - Project: {project_name}, Cost: {total_cost}, Materials: {len(materials)}")

        pdf = FPDF(format='A4')
        pdf.add_page()
        pdf.set_font("Helvetica", "B", 20)
        pdf.cell(0, 20, f"Project Estimate: {project_name}", ln=True, align="C")
        
        pdf.set_font("Helvetica", "", 10)
        pdf.cell(0, 10, f"Generated: {datetime.now().strftime('%d/%m/%Y %H:%M:%S')}", ln=True, align="C")
        pdf.ln(10)

        pdf.set_font("Helvetica", "B", 12)
        pdf.cell(0, 10, "Project Dimensions", ln=True)
        pdf.set_font("Helvetica", "", 10)
        pdf.cell(0, 8, f"Length: {dimensions.get('length', 'N/A')} ft", ln=True)
        pdf.cell(0, 8, f"Width: {dimensions.get('width', 'N/A')} ft", ln=True)
        pdf.cell(0, 8, f"Height: {dimensions.get('height', 'N/A')} ft", ln=True)
        if summary.get('area_sqft'):
            pdf.cell(0, 8, f"Floor Area: {summary['area_sqft']} sq. ft.", ln=True)
        pdf.ln(10)

        pdf.set_font("Helvetica", "B", 12)
        pdf.cell(0, 10, "Material Cost Breakdown", ln=True)
        pdf.set_font("Helvetica", "B", 10)
        
        col_widths = [55, 30, 35, 40]
        pdf.cell(col_widths[0], 8, "Material", border=1, align="L")
        pdf.cell(col_widths[1], 8, "Qty", border=1, align="C")
        pdf.cell(col_widths[2], 8, "Rate (Rs)", border=1, align="R")
        pdf.cell(col_widths[3], 8, "Cost (Rs)", border=1, align="R")
        pdf.ln()

        pdf.set_font("Helvetica", "", 9)
        total_items = 0
        for material_name, material_data in materials.items():
            quantity = material_data.get("quantity", 0)
            unit = material_data.get("unit", "")
            rate = material_data.get("rate", 0)
            cost = material_data.get("cost", 0)
            total_items += 1
            
            # Format quantity with unit
            qty_str = f"{quantity:.1f}" if isinstance(quantity, float) and quantity % 1 != 0 else str(int(quantity)) if isinstance(quantity, float) else str(quantity)
            rate_str = f"{rate:,.2f}"
            cost_str = f"{cost:,.2f}"
            
            pdf.cell(col_widths[0], 7, f"{material_name}", border=1)
            pdf.cell(col_widths[1], 7, f"{qty_str} {unit}", border=1, align="C")
            pdf.cell(col_widths[2], 7, f"Rs {rate_str}", border=1, align="R")
            pdf.cell(col_widths[3], 7, f"Rs {cost_str}", border=1, align="R")
            pdf.ln()

        # Add total row with emphasis
        pdf.set_font("Helvetica", "B", 10)
        pdf.cell(col_widths[0], 8, "TOTAL", border=1)
        pdf.cell(col_widths[1], 8, "", border=1)
        pdf.cell(col_widths[2], 8, "", border=1)
        pdf.cell(col_widths[3], 8, f"Rs {total_cost:,.2f}", border=1, align="R")
        pdf.ln()

        pdf.set_font("Helvetica", "B", 11)
        pdf.ln(5)
        pdf.cell(130, 10, "TOTAL PROJECT COST:", border=0)
        pdf.cell(40, 10, f"Rs {total_cost:,.2f}", border=0, align="R")
        
        pdf.ln(15)
        pdf.set_font("Helvetica", "", 9)
        if summary.get('cost_per_sqft'):
            pdf.cell(0, 8, f"Cost per sq.ft: Rs {summary.get('cost_per_sqft', 0):,.2f}", ln=True)
        
        # Add insurance information
        min_insurance = total_cost * 0.01
        max_insurance = total_cost * 0.03
        pdf.ln(10)
        pdf.set_font("Helvetica", "B", 11)
        pdf.cell(0, 10, "Site Insurance Premium (Estimated)", ln=True)
        pdf.set_font("Helvetica", "", 9)
        pdf.cell(0, 8, f"Minimum (1%): Rs {min_insurance:,.2f}", ln=True)
        pdf.cell(0, 8, f"Maximum (3%): Rs {max_insurance:,.2f}", ln=True)

        # Use system temp directory
        import tempfile
        import os
        temp_dir = tempfile.gettempdir()
        safe_project_name = "".join(c for c in project_name if c.isalnum() or c in (' ', '-', '_')).rstrip()
        pdf_filename = f"{safe_project_name}_Estimate.pdf"
        pdf_path = os.path.join(temp_dir, pdf_filename)
        pdf.output(pdf_path)
        
        print(f"✅ PDF generated successfully: {pdf_filename}")

        return FileResponse(
            pdf_path,
            media_type="application/pdf",
            filename=pdf_filename
        )

    except Exception as e:
        print(f"❌ Error generating PDF: {str(e)}")
        raise HTTPException(status_code=500, detail=f"Failed to generate PDF: {str(e)}")

@app.post("/save_project")
async def save_project(project: ProjectSaveRequest):
    """Save a project to Firestore"""
    try:
        current_time = datetime.now().isoformat()
        
        project_data = {
            "project_name": project.project_name,
            "estimated_cost": project.estimated_cost,
            "estimate_parameters": project.estimate_parameters,
            "created_at": current_time,
            "updated_at": current_time
        }
        
        if db:
            try:
                projects_ref = db.collection("projects").document(project.user_id).collection("projects_list")
                doc_ref = projects_ref.add(project_data)
                project_id = doc_ref[1].id
                print(f"✅ Project saved: {project.user_id}/projects_list/{project_id}")
                
                return {
                    "success": True,
                    "message": f"Project '{project.project_name}' saved successfully",
                    "project_id": project_id
                }
            except Exception as firebase_error:
                print(f"❌ Firebase save failed: {firebase_error}")
                raise HTTPException(status_code=500, detail=f"Firebase error: {str(firebase_error)}")
        else:
            raise HTTPException(status_code=500, detail="Firebase not initialized")
        
    except HTTPException:
        raise
    except Exception as e:
        print(f"❌ Error saving project: {e}")
        raise HTTPException(status_code=500, detail=f"Failed to save project: {str(e)}")

@app.get("/projects")
async def get_projects():
    """Fetch all projects for default user"""
    return await get_user_projects("default_user")

@app.get("/projects/{user_id}")
async def get_user_projects(user_id: str):
    """Fetch all projects for a specific user"""
    try:
        projects = []
        
        if db:
            try:
                projects_ref = db.collection("projects").document(user_id).collection("projects_list")
                query = projects_ref.order_by("created_at", direction=firestore.Query.DESCENDING)
                docs = query.stream()
                
                for doc in docs:
                    project_data = doc.to_dict()
                    projects.append({
                        "id": doc.id,
                        "project_name": project_data.get("project_name", ""),
                        "estimated_cost": project_data.get("estimated_cost", 0),
                        "created_at": project_data.get("created_at", ""),
                        "user_id": user_id,
                        "estimate_parameters": project_data.get("estimate_parameters", {})
                    })
                
                print(f"✅ Retrieved {len(projects)} projects for user: {user_id}")
                
            except Exception as firebase_error:
                print(f"❌ Firebase query failed: {firebase_error}")
                raise HTTPException(status_code=500, detail=f"Firebase error: {str(firebase_error)}")
        else:
            raise HTTPException(status_code=500, detail="Firebase not initialized")
        
        return {
            "success": True,
            "projects": projects
        }
        
    except HTTPException:
        raise
    except Exception as e:
        print(f"❌ Error fetching projects: {e}")
        raise HTTPException(status_code=500, detail=f"Failed to fetch projects: {str(e)}")

@app.delete("/projects/{user_id}/{project_id}")
async def delete_project(user_id: str, project_id: str):
    """Delete a specific project for a user"""
    try:
        if not db:
            raise HTTPException(status_code=500, detail="Firebase not initialized")
        
        try:
            projects_ref = db.collection("projects").document(user_id).collection("projects_list").document(project_id)
            projects_ref.delete()
            
            print(f"✅ Project deleted: {user_id}/projects_list/{project_id}")
            
            return {
                "success": True,
                "message": f"Project deleted successfully"
            }
        except Exception as firebase_error:
            print(f"❌ Firebase delete failed: {firebase_error}")
            raise HTTPException(status_code=500, detail=f"Firebase error: {str(firebase_error)}")
            
    except HTTPException:
        raise
    except Exception as e:
        print(f"❌ Error deleting project: {e}")
        raise HTTPException(status_code=500, detail=f"Failed to delete project: {str(e)}")

@app.post("/insurance")
async def calculate_insurance(request: InsuranceRequest):
    """
    Calculate site insurance premium range based on total project cost.
    
    Insurance Premium Calculation:
    - Minimum: 1% of total cost
    - Maximum: 3% of total cost
    
    Example:
    - Total Cost: ₹5,00,000
    - Min Premium (1%): ₹5,000
    - Max Premium (3%): ₹15,000
    """
    try:
        total_cost = request.total_cost
        
        # Calculate premiums
        min_premium = total_cost * 0.01  # 1%
        max_premium = total_cost * 0.03  # 3%
        
        # Format for Indian currency (INR)
        def format_currency(amount: float) -> str:
            """Format amount as Indian Rupees with commas"""
            return f"₹{amount:,.0f}"
        
        response = InsuranceResponse(
            total_cost=total_cost,
            min_premium=min_premium,
            max_premium=max_premium,
            min_premium_formatted=format_currency(min_premium),
            max_premium_formatted=format_currency(max_premium),
            percentage_min=1.0,
            percentage_max=3.0
        )
        
        print(f"✅ Insurance calculated: Total={total_cost:,.0f}, Min={min_premium:,.0f}, Max={max_premium:,.0f}")
        
        return response
        
    except ValueError as ve:
        print(f"❌ Invalid input: {ve}")
        raise HTTPException(status_code=400, detail=f"Invalid input: {str(ve)}")
    except Exception as e:
        print(f"❌ Error calculating insurance: {e}")
        raise HTTPException(status_code=500, detail=f"Failed to calculate insurance: {str(e)}")
