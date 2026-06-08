export type BarcodeFormat = 'CODE128' | 'CODE39' | 'EAN13' | 'EAN8' | 'UPC';

export interface BarcodeSettings {
  format: BarcodeFormat;
  width: number;
  height: number;
  fontSize: number;
  margin: number;
  displayValue: boolean;
}

export const generateUniqueBarcode = (existingBarcodes: string[]): string => {
  let barcode: string;
  let attempts = 0;
  const maxAttempts = 1000;

  do {
    // Generate a 12-digit random number
    barcode = Math.floor(Math.random() * 1000000000000).toString().padStart(12, '0');
    attempts++;
  } while (existingBarcodes.includes(barcode) && attempts < maxAttempts);

  if (attempts >= maxAttempts) {
    throw new Error('Failed to generate unique barcode after maximum attempts');
  }

  return barcode;
};

export const validateBarcode = (barcode: string, format: BarcodeFormat): boolean => {
  if (!barcode || barcode.trim() === '') return false;

  const cleanBarcode = barcode.replace(/[^0-9]/g, '');

  switch (format) {
    case 'CODE128':
      // CODE128 can handle alphanumeric, typically 1-48 characters
      return barcode.length >= 1 && barcode.length <= 48;
    case 'CODE39':
      // CODE39 supports uppercase letters, numbers, and some special characters
      return /^[A-Z0-9\-\.\ \$\/\+\%]+$/.test(barcode) && barcode.length >= 1;
    case 'EAN13':
      // EAN13 must be exactly 13 digits
      return cleanBarcode.length === 13 && /^\d+$/.test(cleanBarcode);
    case 'EAN8':
      // EAN8 must be exactly 8 digits
      return cleanBarcode.length === 8 && /^\d+$/.test(cleanBarcode);
    case 'UPC':
      // UPC must be exactly 12 digits
      return cleanBarcode.length === 12 && /^\d+$/.test(cleanBarcode);
    default:
      return false;
  }
};

export const calculateEAN13Checksum = (barcode: string): number => {
  const digits = barcode.split('').map(Number);
  let sum = 0;
  
  for (let i = 0; i < 12; i++) {
    sum += i % 2 === 0 ? digits[i] * 1 : digits[i] * 3;
  }
  
  const remainder = sum % 10;
  return remainder === 0 ? 0 : 10 - remainder;
};

export const generateEAN13 = (existingBarcodes: string[]): string => {
  let barcode: string;
  let attempts = 0;
  const maxAttempts = 1000;

  do {
    // Generate first 12 digits
    const first12 = Math.floor(Math.random() * 1000000000000).toString().padStart(12, '0');
    const checksum = calculateEAN13Checksum(first12);
    barcode = first12 + checksum.toString();
    attempts++;
  } while (existingBarcodes.includes(barcode) && attempts < maxAttempts);

  if (attempts >= maxAttempts) {
    throw new Error('Failed to generate unique EAN13 barcode after maximum attempts');
  }

  return barcode;
};

export const generateUPC = (existingBarcodes: string[]): string => {
  let barcode: string;
  let attempts = 0;
  const maxAttempts = 1000;

  do {
    // Generate 11 digits
    const first11 = Math.floor(Math.random() * 100000000000).toString().padStart(11, '0');
    const checksum = calculateEAN13Checksum(first11 + '0');
    barcode = first11 + checksum.toString();
    attempts++;
  } while (existingBarcodes.includes(barcode) && attempts < maxAttempts);

  if (attempts >= maxAttempts) {
    throw new Error('Failed to generate unique UPC barcode after maximum attempts');
  }

  return barcode;
};

export const generateBarcodeByFormat = (format: BarcodeFormat, existingBarcodes: string[]): string => {
  switch (format) {
    case 'CODE128':
      return generateUniqueBarcode(existingBarcodes);
    case 'CODE39':
      return generateUniqueBarcode(existingBarcodes);
    case 'EAN13':
      return generateEAN13(existingBarcodes);
    case 'EAN8':
      return generateUniqueBarcode(existingBarcodes).substring(0, 8);
    case 'UPC':
      return generateUPC(existingBarcodes);
    default:
      return generateUniqueBarcode(existingBarcodes);
  }
};

export const getDefaultBarcodeSettings = (): BarcodeSettings => ({
  format: 'CODE128',
  width: 2,
  height: 100,
  fontSize: 16,
  margin: 10,
  displayValue: true
});

export const getLabelSizes = () => [
  { value: 'small', label: 'Small (30x20mm)', width: 30, height: 20 },
  { value: 'medium', label: 'Medium (50x30mm)', width: 50, height: 30 },
  { value: 'large', label: 'Large (70x40mm)', width: 70, height: 40 },
  { value: 'thermal', label: 'Thermal (58mm)', width: 58, height: 40 }
];

export const getLabelQuantities = () => [
  { value: 1, label: '1 Label' },
  { value: 5, label: '5 Labels' },
  { value: 10, label: '10 Labels' },
  { value: 20, label: '20 Labels' },
  { value: 50, label: '50 Labels' },
  { value: 100, label: '100 Labels' }
];
