from contextlib import asynccontextmanager
from fastapi import FastAPI, BackgroundTasks
from fastapi.middleware.cors import CORSMiddleware
from app.core.config import settings
from app.core.database import engine, Base


@asynccontextmanager
async def lifespan(app: FastAPI):
    async with engine.begin() as conn:
        await conn.run_sync(Base.metadata.create_all)
    yield

app = FastAPI(
    title="ADST API",
    description="Autonomous Data Science Team Engine",
    version="1.0.0",
    lifespan=lifespan
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:3000"],
    allow_credentials=True,
    allow_headers=["*"],
    allow_methods=["*"],
)


@app.get("/health")
async def health_check():
    return {
        "status": "healthy",
        "database": "connected",
        "groq_configured": settings.GROQ_API_KEY is not None,
        "gemini_configured": settings.GEMINI_API_KEY is not None
    }


async def dummy_agent_job(workflow_id: str):
    import asyncio
    print(f"[Worker] Starting long running analysis for workflow: {workflow_id}")
    await asyncio.sleep(5)  # Simulates an agent running
    print(f"[Worker] Analysis completed for workflow: {workflow_id}")


@app.post("/api/v1/workflows/test-background")
async def trigger_test_workflow(workflow_id: str, background_tasks: BackgroundTasks):
    background_tasks.add_task(dummy_agent_job, workflow_id)
    return {
        "success": True,
        "message": f"Workflow {workflow_id} has been queued inside the local thread loop."
    }