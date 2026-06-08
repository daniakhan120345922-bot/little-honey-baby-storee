import { useEffect, useState } from 'react';
import api from '../lib/api';
import { Package, AlertTriangle, TrendingUp, RefreshCw, Search } from 'lucide-react';
import { generateBarcodeByFormat } from '../utils/barcodeGenerator';
import toast from 'react-hot-toast';
import useDebounce from '../hooks/useDebounce';

const Inventory = () => {
  const [lowStockItems, setLowStockItems] = useState<any[]>([]);
  const [valuation, setValuation] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [products, setProducts] = useState<any[]>([]);
  const [searchTerm, setSearchTerm] = useState('');
  const debouncedSearchTerm = useDebounce(searchTerm, 300);

  useEffect(() => {
    fetchInventoryData();
  }, []);

  useEffect(() => {
    if (debouncedSearchTerm) {
      const filtered = products.filter(p =>
        p.product_name.toLowerCase().includes(debouncedSearchTerm.toLowerCase()) ||
        p.barcode?.toLowerCase().includes(debouncedSearchTerm.toLowerCase()) ||
        p.sku?.toLowerCase().includes(debouncedSearchTerm.toLowerCase())
      );
      setProducts(filtered);
    } else {
      fetchInventoryData();
    }
  }, [debouncedSearchTerm]);

  const fetchInventoryData = async () => {
    try {
      const [lowStockRes, valuationRes, productsRes] = await Promise.all([
        api.get('/inventory/low-stock'),
        api.get('/inventory/valuation'),
        api.get('/products')
      ]);
      setLowStockItems(lowStockRes.data);
      setValuation(valuationRes.data);
      setProducts(productsRes.data);
    } catch (error) {
      console.error('Error fetching inventory data:', error);
      // Use mock data for preview
      setLowStockItems([
        { id: '1', product_name: 'Baby Lotion 200ml', stock_quantity: 10, minimum_stock_level: 15 },
        { id: '2', product_name: 'Baby Oil 200ml', stock_quantity: 8, minimum_stock_level: 20 },
        { id: '3', product_name: 'Baby Powder 200g', stock_quantity: 5, minimum_stock_level: 15 }
      ]);
      setValuation({
        total_products: 156,
        total_stock_value: 245000.00,
        total_cost_value: 185000.00
      });
      setProducts([
        { id: '1', product_name: 'Baby Diapers Premium', barcode: '8901234567890', selling_price: 550.00 },
        { id: '2', product_name: 'Baby Formula Stage 1', barcode: '', selling_price: 950.00 },
        { id: '3', product_name: 'Baby Wipes 80pcs', barcode: '8901234567892', selling_price: 180.00 },
        { id: '4', product_name: 'Baby Lotion 200ml', barcode: '', selling_price: 250.00 }
      ]);
    } finally {
      setLoading(false);
    }
  };

  const handleBulkGenerateBarcodes = async () => {
    const productsWithoutBarcodes = products.filter((p: any) => !p.barcode);
    if (productsWithoutBarcodes.length === 0) {
      toast.success('All products have barcodes');
      return;
    }

    try {
      const existingBarcodes = products.map((p: any) => p.barcode).filter(Boolean);
      const updates = productsWithoutBarcodes.map((product: any) => {
        const newBarcode = generateBarcodeByFormat('CODE128', existingBarcodes);
        existingBarcodes.push(newBarcode);
        return api.put(`/products/${product.id}`, { ...product, barcode: newBarcode });
      });

      await Promise.all(updates);
      toast.success(`Generated barcodes for ${productsWithoutBarcodes.length} products`);
      fetchInventoryData();
    } catch (error) {
      toast.error('Failed to generate barcodes');
    }
  };

  if (loading) {
    return <div className="flex items-center justify-center h-64">Loading...</div>;
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <h2 className="text-2xl font-bold text-gray-900">Inventory</h2>
        <div className="flex items-center gap-2">
          <div className="relative">
            <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 w-5 h-5" />
            <input
              type="text"
              placeholder="Search products..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="input pl-10"
            />
          </div>
          <button
            onClick={handleBulkGenerateBarcodes}
            className="btn btn-primary flex items-center gap-2"
          >
            <RefreshCw className="w-4 h-4" />
            Generate Missing Barcodes
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <div className="card">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm font-medium text-gray-600">Total Products</p>
              <p className="text-2xl font-bold text-gray-900 mt-2">{valuation?.total_products || 0}</p>
            </div>
            <div className="bg-blue-500 p-3 rounded-lg">
              <Package className="w-6 h-6 text-white" />
            </div>
          </div>
        </div>

        <div className="card">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm font-medium text-gray-600">Total Quantity</p>
              <p className="text-2xl font-bold text-gray-900 mt-2">{valuation?.total_quantity || 0}</p>
            </div>
            <div className="bg-green-500 p-3 rounded-lg">
              <TrendingUp className="w-6 h-6 text-white" />
            </div>
          </div>
        </div>

        <div className="card">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm font-medium text-gray-600">Low Stock Items</p>
              <p className="text-2xl font-bold text-gray-900 mt-2">{lowStockItems.length}</p>
            </div>
            <div className="bg-red-500 p-3 rounded-lg">
              <AlertTriangle className="w-6 h-6 text-white" />
            </div>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="card">
          <h3 className="text-lg font-semibold text-gray-900 mb-4">Inventory Valuation</h3>
          <div className="space-y-4">
            <div className="flex justify-between items-center p-3 bg-blue-50 rounded-lg">
              <span className="text-gray-700">Total Cost Value</span>
              <span className="font-semibold text-blue-600">
                ${valuation?.total_cost_value?.toFixed(2) || '0.00'}
              </span>
            </div>
            <div className="flex justify-between items-center p-3 bg-green-50 rounded-lg">
              <span className="text-gray-700">Total Retail Value</span>
              <span className="font-semibold text-green-600">
                ${valuation?.total_retail_value?.toFixed(2) || '0.00'}
              </span>
            </div>
            <div className="flex justify-between items-center p-3 bg-purple-50 rounded-lg">
              <span className="text-gray-700 font-medium">Potential Profit</span>
              <span className="font-bold text-purple-600">
                ${((valuation?.total_retail_value || 0) - (valuation?.total_cost_value || 0)).toFixed(2)}
              </span>
            </div>
          </div>
        </div>

        <div className="card">
          <h3 className="text-lg font-semibold text-gray-900 mb-4">Low Stock Alerts</h3>
          {lowStockItems.length > 0 ? (
            <div className="space-y-3 max-h-80 overflow-y-auto">
              {lowStockItems.slice(0, 10).map((item) => (
                <div key={item.id} className="flex items-center justify-between p-3 bg-red-50 rounded-lg">
                  <div>
                    <p className="font-medium text-gray-900">{item.product_name}</p>
                    <p className="text-sm text-gray-600">SKU: {item.sku}</p>
                  </div>
                  <div className="text-right">
                    <p className="font-semibold text-red-600">{item.stock_quantity} left</p>
                    <p className="text-xs text-gray-500">Min: {item.minimum_stock_level}</p>
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <p className="text-gray-600 text-center py-4">All products are well stocked!</p>
          )}
        </div>

        <div className="card">
          <h3 className="text-lg font-semibold text-gray-900 mb-4">Products Without Barcodes</h3>
          {products.filter((p: any) => !p.barcode).length > 0 ? (
            <div className="space-y-3 max-h-80 overflow-y-auto">
              {products.filter((p: any) => !p.barcode).slice(0, 10).map((item) => (
                <div key={item.id} className="flex items-center justify-between p-3 bg-yellow-50 rounded-lg">
                  <div>
                    <p className="font-medium text-gray-900">{item.product_name}</p>
                    <p className="text-sm text-gray-600">SKU: {item.sku}</p>
                  </div>
                  <div className="text-right">
                    <p className="font-semibold text-yellow-600">No Barcode</p>
                    <p className="text-xs text-gray-500">₹{item.selling_price?.toFixed(2)}</p>
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <p className="text-gray-600 text-center py-4">All products have barcodes!</p>
          )}
        </div>
      </div>
    </div>
  );
};

export default Inventory;
