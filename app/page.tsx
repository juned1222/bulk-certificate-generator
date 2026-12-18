"use client";

import { useEffect, useRef, useState } from "react";
import * as XLSX from "xlsx";
import JSZip from "jszip";

type Participant = {
  id: number;
  name: string;
};

const MAX_CANVAS_DIMENSION = 4096;

const SAMPLE_TEST_NAMES = [
  { label: "Short", value: "Aarav Sharma" },
  { label: "Medium", value: "Priya Deshmukh" },
  { label: "Long", value: "Dr. Siddharth Chatterjee" },
];

const SAMPLE_PARTICIPANTS: Participant[] = [
  "Aarav Sharma",
  "Meera Nair",
  "Rohan Kulkarni",
  "Ananya Verma",
  "Kabir Mehta",
  "Ishita Deshmukh",
  "Vikramaditya Rao",
  "Sneha Patel",
  "Aditya Joshi",
  "Neha Gupta",
  "Siddharth Iyer",
  "Pooja Banerjee",
  "Arjun Malhotra",
  "Kavya Menon",
  "Rahul Chatterjee",
  "Divya Krishnan",
  "Pranav Kulkarni",
  "Riya Sengupta",
  "Tanmay Tiwari",
  "Shruti Agarwal",
  "Nikhil Choudhary",
  "Aishwarya Pillai",
  "Harshvardhan Singh",
  "Simran Kaur",
].map((name, index) => ({
  id: index + 1,
  name,
}));

const INK_SWATCHES = [
  { hex: "#172554", label: "Midnight Navy" },
  { hex: "#7C2D12", label: "Burnished Bronze" },
  { hex: "#14532D", label: "Forest Ink" },
  { hex: "#4C1D95", label: "Royal Plum" },
  { hex: "#1E293B", label: "Charcoal" },
];

const WEIGHT_OPTIONS = [
  { value: "400", label: "Reg", className: "font-normal" },
  { value: "500", label: "Med", className: "font-medium" },
  { value: "600", label: "Semi", className: "font-semibold" },
  { value: "700", label: "Bold", className: "font-bold" },
  { value: "800", label: "Extra", className: "font-extrabold" },
];

const FONT_OPTIONS = [
  { value: "Arial, sans-serif", label: "Arial" },
  { value: "Georgia, serif", label: "Georgia" },
  { value: "var(--font-fraunces), Georgia, serif", label: "Fraunces" },
  { value: "var(--font-display), sans-serif", label: "Space Grotesk" },
  { value: "var(--font-body), sans-serif", label: "Plus Jakarta Sans" },
  { value: "'Times New Roman', serif", label: "Times New Roman" },
  { value: "Verdana, sans-serif", label: "Verdana" },
  { value: "'Trebuchet MS', sans-serif", label: "Trebuchet MS" },
];

function loadTemplateImage(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();

    if (!src.startsWith("data:") && !src.startsWith("blob:")) {
      img.crossOrigin = "anonymous";
    }

    img.onload = () => {
      if (typeof img.decode === "function") {
        img.decode().catch(() => undefined).finally(() => resolve(img));
      } else {
        resolve(img);
      }
    };

    img.onerror = () => {
      reject(new Error("Could not load the certificate template image."));
    };

    img.src = src;
  });
}

function canvasToPngBlob(canvas: HTMLCanvasElement): Promise<Blob> {
  return new Promise((resolve, reject) => {
    canvas.toBlob((blob) => {
      if (blob) {
        resolve(blob);
      } else {
        reject(new Error("Could not encode certificate image as PNG."));
      }
    }, "image/png");
  });
}

