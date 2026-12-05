from flask import Flask, render_template, request, jsonify

app = Flask(__name__)

@app.route("/")
def home():
    return render_template("index.html")

@app.route("/api/scan", methods=["POST"])
def scan():
    image = request.files.get("image")
    if not image:
        return jsonify({"error": "No image uploaded"}), 400
    return jsonify({
        "kind": "waste",
        "summary": "Upload received. Connect your EcoScan Python pipeline to return live analysis.",
        "items": []
    })

if __name__ == "__main__":
    app.run(debug=True)
