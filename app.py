
import os
import subprocess
import shutil
import pythoncom
import uuid
from io import BytesIO

from flask import Flask, render_template, request, send_file, jsonify
from werkzeug.utils import secure_filename
from docx2pdf import convert

app = Flask(__name__)

app.config["MAX_CONTENT_LENGTH"] = 20 * 1024 * 1024

UPLOAD_FOLDER = "uploads"
CONVERTED_FOLDER = "converted"

os.makedirs(UPLOAD_FOLDER, exist_ok=True)
os.makedirs(CONVERTED_FOLDER, exist_ok=True)


@app.route("/")
def home():
    return render_template("index.html")


@app.route("/convert", methods=["POST"])
def convert_word():

    word_path = None
    pdf_path = None

    try:
        if "file" not in request.files:
            return jsonify({"error": "Please select a Word file."}), 400

        file = request.files["file"]

        if file.filename == "":
            return jsonify({"error": "No file selected."}), 400

        if not file.filename.lower().endswith(".docx"):
            return jsonify({"error": "Only .docx files are supported."}), 400

        unique_name = uuid.uuid4().hex

        word_path = os.path.join(
            UPLOAD_FOLDER,
            unique_name + ".docx"
        )

        pdf_path = os.path.join(
            CONVERTED_FOLDER,
            unique_name + ".pdf"
        )

        file.save(word_path)

        # Convert Word to PDF using Microsoft Word
        pythoncom.CoInitialize()

        try:
          convert(word_path, pdf_path)
        finally:
         pythoncom.CoUninitialize()

        if not os.path.exists(pdf_path):
            raise Exception("PDF conversion failed.")

        with open(pdf_path, "rb") as pdf_file:
            pdf_data = BytesIO(pdf_file.read())

        pdf_data.seek(0)

        response = send_file(
            pdf_data,
            mimetype="application/pdf",
            as_attachment=True,
            download_name=secure_filename(
                os.path.splitext(file.filename)[0] + ".pdf"
            )
        )

        return response

    except Exception as e:
        print("Conversion Error:", str(e))

        return jsonify({
            "error": "Conversion failed. Please check that Microsoft Word is installed and the DOCX file is valid."
        }), 500

    finally:
        for path in [word_path, pdf_path]:
            if path and os.path.exists(path):
                try:
                    os.remove(path)
                except OSError:
                    pass


@app.errorhandler(413)
def file_too_large(error):
    return jsonify({
        "error": "File is too large. Maximum allowed size is 20 MB."
    }), 413


if __name__ == "__main__":
    app.run(debug=True)
