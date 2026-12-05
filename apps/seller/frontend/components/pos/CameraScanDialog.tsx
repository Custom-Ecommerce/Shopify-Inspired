"use client";

import { useEffect, useRef, useState } from "react";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";

/** The browser's BarcodeDetector, where it exists (Chrome on Android, for example). Not in every TypeScript DOM library yet, so it is typed here. */
interface BarcodeDetectorLike {
  detect(source: HTMLVideoElement): Promise<{ rawValue: string }[]>;
}
type BarcodeDetectorCtor = new (options?: { formats?: string[] }) => BarcodeDetectorLike;

/**
 * Sprint 10 (S10-B4): optional camera scan on a phone. Only shown when the browser has BarcodeDetector and a camera API (cameraScanSupported); no library is
 * added. The camera is turned off when the dialog closes. A refused camera shows a message and the search box still works.
 */
export function CameraScanDialog({ open, onOpenChange, onCode }: { open: boolean; onOpenChange: (open: boolean) => void; onCode: (code: string) => void }) {
  const videoRef = useRef<HTMLVideoElement>(null);
  const [problem, setProblem] = useState<string | null>(null);
  // The latest handler without restarting the camera when the parent renders again.
  const onCodeRef = useRef(onCode);
  useEffect(() => {
    onCodeRef.current = onCode;
  }, [onCode]);

  useEffect(() => {
    if (!open) return;
    let stream: MediaStream | null = null;
    let timer: number | undefined;
    let stopped = false;
    setProblem(null);
    (async () => {
      try {
        const Detector = (window as unknown as { BarcodeDetector?: BarcodeDetectorCtor }).BarcodeDetector;
        if (!Detector) throw new Error("unsupported");
        stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: "environment" }, audio: false });
        if (stopped || !videoRef.current) return;
        videoRef.current.srcObject = stream;
        await videoRef.current.play();
        const detector = new Detector();
        const tick = async () => {
          if (stopped || !videoRef.current) return;
          try {
            const found = await detector.detect(videoRef.current);
            const code = found.find((item) => item.rawValue.trim() !== "")?.rawValue.trim();
            if (code) {
              onCodeRef.current(code);
              return;
            }
          } catch {
            // One unreadable frame: try the next.
          }
          timer = window.setTimeout(tick, 250);
        };
        void tick();
      } catch {
        if (!stopped) setProblem("The camera could not be opened. Allow the camera, or type the code in the search box.");
      }
    })();
    return () => {
      stopped = true;
      if (timer !== undefined) window.clearTimeout(timer);
      stream?.getTracks().forEach((track) => track.stop());
    };
  }, [open]);

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Scan with the camera</DialogTitle>
          <DialogDescription>Hold the barcode inside the frame.</DialogDescription>
        </DialogHeader>
        {problem ? (
          <p className="text-sm text-destructive" role="alert">
            {problem}
          </p>
        ) : (
          <video ref={videoRef} className="aspect-[4/3] w-full rounded-lg bg-muted object-cover" muted playsInline aria-label="Camera view" />
        )}
      </DialogContent>
    </Dialog>
  );
}
