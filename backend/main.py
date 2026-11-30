from fastapi import FastAPI, UploadFile, File, HTTPException
from fastapi.responses import FileResponse
from fastapi.staticfiles import StaticFiles
from fastapi.middleware.cors import CORSMiddleware
import os, shutil, threading, re, logging
from separate import separate_audio

logging.basicConfig(level=logging.INFO)
logger = logging.getLogger("music-decoder")

STEMS = ("vocals", "drums", "bass", "other")

# ---------- helpers ----------
def safe_name(name: str) -> str:
    return re.sub(r"[^a-zA-Z0-9_-]", "_", name)


BASE_DIR = os.path.dirname(os.path.abspath(__file__))
UPLOAD_DIR = os.path.join(BASE_DIR, "uploads")
OUTPUT_DIR = os.path.join(BASE_DIR, "outputs")
STATIC_DIR = os.path.join(BASE_DIR, "static")  # built frontend

os.makedirs(UPLOAD_DIR, exist_ok=True)
os.makedirs(OUTPUT_DIR, exist_ok=True)

# In-memory job tracker: { song_name: {"status": "processing"|"done"|"error", "error": str|None} }
JOBS: dict[str, dict] = {}
JOBS_LOCK = threading.Lock()


def all_stems_exist(song: str) -> bool:
    song_dir = os.path.join(OUTPUT_DIR, "htdemucs", song)
    return all(os.path.exists(os.path.join(song_dir, f"{stem}.mp3")) for stem in STEMS)


def run_separation(song_name: str, file_path: str):
    try:
        logger.info("Starting separation for %s", song_name)
        separate_audio(file_path)
        if not all_stems_exist(song_name):
            raise RuntimeError("Demucs finished but output stems were not created.")
        with JOBS_LOCK:
            JOBS[song_name] = {"status": "done", "error": None}
        logger.info("Finished separation for %s", song_name)
    except Exception as exc:
        logger.exception("Separation failed for %s", song_name)
        with JOBS_LOCK:
            JOBS[song_name] = {"status": "error", "error": str(exc)}


# ---------- app ----------
app = FastAPI()

# CORS — still needed for local dev with vite proxy
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# ---------- API routes ----------
@app.post("/upload")
async def upload_audio(file: UploadFile = File(...)):
    if not file.filename or not file.filename.lower().endswith((".mp3", ".wav")):
        raise HTTPException(status_code=400, detail="Only MP3/WAV allowed")

    raw_name, ext = os.path.splitext(file.filename)
    song_name = safe_name(raw_name)
    file_path = os.path.join(UPLOAD_DIR, f"{song_name}{ext.lower()}")

    with open(file_path, "wb") as buffer:
        shutil.copyfileobj(file.file, buffer)

    with JOBS_LOCK:
        JOBS[song_name] = {"status": "processing", "error": None}

    threading.Thread(
        target=run_separation,
        args=(song_name, file_path),
        daemon=True,
    ).start()

    return {"song": song_name}


@app.get("/status/{song}")
def get_status(song: str):
    with JOBS_LOCK:
        job = JOBS.get(song)

    if job is not None:
        return job

    if all_stems_exist(song):
        return {"status": "done", "error": None}

    raise HTTPException(status_code=404, detail="Job not found")


@app.get("/audio/{song}/{stem}")
def get_audio(song: str, stem: str):
    if stem not in STEMS:
        raise HTTPException(status_code=400, detail="Invalid stem")

    path = os.path.join(OUTPUT_DIR, "htdemucs", song, f"{stem}.mp3")
    if not os.path.exists(path):
        raise HTTPException(status_code=404, detail="Audio not ready yet")

    return FileResponse(path, media_type="audio/mpeg")


@app.get("/download/{song}/{stem}")
def download_audio(song: str, stem: str):
    if stem not in STEMS:
        raise HTTPException(status_code=400, detail="Invalid stem")

    path = os.path.join(OUTPUT_DIR, "htdemucs", song, f"{stem}.mp3")
    if not os.path.exists(path):
        raise HTTPException(status_code=404, detail="File not found")

    return FileResponse(path, filename=f"{stem}.mp3")


# ---------- Serve frontend (MUST be last) ----------
if os.path.isdir(STATIC_DIR):
    app.mount("/", StaticFiles(directory=STATIC_DIR, html=True), name="static")
