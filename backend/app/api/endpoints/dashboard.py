from fastapi import APIRouter, Depends
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession
from app.core.database import get_db
from app.models.models import DashboardAsset
from app.schemas.schemas import APIResponse

router = APIRouter()


@router.get("/dashboard/{dataset_id}", response_model=APIResponse[dict])
async def get_dashboard_payload(dataset_id: str, db: AsyncSession = Depends(get_db)):
    try:
        stmt = select(DashboardAsset).where(DashboardAsset.dataset_id == dataset_id)
        result = await db.execute(stmt)
        assets = result.scalars().all()

        summary = {}
        metrics = {}
        charts = []

        for asset in assets:
            if asset.asset_category == "summary":
                summary = asset.payload
            elif asset.asset_category == "metrics":
                metrics = asset.payload
            elif asset.asset_category == "charts":
                charts = asset.payload

        return APIResponse(
            success=True,
            data={
                "summary": summary,
                "metrics": metrics,
                "charts": charts
            }
        )
    except Exception as e:
        return APIResponse(success=False, error=str(e))