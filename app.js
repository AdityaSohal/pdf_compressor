"use strict";

const MAX_SIZE = 50_000;

const dropZone = document.getElementById("dropZone");
const fileInput = document.getElementById("fileInput");
const fileSection = document.getElementById("fileSection");
const fileName = document.getElementById("fileName");
const fileSize = document.getElementById("fileSize");
const removeButton = document.getElementById("removeButton");
const optimizeButton = document.getElementById("optimizeButton");
const targetStatus = document.getElementById("targetStatus");
const status = document.getElementById("status");
const spinner = document.getElementById("spinner");
const statusTitle = document.getElementById("statusTitle");
const statusMessage = document.getElementById("statusMessage");
const result = document.getElementById("result");
const resultTitle = document.getElementById("resultTitle");
const resultSize = document.getElementById("resultSize");
const downloadButton = document.getElementById("downloadButton");

let selectedFile = null;
let downloadUrl = null;

function waitForPdfJs() {
    if (window.pdfjsLib) return Promise.resolve(window.pdfjsLib);
    return new Promise((resolve, reject) => {
        const timer = setTimeout(() => reject(new Error("PDF.js could not be loaded. Check your internet connection and refresh the page.")), 15000);
        window.addEventListener("pdfjs-ready", () => {
            clearTimeout(timer);
            resolve(window.pdfjsLib);
        }, { once: true });
    });
}

dropZone.addEventListener("click", () => fileInput.click());
dropZone.addEventListener("keydown", e => {
    if (e.key === "Enter" || e.key === " ") {
        e.preventDefault();
        fileInput.click();
    }
});
fileInput.addEventListener("change", e => {
    if (e.target.files[0]) handleFile(e.target.files[0]);
});
dropZone.addEventListener("dragover", e => {
    e.preventDefault();
    dropZone.classList.add("dragging");
});
dropZone.addEventListener("dragleave", () => dropZone.classList.remove("dragging"));
dropZone.addEventListener("drop", e => {
    e.preventDefault();
    dropZone.classList.remove("dragging");
    if (e.dataTransfer.files[0]) handleFile(e.dataTransfer.files[0]);
});

function handleFile(file) {
    if (!isPDF(file)) {
        showStatus("Invalid file", "Please select a PDF file.", false);
        return;
    }
    selectedFile = file;
    fileName.textContent = file.name;
    fileSize.textContent = formatBytes(file.size);
    fileSection.classList.remove("hidden");
    optimizeButton.disabled = false;
    hideStatus();
    hideResult();
    targetStatus.textContent = file.size <= MAX_SIZE ? "Already under 50 KB" : "Needs optimization";
}

function isPDF(file) {
    return file.type === "application/pdf" || file.name.toLowerCase().endsWith(".pdf");
}

removeButton.addEventListener("click", () => {
    selectedFile = null;
    fileInput.value = "";
    fileSection.classList.add("hidden");
    optimizeButton.disabled = true;
    targetStatus.textContent = "Ready";
    hideStatus();
    hideResult();
});

optimizeButton.addEventListener("click", async () => {
    if (!selectedFile) return;
    optimizeButton.disabled = true;
    hideResult();

    if (selectedFile.size <= MAX_SIZE) {
        showStatus("Already under 50 KB", "The original PDF already meets the limit.", false);
        createDownload(selectedFile, selectedFile.name);
        optimizeButton.disabled = false;
        return;
    }

    try {
        showStatus("Starting", "Loading the PDF compressor...", true);
        const pdfjsLib = await waitForPdfJs();
        const pdfData = await selectedFile.arrayBuffer();
        const pdf = await pdfjsLib.getDocument({ data: pdfData }).promise;

        const settings = [
            { dpi: 100, quality: 0.60 }, { dpi: 90, quality: 0.55 },
            { dpi: 80, quality: 0.50 }, { dpi: 72, quality: 0.45 },
            { dpi: 65, quality: 0.40 }, { dpi: 60, quality: 0.35 },
            { dpi: 55, quality: 0.30 }, { dpi: 50, quality: 0.25 },
            { dpi: 45, quality: 0.20 }, { dpi: 40, quality: 0.15 },
            { dpi: 35, quality: 0.10 }
        ];

        let best = null;
        for (let i = 0; i < settings.length; i++) {
            const s = settings[i];
            showStatus("Optimizing PDF", `Attempt ${i + 1}/${settings.length}: ${s.dpi} DPI, ${Math.round(s.quality * 100)}% quality`, true);
            await new Promise(requestAnimationFrame);
            const blob = await createCompressedPDF(pdf, s.dpi, s.quality);
            console.log(`Attempt ${i + 1}: ${blob.size} bytes`);
            if (blob.size <= MAX_SIZE) {
                best = blob;
                break;
            }
        }

        if (!best) {
            showStatus("Could not reach 50 KB", "This PDF needs a stronger compression method. We will add a black-and-white mode next.", false);
            targetStatus.textContent = "Could not reach 50 KB";
            optimizeButton.disabled = false;
            return;
        }

        showStatus("Success", `Created a PDF of ${formatBytes(best.size)}.`, false);
        targetStatus.textContent = "Under 50 KB";
        resultTitle.textContent = "PDF optimized";
        resultSize.textContent = `${formatBytes(best.size)} / 50 KB`;
        createDownload(best, createOutputName(selectedFile.name));
    } catch (error) {
        console.error(error);
        showStatus("Compression failed", error.message || "Something went wrong.", false);
    } finally {
        optimizeButton.disabled = false;
    }
});

async function createCompressedPDF(pdf, dpi, quality) {
    let output = null;
    for (let pageNumber = 1; pageNumber <= pdf.numPages; pageNumber++) {
        const page = await pdf.getPage(pageNumber);
        const width = page.view[2];
        const height = page.view[3];
        const viewport = page.getViewport({ scale: dpi / 72 });
        const canvas = document.createElement("canvas");
        const context = canvas.getContext("2d", { alpha: false });
        canvas.width = Math.max(1, Math.floor(viewport.width));
        canvas.height = Math.max(1, Math.floor(viewport.height));
        context.fillStyle = "white";
        context.fillRect(0, 0, canvas.width, canvas.height);
        await page.render({ canvasContext: context, viewport }).promise;
        const jpeg = canvas.toDataURL("image/jpeg", quality);

        if (!output) {
            output = new window.jspdf.jsPDF({
                orientation: width > height ? "landscape" : "portrait",
                unit: "pt", format: [width, height], compress: true
            });
        } else {
            output.addPage([width, height], width > height ? "landscape" : "portrait");
        }
        output.addImage(jpeg, "JPEG", 0, 0, width, height, undefined, "FAST");
        canvas.width = 1;
        canvas.height = 1;
    }
    return output.output("blob");
}

function createDownload(blob, filename) {
    if (downloadUrl) URL.revokeObjectURL(downloadUrl);
    downloadUrl = URL.createObjectURL(blob);
    downloadButton.href = downloadUrl;
    downloadButton.download = filename;
    result.classList.remove("hidden");
}

function createOutputName(name) {
    const dot = name.lastIndexOf(".");
    return dot === -1 ? `${name}_optimized.pdf` : `${name.substring(0, dot)}_optimized.pdf`;
}

function showStatus(title, message, loading) {
    statusTitle.textContent = title;
    statusMessage.textContent = message;
    spinner.classList.toggle("hidden", !loading);
    status.classList.remove("hidden");
}

function hideStatus() { status.classList.add("hidden"); }
function hideResult() { result.classList.add("hidden"); }

function formatBytes(bytes) {
    if (bytes < 1024) return `${bytes} Bytes`;
    if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
    return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}
