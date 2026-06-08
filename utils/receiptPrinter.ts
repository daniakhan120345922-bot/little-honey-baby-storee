import { formatCurrency } from '../lib/currency';

interface ReceiptData {
  saleNumber: string;
  date: string;
  customer: string;
  items: any[];
  subtotal: number;
  discountTotal: number;
  tax: number;
  total: number;
  paymentMethod: string;
  cashier: string;
}

interface PrintSettings {
  printerName?: string;
  autoPrint: boolean;
  autoOpenDrawer?: boolean;
  receiptWidth: '58mm' | '80mm' | 'a4';
  receiptHeader?: string;
  receiptFooter?: string;
  showLogo: boolean;
  showCustomerDetails: boolean;
  showTax: boolean;
  storePhone: string;
  storeName: string;
}

declare global {
  interface Window {
    qz?: any;
  }
}

export const generateReceiptHTML = (receipt: ReceiptData, settings: PrintSettings): string => {
  const {
    receiptWidth,
    showLogo,
    showCustomerDetails,
    showTax,
    storePhone,
    storeName,
    receiptHeader,
    receiptFooter
  } = settings;

  const headerText = receiptHeader || storeName;
  const footerText = receiptFooter || 'Thank you for shopping!';
  const isThermal = receiptWidth === '58mm' || receiptWidth === '80mm';
  const width = receiptWidth === '58mm' ? '58mm' : receiptWidth === '80mm' ? '80mm' : '210mm';

  const itemsHTML = receipt.items.map(item => `
    <div class="receipt-item">
      <span class="item-name">${item.productName}</span>
      <span class="item-qty">${item.quantity} x ${formatCurrency(item.unitPrice)}</span>
      <span class="item-total">${formatCurrency(item.totalPrice)}</span>
    </div>
  `).join('');

  const customerDetailsHTML = showCustomerDetails ? `
    <div class="receipt-row">
      <span>Customer:</span>
      <span>${receipt.customer}</span>
    </div>
  ` : '';

  const taxHTML = showTax ? `
    <div class="receipt-row">
      <span>Tax (10%):</span>
      <span>${formatCurrency(receipt.tax)}</span>
    </div>
  ` : '';

  return `
    <!DOCTYPE html>
    <html>
    <head>
      <meta charset="utf-8">
      <title>Receipt - ${receipt.saleNumber}</title>
      <style>
        * {
          margin: 0;
          padding: 0;
          box-sizing: border-box;
        }
        body {
          font-family: 'Courier New', monospace;
          font-size: ${isThermal ? '12px' : '14px'};
          width: ${width};
          margin: 0 auto;
          padding: 10px;
          background: white;
        }
        .receipt-header {
          text-align: center;
          margin-bottom: 15px;
          border-bottom: 1px dashed #000;
          padding-bottom: 10px;
        }
        .receipt-header h1 {
          font-size: ${isThermal ? '16px' : '20px'};
          margin-bottom: 5px;
        }
        .receipt-header p {
          font-size: ${isThermal ? '10px' : '12px'};
          margin-bottom: 3px;
        }
        .receipt-info {
          margin-bottom: 15px;
        }
        .receipt-row {
          display: flex;
          justify-content: space-between;
          margin-bottom: 5px;
        }
        .receipt-row span:first-child {
          font-weight: bold;
        }
        .receipt-items {
          margin-bottom: 15px;
          border-bottom: 1px dashed #000;
          padding-bottom: 10px;
        }
        .receipt-items h3 {
          font-size: ${isThermal ? '12px' : '14px'};
          margin-bottom: 10px;
          text-decoration: underline;
        }
        .receipt-item {
          display: flex;
          justify-content: space-between;
          margin-bottom: 8px;
          flex-wrap: wrap;
        }
        .item-name {
          flex: 1;
          min-width: ${isThermal ? '100px' : '150px'};
        }
        .item-qty {
          margin-right: 10px;
        }
        .item-total {
          font-weight: bold;
        }
        .receipt-summary {
          margin-bottom: 15px;
        }
        .receipt-summary .receipt-row {
          font-size: ${isThermal ? '12px' : '14px'};
        }
        .receipt-total {
          font-size: ${isThermal ? '14px' : '18px'};
          font-weight: bold;
          border-top: 1px solid #000;
          padding-top: 5px;
          margin-top: 10px;
        }
        .receipt-footer {
          text-align: center;
          margin-top: 20px;
          border-top: 1px dashed #000;
          padding-top: 10px;
        }
        .receipt-footer p {
          margin-bottom: 5px;
        }
        @media print {
          body {
            margin: 0;
            padding: 5px;
          }
          @page {
            margin: 0;
            size: ${width} auto;
          }
        }
      </style>
    </head>
    <body>
      <div class="receipt-header">
        ${showLogo ? `<h1>${headerText}</h1>` : `<h1>${headerText}</h1>`}
        <p>Phone: ${storePhone}</p>
        <p>================================</p>
      </div>
      
      <div class="receipt-info">
        <div class="receipt-row">
          <span>Invoice:</span>
          <span>${receipt.saleNumber}</span>
        </div>
        <div class="receipt-row">
          <span>Date:</span>
          <span>${new Date(receipt.date).toLocaleString()}</span>
        </div>
        ${customerDetailsHTML}
        <div class="receipt-row">
          <span>Cashier:</span>
          <span>${receipt.cashier}</span>
        </div>
      </div>
      
      <div class="receipt-items">
        <h3>Items Purchased</h3>
        ${itemsHTML}
      </div>
      
      <div class="receipt-summary">
        <p>================================</p>
        <div class="receipt-row">
          <span>Subtotal:</span>
          <span>${formatCurrency(receipt.subtotal)}</span>
        </div>
        <div class="receipt-row">
          <span>Discount:</span>
          <span>-${formatCurrency(receipt.discountTotal)}</span>
        </div>
        ${taxHTML}
        <div class="receipt-total receipt-row">
          <span>Grand Total:</span>
          <span>${formatCurrency(receipt.total)}</span>
        </div>
        <div class="receipt-row">
          <span>Payment:</span>
          <span>${receipt.paymentMethod}</span>
        </div>
      </div>
      
      <div class="receipt-footer">
        <p>================================</p>
        <p>${footerText}</p>
        <p>${headerText}</p>
        <p>================================</p>
      </div>
    </body>
    </html>
  `;
};

