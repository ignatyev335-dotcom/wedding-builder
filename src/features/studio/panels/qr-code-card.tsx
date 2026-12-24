"use client";

import { Download } from "lucide-react";
import { QRCodeCanvas } from "qrcode.react";
import { useRef } from "react";

import p from "./publication.module.css";

export function QrCodeCard({ siteUrl }: { siteUrl: string }) {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  const downloadPng = () => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const anchor = document.createElement("a");
    anchor.download = "vowly-save-the-date-qr.png";
    anchor.href = canvas.toDataURL("image/png", 1);
    anchor.click();
  };

  return (
    <button className={p.qr} type="button" onClick={downloadPng} aria-label="Скачать QR-код приглашения в PNG">
      <QRCodeCanvas ref={canvasRef} value={siteUrl} size={1024} marginSize={4}
        level="H" bgColor="#ffffff" fgColor="#273028" aria-hidden />
      <span>Скачать QR-код<small>PNG для печати</small></span>
      <Download size={18} aria-hidden />
    </button>
  );
}
