from fastapi import APIRouter, Depends, BackgroundTasks
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession
from app.core.database import get_db
from app.models.models import Workflow, AgentExecution
from app.schemas.schemas import APIResponse, AnalyzeRequest, AnalyzeResponse, WorkflowStatusResponse
from app.services.workflow_service import execute_adst_pipeline

router = APIRouter()


@router.post("/analyze", response_model=APIResponse[AnalyzeResponse])
async def trigger_analysis(
    payload: AnalyzeRequest,
    background_tasks: BackgroundTasks,
    db: AsyncSession = Depends(get_db)
):
    try:
        new_workflow = Workflow(
            dataset_id=payload.dataset_id,
            status="pending"
        )
        db.add(new_workflow)
        await db.commit()
        await db.refresh(new_workflow)

        background_tasks.add_task(
            execute_adst_pipeline,
            new_workflow.id,
            payload.dataset_id
        )

        return APIResponse(
            success=True,
            data=AnalyzeResponse(workflow_id=new_workflow.id, status="running")
        )
    except Exception as e:
        return APIResponse(success=False, error=str(e))


@router.get("/workflows/{workflow_id}", response_model=APIResponse[WorkflowStatusResponse])
async def get_workflow_status(workflow_id: str, db: AsyncSession = Depends(get_db)):
    try:
        stmt = select(Workflow).where(Workflow.id == workflow_id)
        result = await db.execute(stmt)
        workflow = result.scalar_one_or_none()
        if not workflow:
            return APIResponse(success=False, error="Workflow not found.")

        agents_stmt = select(AgentExecution).where(AgentExecution.workflow_id == workflow_id)
        agents_result = await db.execute(agents_stmt)
        executions = agents_result.scalars().all()

        completed = [exec.agent_name for exec in executions if exec.status == "completed"]
        pending = [exec.agent_name for exec in executions if exec.status != "completed"]

        if not completed and not pending:
            pending = ["Discovery & Strategic Agent Team"]

        return APIResponse(
            success=True,
            data=WorkflowStatusResponse(
                status=workflow.status,
                completed_agents=completed,
                pending_agents=pending
            )
        )
    except Exception as e:
        return APIResponse(success=False, error=str(e))