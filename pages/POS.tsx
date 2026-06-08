import { useState, useEffect, useRef } from 'react';
import { Search, Plus, Minus, Trash2, CreditCard, DollarSign, Smartphone, Printer, Pause, Camera, X } from 'lucide-react';
import api from '../lib/api';
import toast from 'react-hot-toast';
import BarcodeScanner from '../components/BarcodeScanner';
import { printReceipt, downloadReceiptPDF } from '../utils/receiptPrinter';
import { sendEvent, subscribe } from '../lib/broadcast';
import { useSettings } from '../store/settingsContext';
import { formatCurrency } from '../lib/currency';

interface CartItem {
  productId: string;
  productName: string;
  barcode: string;
  quantity: number;
  unitPrice: number;
  discount: number;
  totalPrice: number;
}

interface Product {
  id: string;
  product_name: string;
  barcode: string;
  sku?: string;
  product_code?: string;
  selling_price: number;
  stock_quantity: number;
}

const POS = () => {
  const [cart, setCart] = useState<CartItem[]>([]);
  const [products, setProducts] = useState<Product[]>([]);
  const [searchTerm, setSearchTerm] = useState('');
  const [barcodeInput, setBarcodeInput] = useState('');
  const [paymentMethod, setPaymentMethod] = useState<'cash' | 'card' | 'mobile_wallet'>('cash');
  const [showScanner, setShowScanner] = useState(false);
  const [loading, setLoading] = useState(false);
  const [customerId, setCustomerId] = useState<string | null>(null);
  const [showReceiptModal, setShowReceiptModal] = useState(false);
  const [receiptData, setReceiptData] = useState<any>(null);
  const [highlightedProductId, setHighlightedProductId] = useState<string | null>(null);
  const highlightTimerRef = useRef<number | null>(null);

  const defaultPrintSettings = {
    printerName: '',
    autoPrint: true,
    autoOpenDrawer: false,
    receiptWidth: '80mm' as '58mm' | '80mm' | 'a4',
    receiptHeader: 'Little Honey Baby Store',
    receiptFooter: 'Thank you for shopping!',
    showLogo: true,
    showCustomerDetails: true,
    showTax: true,
    storePhone: '9876543210',
    storeName: 'Little Honey Baby Store'
  };

  const [printSettings, setPrintSettings] = useState(defaultPrintSettings);

  const normalizeSettings = (settings: Record<string, any>) => ({
    printerName: settings.printer_name ?? settings.printerName ?? '',
    autoPrint: settings.auto_print === true || settings.auto_print === 'true' || settings.autoPrint === true,
    autoOpenDrawer: settings.auto_open_drawer === true || settings.auto_open_drawer === 'true' || settings.autoOpenDrawer === true,
    receiptWidth: (settings.receipt_width || settings.receiptWidth || '80mm') as '58mm' | '80mm' | 'a4',
    receiptHeader: settings.receipt_header ?? settings.receiptHeader ?? 'Little Honey Baby Store',
    receiptFooter: settings.receipt_footer ?? settings.receiptFooter ?? 'Thank you for shopping!',
    showLogo: settings.show_logo === true || settings.show_logo === 'true' || settings.showLogo === true,
    showCustomerDetails: settings.show_customer_details === true || settings.show_customer_details === 'true' || settings.showCustomerDetails === true,
    showTax: settings.show_tax === true || settings.show_tax === 'true' || settings.showTax === true,
    storePhone: settings.store_phone ?? settings.storePhone ?? '9876543210',
    storeName: settings.store_name ?? settings.storeName ?? 'Little Honey Baby Store'
  });

  const ctx = useSettings();

  useEffect(() => {
    const currentSettings = ctx.settings;
    if (currentSettings) {
      setPrintSettings(prev => ({ ...prev, ...normalizeSettings(currentSettings) }));
    }
  }, [ctx.settings]);

  const playSuccessTone = () => {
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
      console.warn('Audio unavailable for success tone', err);
    }
  };

  const findProductByBarcode = async (barcode: string) => {
    const trimmed = barcode.trim();
    if (!trimmed) return null;

    const localProduct = products.find(p =>
      p.barcode === trimmed ||
      p.sku === trimmed ||
      p.product_code === trimmed
    );
    if (localProduct) return localProduct;

    try {
      const response = await api.get(`/products/barcode/${encodeURIComponent(trimmed)}`);
      return response.data;
    } catch (error: any) {
      if (error?.response?.status === 404) {
        return null;
      }

      try {
        const searchResponse = await api.get(`/products?search=${encodeURIComponent(trimmed)}`);
        const fallbackProduct = searchResponse.data.find((p: Product) =>
          p.barcode === trimmed ||
          p.sku === trimmed ||
          p.product_code === trimmed
        );
        return fallbackProduct || null;
      } catch (searchError) {
        console.error('Barcode lookup failed:', searchError);
        return null;
      }
    }
  };

  useEffect(() => {
    fetchProducts();
    const unsub = subscribe((event) => {
      if (!event || !event.type) return;
      if (event.type === 'product:created' || event.type === 'product:updated' || event.type === 'product:deleted') {
        fetchProducts();
      }
      if (event.type === 'sale:created') {
        // Could refresh recent sales or dashboard if needed
      }
      if (event.type === 'settings:updated' && event.payload) {
        const payloadSettings = event.payload;
        setPrintSettings(prev => ({ ...prev, ...normalizeSettings(payloadSettings) }));
      }
    });

    return () => unsub();
  }, []);

  const fetchProducts = async () => {
    try {
      const response = await api.get('/products');
      setProducts(response.data);
    } catch (error) {
      console.error('Failed to fetch products:', error);
      // Fallback to mock data
      setProducts([
        { id: '1', product_name: 'Baby Diapers Premium', barcode: '8901234567890', selling_price: 550.00, stock_quantity: 150 },
        { id: '2', product_name: 'Baby Formula Stage 1', barcode: '8901234567891', selling_price: 950.00, stock_quantity: 80 },
        { id: '3', product_name: 'Baby Wipes 80pcs', barcode: '8901234567892', selling_price: 180.00, stock_quantity: 200 },
        { id: '4', product_name: 'Baby Lotion 200ml', barcode: '8901234567893', selling_price: 250.00, stock_quantity: 10 },
        { id: '5', product_name: 'Baby Shampoo 200ml', barcode: '8901234567894', selling_price: 220.00, stock_quantity: 45 },
        { id: '6', product_name: 'Baby Oil 200ml', barcode: '8901234567895', selling_price: 180.00, stock_quantity: 60 },
        { id: '7', product_name: 'Baby Powder 200g', barcode: '8901234567896', selling_price: 150.00, stock_quantity: 75 },
        { id: '8', product_name: 'Baby Cream 100g', barcode: '8901234567897', selling_price: 280.00, stock_quantity: 40 },
        { id: '9', product_name: 'Baby Soap 100g', barcode: '8901234567898', selling_price: 120.00, stock_quantity: 90 },
        { id: '10', product_name: 'Baby Toothpaste 50g', barcode: '8901234567899', selling_price: 95.00, stock_quantity: 55 },
        { id: '11', product_name: 'Baby Brush', barcode: '8901234567900', selling_price: 85.00, stock_quantity: 30 },
        { id: '12', product_name: 'Baby Comb', barcode: '8901234567901', selling_price: 75.00, stock_quantity: 25 }
      ]);
    }
  };

  const addToCart = (product: any) => {
    if (!product) return false;
    if (product.stock_quantity !== undefined && product.stock_quantity <= 0) {
      toast.error('Out of Stock');
      return false;
    }

    setCart(prev => {
      const existingItem = prev.find(item => item.productId === product.id);
      if (existingItem) {
        return prev.map(item =>
          item.productId === product.id
            ? {
                ...item,
                quantity: item.quantity + 1,
                totalPrice: (item.quantity + 1) * item.unitPrice * (1 - item.discount / 100)
              }
            : item
        );
      }

      return [
        ...prev,
        {
          productId: product.id,
          productName: product.product_name,
          barcode: product.barcode,
          quantity: 1,
          unitPrice: product.selling_price,
          discount: 0,
          totalPrice: product.selling_price
        }
      ];
    });

    setHighlightedProductId(product.id);
    if (highlightTimerRef.current) {
      window.clearTimeout(highlightTimerRef.current);
    }
    highlightTimerRef.current = window.setTimeout(() => {
      setHighlightedProductId(null);
    }, 1200);

    return true;
  };

  const updateQuantity = (productId: string, delta: number) => {
    setCart(cart.map(item => {
      if (item.productId === productId) {
        const newQuantity = Math.max(1, item.quantity + delta);
        return { ...item, quantity: newQuantity, totalPrice: newQuantity * item.unitPrice * (1 - item.discount / 100) };
      }
      return item;
    }));
  };

  const updateDiscount = (productId: string, discount: number) => {
    setCart(cart.map(item => {
      if (item.productId === productId) {
        return { ...item, discount, totalPrice: item.quantity * item.unitPrice * (1 - discount / 100) };
      }
      return item;
    }));
  };

  const removeFromCart = (productId: string) => {
    setCart(cart.filter(item => item.productId !== productId));
  };

  const handleBarcodeSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const barcode = barcodeInput.trim();
    if (!barcode) return;

    const product = await findProductByBarcode(barcode);
    if (product) {
      addToCart(product);
      setBarcodeInput('');
      playSuccessTone();
      toast.success('Product Added');
    } else {
      toast.error('Product Not Found');
    }
  };

  const handleScan = async (barcode: string) => {
    const product = await findProductByBarcode(barcode);
    if (!product) {
      toast.error('Product Not Found');
      return;
    }

    const added = addToCart(product);
    if (added) {
      playSuccessTone();
      toast.success('Product Added Successfully');
    }
  };

  const handleCompleteSale = async () => {
    if (cart.length === 0) {
      toast.error('Cart is empty');
      return;
    }

    setLoading(true);
    try {
      const items = cart.map(item => ({
        productId: item.productId,
        quantity: item.quantity,
        unitPrice: item.unitPrice
      }));

      const response = await api.post('/sales', {
        customerId,
        items,
        paymentMethod,
        discountAmount: cart.reduce((sum, item) => sum + (item.quantity * item.unitPrice * item.discount / 100), 0)
      });

      const subtotal = cart.reduce((sum, item) => sum + (item.quantity * item.unitPrice), 0);
      const discountTotal = cart.reduce((sum, item) => sum + (item.quantity * item.unitPrice * item.discount / 100), 0);
      const tax = (subtotal - discountTotal) * 0.1;
      const total = subtotal - discountTotal + tax;

      const receipt = {
        saleNumber: response.data.sale_number || `SALE-${Date.now()}`,
        date: new Date().toISOString(),
        customer: customerId ? 'Customer' : 'Walk-in Customer',
        items: cart,
        subtotal,
        discountTotal,
        tax,
        total,
        paymentMethod,
        cashier: 'Admin'
      };

      setReceiptData(receipt);
      setCart([]);
      setCustomerId(null);

      try {
        const soldItems = response.data.items || [];
        if (soldItems.length > 0) {
          setProducts(prev => prev.map(p => {
            const matching = soldItems.find((si: any) => si.product_id === p.id || si.productId === p.id || si.product_id === String(p.id));
            if (matching) {
              const qty = matching.quantity || matching.qty || matching.qty_sold || 0;
              return { ...p, stock_quantity: Math.max(0, (p.stock_quantity || 0) - qty) };
            }
            return p;
          }));
        }
      } catch (err) {
        console.error('Failed to update local product stock after sale:', err);
      }

      try {
        sendEvent({ type: 'sale:created', payload: response.data });
      } catch (err) {
        console.error('Broadcast sale event failed', err);
      }

      const shouldAutoPrint = printSettings.autoPrint;
      if (shouldAutoPrint) {
        try {
          await printReceipt(receipt, printSettings);
          toast.success('Sale completed and receipt printed successfully');
        } catch (printError) {
          console.error('Print error:', printError);
          toast.error('Sale completed but printing failed. Install QZ Tray for fully automatic printing.');
        }
      } else {
        toast.success('Sale completed successfully');
      }
    } catch (error: any) {
      toast.error(error.response?.data?.message || 'Failed to complete sale');
    } finally {
      setLoading(false);
    }
  };

  const handleHoldSale = async () => {
    if (cart.length === 0) {
      toast.error('Cart is empty');
      return;
    }

    setLoading(true);
    try {
      const items = cart.map(item => ({
        productId: item.productId,
        quantity: item.quantity,
        unitPrice: item.unitPrice
      }));

      await api.post('/sales/hold', {
        customerId,
        items,
        notes: 'Held sale'
      });

      toast.success('Sale held successfully');
      setCart([]);
      setCustomerId(null);
    } catch (error: any) {
      toast.error(error.response?.data?.message || 'Failed to hold sale');
    } finally {
      setLoading(false);
    }
  };

  const handlePrintReceipt = async (receipt?: any) => {
    const receiptToPrint = receipt || receiptData;
    if (!receiptToPrint || receiptToPrint.items.length === 0) {
      toast.error('No receipt data available');
      return;
    }

    try {
      await printReceipt(receiptToPrint, printSettings);
      toast.success('Receipt printed successfully');
    } catch (error) {
      console.error('Print error:', error);
      toast.error('Failed to print receipt. Please check printer settings.');
    }
  };

  const handleDownloadReceipt = async (receipt?: any) => {
    const receiptToPrint = receipt || receiptData;
    if (!receiptToPrint || receiptToPrint.items.length === 0) {
      toast.error('No receipt data available');
      return;
    }

    try {
      await downloadReceiptPDF(receiptToPrint, printSettings);
      toast.success('Receipt downloaded successfully');
    } catch (error) {
      console.error('Download error:', error);
      toast.error('Failed to download receipt');
    }
  };

  const subtotal = cart.reduce((sum, item) => sum + (item.quantity * item.unitPrice), 0);
  const discountTotal = cart.reduce((sum, item) => sum + (item.quantity * item.unitPrice * item.discount / 100), 0);
  const tax = (subtotal - discountTotal) * 0.1;
  const total = subtotal - discountTotal + tax;

  return (
    <div className="bg-gray-50 min-h-screen p-6">
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Left Side - Product Selection */}
        <div className="lg:col-span-5 space-y-4">
          {/* Search and Barcode */}
          <div className="bg-white rounded-xl shadow-md p-4 space-y-3">
            <div className="relative">
              <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 w-5 h-5" />
              <input
                type="text"
                placeholder="Search products..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="w-full pl-10 pr-4 py-3 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
            </div>
            <div className="flex gap-2">
              <form onSubmit={handleBarcodeSubmit} className="relative flex-1">
                <input
                  type="text"
                  placeholder="Scan barcode or enter manually..."
                  value={barcodeInput}
                  onChange={(e) => setBarcodeInput(e.target.value)}
                  className="w-full pl-4 pr-4 py-3 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                />
              </form>
              <button
                onClick={() => setShowScanner(true)}
                className="p-3 bg-blue-500 text-white rounded-lg hover:bg-blue-600 transition-colors"
                title="Open Barcode Scanner"
              >
                <Camera className="w-5 h-5" />
              </button>
            </div>
          </div>

          {/* Product Grid */}
          <div className="bg-white rounded-xl shadow-md p-4">
            <h3 className="text-lg font-bold text-gray-900 mb-4">Products</h3>
            <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-3 gap-3 max-h-[calc(100vh-400px)] overflow-y-auto">
              {products
                .filter((p: Product) => p.product_name.toLowerCase().includes(searchTerm.toLowerCase()))
                .map((product: Product) => (
                <div
                  key={product.id}
                  className="bg-gradient-to-br from-blue-50 to-white rounded-lg p-3 cursor-pointer hover:shadow-lg hover:scale-105 transition-all border border-blue-100"
                  onClick={() => addToCart(product)}
                >
                  <div className="aspect-square bg-gradient-to-br from-blue-100 to-blue-50 rounded-lg mb-2 flex items-center justify-center">
                    <span className="text-blue-400 text-xs font-medium">IMG</span>
                  </div>
                  <h4 className="font-medium text-xs text-gray-900 truncate">{product.product_name}</h4>
                  <p className="text-blue-600 font-bold text-sm mt-1">{formatCurrency(product.selling_price)}</p>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Center - Shopping Cart */}
        <div className="lg:col-span-4">
          <div className="bg-white rounded-xl shadow-md p-4 h-full flex flex-col">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-lg font-bold text-gray-900">Shopping Cart</h3>
              <button
                onClick={() => setCart([])}
                className="text-red-600 hover:text-red-700 text-sm font-medium"
              >
                Clear
              </button>
            </div>

            {/* Cart Table Header */}
            <div className="grid grid-cols-12 gap-2 text-xs font-semibold text-gray-600 mb-2 px-2">
              <div className="col-span-4">Product</div>
              <div className="col-span-2 text-center">Qty</div>
              <div className="col-span-2 text-center">Price</div>
              <div className="col-span-2 text-center">Disc %</div>
              <div className="col-span-2 text-right">Total</div>
            </div>

            {/* Cart Items */}
            <div className="flex-1 overflow-y-auto space-y-2">
              {cart.length === 0 ? (
                <div className="flex items-center justify-center h-64">
                  <p className="text-gray-500">Cart is empty</p>
                </div>
              ) : (
                cart.map((item) => (
                  <div
                  key={item.productId}
                  className={`rounded-lg p-2 transition ${item.productId === highlightedProductId ? 'bg-emerald-50 ring ring-emerald-300 shadow-sm' : 'bg-gray-50'}`}
                >
                    <div className="grid grid-cols-12 gap-2 items-center">
                      <div className="col-span-4">
                        <h4 className="font-medium text-xs text-gray-900 truncate">{item.productName}</h4>
                        <p className="text-xs text-gray-500">{item.barcode}</p>
                      </div>
                      <div className="col-span-2">
                        <div className="flex items-center justify-center gap-1">
                          <button
                            onClick={() => updateQuantity(item.productId, -1)}
                            className="w-6 h-6 rounded bg-blue-500 text-white hover:bg-blue-600 flex items-center justify-center text-xs"
                          >
                            <Minus className="w-3 h-3" />
                          </button>
                          <span className="w-6 text-center font-bold text-sm">{item.quantity}</span>
                          <button
                            onClick={() => updateQuantity(item.productId, 1)}
                            className="w-6 h-6 rounded bg-blue-500 text-white hover:bg-blue-600 flex items-center justify-center text-xs"
                          >
                            <Plus className="w-3 h-3" />
                          </button>
                        </div>
                      </div>
                      <div className="col-span-2 text-center text-sm font-medium">{formatCurrency(item.unitPrice)}</div>
                      <div className="col-span-2">
                        <input
                          type="number"
                          min="0"
                          max="100"
                          value={item.discount}
                          onChange={(e) => updateDiscount(item.productId, parseFloat(e.target.value) || 0)}
                          className="w-full px-2 py-1 text-center text-xs border border-gray-300 rounded focus:outline-none focus:ring-2 focus:ring-blue-500"
                        />
                      </div>
                      <div className="col-span-2 text-right">
                        <p className="font-bold text-sm text-gray-900">{formatCurrency(item.totalPrice)}</p>
                        <button
                          onClick={() => removeFromCart(item.productId)}
                          className="text-red-500 hover:text-red-700"
                        >
                          <Trash2 className="w-3 h-3" />
                        </button>
                      </div>
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>

        {/* Right Side - Payment */}
        <div className="lg:col-span-3 space-y-4">
          {/* Summary */}
          <div className="bg-white rounded-xl shadow-md p-4 space-y-3">
            <h3 className="text-lg font-bold text-gray-900">Summary</h3>
            <div className="space-y-2">
              <div className="flex justify-between text-sm">
                <span className="text-gray-600">Subtotal</span>
                <span className="font-medium">{formatCurrency(subtotal)}</span>
              </div>
              <div className="flex justify-between text-sm">
                <span className="text-gray-600">Discount</span>
                <span className="font-medium text-red-600">-{formatCurrency(discountTotal)}</span>
              </div>
              <div className="flex justify-between text-sm">
                <span className="text-gray-600">Tax (10%)</span>
                <span className="font-medium">{formatCurrency(tax)}</span>
              </div>
              <div className="border-t pt-2">
                <div className="flex justify-between text-lg font-bold">
                  <span className="text-gray-900">Grand Total</span>
                  <span className="text-blue-600">{formatCurrency(total)}</span>
                </div>
              </div>
            </div>
          </div>

          {/* Payment Methods */}
          <div className="bg-white rounded-xl shadow-md p-4 space-y-3">
            <h3 className="text-lg font-bold text-gray-900">Payment Method</h3>
            <div className="grid grid-cols-3 gap-2">
              <button
                onClick={() => setPaymentMethod('cash')}
                className={`p-4 rounded-xl border-2 flex flex-col items-center gap-2 transition-all ${
                  paymentMethod === 'cash'
                    ? 'border-blue-500 bg-blue-50 shadow-md'
                    : 'border-gray-200 hover:border-blue-300'
                }`}
              >
                <DollarSign className="w-6 h-6" />
                <span className="text-xs font-semibold">Cash</span>
              </button>
              <button
                onClick={() => setPaymentMethod('card')}
                className={`p-4 rounded-xl border-2 flex flex-col items-center gap-2 transition-all ${
                  paymentMethod === 'card'
                    ? 'border-blue-500 bg-blue-50 shadow-md'
                    : 'border-gray-200 hover:border-blue-300'
                }`}
              >
                <CreditCard className="w-6 h-6" />
                <span className="text-xs font-semibold">Card</span>
              </button>
              <button
                onClick={() => setPaymentMethod('mobile_wallet')}
                className={`p-4 rounded-xl border-2 flex flex-col items-center gap-2 transition-all ${
                  paymentMethod === 'mobile_wallet'
                    ? 'border-blue-500 bg-blue-50 shadow-md'
                    : 'border-gray-200 hover:border-blue-300'
                }`}
              >
                <Smartphone className="w-6 h-6" />
                <span className="text-xs font-semibold">Wallet</span>
              </button>
            </div>
          </div>

          {/* Action Buttons */}
          <div className="space-y-2">
            <button
              onClick={handleCompleteSale}
              disabled={loading || cart.length === 0}
              className="w-full bg-gradient-to-r from-blue-600 to-blue-700 text-white py-4 rounded-xl font-bold text-lg hover:from-blue-700 hover:to-blue-800 transition-all shadow-lg hover:shadow-xl disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {loading ? 'Processing...' : 'Complete Sale'}
            </button>
            <div className="grid grid-cols-2 gap-2">
              <button
                onClick={handlePrintReceipt}
                disabled={cart.length === 0}
                className="flex items-center justify-center gap-2 bg-white border-2 border-blue-500 text-blue-600 py-3 rounded-xl font-semibold hover:bg-blue-50 transition-all disabled:opacity-50 disabled:cursor-not-allowed"
              >
                <Printer className="w-5 h-5" />
                Print Receipt
              </button>
              <button
                onClick={handleHoldSale}
                disabled={loading || cart.length === 0}
                className="flex items-center justify-center gap-2 bg-white border-2 border-yellow-500 text-yellow-600 py-3 rounded-xl font-semibold hover:bg-yellow-50 transition-all disabled:opacity-50 disabled:cursor-not-allowed"
              >
                <Pause className="w-5 h-5" />
                Hold Sale
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Barcode Scanner Modal */}
      {showScanner && (
        <BarcodeScanner
          onScan={handleScan}
          onClose={() => setShowScanner(false)}
        />
      )}

      {/* Receipt Preview Modal */}
      {showReceiptModal && receiptData && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4 z-50">
          <div className="bg-white rounded-lg max-w-md w-full max-h-[90vh] overflow-y-auto">
            <div className="p-6 border-b flex justify-between items-center">
              <h3 className="text-lg font-semibold">Receipt Preview</h3>
              <button onClick={() => setShowReceiptModal(false)} className="text-gray-500 hover:text-gray-700">
                <X className="w-6 h-6" />
              </button>
            </div>
            <div className="p-6 space-y-4">
              <div className="text-center border-b pb-4">
                <h2 className="text-xl font-bold">Little Honey Baby Store</h2>
                <p className="text-sm text-gray-600">Phone: 9876543210</p>
                <p className="text-xs text-gray-400">---------------------------</p>
              </div>
              
              <div className="space-y-2 text-sm">
                <div className="flex justify-between">
                  <span className="text-gray-600">Invoice:</span>
                  <span className="font-medium">{receiptData.saleNumber}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-gray-600">Date:</span>
                  <span className="font-medium">{new Date(receiptData.date).toLocaleString()}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-gray-600">Customer:</span>
                  <span className="font-medium">{receiptData.customer}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-gray-600">Cashier:</span>
                  <span className="font-medium">{receiptData.cashier}</span>
                </div>
              </div>

              <div className="border-t pt-4">
                <h4 className="font-semibold mb-2">Items Purchased:</h4>
                {receiptData.items.map((item: any, index: number) => (
                  <div key={index} className="flex justify-between text-sm mb-2">
                    <div>
                      <p className="font-medium">{item.productName}</p>
                      <p className="text-xs text-gray-600">Qty: {item.quantity} x ₹{item.unitPrice.toFixed(2)}</p>
                    </div>
                    <span className="font-medium">₹{item.totalPrice.toFixed(2)}</span>
                  </div>
                ))}
              </div>

              <div className="border-t pt-4 space-y-2">
                <div className="flex justify-between text-sm">
                  <span className="text-gray-600">Subtotal:</span>
                  <span>₹{receiptData.subtotal.toFixed(2)}</span>
                </div>
                <div className="flex justify-between text-sm text-red-600">
                  <span>Discount:</span>
                  <span>-₹{receiptData.discountTotal.toFixed(2)}</span>
                </div>
                <div className="flex justify-between text-sm">
                  <span className="text-gray-600">Tax (10%):</span>
                  <span>₹{receiptData.tax.toFixed(2)}</span>
                </div>
                <div className="flex justify-between text-lg font-bold border-t pt-2">
                  <span>Grand Total:</span>
                  <span className="text-blue-600">₹{receiptData.total.toFixed(2)}</span>
                </div>
                <div className="flex justify-between text-sm">
                  <span className="text-gray-600">Payment Method:</span>
                  <span className="capitalize">{receiptData.paymentMethod}</span>
                </div>
              </div>

              <div className="text-center border-t pt-4">
                <p className="text-xs text-gray-400">---------------------------</p>
                <p className="font-semibold">Thank You For Shopping</p>
                <p className="text-sm">Little Honey Baby Store</p>
                <p className="text-xs text-gray-400">---------------------------</p>
              </div>

              <div className="flex gap-2 pt-4">
                <button
                  onClick={() => handlePrintReceipt(receiptData)}
                  className="flex-1 bg-blue-500 text-white py-2 rounded-lg hover:bg-blue-600 transition-colors flex items-center justify-center gap-2"
                >
                  <Printer className="w-4 h-4" />
                  Print Receipt
                </button>
                <button
                  onClick={() => handleDownloadReceipt(receiptData)}
                  className="flex-1 bg-gray-500 text-white py-2 rounded-lg hover:bg-gray-600 transition-colors flex items-center justify-center gap-2"
                >
                  Download PDF
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default POS;
