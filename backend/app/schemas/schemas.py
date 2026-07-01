from typing import Any, Generic, TypeVar
from pydantic import BaseModel

T = TypeVar("T")


class APIResponse(BaseModel, Generic[T]):
    success: bool
    data: T | None = None
    message: str | None = ""
    error: str | None = None


# Dataset Schemas
class UploadResponse(BaseModel):
    dataset_id: str


# Workflow Schemas
class AnalyzeRequest(BaseModel):
    dataset_id: str


class AnalyzeResponse(BaseModel):
    workflow_id: str
    status: str


class WorkflowStatusResponse(BaseModel):
    status: str
    completed_agents: list[str]
    pending_agents: list[str]


# Agent Status Schema
class AgentStatusItem(BaseModel):
    name: str
    status: str


class AgentStatusResponse(BaseModel):
    agents: list[AgentStatusItem]