const hasQZTray = () => typeof window !== 'undefined' && !!window.qz;

const connectQZTray = async () => {
  if (typeof window === 'undefined' || !window.qz) {
    throw new Error('QZ Tray is not installed or accessible');
  }

  const qz = window.qz;
  qz.api.setPromiseType('promise');
  qz.security.setCertificatePromise(() => Promise.resolve('')); // required for QZ 2.x
  qz.security.setSignaturePromise(() => Promise.resolve(''));

  if (!qz.websocket || !qz.websocket.isActive()) {
    await qz.websocket.connect();
  }

  return qz;
};

const qzPrintHtml = async (printerName: string, html: string) => {
  const qz = await connectQZTray();
  const printer = printerName ? await qz.printers.find(printerName) : await qz.printers.find();
  if (!printer) {
    throw new Error(`Printer not found: ${printerName}`);
  }
  await qz.print(printer, [{ type: 'raw', format: 'html', data: html }]);
  return qz;
};

const qzOpenCashDrawer = async (printerName: string) => {
  const qz = await connectQZTray();
  const printer = printerName ? await qz.printers.find(printerName) : await qz.printers.find();
  if (!printer) {
    throw new Error(`Printer not found: ${printerName}`);
  }
  const drawerCommand = '1B700019FA';
  await qz.print(printer, [{ type: 'raw', format: 'hex', data: drawerCommand }]);
};

const openBrowserPrintWindow = async (html: string) => {
  const printWindow = window.open('', '_blank');
  if (!printWindow) {
    throw new Error('Failed to open print window. Please allow popups.');
  }
  printWindow.document.write(html);
  printWindow.document.close();
  printWindow.onload = () => {
    printWindow.focus();
    printWindow.print();
  };
};

