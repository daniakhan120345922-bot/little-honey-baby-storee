import { useEffect, useState } from 'react';
import api from '../lib/api';
import toast from 'react-hot-toast';
import { Plus, Search } from 'lucide-react';
import ActionButtons from '../components/ActionButtons';
import BarcodeGenerator from '../components/BarcodeGenerator';
import useDebounce from '../hooks/useDebounce';
import { sendEvent, subscribe } from '../lib/broadcast';
import { formatCurrency } from '../lib/currency';

interface Product {
  id: string;
  sku: string;
  barcode: string;
  product_name: string;
  category_name: string;
  category_id?: string;
  brand: string;
  cost_price: number;
  selling_price: number;
  stock_quantity: number;
  minimum_stock_level: number;
  created_at?: string;
}

interface Category {
  id: string;
  name: string;
}

const Products = () => {
  const [products, setProducts] = useState<Product[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const debouncedSearchTerm = useDebounce(searchTerm, 300);
  const [showModal, setShowModal] = useState(false);
  const [editingProduct, setEditingProduct] = useState<Product | null>(null);
  const [showBarcodeModal, setShowBarcodeModal] = useState(false);
  const [selectedProduct, setSelectedProduct] = useState<Product | null>(null);

  useEffect(() => {
    fetchProducts();
    fetchCategories();
    // Subscribe to broadcast events to refresh when products change elsewhere
    const unsub = subscribe((event) => {
      if (event.type && (event.type.startsWith('product:') || event.type === 'purchase:created')) {
        fetchProducts();
      }
    });

    return () => unsub();
  }, [debouncedSearchTerm]);

  const fetchProducts = async () => {
    try {
      const response = await api.get('/products', { params: { search: debouncedSearchTerm } });
      setProducts(response.data);
    } catch (error) {
      console.error('Failed to fetch products:', error);
      // Use mock data for preview with search filter
      const mockProducts = [
        {
          id: '1',
          sku: 'SKU001',
          barcode: '8901234567890',
          product_name: 'Baby Diapers Premium',
          category_name: 'Diapers',
          brand: 'Pampers',
          cost_price: 450.00,
          selling_price: 550.00,
          stock_quantity: 150,
          minimum_stock_level: 20
        },
        {
          id: '2',
          sku: 'SKU002',
          barcode: '8901234567891',
          product_name: 'Baby Formula Stage 1',
          category_name: 'Formula',
          brand: 'Nestle',
          cost_price: 850.00,
          selling_price: 950.00,
          stock_quantity: 80,
          minimum_stock_level: 15
        },
        {
          id: '3',
          sku: 'SKU003',
          barcode: '8901234567892',
          product_name: 'Baby Wipes 80pcs',
          category_name: 'Wipes',
          brand: 'Huggies',
          cost_price: 120.00,
          selling_price: 180.00,
          stock_quantity: 200,
          minimum_stock_level: 30
        },
        {
          id: '4',
          sku: 'SKU004',
          barcode: '8901234567893',
          product_name: 'Baby Lotion 200ml',
          category_name: 'Skincare',
          brand: 'Johnson',
          cost_price: 180.00,
          selling_price: 250.00,
          stock_quantity: 10,
          minimum_stock_level: 15
        },
        {
          id: '5',
          sku: 'SKU005',
          barcode: '8901234567894',
          product_name: 'Baby Shampoo 200ml',
          category_name: 'Haircare',
          brand: 'Johnson',
          cost_price: 150.00,
          selling_price: 220.00,
          stock_quantity: 45,
          minimum_stock_level: 20
        }
      ];

      if (debouncedSearchTerm) {
        const filtered = mockProducts.filter(p =>
          p.product_name.toLowerCase().includes(debouncedSearchTerm.toLowerCase()) ||
          p.sku.toLowerCase().includes(debouncedSearchTerm.toLowerCase()) ||
          p.barcode.toLowerCase().includes(debouncedSearchTerm.toLowerCase()) ||
          p.brand.toLowerCase().includes(debouncedSearchTerm.toLowerCase())
        );
        setProducts(filtered);
      } else {
        setProducts(mockProducts);
      }
    } finally {
      setLoading(false);
    }
  };

  const fetchCategories = async () => {
    try {
      const response = await api.get('/categories');
      setCategories(response.data);
    } catch (error) {
      console.error('Failed to fetch categories:', error);
      // Use mock data for preview
      setCategories([
        { id: '1', name: 'Diapers' },
        { id: '2', name: 'Formula' },
        { id: '3', name: 'Wipes' },
        { id: '4', name: 'Skincare' },
        { id: '5', name: 'Haircare' },
        { id: '6', name: 'Clothing' },
        { id: '7', name: 'Feeding' },
        { id: '8', name: 'Accessories' }
      ]);
    }
  };

  const handleDelete = async (id: string) => {
    // Optimistic update - remove from UI immediately
    const previousProducts = [...products];
    setProducts(products.filter(p => p.id !== id));
    
    try {
      await api.delete(`/products/${id}`);
      toast.success('Product deleted successfully');
    } catch (error) {
      toast.error('Failed to delete product');
      // Revert optimistic update on error
      setProducts(previousProducts);
    }
  };

  const handleEdit = (product: Product) => {
    setEditingProduct(product);
    setShowModal(true);
  };

  const handleViewBarcode = (product: Product) => {
    setSelectedProduct(product);
    setShowBarcodeModal(true);
  };

  const handleAdd = () => {
    setEditingProduct(null);
    setShowModal(true);
  };

  if (loading) {
    return <div className="flex items-center justify-center h-64">Loading...</div>;
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div className="relative flex-1 max-w-md">
          <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 w-5 h-5" />
          <input
            type="text"
            placeholder="Search products..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="input pl-10"
          />
        </div>
        <button onClick={handleAdd} className="btn btn-primary flex items-center">
          <Plus className="w-5 h-5 mr-2" />
          Add Product
        </button>
      </div>

      {/* Recently Added Section */}
      {!searchTerm && products.length > 0 && (
        <div className="card">
          <h3 className="text-lg font-semibold mb-4">Recently Added</h3>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {products.slice(0, 3).map((product) => (
              <div key={product.id} className="bg-gray-50 rounded-lg p-4 hover:bg-gray-100 transition-colors">
                <div className="flex justify-between items-start">
                  <div>
                    <p className="font-medium">{product.product_name}</p>
                    <p className="text-sm text-gray-600">{product.sku}</p>
                  </div>
                  <span className="text-xs text-gray-400">
                    {product.created_at ? new Date(product.created_at).toLocaleDateString() : 'New'}
                  </span>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      <div className="card overflow-hidden">
        <div className="overflow-x-auto">
          <table className="table">
            <thead>
              <tr>
                <th>SKU</th>
                <th>Product Name</th>
                <th>Category</th>
                <th>Brand</th>
                <th>Cost Price</th>
                <th>Selling Price</th>
                <th>Stock</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {products.map((product) => (
                <tr key={product.id}>
                  <td className="font-medium">{product.sku}</td>
                  <td>
                    <div>
                      <p className="font-medium">{product.product_name}</p>
                      {product.barcode && (
                        <p className="text-xs text-gray-500">{product.barcode}</p>
                      )}
                    </div>
                  </td>
                  <td>{product.category_name || '-'}</td>
                  <td>{product.brand || '-'}</td>
                  <td>{formatCurrency(product.cost_price)}</td>
                  <td>{formatCurrency(product.selling_price)}</td>
                  <td>
                    <span className={`px-2 py-1 rounded-full text-xs font-medium ${
                      product.stock_quantity <= product.minimum_stock_level
                        ? 'bg-red-100 text-red-800'
                        : 'bg-green-100 text-green-800'
                    }`}>
                      {product.stock_quantity}
                    </span>
                  </td>
                  <td>
                    <ActionButtons
                      onView={() => handleViewBarcode(product)}
                      onEdit={() => handleEdit(product)}
                      onPrint={() => handleViewBarcode(product)}
                      onDelete={() => handleDelete(product.id)}
                      showDetails={false}
                    />
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        {products.length === 0 && (
          <div className="text-center py-8 text-gray-500">
            No products found
          </div>
        )}
      </div>

      {showModal && (
        <ProductModal
          product={editingProduct}
          categories={categories}
          allProducts={products}
          onClose={() => {
            setShowModal(false);
            setEditingProduct(null);
          }}
          onSave={(newProduct?: any) => {
            setShowModal(false);
            setEditingProduct(null);
            // Optimistic update for create
            if (newProduct && !editingProduct) {
              setProducts([newProduct, ...products]);
              // Broadcast product creation
              sendEvent({ type: 'product:created', payload: newProduct });
            } else {
              fetchProducts();
            }
          }}
        />
      )}

      {showBarcodeModal && selectedProduct && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4 z-50">
          <div className="bg-white rounded-lg max-w-2xl w-full max-h-[90vh] overflow-y-auto">
            <div className="p-6 border-b flex justify-between items-center">
              <h2 className="text-xl font-semibold">Barcode - {selectedProduct.product_name}</h2>
              <button onClick={() => setShowBarcodeModal(false)} className="text-gray-500 hover:text-gray-700">
                ✕
              </button>
            </div>
            <div className="p-6">
              <BarcodeGenerator
                productName={selectedProduct.product_name}
                barcode={selectedProduct.barcode}
                price={selectedProduct.selling_price}
                existingBarcodes={products.map(p => p.barcode).filter(Boolean)}
                showPrintButton={true}
                showDownloadButton={true}
                showGenerateButton={true}
              />
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

const ProductModal = ({ product, categories, allProducts, onClose, onSave }: any) => {
  const [formData, setFormData] = useState({
    sku: product?.sku || '',
    barcode: product?.barcode || '',
    productName: product?.product_name || '',
    categoryId: product?.category_id || '',
    brand: product?.brand || '',
    size: product?.size || '',
    color: product?.color || '',
    costPrice: product?.cost_price || '',
    sellingPrice: product?.selling_price || '',
    taxRate: product?.tax_rate || '0',
    stockQuantity: product?.stock_quantity || '0',
    minimumStockLevel: product?.minimum_stock_level || '5',
  });
  const [showBarcodeGenerator, setShowBarcodeGenerator] = useState(false);

  const existingBarcodes = allProducts?.map((p: Product) => p.barcode).filter(Boolean) || [];

  const handleBarcodeGenerated = (barcode: string) => {
    setFormData({ ...formData, barcode });
    setShowBarcodeGenerator(false);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      if (product) {
        await api.put(`/products/${product.id}`, formData);
        toast.success('Product updated successfully');
      } else {
        const response = await api.post('/products', formData);
        toast.success('Product created successfully');
        // Pass the new product data to onSave for optimistic update
        onSave(response.data);
      }
      if (product) onSave();
    } catch (error: any) {
      toast.error(error.response?.data?.message || 'Failed to save product');
    }
  };

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4 z-50">
      <div className="bg-white rounded-lg max-w-2xl w-full max-h-[90vh] overflow-y-auto">
        <div className="p-6 border-b">
          <h2 className="text-xl font-semibold">
            {product ? 'Edit Product' : 'Add New Product'}
          </h2>
        </div>
        <form onSubmit={handleSubmit} className="p-6 space-y-4">
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">SKU *</label>
              <input
                type="text"
                value={formData.sku}
                onChange={(e) => setFormData({ ...formData, sku: e.target.value })}
                className="input"
                required
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Barcode</label>
              <div className="flex gap-2">
                <input
                  type="text"
                  value={formData.barcode}
                  onChange={(e) => setFormData({ ...formData, barcode: e.target.value })}
                  className="input flex-1"
                />
                <button
                  type="button"
                  onClick={() => setShowBarcodeGenerator(!showBarcodeGenerator)}
                  className="btn btn-secondary px-3"
                >
                  Generate
                </button>
              </div>
            </div>
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Product Name *</label>
            <input
              type="text"
              value={formData.productName}
              onChange={(e) => setFormData({ ...formData, productName: e.target.value })}
              className="input"
              required
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Category</label>
            <select
              value={formData.categoryId}
              onChange={(e) => setFormData({ ...formData, categoryId: e.target.value })}
              className="input"
            >
              <option value="">Select Category</option>
              {categories.map((cat: Category) => (
                <option key={cat.id} value={cat.id}>
                  {cat.name}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Brand</label>
            <input
              type="text"
              value={formData.brand}
              onChange={(e) => setFormData({ ...formData, brand: e.target.value })}
              className="input"
            />
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Cost Price *</label>
              <input
                type="number"
                step="0.01"
                value={formData.costPrice}
                onChange={(e) => setFormData({ ...formData, costPrice: e.target.value })}
                className="input"
                required
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Selling Price *</label>
              <input
                type="number"
                step="0.01"
                value={formData.sellingPrice}
                onChange={(e) => setFormData({ ...formData, sellingPrice: e.target.value })}
                className="input"
                required
              />
            </div>
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Stock Quantity *</label>
              <input
                type="number"
                value={formData.stockQuantity}
                onChange={(e) => setFormData({ ...formData, stockQuantity: e.target.value })}
                className="input"
                required
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Min Stock Level</label>
              <input
                type="number"
                value={formData.minimumStockLevel}
                onChange={(e) => setFormData({ ...formData, minimumStockLevel: e.target.value })}
                className="input"
              />
            </div>
          </div>

          {showBarcodeGenerator && (
            <div className="border-t pt-4">
              <BarcodeGenerator
                productName={formData.productName}
                barcode={formData.barcode}
                price={parseFloat(formData.sellingPrice)}
                onBarcodeGenerated={handleBarcodeGenerated}
                existingBarcodes={existingBarcodes}
                showPrintButton={false}
                showDownloadButton={false}
                showGenerateButton={true}
              />
            </div>
          )}

          <div className="flex justify-end space-x-3 pt-4">
            <button type="button" onClick={onClose} className="btn btn-secondary">
              Cancel
            </button>
            <button type="submit" className="btn btn-primary">
              Save Product
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

export default Products;
