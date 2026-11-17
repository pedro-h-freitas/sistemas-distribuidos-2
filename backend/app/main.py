from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from .core.config import settings

app = FastAPI()


app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.cors_origins,
    allow_credentials=False,
    allow_methods="*",
    allow_headers=["Content-Type"],
)


@app.get("/")
def root():
    return {"message": "Laboratório distribuído funcionando!"}
