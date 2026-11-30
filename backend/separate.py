import subprocess
import sys
import os

BASE_DIR = os.path.dirname(os.path.abspath(__file__))
OUTPUT_DIR = os.path.join(BASE_DIR, "outputs")


def separate_audio(file_path: str):
    os.makedirs(OUTPUT_DIR, exist_ok=True)

    command = [
        sys.executable, "-m", "demucs",
        "-n", "htdemucs",
        "--mp3",
        "-o", OUTPUT_DIR,
        file_path,
    ]

    result = subprocess.run(command, capture_output=True, text=True)
    if result.returncode != 0:
        err = result.stderr.strip() or result.stdout.strip() or f"Demucs exited with code {result.returncode}"
        raise RuntimeError(err)
