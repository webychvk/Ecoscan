from __future__ import annotations

import io
from pathlib import Path

from flask import Flask, jsonify, render_template, request
from PIL import Image, UnidentifiedImageError

app = Flask(__name__)
app.config["MAX_CONTENT_LENGTH"] = 15 * 1024 * 1024  # 15 MB
ALLOWED_EXTENSIONS = {".jpg", ".jpeg", ".png", ".webp", ".bmp"}


@app.get("/")
def home():
    return render_template("index.html")


@app.post("/api/scan")
def scan():
    upload = request.files.get("image")
    if upload is None or not upload.filename:
        return jsonify(error="Choose an image to scan."), 400
    if Path(upload.filename).suffix.lower() not in ALLOWED_EXTENSIONS:
        return jsonify(error="Please upload a JPG, PNG, WEBP, or BMP image."), 415

    data = upload.read()
    if not data:
        return jsonify(error="The selected image is empty."), 400
    try:
        with Image.open(io.BytesIO(data)) as image:
            image.verify()
    except (UnidentifiedImageError, OSError):
        return jsonify(error="That file could not be opened as an image."), 400

    try:
        from ecoscan import analyze_image
        result = analyze_image(data)
        return jsonify(result.to_dict())
    except ImportError:
        return jsonify(error=(
            "The EcoScan Python package is not in this repository yet. Add the provided ecoscan modules "
            "and data/lca_factors.json, install requirements, and configure an LLM provider API key."
        )), 503
    except Exception as exc:
        # Avoid returning provider credentials or stack traces to the browser.
        app.logger.exception("Image scan failed")
        return jsonify(error=f"Scan failed ({type(exc).__name__}). Check the server configuration and logs."), 502


@app.errorhandler(413)
def too_large(_error):
    return jsonify(error="Image is too large. Maximum upload size is 15 MB."), 413


if __name__ == "__main__":
    app.run(debug=False)
