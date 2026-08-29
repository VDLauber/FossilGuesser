import json
from flask import Flask, render_template, jsonify

app = Flask(__name__)

@app.route("/")
def index():
    return render_template("index.html")

@app.route("/api/descobertas")
def get_descobertas():
    with open("data/descobertas.json", "r", encoding="utf-8") as f:
        dados = json.load(f)
    return jsonify(dados)

if __name__ == "__main__":
    app.run(debug=True, port=5000)