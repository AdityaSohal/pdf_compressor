const dropZone = document.getElementById("dropZone");
const fileInput = document.getElementById("fileInput");

const fileSection = document.getElementById("fileSection");
const fileName = document.getElementById("fileName");
const fileSize = document.getElementById("fileSize");

const removeButton = document.getElementById("removeButton");

const optimizeButton =
    document.getElementById("optimizeButton");

const targetStatus =
    document.getElementById("targetStatus");

const status =
    document.getElementById("status");

const statusTitle =
    document.getElementById("statusTitle");

const statusMessage =
    document.getElementById("statusMessage");


// =========================================
// CONSTANTS
// =========================================

// 50 KB = 50,000 bytes.
//
// We deliberately use 50,000 bytes rather than
// 51,200 bytes because many upload portals use
// a strict decimal 50 KB limit.

const MAX_SIZE = 50_000;


// =========================================
// CURRENT FILE
// =========================================

let selectedFile = null;


// =========================================
// OPEN FILE PICKER
// =========================================

dropZone.addEventListener("click", () => {
    fileInput.click();
});


// Allow keyboard activation.

dropZone.addEventListener("keydown", (event) => {

    if (
        event.key === "Enter" ||
        event.key === " "
    ) {
        event.preventDefault();
        fileInput.click();
    }

});


// =========================================
// FILE INPUT
// =========================================

fileInput.addEventListener("change", (event) => {

    const files = event.target.files;

    if (!files || files.length === 0) {
        return;
    }

    handleFile(files[0]);

});


// =========================================
// DRAG & DROP
// =========================================

dropZone.addEventListener("dragover", (event) => {

    event.preventDefault();

    dropZone.classList.add("dragging");

});


dropZone.addEventListener("dragleave", () => {

    dropZone.classList.remove("dragging");

});


dropZone.addEventListener("drop", (event) => {

    event.preventDefault();

    dropZone.classList.remove("dragging");

    const files = event.dataTransfer.files;

    if (!files || files.length === 0) {
        return;
    }

    handleFile(files[0]);

});


// =========================================
// HANDLE FILE
// =========================================

function handleFile(file) {

    // Validate PDF

    if (!isPDF(file)) {

        showError(
            "Invalid file",
            "Please select a PDF file."
        );

        resetFileInput();

        return;
    }


    // Store file

    selectedFile = file;


    // Update UI

    fileName.textContent = file.name;

    fileSize.textContent =
        formatBytes(file.size);


    fileSection.classList.remove("hidden");

    optimizeButton.disabled = false;


    // Update target status

    if (file.size <= MAX_SIZE) {

        targetStatus.textContent = "Already under 50 KB";

    } else {

        targetStatus.textContent = "Needs optimization";

    }


    hideStatus();

}


// =========================================
// PDF VALIDATION
// =========================================

function isPDF(file) {

    const extension =
        file.name.toLowerCase().endsWith(".pdf");

    const mimeType =
        file.type === "application/pdf";

    return extension || mimeType;

}


// =========================================
// REMOVE FILE
// =========================================

removeButton.addEventListener("click", () => {

    selectedFile = null;

    resetFileInput();

    fileSection.classList.add("hidden");

    optimizeButton.disabled = true;

    targetStatus.textContent = "Ready";

    hideStatus();

});


// =========================================
// OPTIMIZE BUTTON
// =========================================

optimizeButton.addEventListener("click", () => {

    if (!selectedFile) {
        return;
    }


    /*
     * Compression engine will be implemented
     * in Stage 2.
     */

    showStatus(
        "Compression engine coming next",
        "The PDF has been selected successfully. Stage 2 will add the actual PDF optimization."
    );

});


// =========================================
// SHOW STATUS
// =========================================

function showStatus(title, message) {

    statusTitle.textContent = title;

    statusMessage.textContent = message;

    status.classList.remove("hidden");

}


// =========================================
// HIDE STATUS
// =========================================

function hideStatus() {

    status.classList.add("hidden");

}


// =========================================
// SHOW ERROR
// =========================================

function showError(title, message) {

    statusTitle.textContent = title;

    statusMessage.textContent = message;

    status.classList.remove("hidden");

}


// =========================================
// RESET FILE INPUT
// =========================================

function resetFileInput() {

    fileInput.value = "";

}


// =========================================
// FORMAT FILE SIZE
// =========================================

function formatBytes(bytes) {

    if (bytes === 0) {
        return "0 Bytes";
    }


    if (bytes < 1024) {
        return `${bytes} Bytes`;
    }


    if (bytes < 1024 * 1024) {

        return `${(bytes / 1024).toFixed(1)} KB`;

    }


    return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;

}

