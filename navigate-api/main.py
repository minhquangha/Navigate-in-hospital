import sys
import os
import uvicorn
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from fastapi.staticfiles import StaticFiles

# Add root directory to sys.path
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))

from app.api.routes import router as api_router, get_graph

app = FastAPI(
    title="Digital Twin Hospital Routing API",
    description="Backend API adapter wrapping existing hospital routing core.",
    version="1.0.0"
)

# CORS middleware for Frontend integration
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Static files for floor map images
data_dir = os.path.join(os.path.dirname(__file__), "app", "data")
if os.path.exists(data_dir):
    app.mount("/static", StaticFiles(directory=data_dir), name="static")

# Register API routes
app.include_router(api_router)


@app.on_event("startup")
def startup_event():
    # Pre-load graph into memory
    print("Loading graph.json into memory...")
    get_graph()
    print("Graph loaded successfully!")


@app.get("/")
def read_root():
    return {
        "status": "online",
        "service": "Digital Twin Hospital Routing API",
        "docs": "/docs"
    }


if __name__ == "__main__":
    uvicorn.run("main:app", host="0.0.0.0", port=8080, reload=True)