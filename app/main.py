import os
from pathlib import Path

from fastapi import FastAPI, Request
from fastapi.responses import FileResponse, RedirectResponse
from fastapi.staticfiles import StaticFiles
from starlette.middleware.sessions import SessionMiddleware

from app.api.auth import router as auth_router
from app.api.conversations import router as conversations_router
from app.api.messages import router as messages_router
from app.api.users import router as users_router
from app.api.websocket import router as websocket_router

BASE_DIR = Path(__file__).resolve().parent

app = FastAPI(
    title="Valerianich",
    description="Private messenger for two",
    version="0.1.0",
)

app.add_middleware(
    SessionMiddleware,
    secret_key=os.environ["SECRET_KEY"],
    session_cookie="valerianich_session",
    max_age=60 * 60 * 24 * 7,
    same_site="lax",
    https_only=False,
)

app.include_router(users_router)
app.include_router(auth_router)
app.include_router(messages_router)
app.include_router(websocket_router)
app.include_router(conversations_router)

app.mount(
    "/static",
    StaticFiles(directory=BASE_DIR / "static"),
    name="static",
)


@app.get("/", include_in_schema=False)
async def root(request: Request):
    if request.session.get("user_id"):
        return RedirectResponse(url="/chat", status_code=303)

    return FileResponse(BASE_DIR / "templates" / "index.html")


@app.get("/chat", include_in_schema=False)
async def chat(request: Request):
    if not request.session.get("user_id"):
        return RedirectResponse(url="/", status_code=303)

    return FileResponse(BASE_DIR / "templates" / "chat.html")
