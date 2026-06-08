import { useRef, useState } from 'react';
import ReactBarcode from 'react-barcode';
import { Printer, Download, RefreshCw } from 'lucide-react';
import { jsPDF } from 'jspdf';
import toast from 'react-hot-toast';
import api from '../lib/api';
import { 
  generateBarcodeByFormat, 
  validateBarcode, 
  getLabelSizes,
  getLabelQuantities,
  BarcodeFormat
} from '../utils/barcodeGenerator';

interface BarcodeGeneratorProps {
  productName: string;
  barcode?: string;
  price?: number;
  onBarcodeGenerated?: (barcode: string) => void;
  existingBarcodes?: string[];
  showPrintButton?: boolean;
  showDownloadButton?: boolean;
  showGenerateButton?: boolean;
}

const BarcodeGenerator = ({
  productName,
  barcode: initialBarcode,
  price,
  onBarcodeGenerated,
  existingBarcodes = [],
  showPrintButton = true,
  showDownloadButton = true,
  showGenerateButton = true
}: BarcodeGeneratorProps) => {
  const [barcode, setBarcode] = useState(initialBarcode || '');
  const [format, setFormat] = useState<BarcodeFormat>('CODE128');
  const [labelSize, setLabelSize] = useState('medium');
  const [labelQuantity, setLabelQuantity] = useState(1);
  const [showPrice, setShowPrice] = useState(true);
  const barcodeRef = useRef<HTMLDivElement>(null);
  const [serverPreview, setServerPreview] = useState<string | null>(null);

  const handleGenerateBarcode = () => {
    try {
      const newBarcode = generateBarcodeByFormat(format, existingBarcodes);
      setBarcode(newBarcode);
      if (onBarcodeGenerated) {
        onBarcodeGenerated(newBarcode);
      }
      toast.success('Barcode generated successfully');
    } catch (error) {
      toast.error('Failed to generate barcode');
    }
  };

  const handleBarcodeChange = (value: string) => {
    if (validateBarcode(value, format)) {
      setBarcode(value);
      if (onBarcodeGenerated) {
        onBarcodeGenerated(value);
      }
    } else {
      toast.error('Invalid barcode format');
    }
  };

  const handlePrint = async () => {
    if (!barcode || !barcodeRef.current) {
      toast.error('No barcode to print');
      return;
    }

    try {
      const labelSizes = getLabelSizes();
      const selectedSize = labelSizes.find(s => s.value === labelSize) || labelSizes[1];
      
      const printWindow = window.open('', '_blank');
      if (!printWindow) {
        toast.error('Failed to open print window. Please allow popups.');
        return;
      }

      const labelsHTML = Array.from({ length: labelQuantity }, () => `
        <div style="
          width: ${selectedSize.width}mm;
          height: ${selectedSize.height}mm;
          border: 1px solid #000;
          padding: 5mm;
          display: flex;
          flex-direction: column;
          align-items: center;
          justify-content: center;
          page-break-after: always;
          font-family: Arial, sans-serif;
        ">
          <div style="font-size: 10px; font-weight: bold; text-align: center; margin-bottom: 5px;">
            ${productName}
          </div>
          ${showPrice && price ? `
            <div style="font-size: 12px; font-weight: bold; color: #000; margin-bottom: 5px;">
              ₹${price.toFixed(2)}
            </div>
          ` : ''}
          <svg id="barcode-${barcode}" style="width: 100%; max-height: 40%;"></svg>
          <div style="font-size: 10px; margin-top: 5px;">
            ${barcode}
          </div>
        </div>
      `).join('');

      printWindow.document.write(`
        <!DOCTYPE html>
        <html>
        <head>
          <title>Barcode Labels</title>
          <script src="https://cdn.jsdelivr.net/npm/jsbarcode@3.11.5/dist/JsBarcode.all.min.js"></script>
          <style>
            @page {
              size: auto;
              margin: 0;
            }
            body {
              margin: 0;
              padding: 10mm;
            }
            @media print {
              body {
                margin: 0;
              }
            }
          </style>
        </head>
        <body>
          ${labelsHTML}
          <script>
            document.querySelectorAll('[id^="barcode-"]').forEach(svg => {
              const barcodeValue = svg.id.replace('barcode-', '');
              JsBarcode(svg, barcodeValue, {
                format: '${format}',
                width: 1.5,
                height: 40,
                displayValue: false,
                margin: 2
              });
            });
            window.onload = () => {
              window.print();
              window.close();
            };
          </script>
        </body>
        </html>
      `);
      printWindow.document.close();

      toast.success(`Printing ${labelQuantity} label(s)...`);
    } catch (error) {
      console.error('Print error:', error);
      toast.error('Failed to print barcode');
    }
  };

  const handleDownloadPDF = async () => {
    if (!barcode) {
      toast.error('No barcode to download');
      return;
    }

    try {
      const labelSizes = getLabelSizes();
      const selectedSize = labelSizes.find(s => s.value === labelSize) || labelSizes[1];
      
      const doc = new jsPDF({
        orientation: 'portrait',
        unit: 'mm',
        format: [selectedSize.width, selectedSize.height]
      });

      const labelsPerPage = Math.floor(297 / selectedSize.height);
      const totalPages = Math.ceil(labelQuantity / labelsPerPage);

      for (let page = 0; page < totalPages; page++) {
        if (page > 0) {
          doc.addPage([selectedSize.width, selectedSize.height], selectedSize.width > selectedSize.height ? 'l' : 'p');
        }

        const startIdx = page * labelsPerPage;
        const endIdx = Math.min(startIdx + labelsPerPage, labelQuantity);
        const labelsOnPage = endIdx - startIdx;

        for (let i = 0; i < labelsOnPage; i++) {
          const yOffset = i * selectedSize.height;
          
          doc.setFontSize(8);
          doc.setFont('helvetica', 'bold');
          doc.text(productName, selectedSize.width / 2, yOffset + 5, { align: 'center' });

          if (showPrice && price) {
            doc.setFontSize(10);
            doc.text(`₹${price.toFixed(2)}`, selectedSize.width / 2, yOffset + 12, { align: 'center' });
          }

          // Add barcode placeholder (actual barcode would need canvas rendering)
          doc.setFontSize(6);
          doc.text(barcode, selectedSize.width / 2, yOffset + selectedSize.height - 5, { align: 'center' });
        }
      }

      doc.save(`barcode_${barcode}.pdf`);
      toast.success('PDF downloaded successfully');
    } catch (error) {
      console.error('PDF download error:', error);
      toast.error('Failed to download PDF');
    }
  };

  const handleDownloadPNG = async () => {
    if (!barcode || !barcodeRef.current) {
      toast.error('No barcode to download');
      return;
    }

    try {
      const svgElement = barcodeRef.current.querySelector('svg');
      if (!svgElement) {
        toast.error('Barcode not found');
        return;
      }

      const svgData = new XMLSerializer().serializeToString(svgElement);
      const canvas = document.createElement('canvas');
      const ctx = canvas.getContext('2d');
      
      const img = new Image();
      const svgBlob = new Blob([svgData], { type: 'image/svg+xml;charset=utf-8' });
      const url = URL.createObjectURL(svgBlob);

      img.onload = () => {
        canvas.width = img.width * 2;
        canvas.height = img.height * 2;
        
        if (ctx) {
          ctx.fillStyle = 'white';
          ctx.fillRect(0, 0, canvas.width, canvas.height);
          ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
          
          const pngUrl = canvas.toDataURL('image/png');
          const link = document.createElement('a');
          link.href = pngUrl;
          link.download = `barcode_${barcode}.png`;
          link.click();
          
          URL.revokeObjectURL(url);
          toast.success('PNG downloaded successfully');
        }
      };

      img.src = url;
    } catch (error) {
      console.error('PNG download error:', error);
      toast.error('Failed to download PNG');
    }
  };

  return (
    <div className="space-y-4">
      <div className="card">
        <div className="flex justify-between items-center mb-4">
          <h3 className="text-lg font-semibold">Barcode Generator</h3>
          {showGenerateButton && (
            <button
              onClick={handleGenerateBarcode}
              className="btn btn-primary flex items-center gap-2"
            >
              <RefreshCw className="w-4 h-4" />
              Generate Barcode
            </button>
          )}
        </div>

        <div className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Barcode Format</label>
            <select
              value={format}
              onChange={(e) => setFormat(e.target.value as BarcodeFormat)}
              className="input"
            >
              <option value="CODE128">CODE128 (Preferred)</option>
              <option value="CODE39">CODE39</option>
              <option value="EAN13">EAN-13</option>
              <option value="EAN8">EAN-8</option>
              <option value="UPC">UPC-A</option>
            </select>
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Barcode Number</label>
            <input
              type="text"
              value={barcode}
              onChange={(e) => handleBarcodeChange(e.target.value)}
              placeholder="Enter or generate barcode"
              className="input"
            />
          </div>

          <div ref={barcodeRef} className="flex justify-center bg-white p-4 rounded-lg border">
            {barcode ? (
              <ReactBarcode
                value={barcode}
                format={format}
                width={2}
                height={100}
                fontSize={16}
                margin={10}
                displayValue={true}
              />
            ) : (
              <div className="text-gray-400 text-center py-8">
                <p>No barcode generated yet</p>
                <p className="text-sm">Click "Generate Barcode" to create one</p>
              </div>
            )}
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Label Size</label>
              <select
                value={labelSize}
                onChange={(e) => setLabelSize(e.target.value)}
                className="input"
              >
                {getLabelSizes().map(size => (
                  <option key={size.value} value={size.value}>{size.label}</option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Quantity</label>
              <select
                value={labelQuantity}
                onChange={(e) => setLabelQuantity(Number(e.target.value))}
                className="input"
              >
                {getLabelQuantities().map(qty => (
                  <option key={qty.value} value={qty.value}>{qty.label}</option>
                ))}
              </select>
            </div>
          </div>

          <div className="flex items-center">
            <input
              type="checkbox"
              id="showPrice"
              checked={showPrice}
              onChange={(e) => setShowPrice(e.target.checked)}
              className="w-4 h-4 mr-2"
            />
            <label htmlFor="showPrice" className="text-sm text-gray-700">Show Price on Label</label>
          </div>

          <div className="flex gap-2">
            {showPrintButton && (
              <button
                onClick={handlePrint}
                disabled={!barcode}
                className="flex-1 btn btn-primary flex items-center justify-center gap-2 disabled:opacity-50"
              >
                <Printer className="w-4 h-4" />
                Print Labels
              </button>
            )}
            <button
              onClick={async () => {
                if (!barcode) {
                  toast.error('No barcode to preview');
                  return;
                }
                try {
                  const res = await api.post('/products/barcode', { type: format.toLowerCase(), value: barcode });
                  setServerPreview(res.data.barcodeDataUrl || null);
                } catch (err) {
                  console.error('Server barcode preview failed', err);
                  toast.error('Failed to generate server preview');
                }
              }}
              disabled={!barcode}
              className="btn btn-secondary"
            >
              Server Preview
            </button>
            {showDownloadButton && (
              <>
                <button
                  onClick={handleDownloadPDF}
                  disabled={!barcode}
                  className="flex-1 btn btn-secondary flex items-center justify-center gap-2 disabled:opacity-50"
                >
                  <Download className="w-4 h-4" />
                  PDF
                </button>
                <button
                  onClick={handleDownloadPNG}
                  disabled={!barcode}
                  className="flex-1 btn btn-secondary flex items-center justify-center gap-2 disabled:opacity-50"
                >
                  <Download className="w-4 h-4" />
                  PNG
                </button>
              </>
            )}
          </div>
          {serverPreview && (
            <div className="mt-4 flex justify-center">
              <img src={serverPreview} alt="Server barcode preview" className="max-w-full" />
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default BarcodeGenerator;
