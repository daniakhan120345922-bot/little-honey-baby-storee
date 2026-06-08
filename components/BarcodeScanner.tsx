import { useState, useEffect, useRef } from 'react';
import { Html5Qrcode, Html5QrcodeSupportedFormats } from 'html5-qrcode';
import { X, Camera, CheckCircle2 } from 'lucide-react';

interface BarcodeScannerProps {
  onScan: (barcode: string) => void;
  onClose: () => void;
}

const BarcodeScanner = ({ onScan, onClose }: BarcodeScannerProps) => {
  const [error, setError] = useState<string | null>(null);
  const [scanSuccess, setScanSuccess] = useState(false);
  const [scanMessage, setScanMessage] = useState<string>('Scanning...');
  const scannerRef = useRef<Html5Qrcode | null>(null);
  const lastScanTimeRef = useRef<number>(0);
  const lastScannedBarcodeRef = useRef<string | null>(null);
  const recentScanRef = useRef<Record<string, number>>({});
  const successTimerRef = useRef<number | null>(null);

  const playBeep = () => {
    try {
      const AudioContext = (window as any).AudioContext || (window as any).webkitAudioContext;
      if (!AudioContext) return;
      const context = new AudioContext();
      const oscillator = context.createOscillator();
      const gain = context.createGain();
      oscillator.type = 'sine';
      oscillator.frequency.setValueAtTime(880, context.currentTime);
      gain.gain.setValueAtTime(0.08, context.currentTime);
      oscillator.connect(gain);
      gain.connect(context.destination);
      oscillator.start();
      oscillator.stop(context.currentTime + 0.12);
    } catch (err) {
      // ignore audio playback errors
    }
  };

  useEffect(() => {
    const scanner = new Html5Qrcode('reader');
    scannerRef.current = scanner;

    const startScanner = async () => {
      try {
        const config = {
          fps: 20,
          qrbox: { width: 280, height: 280 },
          formatsToSupport: [
            Html5QrcodeSupportedFormats.EAN_13,
            Html5QrcodeSupportedFormats.EAN_8,
            Html5QrcodeSupportedFormats.UPC_A,
            Html5QrcodeSupportedFormats.UPC_E,
            Html5QrcodeSupportedFormats.CODE_128,
            Html5QrcodeSupportedFormats.CODE_39,
            Html5QrcodeSupportedFormats.QR_CODE
          ]
        };

        await scanner.start(
          { facingMode: 'environment' },
          config,
          (decodedText) => {
            const barcode = decodedText.trim();
            if (!barcode) return;

            const now = Date.now();
            const cooldownMs = 800;

            if (lastScannedBarcodeRef.current === barcode && now - lastScanTimeRef.current < cooldownMs) {
              return;
            }

            if (recentScanRef.current[barcode] && now - recentScanRef.current[barcode] < cooldownMs) {
              return;
            }

            recentScanRef.current[barcode] = now;
            lastScanTimeRef.current = now;
            lastScannedBarcodeRef.current = barcode;
            setScanSuccess(true);
            setScanMessage('Barcode detected');
            playBeep();

            onScan(barcode);

            if (successTimerRef.current) {
              window.clearTimeout(successTimerRef.current);
            }

            successTimerRef.current = window.setTimeout(() => {
              setScanSuccess(false);
              setScanMessage('Scanning...');
            }, 900);
          },
          (_errorMessage) => {
            // Ignore normal camera scanning noise/errors.
          }
        );
      } catch (err) {
        console.error('Camera error:', err);
        setError('Unable to access camera. Please check permissions and ensure camera is available.');
      }
    };

    startScanner();

    return () => {
      if (successTimerRef.current) {
        window.clearTimeout(successTimerRef.current);
      }
      if (scannerRef.current) {
        scannerRef.current.stop()
          .then(() => {
            try {
              scannerRef.current?.clear();
            } catch {
              // ignore cleanup errors
            }
          })
          .catch(() => {
            try {
              scannerRef.current?.clear();
            } catch {
              // ignore cleanup errors
            }
          });
      }
    };
  }, [onScan]);

  const handleRetry = () => {
    setScanSuccess(false);
    setScanMessage('Scanning...');
    setError(null);
  };

  return (
    <div className="fixed inset-0 bg-black bg-opacity-75 flex items-center justify-center p-4 z-50">
      <div className="bg-white rounded-lg max-w-lg w-full shadow-2xl">
        <div className="flex items-center justify-between p-4 border-b">
          <h3 className="text-lg font-semibold flex items-center gap-2">
            <Camera className="w-5 h-5" />
            Scan Barcode
          </h3>
          <button onClick={onClose} className="text-gray-500 hover:text-gray-700 transition-colors">
            <X className="w-6 h-6" />
          </button>
        </div>
        <div className="p-4">
          {error ? (
            <div className="bg-red-50 border border-red-200 rounded-lg p-6 text-center">
              <p className="text-red-600 text-sm mb-4">{error}</p>
              <button
                onClick={handleRetry}
                className="bg-red-600 text-white px-4 py-2 rounded-lg hover:bg-red-700 transition-colors"
              >
                Retry
              </button>
            </div>
          ) : (
            <div className="relative">
              <div id="reader" className="w-full"></div>
              
              <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
                <div className="relative">
                  <div className="w-64 h-64 border-4 border-green-500 rounded-lg opacity-60"></div>
                  <div className="absolute -top-1 -left-1 w-8 h-8 border-t-4 border-l-4 border-green-400"></div>
                  <div className="absolute -top-1 -right-1 w-8 h-8 border-t-4 border-r-4 border-green-400"></div>
                  <div className="absolute -bottom-1 -left-1 w-8 h-8 border-b-4 border-l-4 border-green-400"></div>
                  <div className="absolute -bottom-1 -right-1 w-8 h-8 border-b-4 border-r-4 border-green-400"></div>
                  <div className="absolute top-0 left-0 right-0 h-0.5 bg-green-400 animate-scan"></div>
                </div>
              </div>

              {scanSuccess && (
                <div className="absolute inset-0 flex items-center justify-center pointer-events-none bg-green-500 bg-opacity-20">
                  <div className="bg-white rounded-full p-4 shadow-lg animate-pulse">
                    <CheckCircle2 className="w-16 h-16 text-green-500" />
                  </div>
                </div>
              )}
            </div>
          )}
          
          <div className="mt-4 text-center">
            <p className="text-sm text-gray-600">{scanMessage}</p>
            <p className="text-xs text-gray-400 mt-1">
              Supports: EAN-13, EAN-8, UPC-A, UPC-E, CODE-128, CODE-39, QR Codes
            </p>
          </div>
        </div>
      </div>
    </div>
  );
};

export default BarcodeScanner;
