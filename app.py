import os
import tempfile
from pathlib import Path
from fastapi import FastAPI, Depends, HTTPException, Request, UploadFile, File
from fastapi.responses import HTMLResponse
from fastapi.staticfiles import StaticFiles
from fastapi.templating import Jinja2Templates
from pydantic import BaseModel
from sqlalchemy.orm import Session

import models
from database import engine, get_db

models.Base.metadata.create_all(bind=engine)

BASE_DIR = Path(__file__).resolve().parent

app = FastAPI(title="Multilingual Real-Time Speech to Text")
app.mount("/static", StaticFiles(directory=str(BASE_DIR / "static")), name="static")
templates = Jinja2Templates(directory=str(BASE_DIR / "templates"))

# Lazy-load open-source Faster-Whisper model only when audio upload is used
whisper_model = None

from pathlib import Path

BASE_DIR = Path(__file__).resolve().parent
templates = Jinja2Templates(directory=str(BASE_DIR / "templates"))

def get_whisper_model():
    global whisper_model
    if whisper_model is None:
        from faster_whisper import WhisperModel
        # "base" is lightweight and supports both Hindi & English well
        whisper_model = WhisperModel("base", device="cpu", compute_type="int8")
    return whisper_model


class TranscriptCreate(BaseModel):
    text: str
    language: str = "Hindi + English"


class TranscriptUpdate(BaseModel):
    text: str


# @app.get("/", response_class=HTMLResponse)
# def home(request: Request):
#     return templates.TemplateResponse("index.html", {"request": request})

@app.get("/", response_class=HTMLResponse)
def home(request: Request):
    return templates.TemplateResponse(request=request, name="index.html")


# --- CRUD ENDPOINTS ---

@app.post("/api/transcriptions")
def create_transcription(item: TranscriptCreate, db: Session = Depends(get_db)):
    if not item.text.strip():
        raise HTTPException(status_code=400, detail="Transcription text cannot be empty")
    record = models.Transcription(text=item.text.strip(), language=item.language)
    db.add(record)
    db.commit()
    db.refresh(record)
    return record


@app.get("/api/transcriptions")
def list_transcriptions(db: Session = Depends(get_db)):
    return db.query(models.Transcription).order_by(models.Transcription.created_at.desc()).all()


@app.put("/api/transcriptions/{item_id}")
def update_transcription(item_id: int, item: TranscriptUpdate, db: Session = Depends(get_db)):
    record = db.query(models.Transcription).filter(models.Transcription.id == item_id).first()
    if not record:
        raise HTTPException(status_code=404, detail="Record not found")
    record.text = item.text.strip()
    db.commit()
    db.refresh(record)
    return record


@app.delete("/api/transcriptions/{item_id}")
def delete_transcription(item_id: int, db: Session = Depends(get_db)):
    record = db.query(models.Transcription).filter(models.Transcription.id == item_id).first()
    if not record:
        raise HTTPException(status_code=404, detail="Record not found")
    db.delete(record)
    db.commit()
    return {"message": "Deleted successfully"}


# --- SELF-HOSTED OPEN-SOURCE WHISPER ENDPOINT ---

@app.post("/api/transcribe-audio")
async def transcribe_audio(file: UploadFile = File(...)):
    suffix = os.path.splitext(file.filename)[1] or ".webm"
    with tempfile.NamedTemporaryFile(delete=False, suffix=suffix) as tmp:
        tmp.write(await file.read())
        tmp_path = tmp.name

    try:
        model = get_whisper_model()
        segments, info = model.transcribe(tmp_path, beam_size=5)
        full_text = " ".join(seg.text.strip() for seg in segments)
        return {"text": full_text, "detected_language": info.language}
    finally:
        if os.path.exists(tmp_path):
            os.remove(tmp_path)