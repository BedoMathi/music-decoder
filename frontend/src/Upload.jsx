import { useState } from "react";

const BASE_URL = "";

export default function Upload({ setSong }) {
    const [uploading, setUploading] = useState(false);
    const [progress, setProgress] = useState(0);
    const [fileName, setFileName] = useState(null);

    const handleFile = (file) => {
        if (!file) return;

        setFileName(file.name);
        setUploading(true);
        setProgress(0);

        const formData = new FormData();
        formData.append("file", file);

        const xhr = new XMLHttpRequest();

        // Track upload progress
        xhr.upload.addEventListener("progress", (e) => {
            if (e.lengthComputable) {
                setProgress(Math.round((e.loaded / e.total) * 100));
            }
        });

        xhr.addEventListener("load", () => {
            if (xhr.status >= 200 && xhr.status < 300) {
                const data = JSON.parse(xhr.responseText);
                setSong(data.song);
            } else {
                alert("Upload failed. Server returned an error.");
                setUploading(false);
                setFileName(null);
            }
        });

        xhr.addEventListener("error", () => {
            alert("Upload failed. Check your connection.");
            setUploading(false);
            setFileName(null);
        });

        xhr.open("POST", `${BASE_URL}/upload`);
        xhr.send(formData);
    };

    // ---- Uploading state ----
    if (uploading) {
        return (
            <div style={uploadingContainerStyle}>
                <div style={{ fontSize: 22, marginBottom: 6 }}>📤 Uploading…</div>
                <div style={{ fontSize: 14, opacity: 0.7, marginBottom: 14 }}>
                    {fileName}
                </div>

                {/* Progress bar */}
                <div style={progressTrackStyle}>
                    <div
                        style={{
                            ...progressFillStyle,
                            width: `${progress}%`,
                        }}
                    />
                </div>

                <div style={{ fontSize: 13, opacity: 0.6, marginTop: 8 }}>
                    {progress}% uploaded
                </div>
            </div>
        );
    }

    // ---- Idle / drop state ----
    return (
        <div
            style={dropzoneStyle}
            onClick={() => document.getElementById("file-input").click()}
            onDragOver={(e) => e.preventDefault()}
            onDrop={(e) => {
                e.preventDefault();
                handleFile(e.dataTransfer.files[0]);
            }}
        >
            <input
                id="file-input"
                type="file"
                accept=".mp3,.wav"
                hidden
                onChange={(e) => handleFile(e.target.files[0])}
            />

            <div style={{ fontSize: 28 }}>🎵</div>
            <div style={{ marginTop: 10, fontSize: 16 }}>
                Drop your audio file here
            </div>
            <div style={{ fontSize: 13, opacity: 0.6 }}>
                or click to browse (MP3 / WAV)
            </div>
        </div>
    );
}

// ---- Styles ----

const dropzoneStyle = {
    margin: "20px auto",
    maxWidth: 600,
    padding: "40px 20px",
    border: "2px dashed #555",
    borderRadius: 16,
    cursor: "pointer",
    textAlign: "center",
    background: "rgba(255,255,255,0.02)",
};

const uploadingContainerStyle = {
    margin: "20px auto",
    maxWidth: 600,
    padding: "40px 20px",
    border: "2px solid #4facfe",
    borderRadius: 16,
    textAlign: "center",
    background: "rgba(79,172,254,0.04)",
};

const progressTrackStyle = {
    height: 10,
    background: "#2a2a2a",
    borderRadius: 6,
    overflow: "hidden",
    maxWidth: 400,
    margin: "0 auto",
};

const progressFillStyle = {
    height: "100%",
    background: "linear-gradient(90deg, #4facfe, #00f2fe)",
    borderRadius: 6,
    transition: "width 0.3s ease",
};
