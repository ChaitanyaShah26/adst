from fastapi import APIRouter, Depends
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession
from app.core.database import get_db
from app.models.models import AgentExecution
from app.schemas.schemas import APIResponse, AgentStatusResponse, AgentStatusItem

router = APIRouter()


@router.get("/agents/{workflow_id}", response_model=APIResponse[AgentStatusResponse])
async def get_agents_status(workflow_id: str, db: AsyncSession = Depends(get_db)):
    try:
        stmt = select(AgentExecution).where(AgentExecution.workflow_id == workflow_id)
        result = await db.execute(stmt)
        executions = result.scalars().all()

        items = []
        for execution in executions:
            items.append(
                AgentStatusItem(
                    name=execution.agent_name,
                    status=execution.status
                )
            )

        if not items:
            items.append(
                AgentStatusItem(
                    name="Discovery & Strategic Agent Team",
                    status="running"
                )
            )

        return APIResponse(
            success=True,
            data=AgentStatusResponse(agents=items)
        )
    except Exception as e:
        return APIResponse(success=False, error=str(e))