export const printReceipt = async (receipt: ReceiptData, settings: PrintSettings): Promise<boolean> => {
  const receiptHTML = generateReceiptHTML(receipt, settings);

  if (settings.printerName && hasQZTray()) {
    try {
      await qzPrintHtml(settings.printerName, receiptHTML);
      if (settings.autoOpenDrawer) {
        await qzOpenCashDrawer(settings.printerName);
      }
      return true;
    } catch (qzError) {
      console.warn('QZ Tray print failed, falling back to browser print.', qzError);
    }
  }

  await openBrowserPrintWindow(receiptHTML);
  return false;
};

export const downloadReceiptPDF = async (receipt: ReceiptData, settings: PrintSettings): Promise<void> => {
  try {
    const { jsPDF } = await import('jspdf');
    const doc = new jsPDF();
    
    const isThermal = settings.receiptWidth === '58mm' || settings.receiptWidth === '80mm';
    const pageWidth = isThermal ? (settings.receiptWidth === '58mm' ? 58 : 80) : 210;
    
    // Convert mm to points (1mm = 2.835 points)
    const pageWidthPoints = pageWidth * 2.835;
    
    // Store header
    doc.setFontSize(isThermal ? 14 : 20);
    doc.text(settings.storeName, pageWidthPoints / 2, 20, { align: 'center' });
    doc.setFontSize(isThermal ? 8 : 10);
    doc.text(`Phone: ${settings.storePhone}`, pageWidthPoints / 2, 28, { align: 'center' });
    doc.text('---------------------------', pageWidthPoints / 2, 35, { align: 'center' });
    
    // Invoice info
    doc.setFontSize(isThermal ? 10 : 12);
    doc.text(`Invoice: ${receipt.saleNumber}`, 10, 45);
    doc.setFontSize(isThermal ? 8 : 10);
    doc.text(`Date: ${new Date(receipt.date).toLocaleString()}`, 10, 52);
    if (settings.showCustomerDetails) {
      doc.text(`Customer: ${receipt.customer}`, 10, 59);
    }
    doc.text(`Cashier: ${receipt.cashier}`, 10, settings.showCustomerDetails ? 66 : 59);
    
    // Items
    doc.setFontSize(isThermal ? 8 : 10);
    doc.text('Items Purchased:', 10, settings.showCustomerDetails ? 76 : 69);
    let y = settings.showCustomerDetails ? 83 : 76;
    
    receipt.items.forEach((item: any) => {
      doc.text(`${item.productName}`, 10, y);
      doc.text(`Qty: ${item.quantity} x ${formatCurrency(item.unitPrice)}`, 10, y + 6);
      doc.text(`Total: ${formatCurrency(item.totalPrice)}`, pageWidthPoints - 10, y + 6, { align: 'right' });
      y += isThermal ? 12 : 14;
    });
    
    // Summary
    y += 5;
    doc.text('---------------------------', pageWidthPoints / 2, y, { align: 'center' });
    y += 10;
    doc.text(`Subtotal: ${formatCurrency(receipt.subtotal)}`, 10, y);
    doc.text(`Discount: -${formatCurrency(receipt.discountTotal)}`, 10, y + 8);
    if (settings.showTax) {
      doc.text(`Tax (10%): ${formatCurrency(receipt.tax)}`, 10, y + 16);
      y += 8;
    }
    doc.setFontSize(isThermal ? 12 : 14);
    doc.setFont('helvetica', 'bold');
    doc.text(`Grand Total: ${formatCurrency(receipt.total)}`, 10, y + 26);
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(isThermal ? 8 : 10);
    doc.text(`Payment Method: ${receipt.paymentMethod}`, 10, y + 36);
    
    // Footer
    doc.text('---------------------------', pageWidthPoints / 2, y + 46, { align: 'center' });
    doc.text('Thank You For Shopping', pageWidthPoints / 2, y + 54, { align: 'center' });
    doc.text(settings.storeName, pageWidthPoints / 2, y + 62, { align: 'center' });
    doc.text('---------------------------', pageWidthPoints / 2, y + 70, { align: 'center' });
    
    // Download PDF
    doc.save(`receipt_${receipt.saleNumber}.pdf`);
  } catch (error) {
    console.error('PDF download error:', error);
    throw error;
  }
};
