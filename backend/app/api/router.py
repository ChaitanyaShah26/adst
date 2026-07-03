from fastapi import APIRouter
from app.api.endpoints import (
    datasets,
    workflows,
    dashboard,
    models_routes,
    reports,
    agents,
    visualizations,
)

api_router = APIRouter()

api_router.include_router(datasets.router, tags=["datasets"])
api_router.include_router(workflows.router, tags=["workflows"])
api_router.include_router(dashboard.router, tags=["dashboard"])
api_router.include_router(models_routes.router, tags=["models"])
api_router.include_router(reports.router, tags=["reports"])
api_router.include_router(agents.router, tags=["agents"])
api_router.include_router(visualizations.router, tags=["visualizations"])