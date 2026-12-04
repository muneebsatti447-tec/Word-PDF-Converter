
const fileInput = document.getElementById("fileInput");
const uploadArea = document.getElementById("uploadArea");
const uploadForm = document.getElementById("uploadForm");

const fileInfo = document.getElementById("fileInfo");
const fileName = document.getElementById("fileName");
const removeFile = document.getElementById("removeFile");

const convertBtn = document.getElementById("convertBtn");
const message = document.getElementById("message");

const progressContainer = document.getElementById("progressContainer");
const progressFill = document.getElementById("progressFill");
const progressText = document.getElementById("progressText");

let selectedFile = null;

function showFile(file) {

    if (!file) return;

    if (!file.name.toLowerCase().endsWith(".docx")) {
        message.textContent = "Please select a DOCX Word file.";
        message.className = "message error";
        return;
    }

    if (file.size > 20 * 1024 * 1024) {
        message.textContent = "File size must be less than 20 MB.";
        message.className = "message error";
        return;
    }

    selectedFile = file;

    fileName.textContent = file.name;

    fileInfo.style.display = "flex";

    message.textContent = "";
    message.className = "message";
}

fileInput.addEventListener("change", function () {
    showFile(this.files[0]);
});

removeFile.addEventListener("click", function () {

    selectedFile = null;
    fileInput.value = "";

    fileInfo.style.display = "none";

    message.textContent = "";
});

uploadArea.addEventListener("dragover", function (e) {
    e.preventDefault();
    uploadArea.classList.add("dragover");
});

uploadArea.addEventListener("dragleave", function () {
    uploadArea.classList.remove("dragover");
});

uploadArea.addEventListener("drop", function (e) {

    e.preventDefault();

    uploadArea.classList.remove("dragover");

    const file = e.dataTransfer.files[0];

    showFile(file);
});

uploadForm.addEventListener("submit", async function (e) {

    e.preventDefault();

    if (!selectedFile) {
        message.textContent = "Please select a Word file first.";
        message.className = "message error";
        return;
    }

    const formData = new FormData();

    formData.append("file", selectedFile);

    convertBtn.disabled = true;
    convertBtn.textContent = "Converting...";

    message.textContent = "";

    progressContainer.style.display = "block";
    progressFill.style.width = "30%";

    progressText.textContent = "Uploading your document...";

    try {

        progressFill.style.width = "60%";
        progressText.textContent = "Converting Word to PDF...";

        const response = await fetch("/convert", {
            method: "POST",
            body: formData
        });

        if (!response.ok) {

            const errorData = await response.json();

            throw new Error(errorData.error || "Conversion failed.");
        }

        const blob = await response.blob();

        if (blob.type !== "application/pdf") {
            throw new Error("Invalid PDF response.");
        }

        progressFill.style.width = "100%";

        progressText.textContent = "Conversion completed!";

        const url = window.URL.createObjectURL(blob);

        const link = document.createElement("a");

        link.href = url;

        link.download =
            selectedFile.name.replace(/\.docx$/i, "") + ".pdf";

        document.body.appendChild(link);

        link.click();

        link.remove();

        window.URL.revokeObjectURL(url);

        message.textContent = "Success! Your PDF has been downloaded.";

        message.className = "message success";

    } catch (error) {

        message.textContent = error.message;

        message.className = "message error";

    } finally {

        convertBtn.disabled = false;
        convertBtn.textContent = "Convert to PDF →";

        setTimeout(() => {
            progressContainer.style.display = "none";
            progressFill.style.width = "0";
        }, 2500);
    }

});
