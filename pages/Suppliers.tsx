import { useEffect, useState } from 'react';
import api from '../lib/api';
import toast from 'react-hot-toast';
import { Plus, Search, X } from 'lucide-react';
import ActionButtons from '../components/ActionButtons';
import useDebounce from '../hooks/useDebounce';
import { sendEvent, subscribe } from '../lib/broadcast';
import { formatCurrency } from '../lib/currency';

const Suppliers = () => {
  const [suppliers, setSuppliers] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const debouncedSearchTerm = useDebounce(searchTerm, 300);
  const [showModal, setShowModal] = useState(false);
  const [showHistoryModal, setShowHistoryModal] = useState(false);
  const [editingSupplier, setEditingSupplier] = useState<any>(null);
  const [selectedSupplier, setSelectedSupplier] = useState<any>(null);
  const [purchaseHistory, setPurchaseHistory] = useState<any[]>([]);

  useEffect(() => {
    fetchSuppliers();
    const unsub = subscribe((event) => {
      if (event.type && event.type.startsWith('supplier:')) {
        fetchSuppliers();
      }
    });

    return () => unsub();
  }, [debouncedSearchTerm]);

  const fetchSuppliers = async () => {
    try {
      const response = await api.get('/suppliers', { params: { search: debouncedSearchTerm } });
      setSuppliers(response.data);
    } catch (error) {
      console.error('Error fetching suppliers:', error);
      // Use mock data for preview with search filter
      const mockSuppliers = [
        { id: '1', name: 'Baby Products Ltd', phone: '9876543210', email: 'contact@babyproducts.com', outstanding_balance: 5000 },
        { id: '2', name: 'Kids World', phone: '9876543211', email: 'info@kidsworld.com', outstanding_balance: 0 },
        { id: '3', name: 'Baby Care Co', phone: '9876543212', email: 'sales@babycare.com', outstanding_balance: 12000 },
        { id: '4', name: 'Infant Supplies', phone: '9876543213', email: 'orders@infantsupplies.com', outstanding_balance: 3500 }
      ];

      if (debouncedSearchTerm) {
        const filtered = mockSuppliers.filter(s =>
          s.name.toLowerCase().includes(debouncedSearchTerm.toLowerCase()) ||
          s.phone.toLowerCase().includes(debouncedSearchTerm.toLowerCase()) ||
          s.email.toLowerCase().includes(debouncedSearchTerm.toLowerCase())
        );
        setSuppliers(filtered);
      } else {
        setSuppliers(mockSuppliers);
      }
    } finally {
      setLoading(false);
    }
  };

  const handleDelete = async (id: string) => {
    // Optimistic update - remove from UI immediately
    const previousSuppliers = [...suppliers];
    setSuppliers(suppliers.filter(s => s.id !== id));
    
    try {
      await api.delete(`/suppliers/${id}`);
      toast.success('Supplier deleted successfully');
    } catch (error) {
      toast.error('Failed to delete supplier');
      // Revert optimistic update on error
      setSuppliers(previousSuppliers);
    }
  };

  const handleEdit = (supplier: any) => {
    setEditingSupplier(supplier);
    setShowModal(true);
  };

  const handleViewHistory = async (supplier: any) => {
    setSelectedSupplier(supplier);
    setShowHistoryModal(true);
    try {
      const response = await api.get(`/suppliers/${supplier.id}/history`);
      setPurchaseHistory(response.data);
    } catch (error) {
      console.error('Error fetching purchase history:', error);
      setPurchaseHistory([]);
    }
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
            placeholder="Search suppliers..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="input pl-10"
          />
        </div>
        <button onClick={() => { setEditingSupplier(null); setShowModal(true); }} className="btn btn-primary flex items-center">
          <Plus className="w-5 h-5 mr-2" />
          Add Supplier
        </button>
      </div>

      {/* Recently Added Section */}
      {!searchTerm && suppliers.length > 0 && (
        <div className="card">
          <h3 className="text-lg font-semibold mb-4">Recently Added</h3>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {suppliers.slice(0, 3).map((supplier) => (
              <div key={supplier.id} className="bg-gray-50 rounded-lg p-4 hover:bg-gray-100 transition-colors">
                <div className="flex justify-between items-start">
                  <div>
                    <p className="font-medium">{supplier.name}</p>
                    <p className="text-sm text-gray-600">{supplier.phone || 'No phone'}</p>
                  </div>
                  <span className="text-xs text-gray-400">
                    {supplier.created_at ? new Date(supplier.created_at).toLocaleDateString() : 'New'}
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
                <th>Name</th>
                <th>Phone</th>
                <th>Email</th>
                <th>Outstanding Balance</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {suppliers.map((supplier) => (
                <tr key={supplier.id}>
                  <td className="font-medium">{supplier.name}</td>
                  <td>{supplier.phone || '-'}</td>
                  <td>{supplier.email || '-'}</td>
                  <td>{formatCurrency(supplier.outstanding_balance || 0)}</td>
                  <td>
                    <ActionButtons
                      onView={() => handleViewHistory(supplier)}
                      onEdit={() => handleEdit(supplier)}
                      onDelete={() => handleDelete(supplier.id)}
                      showPrint={false}
                      showDetails={false}
                    />
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        {suppliers.length === 0 && (
          <div className="text-center py-8 text-gray-500">
            No suppliers found
          </div>
        )}
      </div>

      {showModal && (
        <SupplierModal
          supplier={editingSupplier}
          onClose={() => {
            setShowModal(false);
            setEditingSupplier(null);
          }}
          onSave={(newSupplier?: any) => {
            setShowModal(false);
            setEditingSupplier(null);
            // Optimistic update for create
            if (newSupplier && !editingSupplier) {
              setSuppliers([newSupplier, ...suppliers]);
            } else {
              fetchSuppliers();
            }
          }}
        />
      )}

      {showHistoryModal && (
        <HistoryModal
          supplier={selectedSupplier}
          purchaseHistory={purchaseHistory}
          onClose={() => {
            setShowHistoryModal(false);
            setSelectedSupplier(null);
            setPurchaseHistory([]);
          }}
        />
      )}
    </div>
  );
};

export default Suppliers;

const SupplierModal = ({ supplier, onClose, onSave }: any) => {
  const [formData, setFormData] = useState({
    name: supplier?.name || '',
    phone: supplier?.phone || '',
    email: supplier?.email || '',
    address: supplier?.address || ''
  });
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    try {
      if (supplier) {
        await api.put(`/suppliers/${supplier.id}`, formData);
        toast.success('Supplier updated successfully');
      } else {
        const response = await api.post('/suppliers', formData);
        toast.success('Supplier created successfully');
        // Pass the new supplier data to onSave for optimistic update
        onSave(response.data);
        // Broadcast supplier creation
        sendEvent({ type: 'supplier:created', payload: response.data });
      }
      if (supplier) onSave();
    } catch (error: any) {
      toast.error(error.response?.data?.message || 'Failed to save supplier');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4 z-50">
      <div className="bg-white rounded-lg max-w-md w-full">
        <div className="p-6 border-b">
          <h2 className="text-xl font-semibold">
            {supplier ? 'Edit Supplier' : 'Add New Supplier'}
          </h2>
        </div>
        <form onSubmit={handleSubmit} className="p-6 space-y-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Name *</label>
            <input
              type="text"
              value={formData.name}
              onChange={(e) => setFormData({ ...formData, name: e.target.value })}
              className="input"
              required
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Phone</label>
            <input
              type="tel"
              value={formData.phone}
              onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
              className="input"
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Email</label>
            <input
              type="email"
              value={formData.email}
              onChange={(e) => setFormData({ ...formData, email: e.target.value })}
              className="input"
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Address</label>
            <input
              type="text"
              value={formData.address}
              onChange={(e) => setFormData({ ...formData, address: e.target.value })}
              className="input"
            />
          </div>
          <div className="flex justify-end space-x-3 pt-4">
            <button type="button" onClick={onClose} className="btn btn-secondary">
              Cancel
            </button>
            <button type="submit" disabled={loading} className="btn btn-primary disabled:opacity-50">
              {loading ? 'Saving...' : 'Save Supplier'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

const HistoryModal = ({ supplier, purchaseHistory, onClose }: any) => {
  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4 z-50">
      <div className="bg-white rounded-lg max-w-2xl w-full max-h-[90vh] overflow-y-auto">
        <div className="p-6 border-b flex justify-between items-center">
          <h2 className="text-xl font-semibold">Purchase History - {supplier?.name}</h2>
          <button onClick={onClose} className="text-gray-500 hover:text-gray-700">
            <X className="w-6 h-6" />
          </button>
        </div>
        <div className="p-6">
          {purchaseHistory.length === 0 ? (
            <p className="text-gray-500 text-center py-4">No purchase history found</p>
          ) : (
            <div className="space-y-3">
              {purchaseHistory.map((purchase: any) => (
                <div key={purchase.id} className="bg-gray-50 rounded-lg p-4">
                  <div className="flex justify-between items-start">
                    <div>
                      <p className="font-medium">{purchase.purchase_number}</p>
                      <p className="text-sm text-gray-600">{new Date(purchase.purchase_date).toLocaleDateString()}</p>
                    </div>
                    <p className="font-bold text-green-600">{formatCurrency(purchase.total_amount || 0)}</p>
                  </div>
                  <div className="mt-2 text-sm text-gray-600">
                    Items: {purchase.item_count || 0}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