export default function Home() {
  // --------------------------------
  // TEMPLATE
  // --------------------------------

  const [template, setTemplate] = useState("/certificate-template.png");
  const [templateName, setTemplateName] = useState("Sample Certificate");
  const [isCustomTemplate, setIsCustomTemplate] = useState(false);

  // --------------------------------
  // PARTICIPANTS
  // --------------------------------

  const [participants, setParticipants] = useState<Participant[]>([]);
  const [selectedParticipant, setSelectedParticipant] = useState("");
  const [participantFileName, setParticipantFileName] = useState("");
  const [samplePreviewName, setSamplePreviewName] = useState("Aarav Sharma");

  // --------------------------------
  // NAME POSITION
  // --------------------------------

  const [namePosition, setNamePosition] = useState({
    x: 50,
    y: 48,
  });

  // --------------------------------
  // NAME APPEARANCE
  // --------------------------------

  const [fontWeight, setFontWeight] = useState("700");
  const [fontSize, setFontSize] = useState(32);
  const [fontColor, setFontColor] = useState("#172554");
  const [fontFamily, setFontFamily] = useState("Arial, sans-serif");

  // --------------------------------
  // FILE NAMING
  // --------------------------------

  const [zipFileName, setZipFileName] = useState("AITR_Certificates_2026");
  const [certificateFilePrefix, setCertificateFilePrefix] =
    useState("AITR_Certificate");

  // --------------------------------
  // PREVIEW / GENERATION
  // --------------------------------

  const [generatedPreview, setGeneratedPreview] = useState<string | null>(null);
  const [isGeneratingPreview, setIsGeneratingPreview] = useState(false);
  const [isGeneratingAll, setIsGeneratingAll] = useState(false);
  const [generationProgress, setGenerationProgress] = useState(0);
  const [generatedCount, setGeneratedCount] = useState(0);

  // --------------------------------
  // REFS
  // --------------------------------

  const certificateRef = useRef<HTMLDivElement>(null);
  const namePreviewRef = useRef<HTMLDivElement>(null);
  const customTemplateUrlRef = useRef<string | null>(null);
  const dragging = useRef(false);

  useEffect(() => {
    return () => {
      if (customTemplateUrlRef.current) {
        URL.revokeObjectURL(customTemplateUrlRef.current);
      }
    };
  }, []);

  const activePreviewName = selectedParticipant || samplePreviewName;

  // --------------------------------
  // SAMPLE TEMPLATE
  // --------------------------------

  function useSampleTemplate() {
    if (customTemplateUrlRef.current) {
      URL.revokeObjectURL(customTemplateUrlRef.current);
      customTemplateUrlRef.current = null;
    }

    setTemplate("/certificate-template.png");
    setTemplateName("Sample Certificate");
    setIsCustomTemplate(false);
    setGeneratedPreview(null);
  }

  // --------------------------------
  // CUSTOM TEMPLATE
  // --------------------------------

  function handleTemplateUpload(event: React.ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];

    if (!file) {
      return;
    }

    const imageUrl = URL.createObjectURL(file);

    if (customTemplateUrlRef.current) {
      URL.revokeObjectURL(customTemplateUrlRef.current);
    }

    customTemplateUrlRef.current = imageUrl;

    setTemplate(imageUrl);
    setTemplateName(file.name);
    setIsCustomTemplate(true);
    setGeneratedPreview(null);
    event.target.value = "";
  }

  // --------------------------------
  // EXCEL / CSV UPLOAD
  // --------------------------------

  function handleParticipantUpload(event: React.ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];

    if (!file) {
      return;
    }

    const reader = new FileReader();

    reader.onload = (e) => {
      const data = e.target?.result;

      if (!data) {
        return;
      }

      const workbook = XLSX.read(data, {
        type: "array",
      });

      const firstSheet = workbook.Sheets[workbook.SheetNames[0]];

      const rows = XLSX.utils.sheet_to_json(firstSheet, {
        header: 1,
        defval: "",
      }) as unknown[][];

      const names = rows
        .flat()
        .map((name) => String(name).trim())
        .filter((name) => name.length > 0)
        .filter((name) => name.toLowerCase() !== "name");

      const participantList = names.map((name, index) => ({
        id: index + 1,
        name,
      }));

      setParticipants(participantList);
      setParticipantFileName(file.name);

      if (participantList.length > 0) {
        setSelectedParticipant(participantList[0].name);
      }

      setGeneratedPreview(null);
      setGenerationProgress(0);
      setGeneratedCount(0);

      event.target.value = "";
    };

    reader.readAsArrayBuffer(file);
  }

  function loadSampleParticipants() {
    setParticipants(SAMPLE_PARTICIPANTS);
    setSelectedParticipant(SAMPLE_PARTICIPANTS[0].name);
    setParticipantFileName("workshop_participants_2026.csv");
    setGeneratedPreview(null);
    setGenerationProgress(0);
    setGeneratedCount(0);
  }

  function removeParticipantFile() {
    setParticipants([]);
    setSelectedParticipant("");
    setParticipantFileName("");
    setGeneratedPreview(null);
    setGenerationProgress(0);
    setGeneratedCount(0);
  }

  function startNewBatch() {
    removeParticipantFile();
  }

  // --------------------------------
  // DRAG NAME
  // --------------------------------

  function handlePointerDown(event: React.PointerEvent<HTMLDivElement>) {
    event.preventDefault();
    dragging.current = true;
    event.currentTarget.setPointerCapture(event.pointerId);
  }

  function handlePointerMove(event: React.PointerEvent<HTMLDivElement>) {
    if (!dragging.current) {
      return;
    }

    const certificate = certificateRef.current;

    if (!certificate) {
      return;
    }

    const rect = certificate.getBoundingClientRect();

    const x = ((event.clientX - rect.left) / rect.width) * 100;
    const y = ((event.clientY - rect.top) / rect.height) * 100;

    setNamePosition({
      x: Math.max(5, Math.min(95, x)),
      y: Math.max(5, Math.min(95, y)),
    });
    setGeneratedPreview(null);
  }

  function handlePointerUp(event: React.PointerEvent<HTMLDivElement>) {
    dragging.current = false;
    event.currentTarget.releasePointerCapture(event.pointerId);
  }

  function resetPosition() {
    setNamePosition({ x: 50, y: 48 });
    setGeneratedPreview(null);
  }

  // --------------------------------
  // CANVAS CERTIFICATE RENDERER
  // --------------------------------

  function getResolvedFontFamily() {
    if (namePreviewRef.current && typeof window !== "undefined") {
      const computed = window.getComputedStyle(namePreviewRef.current).fontFamily;
      if (computed) {
        return computed;
      }
    }
    return fontFamily;
  }

  function createCertificateCanvas(templateImage: HTMLImageElement) {
    const naturalWidth = templateImage.naturalWidth || 1024;
    const naturalHeight = templateImage.naturalHeight || 682;

    const scaleDown = Math.min(
      1,
      MAX_CANVAS_DIMENSION / Math.max(naturalWidth, naturalHeight)
    );

    const outputWidth = Math.max(1, Math.round(naturalWidth * scaleDown));
    const outputHeight = Math.max(1, Math.round(naturalHeight * scaleDown));

    const canvas = document.createElement("canvas");
    canvas.width = outputWidth;
    canvas.height = outputHeight;

    const ctx = canvas.getContext("2d");

    if (!ctx) {
      throw new Error("Canvas 2D context is not available.");
    }

    const previewWidth = certificateRef.current?.clientWidth || outputWidth;
    const fontScale = previewWidth > 0 ? outputWidth / previewWidth : 1;

    return {
      canvas,
      ctx,
      outputWidth,
      outputHeight,
      fontScale,
      resolvedFontFamily: getResolvedFontFamily(),
    };
  }

  function drawCertificateOnCanvas(
    ctx: CanvasRenderingContext2D,
    templateImage: HTMLImageElement,
    outputWidth: number,
    outputHeight: number,
    fontScale: number,
    resolvedFontFamily: string,
    participantName: string
  ) {
    ctx.clearRect(0, 0, outputWidth, outputHeight);

    ctx.shadowColor = "transparent";
    ctx.shadowOffsetX = 0;
    ctx.shadowOffsetY = 0;
    ctx.shadowBlur = 0;

    ctx.drawImage(templateImage, 0, 0, outputWidth, outputHeight);

    const scaledFontSize = fontSize * fontScale;

    ctx.font = `${fontWeight} ${scaledFontSize}px ${resolvedFontFamily}`;
    ctx.fillStyle = fontColor;
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.shadowColor = "rgba(0, 0, 0, 0.12)";
    ctx.shadowOffsetX = 0;
    ctx.shadowOffsetY = 1 * fontScale;
    ctx.shadowBlur = 2 * fontScale;

    const textX = (namePosition.x / 100) * outputWidth;
    const textY = (namePosition.y / 100) * outputHeight;

    ctx.fillText(participantName, textX, textY);
  }

  // --------------------------------
  // SINGLE PREVIEW
  // --------------------------------

  async function generatePreview() {
    try {
      setIsGeneratingPreview(true);

      const templateImage = await loadTemplateImage(template);

      const {
        canvas,
        ctx,
        outputWidth,
        outputHeight,
        fontScale,
        resolvedFontFamily,
      } = createCertificateCanvas(templateImage);

      drawCertificateOnCanvas(
        ctx,
        templateImage,
        outputWidth,
        outputHeight,
        fontScale,
        resolvedFontFamily,
        activePreviewName
      );

      setGeneratedPreview(canvas.toDataURL("image/png"));
    } catch (error) {
      console.error("Preview generation failed:", error);
      alert("Could not generate the preview. Please try again.");
    } finally {
      setIsGeneratingPreview(false);
    }
  }

  // --------------------------------
  // CLEAN FILE NAME
  // --------------------------------

  function cleanFileName(name: string) {
    return name
      .trim()
      .replace(/[^a-zA-Z0-9\s-_]/g, "")
      .replace(/\s+/g, "_");
  }

  // --------------------------------
  // BULK GENERATION
  // --------------------------------

  async function generateAllCertificates() {
    if (participants.length === 0) {
      alert("Please upload an Excel or CSV file first (or click 'Try sample (24)').");
      return;
    }

    try {
      setIsGeneratingAll(true);
      setGenerationProgress(0);
      setGeneratedCount(0);

      const templateImage = await loadTemplateImage(template);

      const {
        canvas,
        ctx,
        outputWidth,
        outputHeight,
        fontScale,
        resolvedFontFamily,
      } = createCertificateCanvas(templateImage);

      const zip = new JSZip();
      const usedFileNames = new Map<string, number>();

      const safePrefix =
        cleanFileName(certificateFilePrefix) || "Certificate";

      for (let i = 0; i < participants.length; i++) {
        const participant = participants[i];

        drawCertificateOnCanvas(
          ctx,
          templateImage,
          outputWidth,
          outputHeight,
          fontScale,
          resolvedFontFamily,
          participant.name
        );

        const blob = await canvasToPngBlob(canvas);

        const safeName = cleanFileName(participant.name);
        const baseFileName = `${safePrefix}_${safeName || i + 1}`;
        const seenCount = usedFileNames.get(baseFileName) || 0;
        usedFileNames.set(baseFileName, seenCount + 1);

        const individualFileName =
          seenCount === 0
            ? `${baseFileName}.png`
            : `${baseFileName}_${seenCount + 1}.png`;

        zip.file(individualFileName, blob);

        const completed = i + 1;
        setGeneratedCount(completed);
        setGenerationProgress(
          Math.round((completed / participants.length) * 100)
        );

        await new Promise<void>((resolve) => {
          setTimeout(resolve, 0);
        });
      }

      const zipBlob = await zip.generateAsync({
        type: "blob",
        compression: "DEFLATE",
        compressionOptions: {
          level: 6,
        },
      });

      const downloadUrl = URL.createObjectURL(zipBlob);
      const link = document.createElement("a");
      link.href = downloadUrl;

      const safeZipName = cleanFileName(zipFileName) || "Certificates";
      link.download = `${safeZipName}.zip`;

      document.body.appendChild(link);
      link.click();
      link.remove();

      setTimeout(() => {
        URL.revokeObjectURL(downloadUrl);
      }, 1000);
    } catch (error) {
      console.error("Bulk generation failed:", error);
      alert("Something went wrong while generating the certificates.");
    } finally {
      setIsGeneratingAll(false);
    }
  }

  // --------------------------------
  // UI
  // --------------------------------

  return (
    <div className="min-h-screen flex flex-col bg-[#FFFDF9] text-[#1E162B]">
      {/* Compact Pro App Top Bar */}
      <header className="min-h-16 px-4 sm:px-6 py-3 border-b border-[#E5DDD0] bg-[#FFFDF9] flex flex-wrap items-center justify-between gap-4 shrink-0">
        <div className="flex items-center gap-3">
          <div className="w-9 h-9 rounded-lg bg-[#C2410C] text-white flex items-center justify-center shadow-sm shrink-0">
            <svg className="w-5 h-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
              <circle cx="12" cy="8" r="5" />
              <path d="M9 12.5 7.5 21l4.5-2.5L16.5 21 15 12.5" />
            </svg>
          </div>
          <div>
            <h1 className="font-display font-bold text-[17px] leading-tight text-[#1E162B]">
              Bulk Certificate Generator
            </h1>
            <p className="text-[12px] text-[#5B4E6B]">
              Upload template, style participant name, and export in bulk
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#EFE9DF] text-[12px] font-medium text-[#5B4E6B] max-w-[200px]">
            <span className="w-2 h-2 rounded-full bg-emerald-600 shrink-0" />
            <span className="truncate">{templateName}</span>
          </span>

          <button
            type="button"
            onClick={generatePreview}
            disabled={isGeneratingPreview}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-[#EFE9DF] hover:bg-[#E5DDD0] text-[#1E162B] text-[13px] font-semibold transition-colors disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer"
          >
            <svg className="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
              <path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7-10-7-10-7Z" />
              <circle cx="12" cy="12" r="3" />
            </svg>
            <span>
              {isGeneratingPreview ? "Generating..." : "Generate Preview"}
            </span>
          </button>

          <button
            type="button"
            onClick={generateAllCertificates}
            disabled={isGeneratingAll || participants.length === 0}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-[#C2410C] hover:bg-[#9A3412] text-white text-[13px] font-semibold shadow-sm transition-colors disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer"
          >
            <svg className="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
              <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" />
              <polyline points="7 10 12 15 17 10" />
              <line x1="12" y1="15" x2="12" y2="3" />
            </svg>
            <span>
              {isGeneratingAll
                ? `${generatedCount}/${participants.length}`
                : "Generate Bulk"}
            </span>
          </button>
        </div>
      </header>

      {/* 2-Column Split Studio */}
      <div className="flex-1 grid grid-cols-1 lg:grid-cols-[1fr_400px] min-h-0">
        {/* Left/Center: Warm Aubergine Atelier Mat */}
        <main className="atelier-grid p-5 sm:p-7 flex flex-col justify-between gap-5">
          {/* Floating Canvas Toolbar */}
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-[#2A1F38] border border-[#3F3151] text-amber-100 text-[12px]">
              <svg className="w-4 h-4 text-amber-400" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
                <path d="M5 9l-3 3 3 3M9 5l3-3 3 3M15 19l-3 3-3-3M19 9l3 3-3 3M2 12h20M12 2v20" />
              </svg>
              <span>Drag name to position</span>
            </div>

            {/* Quick Snap & Coordinate Bar */}
            <div className="flex flex-wrap items-center gap-2">
              <div className="inline-flex items-center rounded-full bg-[#2A1F38] border border-[#3F3151] p-0.5">
                <button
                  type="button"
                  onClick={() => {
                    setNamePosition((prev) => ({ ...prev, x: 50 }));
                    setGeneratedPreview(null);
                  }}
                  title="Center Horizontally"
                  className="px-2.5 py-1 rounded-full text-[11px] font-medium text-amber-100 hover:bg-[#3F3151] transition-colors cursor-pointer"
                >
                  Center H
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setNamePosition((prev) => ({ ...prev, y: 48 }));
                    setGeneratedPreview(null);
                  }}
                  title="Center Vertically"
                  className="px-2.5 py-1 rounded-full text-[11px] font-medium text-amber-100 hover:bg-[#3F3151] transition-colors cursor-pointer"
                >
                  Center V
                </button>
              </div>

              <span className="px-3 py-1.5 rounded-full bg-[#2A1F38] border border-[#3F3151] font-mono text-[12px] text-amber-100 tabular-nums">
                X: {Math.round(namePosition.x)}% · Y: {Math.round(namePosition.y)}%
              </span>

              <button
                type="button"
                onClick={resetPosition}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-[#2A1F38] hover:bg-[#3F3151] border border-[#3F3151] text-white text-[12px] font-medium transition-colors cursor-pointer"
              >
                <svg className="w-3.5 h-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
                  <path d="M3 12a9 9 0 1 0 3-6.7L3 8" />
                  <path d="M3 3v5h5" />
                </svg>
                <span>Reset</span>
              </button>
            </div>
          </div>

          {/* Centered Certificate Stage */}
          <div className="flex-1 flex items-center justify-center">
            <div
              ref={certificateRef}
              className="relative w-full max-w-[780px] rounded-lg shadow-2xl overflow-hidden select-none bg-white"
            >
              <img
                src={template}
                alt="Certificate template"
                className="block h-auto w-full"
                draggable={false}
              />

              <div
                ref={namePreviewRef}
                data-certificate-name
                role="button"
                tabIndex={0}
                aria-label="Draggable participant name"
                onPointerDown={handlePointerDown}
                onPointerMove={handlePointerMove}
                onPointerUp={handlePointerUp}
                className="absolute z-20 -translate-x-1/2 -translate-y-1/2 cursor-grab active:cursor-grabbing px-3 py-1 rounded select-none"
                style={{
                  left: `${namePosition.x}%`,
                  top: `${namePosition.y}%`,
                  fontSize: `${fontSize}px`,
                  fontWeight: fontWeight as "400" | "500" | "600" | "700" | "800",
                  fontFamily,
                  color: fontColor,
                  background: "rgba(194, 65, 12, 0.08)",
                  border: "1.5px dashed #C2410C",
                  whiteSpace: "nowrap",
                  lineHeight: 1.1,
                  textShadow: "0 1px 2px rgba(0,0,0,0.12)",
                }}
              >
                {activePreviewName}
              </div>
            </div>
          </div>

          {/* Bottom Canvas Bar: Interactive Sample Name Length Switcher */}
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-[12px] text-amber-200/80">
                {participants.length > 0 ? "Previewing:" : "Test name length:"}
              </span>
              {participants.length > 0 ? (
                <select
                  value={selectedParticipant}
                  onChange={(event) => {
                    setSelectedParticipant(event.target.value);
                    setGeneratedPreview(null);
                  }}
                  className="rounded-full bg-[#2A1F38] border border-[#3F3151] px-3 py-1 text-[12px] font-medium text-amber-100 outline-none focus:border-amber-400"
                >
                  {participants.map((participant) => (
                    <option
                      key={participant.id}
                      value={participant.name}
                      className="bg-[#1C1427] text-white"
                    >
                      {participant.name}
                    </option>
                  ))}
                </select>
              ) : (
                <div className="inline-flex items-center gap-1.5">
                  {SAMPLE_TEST_NAMES.map((sample) => {
                    const active = samplePreviewName === sample.value;
                    return (
                      <button
                        key={sample.label}
                        type="button"
                        onClick={() => {
                          setSamplePreviewName(sample.value);
                          setGeneratedPreview(null);
                        }}
                        className={`px-2.5 py-1 rounded-full text-[11px] font-medium transition-colors cursor-pointer ${
                          active
                            ? "bg-[#C2410C] text-white"
                            : "bg-[#2A1F38] border border-[#3F3151] text-amber-100 hover:bg-[#3F3151]"
                        }`}
                      >
                        {sample.label}
                      </button>
                    );
                  })}
                </div>
              )}
            </div>
            <span className="font-mono text-[12px] text-amber-200/75">
              Transparent BG · Native PNG Export
            </span>
          </div>
        </main>

        {/* Right: Warm Alabaster Inspector Rail */}
        <aside className="border-t lg:border-t-0 lg:border-l border-[#E5DDD0] bg-[#FFFDF9] p-6 flex flex-col gap-5">
          {/* Section 1: Template */}
          <section className="flex flex-col gap-2.5">
            <div className="flex items-center justify-between">
              <h2 className="font-display font-semibold text-[14px] text-[#1E162B]">
                1. Certificate Template
              </h2>
              <span className="inline-flex items-center gap-1 text-[11px] font-semibold px-2 py-0.5 rounded-full bg-[#ECFDF5] text-[#047857]">
                Ready
              </span>
            </div>

            <div className="grid grid-cols-2 gap-2.5">
              <button
                type="button"
                onClick={useSampleTemplate}
                className={`text-left p-3 rounded-xl transition-colors cursor-pointer ${
                  !isCustomTemplate
                    ? "border-2 border-[#C2410C] bg-[#FFF3EC]"
                    : "border border-[#E5DDD0] bg-[#F7F3EC] hover:bg-[#EFE9DF]"
                }`}
              >
                <div className="flex items-center justify-between mb-1">
                  <svg className={`w-4 h-4 ${!isCustomTemplate ? "text-[#C2410C]" : "text-[#5B4E6B]"}`} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
                    <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" />
                    <polyline points="14 2 14 8 20 8" />
                  </svg>
                  {!isCustomTemplate && (
                    <span className="w-4 h-4 rounded-full bg-[#C2410C] text-white flex items-center justify-center text-[10px] font-bold">
                      ✓
                    </span>
                  )}
                </div>
                <div className="text-[13px] font-semibold text-[#1E162B]">Sample</div>
                <div className="text-[12px] text-[#5B4E6B]">Built-in Classic</div>
              </button>

              <label
                className={`text-left p-3 rounded-xl cursor-pointer transition-colors ${
                  isCustomTemplate
                    ? "border-2 border-[#C2410C] bg-[#FFF3EC]"
                    : "border border-[#E5DDD0] bg-[#F7F3EC] hover:bg-[#EFE9DF]"
                }`}
              >
                <div className="flex items-center justify-between mb-1">
                  <svg className={`w-4 h-4 ${isCustomTemplate ? "text-[#C2410C]" : "text-[#5B4E6B]"}`} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
                    <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" />
                    <polyline points="17 8 12 3 7 8" />
                    <line x1="12" y1="3" x2="12" y2="15" />
                  </svg>
                  <span className="text-[11px] font-mono text-[#5B4E6B]">JPG/PNG</span>
                </div>
                <div className="text-[13px] font-semibold text-[#1E162B]">Upload Own</div>
                <div className="text-[12px] text-[#5B4E6B] truncate">
                  {isCustomTemplate ? templateName : "Custom design"}
                </div>
                <input
                  type="file"
                  accept="image/png,image/jpeg,image/jpg"
                  onChange={handleTemplateUpload}
                  className="sr-only"
                />
              </label>
            </div>
          </section>

          <hr className="border-[#E5DDD0]" />

          {/* Section 2: Name Appearance */}
          <section className="flex flex-col gap-3.5">
            <h2 className="font-display font-semibold text-[14px] text-[#1E162B]">
              2. Name Appearance
            </h2>

            <label className="flex flex-col gap-1.5">
              <span className="text-[12px] font-medium text-[#5B4E6B]">
                Font Family
              </span>
              <select
                value={fontFamily}
                onChange={(event) => {
                  setFontFamily(event.target.value);
                  setGeneratedPreview(null);
                }}
                className="rounded-lg border border-[#E5DDD0] bg-[#F7F3EC] px-3 py-2 text-[13px] text-[#1E162B] outline-none focus:border-[#C2410C]"
              >
                {FONT_OPTIONS.map((opt) => (
                  <option key={opt.value} value={opt.value}>
                    {opt.label}
                  </option>
                ))}
              </select>
            </label>

            {/* Segmented Weight Pill Bar */}
            <div className="flex flex-col gap-1.5">
              <span className="text-[12px] font-medium text-[#5B4E6B]">
                Font Weight
              </span>
              <div
                className="grid grid-cols-5 gap-1 p-1 rounded-lg bg-[#F7F3EC] border border-[#E5DDD0]"
                role="group"
                aria-label="Font Weight"
              >
                {WEIGHT_OPTIONS.map((w) => {
                  const active = fontWeight === w.value;
                  return (
                    <button
                      key={w.value}
                      type="button"
                      onClick={() => {
                        setFontWeight(w.value);
                        setGeneratedPreview(null);
                      }}
                      className={`py-1.5 rounded-md text-[12px] transition-colors cursor-pointer ${w.className} ${
                        active
                          ? "bg-[#FFFDF9] text-[#C2410C] shadow-sm"
                          : "text-[#5B4E6B] hover:text-[#1E162B]"
                      }`}
                    >
                      {w.label}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Font Size Slider (12px - 150px) */}
            <label className="flex flex-col gap-1.5">
              <div className="flex items-center justify-between">
                <span className="text-[12px] font-medium text-[#5B4E6B]">
                  Font Size
                </span>
                <span className="font-mono text-[12px] font-semibold text-[#C2410C] tabular-nums">
                  {fontSize}px
                </span>
              </div>
              <input
                type="range"
                min={12}
                max={150}
                step={1}
                value={fontSize}
                onChange={(event) => {
                  setFontSize(Number(event.target.value));
                  setGeneratedPreview(null);
                }}
                aria-label="Font size in pixels"
                className="w-full accent-[#C2410C] cursor-pointer"
              />
            </label>

            {/* Curated Ink Swatches + Custom Color Picker */}
            <div className="flex flex-col gap-1.5">
              <div className="flex items-center justify-between">
                <span className="text-[12px] font-medium text-[#5B4E6B]">
                  Ink Color
                </span>
                <span className="font-mono text-[12px] text-[#1E162B] tabular-nums">
                  {fontColor.toUpperCase()}
                </span>
              </div>
              <div className="flex items-center justify-between gap-2 rounded-lg border border-[#E5DDD0] bg-[#F7F3EC] px-2.5 py-2">
                <div className="flex items-center gap-2">
                  {INK_SWATCHES.map((swatch) => {
                    const active =
                      fontColor.toUpperCase() === swatch.hex.toUpperCase();
                    return (
                      <button
                        key={swatch.hex}
                        type="button"
                        title={swatch.label}
                        onClick={() => {
                          setFontColor(swatch.hex);
                          setGeneratedPreview(null);
                        }}
                        className={`w-6 h-6 rounded-full cursor-pointer transition-transform ${
                          active
                            ? "ring-2 ring-offset-1 ring-[#C2410C] scale-105"
                            : ""
                        }`}
                        style={{ background: swatch.hex }}
                      />
                    );
                  })}
                </div>
                <input
                  type="color"
                  value={fontColor}
                  onChange={(event) => {
                    setFontColor(event.target.value);
                    setGeneratedPreview(null);
                  }}
                  className="w-7 h-6 rounded border-0 bg-transparent p-0 cursor-pointer"
                  aria-label="Custom ink color"
                />
              </div>
            </div>
          </section>

          <hr className="border-[#E5DDD0]" />

          {/* Section 3: Participant Names */}
          <section className="flex flex-col gap-3 flex-1">
            <div className="flex items-center justify-between">
              <h2 className="font-display font-semibold text-[14px] text-[#1E162B]">
                3. Participant Names
              </h2>
              {participants.length > 0 ? (
                <button
                  type="button"
                  onClick={removeParticipantFile}
                  className="text-[11px] font-semibold text-[#C2410C] hover:underline cursor-pointer"
                >
                  Remove ({participants.length})
                </button>
              ) : (
                <button
                  type="button"
                  onClick={loadSampleParticipants}
                  className="text-[11px] font-semibold text-[#C2410C] hover:underline cursor-pointer"
                >
                  Try sample (24)
                </button>
              )}
            </div>

            <label className="rounded-xl border-2 border-dashed border-[#E5DDD0] bg-[#F7F3EC] hover:border-[#C2410C] hover:bg-[#FFF3EC]/50 p-4 text-center cursor-pointer transition-colors flex flex-col items-center gap-1.5">
              <span className="w-9 h-9 rounded-full bg-white border border-[#E5DDD0] flex items-center justify-center text-[#C2410C]">
                <svg className="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
                  <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" />
                  <polyline points="17 8 12 3 7 8" />
                  <line x1="12" y1="3" x2="12" y2="15" />
                </svg>
              </span>
              <span className="text-[13px] font-semibold text-[#1E162B] truncate max-w-full">
                {participantFileName || "Upload CSV or Excel file"}
              </span>
              <span className="text-[12px] text-[#5B4E6B]">
                .csv, .xlsx, .xls supported
              </span>
              <input
                type="file"
                accept=".csv,.xlsx,.xls"
                onChange={handleParticipantUpload}
                className="sr-only"
              />
            </label>

            {participants.length > 0 && (
              <>
                {/* Participant Queue Preview */}
                <div className="rounded-lg bg-[#F7F3EC] border border-[#E5DDD0] p-2.5 flex flex-wrap items-center gap-1.5">
                  {participants.slice(0, 3).map((p) => (
                    <span
                      key={p.id}
                      className="px-2 py-0.5 rounded-full bg-white border border-[#E5DDD0] text-[11px] font-medium text-[#1E162B]"
                    >
                      {p.name}
                    </span>
                  ))}
                  {participants.length > 3 && (
                    <span className="px-2 py-0.5 rounded-full bg-[#ECFDF5] text-[#047857] text-[11px] font-semibold">
                      +{participants.length - 3} more
                    </span>
                  )}
                </div>

                {/* File Naming */}
                <div className="grid grid-cols-2 gap-2.5">
                  <label className="flex flex-col gap-1">
                    <span className="text-[11px] font-medium text-[#5B4E6B]">
                      ZIP File Name
                    </span>
                    <input
                      type="text"
                      value={zipFileName}
                      onChange={(e) => setZipFileName(e.target.value)}
                      placeholder="AITR_Certificates_2026"
                      className="rounded-lg border border-[#E5DDD0] bg-[#F7F3EC] px-2.5 py-1.5 text-[12px] text-[#1E162B] outline-none focus:border-[#C2410C]"
                    />
                  </label>

                  <label className="flex flex-col gap-1">
                    <span className="text-[11px] font-medium text-[#5B4E6B]">
                      File Prefix
                    </span>
                    <input
                      type="text"
                      value={certificateFilePrefix}
                      onChange={(e) => setCertificateFilePrefix(e.target.value)}
                      placeholder="AITR_Certificate"
                      className="rounded-lg border border-[#E5DDD0] bg-[#F7F3EC] px-2.5 py-1.5 text-[12px] text-[#1E162B] outline-none focus:border-[#C2410C]"
                    />
                  </label>
                </div>
              </>
            )}

            {/* Progress */}
            {isGeneratingAll && (
              <div className="rounded-lg border border-[#E5DDD0] bg-[#F7F3EC] p-3">
                <div className="mb-1.5 flex justify-between text-[12px]">
                  <span className="font-medium text-[#5B4E6B]">
                    Generating certificates...
                  </span>
                  <span className="font-mono font-semibold text-[#1E162B]">
                    {generatedCount} / {participants.length}
                  </span>
                </div>
                <div className="h-2 overflow-hidden rounded-full bg-[#E5DDD0]">
                  <div
                    className="h-full rounded-full bg-[#C2410C] transition-all duration-200"
                    style={{ width: `${generationProgress}%` }}
                  />
                </div>
              </div>
            )}

            {!isGeneratingAll &&
              generatedCount > 0 &&
              generationProgress === 100 && (
                <div className="rounded-lg bg-[#ECFDF5] border border-[#A7F3D0] px-3 py-2 text-center text-[12px] font-semibold text-[#047857]">
                  ✓ All {generatedCount} certificates generated and ZIP download started.
                </div>
              )}

            <div className="mt-auto flex flex-col gap-2">
              <button
                type="button"
                onClick={generateAllCertificates}
                disabled={isGeneratingAll || participants.length === 0}
                className="w-full inline-flex items-center justify-center gap-2 py-2.5 px-4 rounded-xl bg-[#C2410C] hover:bg-[#9A3412] text-white text-[13px] font-semibold shadow-sm transition-colors disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer"
              >
                <svg className="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
                  <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" />
                  <polyline points="7 10 12 15 17 10" />
                  <line x1="12" y1="15" x2="12" y2="3" />
                </svg>
                <span>
                  {isGeneratingAll
                    ? `Generating ${generatedCount} / ${participants.length}...`
                    : participants.length > 0
                    ? `Generate All ${participants.length} Certificates`
                    : "Generate Certificates"}
                </span>
              </button>

              {participants.length > 0 && (
                <button
                  type="button"
                  onClick={startNewBatch}
                  disabled={isGeneratingAll}
                  className="w-full py-2 px-4 rounded-lg border border-[#E5DDD0] bg-[#F7F3EC] hover:bg-[#EFE9DF] text-[#5B4E6B] text-[12px] font-semibold transition-colors disabled:opacity-50 cursor-pointer"
                >
                  Start New Batch
                </button>
              )}
            </div>
          </section>
        </aside>
      </div>

      {/* Generated Preview Section */}
      {generatedPreview && (
        <section className="border-t border-[#E5DDD0] bg-[#F7F3EC] px-6 py-8">
          <div className="mx-auto max-w-5xl rounded-2xl border border-[#E5DDD0] bg-[#FFFDF9] p-6 shadow-sm">
            <div className="flex flex-wrap items-center justify-between gap-4 mb-4">
              <div>
                <h2 className="font-display text-lg font-bold text-[#1E162B]">
                  Generated Preview — {activePreviewName}
                </h2>
                <p className="text-xs text-[#5B4E6B]">
                  Rendered at native template resolution.
                </p>
              </div>
              <div className="flex items-center gap-2">
                <a
                  href={generatedPreview}
                  download={`${cleanFileName(certificateFilePrefix) || "Certificate"}_${cleanFileName(activePreviewName) || "Preview"}.png`}
                  className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg bg-[#C2410C] hover:bg-[#9A3412] text-white text-xs font-semibold transition-colors"
                >
                  Download PNG
                </a>
                <button
                  type="button"
                  onClick={() => setGeneratedPreview(null)}
                  className="px-3 py-1.5 rounded-lg border border-[#E5DDD0] bg-[#F7F3EC] hover:bg-[#EFE9DF] text-xs font-semibold text-[#1E162B] cursor-pointer"
                >
                  Close
                </button>
              </div>
            </div>
            <div className="overflow-hidden rounded-xl border border-[#E5DDD0] bg-[#F7F3EC] p-3">
              <img
                src={generatedPreview}
                alt="Generated certificate"
                className="mx-auto w-full max-w-4xl rounded-lg shadow-sm"
              />
            </div>
          </div>
        </section>
      )}

      {/* Footer */}
      <footer className="border-t border-[#E5DDD0] bg-[#FFFDF9] px-6 py-4 flex flex-wrap items-center justify-between gap-2 text-xs text-[#5B4E6B]">
        <span>Bulk Certificate Generator · 100% Client-Side</span>
        <span>
          Developed by{" "}
          <strong className="font-semibold text-[#1E162B]">Juned Shaikh</strong>
        </span>
      </footer>
    </div>
  );
}
