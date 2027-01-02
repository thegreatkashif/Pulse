from typing import Annotated

from fastapi import APIRouter, Query

from pulse.database.db import get_recent_dns

router = APIRouter(prefix="/api/dns", tags=["DNS"])


@router.get("/recent")
async def recent_dns(limit: Annotated[int, Query(ge=0, le=1000)] = 100):
    return get_recent_dns(limit)