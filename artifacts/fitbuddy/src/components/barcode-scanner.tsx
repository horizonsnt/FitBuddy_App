import { useEffect, useRef, useState } from "react";
import { BrowserMultiFormatReader, type IScannerControls } from "@zxing/browser";
import { NotFoundException } from "@zxing/library";
import { Button } from "@/components/ui/button";
import { X, Loader2 } from "lucide-react";
import { useApp } from "@/contexts/app-context";

interface BarcodeScannerProps {
  onDetected: (barcode: string) => void;
  onClose: () => void;
}

export function BarcodeScanner({ onDetected, onClose }: BarcodeScannerProps) {
  const videoRef = useRef<HTMLVideoElement>(null);
  const controlsRef = useRef<IScannerControls | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [isStarting, setIsStarting] = useState(true);
  const { t } = useApp();

  useEffect(() => {
    let stopped = false;

    const start = async () => {
      try {
        const reader = new BrowserMultiFormatReader();

        const devices = await BrowserMultiFormatReader.listVideoInputDevices();
        if (devices.length === 0) {
          setError(t.addFood.cameraError);
          setIsStarting(false);
          return;
        }

        const rearCamera = devices.find(d =>
          d.label.toLowerCase().includes("back") ||
          d.label.toLowerCase().includes("rear") ||
          d.label.toLowerCase().includes("environment")
        ) ?? devices[devices.length - 1];

        if (!videoRef.current) return;

        setIsStarting(false);

        const controls = await reader.decodeFromVideoDevice(
          rearCamera.deviceId,
          videoRef.current,
          (result, err) => {
            if (stopped) return;
            if (result) {
              onDetected(result.getText());
            }
            if (err && !(err instanceof NotFoundException)) {
              // Ignore not-found errors — they fire continuously while scanning
            }
          }
        );
        controlsRef.current = controls;
      } catch {
        if (!stopped) {
          setError(t.addFood.cameraError);
          setIsStarting(false);
        }
      }
    };

    start();

    return () => {
      stopped = true;
      controlsRef.current?.stop();
    };
  }, [onDetected, t.addFood.cameraError]);

  return (
    <div className="fixed inset-0 z-50 bg-black/90 flex flex-col items-center justify-center">
      <div className="relative w-full max-w-sm mx-4">
        <Button
          variant="ghost"
          size="icon"
          className="absolute -top-12 right-0 text-white hover:bg-white/10"
          onClick={onClose}
        >
          <X className="w-6 h-6" />
        </Button>

        <div className="relative rounded-2xl overflow-hidden bg-black aspect-[3/4]">
          {isStarting && (
            <div className="absolute inset-0 flex items-center justify-center bg-black">
              <Loader2 className="w-8 h-8 animate-spin text-primary" />
            </div>
          )}

          {error ? (
            <div className="absolute inset-0 flex items-center justify-center bg-black p-6 text-center text-white">
              <p>{error}</p>
            </div>
          ) : (
            <>
              <video
                ref={videoRef}
                className="w-full h-full object-cover"
                muted
                playsInline
              />
              {/* Scanning overlay */}
              <div className="absolute inset-0 pointer-events-none">
                <div className="absolute inset-0 border-2 border-transparent">
                  <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-3/4 h-32 border-2 border-primary rounded-lg">
                    <div className="absolute top-0 left-0 w-6 h-6 border-t-2 border-l-2 border-primary rounded-tl" />
                    <div className="absolute top-0 right-0 w-6 h-6 border-t-2 border-r-2 border-primary rounded-tr" />
                    <div className="absolute bottom-0 left-0 w-6 h-6 border-b-2 border-l-2 border-primary rounded-bl" />
                    <div className="absolute bottom-0 right-0 w-6 h-6 border-b-2 border-r-2 border-primary rounded-br" />
                    <div className="absolute top-1/2 left-0 right-0 h-0.5 bg-primary/60 animate-pulse" />
                  </div>
                </div>
              </div>
            </>
          )}
        </div>

        <p className="text-white/70 text-sm text-center mt-4">
          {t.addFood.scanningCamera}
        </p>

        <Button
          variant="outline"
          className="w-full mt-4 bg-white/10 border-white/20 text-white hover:bg-white/20"
          onClick={onClose}
        >
          {t.addFood.stopScanning}
        </Button>
      </div>
    </div>
  );
}
