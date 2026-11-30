import { useState, useEffect } from "react";
import Upload from "./Upload";
import Player from "./Player";
import "./App.css";

const BASE_URL = "";

export default function App() {
    const [song, setSong] = useState(null);
    const [processing, setProcessing] = useState(false);
    const [ready, setReady] = useState(false);
    const [error, setError] = useState(null);

    // 🔄 Poll backend /status/{song} until Demucs finishes or errors
    useEffect(() => {
        if (!song) return;

        setProcessing(true);
        setReady(false);
        setError(null);

        const interval = setInterval(async () => {
            try {
                const res = await fetch(`${BASE_URL}/status/${song}`);

                if (res.status === 404) {
                    clearInterval(interval);
                    setProcessing(false);
                    setError("Processing job was lost (server may have restarted). Please try again.");
                    return;
                }

                if (!res.ok) return;

                const data = await res.json();

                if (data.status === "done") {
                    clearInterval(interval);
                    setProcessing(false);
                    setReady(true);
                } else if (data.status === "error") {
                    clearInterval(interval);
                    setProcessing(false);
                    setError(data.error || "Audio separation failed on the server.");
                }
            } catch {
                // network hiccup — keep polling
            }
        }, 2000);

        return () => clearInterval(interval);
    }, [song]);

    // Reset everything to upload a new song
    const handleReset = () => {
        setSong(null);
        setProcessing(false);
        setReady(false);
        setError(null);
    };

    return (
        <div style={{ padding: 30, textAlign: "center" }}>
            {/* 🎵 Title */}
            <h1 className="app-title">Music Decoder</h1>
            <p className="app-subtitle">AI STEM SEPARATION STUDIO</p>

            {/* 📤 Upload — only shown when no song is being processed */}
            {!song && <Upload setSong={setSong} />}

            {/* ⏳ Processing */}
            {processing && <LoadingScreen />}

            {/* ❌ Error */}
            {error && (
                <div style={errorBoxStyle}>
                    <div style={{ fontSize: 18, marginBottom: 8 }}>⚠️ Separation Failed</div>
                    <div style={{ fontSize: 13, opacity: 0.8, wordBreak: "break-word" }}>
                        {error}
                    </div>
                    <button onClick={handleReset} style={newSongBtnStyle}>
                        🎵 Try Another Song
                    </button>
                </div>
            )}

            {/* ▶️ Player */}
            {ready && (
                <>
                    <Player song={song} />
                    <button onClick={handleReset} style={newSongBtnStyle}>
                        🎵 Process Another Song
                    </button>
                </>
            )}
        </div>
    );
}

/* 🔥 Loading screen component */
function LoadingScreen() {
    const steps = [
        "🎧 Extracting vocals…",
        "🥁 Separating drums…",
        "🎸 Isolating bass…",
        "🎹 Processing instruments…",
        "🎛 Finalizing tracks…",
    ];

    const [step, setStep] = useState(0);
    const [progress, setProgress] = useState(0);

    useEffect(() => {
        const stepTimer = setInterval(() => {
            setStep((s) => (s + 1) % steps.length);
        }, 1800);

        const progressTimer = setInterval(() => {
            setProgress((p) => (p < 95 ? p + Math.random() * 4 : p));
        }, 400);

        return () => {
            clearInterval(stepTimer);
            clearInterval(progressTimer);
        };
    }, []);

    return (
        <div style={{ marginTop: 40, maxWidth: 420, marginInline: "auto" }}>
            <div style={{ fontSize: 20, marginBottom: 12 }}>
                {steps[step]}
            </div>

            {/* Progress bar */}
            <div
                style={{
                    height: 8,
                    background: "#2a2a2a",
                    borderRadius: 6,
                    overflow: "hidden",
                }}
            >
                <div
                    style={{
                        height: "100%",
                        width: `${progress}%`,
                        background:
                            "linear-gradient(90deg, #4facfe, #00f2fe)",
                        transition: "width 0.4s ease",
                    }}
                />
            </div>

            <div style={{ marginTop: 10, fontSize: 12, opacity: 0.6 }}>
                Processing may take 30–90 seconds depending on song length
            </div>
        </div>
    );
}

const errorBoxStyle = {
    margin: "30px auto",
    maxWidth: 480,
    padding: "24px 20px",
    border: "1px solid #ff5f5f",
    borderRadius: 12,
    background: "rgba(255, 95, 95, 0.08)",
};

const newSongBtnStyle = {
    marginTop: 30,
    padding: "12px 24px",
    fontSize: 15,
    background: "transparent",
    border: "1px solid #555",
    borderRadius: 10,
    color: "white",
    cursor: "pointer",
};
