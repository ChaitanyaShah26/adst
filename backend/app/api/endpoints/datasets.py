import os
import uuid
from fastapi import APIRouter, UploadFile, File, Depends
from sqlalchemy.ext.asyncio import AsyncSession
from app.core.config import settings
from app.core.database import get_db
from app.models.models import Dataset
from app.schemas.schemas import APIResponse, UploadResponse

router = APIRouter()


@router.post("/upload", response_model=APIResponse[UploadResponse])
async def upload_dataset(file: UploadFile = File(...), db: AsyncSession = Depends(get_db)):
    try:
        file_ext = os.path.splitext(file.filename)[1]
        unique_filename = f"{uuid.uuid4()}{file_ext}"
        filepath = os.path.join(settings.UPLOAD_DIR, unique_filename)
        
        with open(filepath, "wb") as buffer:
            content = await file.read()
            buffer.write(content)
            
        new_dataset = Dataset(
            filename=file.filename,
            filepath=filepath
        )
        db.add(new_dataset)
        await db.commit()
        await db.refresh(new_dataset)
        
        return APIResponse(
            success=True,
            data=UploadResponse(dataset_id=new_dataset.id),
            message="Dataset uploaded successfully."
        )
    except Exception as e:
        return APIResponse(success=False, error=str(e))