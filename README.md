# EcoScan website

A responsive Flask website for uploading waste/object photos and utility bills. The page sends the selected image to the existing EcoScan `analyze_image()` pipeline and displays its waste or bill results, impact estimate, and review warnings.

## Run locally

```bash
pip install -r requirements.txt
# Add the provided EcoScan Python package (the `ecoscan/` directory, including `data/lca_factors.json`).
export ANTHROPIC_API_KEY=your-key  # or configure another provider as described in the EcoScan package README
python app.py
```

Open <http://127.0.0.1:5000>. Uploads are limited to 15 MB. The existing Python analysis runs on the server; the browser never receives the provider API key.

## Important repository note

The repository currently contains the website files, but not the `ecoscan/` Python package or its life-cycle factor data. The scan endpoint is wired to `from ecoscan import analyze_image`; it returns a setup message until those supplied project files are added. It does not fabricate scan results.
