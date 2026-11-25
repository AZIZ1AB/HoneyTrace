import { useEffect, useRef, useState } from "react";
import { Modal, ModalHeader } from "./Modal";

interface DetectorLike {
  detect(source: HTMLVideoElement): Promise<{ rawValue: string }[]>;
}
type DetectorCtor = new (options: { formats: string[] }) => DetectorLike;

function getBatchIdFromQr(value: string): string | null {
  const text = value.trim();
  if (/^[1-9]\d*$/.test(text)) return text;

  try {
    const url = new URL(text);
    return url.pathname.match(/\/traceability\/([1-9]\d*)\/?$/)?.[1] ?? null;
  } catch {
    return text.match(/(?:^|\/)traceability\/([1-9]\d*)(?:[/?#]|$)/i)?.[1] ?? null;
  }
}

interface Props {
  onClose: () => void;
  onDetected: (batchId: string) => void;
  onManual: () => void;
}

export function QrScannerModal({ onClose, onDetected, onManual }: Props) {
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const detectedRef = useRef(onDetected);
  const [status, setStatus] = useState<"idle" | "starting" | "live" | "blocked">("idle");
  const canDecode = "BarcodeDetector" in window;

  useEffect(() => {
    detectedRef.current = onDetected;
  });

  useEffect(() => {
    return () => {
      const stream = streamRef.current;
      if (stream) stream.getTracks().forEach((t) => t.stop());
    };
  }, []);

  async function start() {
    setStatus("starting");
    try {
      streamRef.current = await navigator.mediaDevices.getUserMedia({ video: { facingMode: "environment" } });
      setStatus("live");
    } catch {
      setStatus("blocked");
    }
  }

  useEffect(() => {
    if (status !== "live" || !videoRef.current || !streamRef.current) return;
    const video = videoRef.current;
    video.srcObject = streamRef.current;
    void video.play();

    const Detector = (window as unknown as { BarcodeDetector?: DetectorCtor }).BarcodeDetector;
    if (!Detector) return;
    const detector = new Detector({ formats: ["qr_code"] });
    const timer = window.setInterval(async () => {
      try {
        const codes = await detector.detect(video);
        const batchId = codes.length ? getBatchIdFromQr(codes[0].rawValue) : null;
        if (batchId) {
          window.clearInterval(timer);
          detectedRef.current(batchId);
        }
      } catch {
        // ignore a failed frame
      }
    }, 500);
    return () => window.clearInterval(timer);
  }, [status]);

  let hint = "Place the QR code\ninside the frame";
  if (status === "blocked") hint = "Camera access was blocked.";
  if (status === "live") hint = canDecode ? "Point the camera at the QR code" : "Live preview only: automatic scanning isn’t supported in this browser.";

  return (
    <Modal label="Scan your honey label" onClose={onClose}>
      <ModalHeader eyebrow="05  PUBLIC · NO WALLET REQUIRED" title="Scan your honey label" />
      <div className="scan">
        <video ref={videoRef} muted playsInline style={{ display: status === "live" ? "block" : "none" }} />
        <span className="scan__corner scan__corner--tl" />
        <span className="scan__corner scan__corner--tr" />
        <span className="scan__corner scan__corner--bl" />
        <span className="scan__corner scan__corner--br" />
        <p className="scan__text">{hint}</p>
      </div>
      {status !== "live" && (
        <button className="btn btn--primary btn--block" onClick={start} disabled={status === "starting"}>
          {status === "starting" ? "Waiting for camera…" : "Allow camera access"}
        </button>
      )}
      <p className="modal__note">Camera blocked? You can still enter the batch ID printed on your label.</p>
      <button className="btn btn--secondary btn--block" onClick={onManual}>Enter batch ID instead</button>
    </Modal>
  );
}