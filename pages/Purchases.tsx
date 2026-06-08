import { useEffect, useState } from 'react';
import api from '../lib/api';
import toast from 'react-hot-toast';
import { Plus, Search, X } from 'lucide-react';
import ActionButtons from '../components/ActionButtons';
import useDebounce from '../hooks/useDebounce';
import { sendEvent, subscribe } from '../lib/broadcast';
import { formatCurrency } from '../lib/currency';

const Purchases = () => {
  const [purchases, setPurchases] = useState<any[]>([]);
  const [suppliers, setSuppliers] = useState<any[]>([]);
  const [products, setProducts] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [showModal, setShowModal] = useState(false);
  const [searchTerm, setSearchTerm] = useState('');
  const debouncedSearchTerm = useDebounce(searchTerm, 300);
  const [editingPurchase, setEditingPurchase] = useState<any>(null);
  const [viewingPurchase, setViewingPurchase] = useState<any>(null);

  useEffect(() => {
    fetchPurchases();
    fetchSuppliers();
    fetchProducts();
    const unsub = subscribe((event) => {
      if (event.type && event.type.startsWith('product:')) {
        fetchProducts();
      }
    });

    return () => unsub();
  }, [debouncedSearchTerm]);

  const fetchPurchases = async () => {
    try {
      const response = await api.get('/purchases', { params: { search: debouncedSearchTerm } });
      setPurchases(response.data);
    } catch (error) {
      console.error('Error fetching purchases:', error);
      // Use mock data for preview with search filter
      const mockPurchases = [
        { id: '1', purchase_number: 'PO-001', supplier_name: 'Baby Products Ltd', purchase_date: '2024-01-15', total_amount: 25000.00, purchase_status: 'received' },
        { id: '2', purchase_number: 'PO-002', supplier_name: 'Kids World', purchase_date: '2024-01-18', total_amount: 18500.00, purchase_status: 'pending' },
        { id: '3', purchase_number: 'PO-003', supplier_name: 'Baby Care Co', purchase_date: '2024-01-20', total_amount: 32000.00, purchase_status: 'received' },
        { id: '4', purchase_number: 'PO-004', supplier_name: 'Infant Supplies', purchase_date: '2024-01-22', total_amount: 15000.00, purchase_status: 'cancelled' }
      ];

      if (debouncedSearchTerm) {
        const filtered = mockPurchases.filter(p =>
          p.purchase_number.toLowerCase().includes(debouncedSearchTerm.toLowerCase()) ||
          p.supplier_name.toLowerCase().includes(debouncedSearchTerm.toLowerCase())
        );
        setPurchases(filtered);
      } else {
        setPurchases(mockPurchases);
      }
    } finally {
      setLoading(false);
    }
  };

  const fetchSuppliers = async () => {
    try {
      const response = await api.get('/suppliers');
      setSuppliers(response.data);
    } catch (error) {
      console.error('Error fetching suppliers:', error);
      setSuppliers([
        { id: '1', name: 'Baby Products Ltd' },
        { id: '2', name: 'Kids World' },
        { id: '3', name: 'Baby Care Co' }
      ]);
    }
  };

  const fetchProducts = async () => {
    try {
      const response = await api.get('/products');
      setProducts(response.data);
    } catch (error) {
      console.error('Error fetching products:', error);
      setProducts([
        { id: '1', product_name: 'Baby Diapers Premium', cost_price: 450.00 },
        { id: '2', product_name: 'Baby Formula Stage 1', cost_price: 850.00 },
        { id: '3', product_name: 'Baby Wipes 80pcs', cost_price: 120.00 }
      ]);
    }
  };

  const handleView = (purchase: any) => {
    setViewingPurchase(purchase);
    setShowModal(true);
  };

  const handleEdit = (purchase: any) => {
    setEditingPurchase(purchase);
    setShowModal(true);
  };

  const handleDelete = async (id: string) => {
    // Optimistic update - remove from UI immediately
    const previousPurchases = [...purchases];
    setPurchases(purchases.filter(p => p.id !== id));
    
    try {
      await api.delete(`/purchases/${id}`);
      toast.success('Purchase order deleted successfully');
    } catch (error) {
      toast.error('Failed to delete purchase order');
      // Revert optimistic update on error
      setPurchases(previousPurchases);
    }
  };

  const handleAdd = () => {
    setEditingPurchase(null);
    setViewingPurchase(null);
    setShowModal(true);
  };

  if (loading) {
    return <div className="flex items-center justify-center h-64">Loading...</div>;
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <h2 className="text-2xl font-bold text-gray-900">Purchase Orders</h2>
        <div className="flex gap-3">
          <div className="relative">
            <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 w-5 h-5" />
            <input
              type="text"
              placeholder="Search purchases..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="input pl-10"
            />
          </div>
          <button onClick={handleAdd} className="btn btn-primary flex items-center">
            <Plus className="w-5 h-5 mr-2" />
            New Purchase
          </button>
        </div>
      </div>

      <div className="card overflow-hidden">
        <div className="overflow-x-auto">
          <table className="table">
            <thead>
              <tr>
                <th>Purchase Number</th>
                <th>Supplier</th>
                <th>Date</th>
                <th>Total Amount</th>
                <th>Status</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {purchases.map((purchase) => (
                <tr key={purchase.id}>
                  <td className="font-medium">{purchase.purchase_number}</td>
                  <td>{purchase.supplier_name || '-'}</td>
                  <td>{new Date(purchase.purchase_date).toLocaleDateString()}</td>
                  <td>{formatCurrency(purchase.total_amount)}</td>
                  <td>
                    <span className={`px-2 py-1 rounded-full text-xs font-medium ${
                      purchase.purchase_status === 'received' ? 'bg-green-100 text-green-800' :
                      purchase.purchase_status === 'pending' ? 'bg-yellow-100 text-yellow-800' :
                      'bg-red-100 text-red-800'
                    }`}>
                      {purchase.purchase_status}
                    </span>
                  </td>
                  <td>
                    <ActionButtons
                      onView={() => handleView(purchase)}
                      onEdit={() => handleEdit(purchase)}
                      onDelete={() => handleDelete(purchase.id)}
                      showPrint={false}
                      showDetails={false}
                    />
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        {purchases.length === 0 && (
          <div className="text-center py-8 text-gray-500">
            No purchase orders found
          </div>
        )}
      </div>

      {/* Recently Added Section */}
      {!searchTerm && purchases.length > 0 && (
        <div className="card">
          <h3 className="text-lg font-semibold mb-4">Recently Added</h3>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {purchases.slice(0, 3).map((purchase) => (
              <div key={purchase.id} className="bg-gray-50 rounded-lg p-4 hover:bg-gray-100 transition-colors">
                <div className="flex justify-between items-start">
                  <div>
                    <p className="font-medium">{purchase.purchase_number}</p>
                    <p className="text-sm text-gray-600">{purchase.supplier_name}</p>
                  </div>
                  <span className={`px-2 py-1 rounded-full text-xs font-medium ${
                    purchase.purchase_status === 'received' ? 'bg-green-100 text-green-800' :
                    purchase.purchase_status === 'pending' ? 'bg-yellow-100 text-yellow-800' :
                    'bg-red-100 text-red-800'
                  }`}>
                    {purchase.purchase_status}
                  </span>
                </div>
                <p className="text-sm text-gray-500 mt-2">
                  {new Date(purchase.purchase_date).toLocaleDateString()} • {formatCurrency(purchase.total_amount)}
                </p>
              </div>
            ))}
          </div>
        </div>
      )}

      {showModal && (
        <PurchaseModal
          suppliers={suppliers}
          products={products}
          purchase={editingPurchase || viewingPurchase}
          isViewOnly={!!viewingPurchase}
          onClose={() => {
            setShowModal(false);
            setEditingPurchase(null);
            setViewingPurchase(null);
          }}
          onSave={(newPurchase?: any) => {
            setShowModal(false);
            setEditingPurchase(null);
            setViewingPurchase(null);
            // Optimistic update for create
            if (newPurchase && !editingPurchase) {
              setPurchases([newPurchase, ...purchases]);
              // Refresh products to reflect updated stock after purchase
              fetchProducts();
            } else {
              fetchPurchases();
            }
          }}
        />
      )}
    </div>
  );
};

export default Purchases;

const PurchaseModal = ({ suppliers, products, purchase, isViewOnly, onClose, onSave }: any) => {
  const [formData, setFormData] = useState({
    supplierId: purchase?.supplier_id || '',
    invoiceNumber: purchase?.invoice_number || '',
    taxAmount: purchase?.tax_amount?.toString() || '0',
    notes: purchase?.notes || '',
    items: purchase?.items || [] as any[]
  });
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (purchase) {
      setFormData({
        supplierId: purchase.supplier_id || '',
        invoiceNumber: purchase.invoice_number || '',
        taxAmount: purchase.tax_amount?.toString() || '0',
        notes: purchase.notes || '',
        items: purchase.items || []
      });
    }
  }, [purchase]);

  const addItem = () => {
    setFormData({
      ...formData,
      items: [...formData.items, { productId: '', quantity: 1, costPrice: '' }]
    });
  };

  const updateItem = (index: number, field: string, value: any) => {
    const updatedItems = [...formData.items];
    updatedItems[index][field] = value;
    setFormData({ ...formData, items: updatedItems });
  };

  const removeItem = (index: number) => {
    setFormData({
      ...formData,
      items: formData.items.filter((_: any, i: number) => i !== index)
    });
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (formData.items.length === 0) {
      toast.error('Please add at least one item');
      return;
    }

    setLoading(true);
    try {
      if (purchase) {
        await api.put(`/purchases/${purchase.id}`, {
          supplierId: formData.supplierId,
          invoiceNumber: formData.invoiceNumber,
          taxAmount: parseFloat(formData.taxAmount),
          notes: formData.notes,
          items: formData.items
        });
        toast.success('Purchase order updated successfully');
      } else {
        const response = await api.post('/purchases', {
          supplierId: formData.supplierId,
          invoiceNumber: formData.invoiceNumber,
          taxAmount: parseFloat(formData.taxAmount),
          notes: formData.notes,
          items: formData.items
        });
        toast.success('Purchase order created successfully');
        // Pass the new purchase data to onSave for optimistic update
        onSave(response.data);
        // Broadcast purchase creation so other tabs refresh inventory/products
        sendEvent({ type: 'purchase:created', payload: response.data });
      }
      if (purchase) onSave();
    } catch (error: any) {
      toast.error(error.response?.data?.message || 'Failed to save purchase order');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4 z-50">
      <div className="bg-white rounded-lg max-w-4xl w-full max-h-[90vh] overflow-y-auto">
        <div className="p-6 border-b flex justify-between items-center">
          <h2 className="text-xl font-semibold">
            {isViewOnly ? 'View Purchase Order' : (purchase ? 'Edit Purchase Order' : 'New Purchase Order')}
          </h2>
          <button onClick={onClose} className="text-gray-500 hover:text-gray-700">
            <X className="w-6 h-6" />
          </button>
        </div>
        <form onSubmit={handleSubmit} className="p-6 space-y-4">
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Supplier *</label>
              <select
                value={formData.supplierId}
                onChange={(e) => setFormData({ ...formData, supplierId: e.target.value })}
                className="input"
                required
                disabled={isViewOnly}
              >
                <option value="">Select Supplier</option>
                {suppliers.map((sup: any) => (
                  <option key={sup.id} value={sup.id}>{sup.name}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Invoice Number</label>
              <input
                type="text"
                value={formData.invoiceNumber}
                onChange={(e) => setFormData({ ...formData, invoiceNumber: e.target.value })}
                className="input"
                disabled={isViewOnly}
              />
            </div>
          </div>

          <div>
            <div className="flex justify-between items-center mb-2">
              <label className="block text-sm font-medium text-gray-700">Items</label>
              {!isViewOnly && (
                <button type="button" onClick={addItem} className="text-blue-600 hover:text-blue-700 text-sm">
                  + Add Item
                </button>
              )}
            </div>
            {formData.items.map((item: any, index: number) => (
              <div key={index} className="grid grid-cols-12 gap-2 mb-2">
                <div className="col-span-5">
                  <select
                    value={item.productId}
                    onChange={(e) => updateItem(index, 'productId', e.target.value)}
                    className="input"
                    required
                    disabled={isViewOnly}
                  >
                    <option value="">Select Product</option>
                    {products.map((prod: any) => (
                      <option key={prod.id} value={prod.id}>{prod.product_name}</option>
                    ))}
                  </select>
                </div>
                <div className="col-span-3">
                  <input
                    type="number"
                    placeholder="Qty"
                    value={item.quantity}
                    onChange={(e) => updateItem(index, 'quantity', parseInt(e.target.value))}
                    className="input"
                    min="1"
                    required
                    disabled={isViewOnly}
                  />
                </div>
                <div className="col-span-3">
                  <input
                    type="number"
                    placeholder="Cost"
                    value={item.costPrice}
                    onChange={(e) => updateItem(index, 'costPrice', parseFloat(e.target.value))}
                    className="input"
                    step="0.01"
                    required
                    disabled={isViewOnly}
                  />
                </div>
                {!isViewOnly && (
                  <div className="col-span-1">
                    <button
                      type="button"
                      onClick={() => removeItem(index)}
                      className="p-2 text-red-600 hover:bg-red-50 rounded"
                    >
                      <X className="w-4 h-4" />
                    </button>
                  </div>
                )}
              </div>
            ))}
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Tax Amount</label>
              <input
                type="number"
                step="0.01"
                value={formData.taxAmount}
                onChange={(e) => setFormData({ ...formData, taxAmount: e.target.value })}
                className="input"
                disabled={isViewOnly}
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Notes</label>
              <input
                type="text"
                value={formData.notes}
                onChange={(e) => setFormData({ ...formData, notes: e.target.value })}
                className="input"
                disabled={isViewOnly}
              />
            </div>
          </div>

          <div className="flex justify-end space-x-3 pt-4">
            <button type="button" onClick={onClose} className="btn btn-secondary">
              {isViewOnly ? 'Close' : 'Cancel'}
            </button>
            {!isViewOnly && (
              <button type="submit" disabled={loading} className="btn btn-primary disabled:opacity-50">
                {loading ? 'Saving...' : (purchase ? 'Update Purchase' : 'Create Purchase')}
              </button>
            )}
          </div>
        </form>
      </div>
    </div>
  );
};
