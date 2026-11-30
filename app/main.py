from pathlib import Path

from fastapi import FastAPI
from fastapi.responses import FileResponse
from fastapi.staticfiles import StaticFiles

BASE_DIR = Path(__file__).resolve().parent

app = FastAPI(
    title="Valerianich",
    description="Private messenger for two",
    version="0.1.0",
)

app.mount(
    "/static",
    StaticFiles(directory=BASE_DIR / "static"),
    name="static",
)


@app.get("/", include_in_schema=False)
async def root():
    return FileResponse(BASE_DIR / "templates" / "index.html")


@app.get("/chat", include_in_schema=False)
async def chat():
    return FileResponse(BASE_DIR / "templates" / "chat.html")
