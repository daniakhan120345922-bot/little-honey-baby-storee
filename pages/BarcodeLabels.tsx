import { useEffect, useState } from 'react';
import api from '../lib/api';
import toast from 'react-hot-toast';
import { Printer, Plus, Minus, Search, X } from 'lucide-react';
import ReactBarcode from 'react-barcode';
import useDebounce from '../hooks/useDebounce';

interface Product {
  id: string;
  product_name: string;
  barcode: string;
  selling_price: number;
  stock_quantity: number;
}

interface LabelItem {
  product: Product;
  quantity: number;
}

const BarcodeLabels = () => {
  const [products, setProducts] = useState<Product[]>([]);
  const [searchTerm, setSearchTerm] = useState('');
  const debouncedSearchTerm = useDebounce(searchTerm, 300);
  const [selectedProducts, setSelectedProducts] = useState<LabelItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [showPreview, setShowPreview] = useState(false);

  useEffect(() => {
    fetchProducts();
  }, []);

  useEffect(() => {
    if (debouncedSearchTerm) {
      const filtered = products.filter(p =>
        p.product_name.toLowerCase().includes(debouncedSearchTerm.toLowerCase()) ||
        p.barcode?.toLowerCase().includes(debouncedSearchTerm.toLowerCase())
      );
      setProducts(filtered);
    } else {
      fetchProducts();
    }
  }, [debouncedSearchTerm]);

  const fetchProducts = async () => {
    try {
      const response = await api.get('/products');
      setProducts(response.data);
    } catch (error) {
      console.error('Failed to fetch products:', error);
      // Use mock data for preview
      setProducts([
        { id: '1', product_name: 'Baby Diapers Premium', barcode: '8901234567890', selling_price: 550.00, stock_quantity: 150 },
        { id: '2', product_name: 'Baby Formula Stage 1', barcode: '8901234567891', selling_price: 950.00, stock_quantity: 80 },
        { id: '3', product_name: 'Baby Wipes 80pcs', barcode: '8901234567892', selling_price: 180.00, stock_quantity: 200 },
        { id: '4', product_name: 'Baby Lotion 200ml', barcode: '8901234567893', selling_price: 250.00, stock_quantity: 10 },
        { id: '5', product_name: 'Baby Shampoo 200ml', barcode: '8901234567894', selling_price: 220.00, stock_quantity: 45 }
      ]);
    } finally {
      setLoading(false);
    }
  };

  const addProduct = (product: Product) => {
    const existing = selectedProducts.find(item => item.product.id === product.id);
    if (existing) {
      setSelectedProducts(selectedProducts.map(item =>
        item.product.id === product.id
          ? { ...item, quantity: item.quantity + 1 }
          : item
      ));
    } else {
      setSelectedProducts([...selectedProducts, { product, quantity: 1 }]);
    }
  };

  const removeProduct = (productId: string) => {
    setSelectedProducts(selectedProducts.filter(item => item.product.id !== productId));
  };

  const updateQuantity = (productId: string, delta: number) => {
    setSelectedProducts(selectedProducts.map(item => {
      if (item.product.id === productId) {
        const newQuantity = Math.max(1, item.quantity + delta);
        return { ...item, quantity: newQuantity };
      }
      return item;
    }));
  };

  const handlePrint = () => {
    if (selectedProducts.length === 0) {
      toast.error('Please select at least one product');
      return;
    }
    setShowPreview(true);
  };

  const handlePrintLabels = () => {
    const printWindow = window.open('', '_blank');
    if (!printWindow) {
      toast.error('Failed to open print window. Please allow popups.');
      return;
    }

    const labelsHTML = selectedProducts.flatMap(item => 
      Array(item.quantity).fill(null).map(() => `
        <div class="label">
          <div class="label-name">${item.product.product_name}</div>
          <div class="label-barcode">
            <svg id="barcode-${item.product.barcode}"></svg>
          </div>
          <div class="label-barcode-text">${item.product.barcode}</div>
          <div class="label-price">₹${item.product.selling_price.toFixed(2)}</div>
        </div>
      `)
    ).join('');

    const html = `
      <!DOCTYPE html>
      <html>
      <head>
        <meta charset="utf-8">
        <title>Barcode Labels</title>
        <script src="https://cdn.jsdelivr.net/npm/jsbarcode@3.11.5/dist/JsBarcode.all.min.js"></script>
        <style>
          * {
            margin: 0;
            padding: 0;
            box-sizing: border-box;
          }
          body {
            font-family: Arial, sans-serif;
            padding: 20px;
          }
          .labels-container {
            display: grid;
            grid-template-columns: repeat(3, 1fr);
            gap: 10px;
          }
          .label {
            border: 1px solid #000;
            padding: 10px;
            text-align: center;
            page-break-inside: avoid;
          }
          .label-name {
            font-size: 12px;
            font-weight: bold;
            margin-bottom: 5px;
            word-wrap: break-word;
          }
          .label-barcode {
            margin: 5px 0;
          }
          .label-barcode svg {
            max-width: 100%;
            height: 50px;
          }
          .label-barcode-text {
            font-size: 10px;
            margin-bottom: 5px;
          }
          .label-price {
            font-size: 14px;
            font-weight: bold;
            color: #000;
          }
          @media print {
            body {
              margin: 0;
              padding: 0;
            }
            .labels-container {
              grid-template-columns: repeat(3, 1fr);
            }
          }
        </style>
      </head>
      <body>
        <div class="labels-container">
          ${labelsHTML}
        </div>
        <script>
          ${selectedProducts.map(item => 
            `JsBarcode("#barcode-${item.product.barcode}", "${item.product.barcode}", {
              format: "CODE128",
              width: 2,
              height: 50,
              displayValue: false
            });`
          ).join('\n')}
          window.onload = function() {
            window.print();
            window.close();
          };
        </script>
      </body>
      </html>
    `;

    printWindow.document.write(html);
    printWindow.document.close();
    setShowPreview(false);
  };

  const totalLabels = selectedProducts.reduce((sum, item) => sum + item.quantity, 0);

  if (loading) {
    return <div className="flex items-center justify-center h-64">Loading...</div>;
  }

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <h2 className="text-2xl font-bold text-gray-900">Barcode Labels</h2>
        <button
          onClick={handlePrint}
          disabled={selectedProducts.length === 0}
          className="btn btn-primary flex items-center gap-2 disabled:opacity-50 disabled:cursor-not-allowed"
        >
          <Printer className="w-4 h-4" />
          Print Labels ({totalLabels})
        </button>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Product Selection */}
        <div className="card">
          <div className="flex items-center gap-2 mb-4">
            <div className="relative flex-1">
              <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 w-5 h-5" />
              <input
                type="text"
                placeholder="Search products..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="input pl-10"
              />
            </div>
          </div>

          <div className="space-y-2 max-h-96 overflow-y-auto">
            {products.map((product) => (
              <div
                key={product.id}
                className="flex items-center justify-between p-3 bg-gray-50 rounded-lg hover:bg-gray-100 transition-colors"
              >
                <div className="flex-1">
                  <p className="font-medium">{product.product_name}</p>
                  <p className="text-sm text-gray-600">{product.barcode}</p>
                  <p className="text-sm text-gray-600">₹{product.selling_price.toFixed(2)}</p>
                </div>
                <button
                  onClick={() => addProduct(product)}
                  className="btn btn-primary px-3 py-1 text-sm"
                >
                  <Plus className="w-4 h-4" />
                </button>
              </div>
            ))}
            {products.length === 0 && (
              <div className="text-center py-8 text-gray-500">
                No products found
              </div>
            )}
          </div>
        </div>

        {/* Selected Products */}
        <div className="card">
          <h3 className="text-lg font-semibold mb-4">Selected Products ({totalLabels} labels)</h3>
          <div className="space-y-2 max-h-96 overflow-y-auto">
            {selectedProducts.map((item) => (
              <div
                key={item.product.id}
                className="flex items-center justify-between p-3 bg-blue-50 rounded-lg"
              >
                <div className="flex-1">
                  <p className="font-medium">{item.product.product_name}</p>
                  <p className="text-sm text-gray-600">{item.product.barcode}</p>
                </div>
                <div className="flex items-center gap-2">
                  <button
                    onClick={() => updateQuantity(item.product.id, -1)}
                    className="p-1 bg-white border rounded hover:bg-gray-100"
                  >
                    <Minus className="w-4 h-4" />
                  </button>
                  <span className="w-8 text-center font-medium">{item.quantity}</span>
                  <button
                    onClick={() => updateQuantity(item.product.id, 1)}
                    className="p-1 bg-white border rounded hover:bg-gray-100"
                  >
                    <Plus className="w-4 h-4" />
                  </button>
                  <button
                    onClick={() => removeProduct(item.product.id)}
                    className="p-1 bg-red-500 text-white rounded hover:bg-red-600"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>
              </div>
            ))}
            {selectedProducts.length === 0 && (
              <div className="text-center py-8 text-gray-500">
                No products selected
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Preview Modal */}
      {showPreview && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4 z-50">
          <div className="bg-white rounded-lg max-w-4xl w-full max-h-[90vh] overflow-y-auto">
            <div className="p-6 border-b flex justify-between items-center">
              <h3 className="text-lg font-semibold">Label Preview ({totalLabels} labels)</h3>
              <button onClick={() => setShowPreview(false)} className="text-gray-500 hover:text-gray-700">
                <X className="w-6 h-6" />
              </button>
            </div>
            <div className="p-6">
              <div className="grid grid-cols-3 gap-4">
                {selectedProducts.flatMap(item =>
                  Array(item.quantity).fill(null).map((_, index) => (
                    <div key={`${item.product.id}-${index}`} className="border p-4 text-center">
                      <p className="font-bold text-sm mb-2">{item.product.product_name}</p>
                      <ReactBarcode
                        value={item.product.barcode}
                        format="CODE128"
                        width={2}
                        height={50}
                        displayValue={false}
                      />
                      <p className="text-xs mt-1">{item.product.barcode}</p>
                      <p className="font-bold mt-2">₹{item.product.selling_price.toFixed(2)}</p>
                    </div>
                  ))
                )}
              </div>
            </div>
            <div className="p-6 border-t flex justify-end gap-3">
              <button
                onClick={() => setShowPreview(false)}
                className="btn btn-secondary"
              >
                Cancel
              </button>
              <button
                onClick={handlePrintLabels}
                className="btn btn-primary flex items-center gap-2"
              >
                <Printer className="w-4 h-4" />
                Print Labels
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default BarcodeLabels;
