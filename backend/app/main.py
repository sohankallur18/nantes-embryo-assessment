"""
Main FastAPI application entry point.
"""

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import RedirectResponse
from fastapi.staticfiles import StaticFiles

from app.config import settings
from app.lifespan import lifespan
from app.routes import (
    health_router,
    model_router,
    analyses_router,
    dashboard_router,
    files_router,
)

app = FastAPI(
    title=settings.APP_NAME,
    version=settings.APP_VERSION,
    description="Real-time multi-task DINOv3 assessment API for human embryo time-lapse sequences.",
    lifespan=lifespan,
)

# Configure CORS
app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.CORS_ORIGINS,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Register routes
app.include_router(health_router)
app.include_router(model_router)
app.include_router(analyses_router)
app.include_router(dashboard_router)
app.include_router(files_router)

# Mount static asset directories
if (settings.PROJECT_ROOT / "research_assets").exists():
    app.mount(
        "/research_assets",
        StaticFiles(directory=str(settings.PROJECT_ROOT / "research_assets")),
        name="research_assets",
    )

if (settings.PROJECT_ROOT / "sample_test").exists():
    app.mount(
        "/sample_test",
        StaticFiles(directory=str(settings.PROJECT_ROOT / "sample_test")),
        name="sample_test",
    )


@app.get("/health", include_in_schema=False)
async def health_alias():
    from app.routes.health import health_check
    return await health_check()


@app.get("/", include_in_schema=False)
async def root():
    return RedirectResponse(url="/docs")


if __name__ == "__main__":
    import uvicorn
    uvicorn.run("app.main:app", host=settings.HOST, port=settings.PORT, reload=settings.DEBUG)
