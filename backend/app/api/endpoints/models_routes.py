from fastapi import APIRouter, Depends
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession
from app.core.database import get_db
from app.models.models import DashboardAsset
from app.schemas.schemas import APIResponse

router = APIRouter()


@router.get("/models/{dataset_id}", response_model=APIResponse[dict])
async def get_models_comparison(dataset_id: str, db: AsyncSession = Depends(get_db)):
    try:
        stmt = select(DashboardAsset).where(
            DashboardAsset.dataset_id == dataset_id,
            DashboardAsset.asset_category == "leaderboard"
        )
        result = await db.execute(stmt)
        asset = result.scalar_one_or_none()

        if not asset:
            return APIResponse(
                success=True,
                data={"leaderboard": [], "best_model": {}}
            )

        return APIResponse(
            success=True,
            data={
                "best_model": {"name": asset.payload.get("best_model")},
                "leaderboard": asset.payload.get("leaderboard", [])
            }
        )
    except Exception as e:
        return APIResponse(success=False, error=str(e))