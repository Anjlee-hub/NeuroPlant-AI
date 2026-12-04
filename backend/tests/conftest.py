"""Test fixtures.

Environment must be configured *before* ``app`` is imported, because the
settings object and the async engine are created at import time.
"""

import os
import shutil
from collections.abc import AsyncGenerator
from pathlib import Path

# Keep concurrent pytest processes from dropping or recreating each other's schema.
os.environ["DATABASE_URL"] = f"sqlite+aiosqlite:///./test-neuroplant-{os.getpid()}.db"
os.environ.setdefault("ENVIRONMENT", "test")
# Surface OTP codes via the API so the flow is testable without SMS.
os.environ.setdefault("DEBUG", "true")
# Keep upload tests off the real ./storage dir (scrubbed before/after each test).
os.environ.setdefault("STORAGE_LOCAL_DIR", "./.test-storage")

import pytest_asyncio
from app.ai.opencv_preprocess import register_default_preprocessor
from app.db.session import Base, async_session_factory, engine
from app.main import app  # noqa: F401  (import populates app + metadata)
from app.models import *  # noqa: F401,F403  (register every model on Base.metadata)
from httpx import ASGITransport, AsyncClient
from sqlalchemy.ext.asyncio import AsyncSession

_STORAGE_DIR = Path(os.environ.get("STORAGE_LOCAL_DIR", "./.test-storage"))


@pytest_asyncio.fixture(autouse=True)
async def _reset_db():
    """Recreate the full schema for each test (clean isolation)."""
    shutil.rmtree(_STORAGE_DIR, ignore_errors=True)
    async with engine.begin() as conn:
        await conn.run_sync(Base.metadata.drop_all)
        await conn.run_sync(Base.metadata.create_all)
    # Drop any cached detection stack so the next request rebuilds against the
    # freshly seeded catalog (isolation between tests).
    app.state.detection_service = None
    # The preprocessor registry is module-global; some tests swap the default
    # for a fake and never restore it, so pin it back to the real provider
    # before every test (otherwise later tests silently run with the fake).
    register_default_preprocessor()
    yield
    shutil.rmtree(_STORAGE_DIR, ignore_errors=True)


@pytest_asyncio.fixture
async def db() -> AsyncGenerator[AsyncSession, None]:
    """Direct async session for service-level tests."""
    async with async_session_factory() as session:
        yield session


@pytest_asyncio.fixture
async def client() -> AsyncGenerator[AsyncClient, None]:
    transport = ASGITransport(app=app)
    async with AsyncClient(transport=transport, base_url="http://test") as c:
        yield c
