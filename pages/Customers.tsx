import { useEffect, useState } from 'react';
import api from '../lib/api';
import toast from 'react-hot-toast';
import { Plus, Search, X } from 'lucide-react';
import ActionButtons from '../components/ActionButtons';
import { sendEvent, subscribe } from '../lib/broadcast';
import useDebounce from '../hooks/useDebounce';
import { formatCurrency } from '../lib/currency';

const Customers = () => {
  const [customers, setCustomers] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const debouncedSearchTerm = useDebounce(searchTerm, 300);
  const [showModal, setShowModal] = useState(false);
  const [showHistoryModal, setShowHistoryModal] = useState(false);
  const [editingCustomer, setEditingCustomer] = useState<any>(null);
  const [selectedCustomer, setSelectedCustomer] = useState<any>(null);
  const [purchaseHistory, setPurchaseHistory] = useState<any[]>([]);

  useEffect(() => {
    fetchCustomers();
    const unsub = subscribe((event) => {
      if (event.type && event.type.startsWith('customer:')) {
        fetchCustomers();
      }
    });

    return () => unsub();
  }, [debouncedSearchTerm]);

  const fetchCustomers = async () => {
    try {
      const response = await api.get('/customers', { params: { search: debouncedSearchTerm } });
      setCustomers(response.data);
    } catch (error) {
      console.error('Error fetching customers:', error);
      // Use mock data for preview with search filter
      const mockCustomers = [
        { id: '1', name: 'John Smith', phone: '9876543210', email: 'john@email.com', loyalty_points: 1250, credit_balance: 0 },
        { id: '2', name: 'Sarah Johnson', phone: '9876543211', email: 'sarah@email.com', loyalty_points: 890, credit_balance: 500 },
        { id: '3', name: 'Mike Williams', phone: '9876543212', email: 'mike@email.com', loyalty_points: 2100, credit_balance: 0 },
        { id: '4', name: 'Emily Brown', phone: '9876543213', email: 'emily@email.com', loyalty_points: 450, credit_balance: 1200 }
      ];

      if (debouncedSearchTerm) {
        const filtered = mockCustomers.filter(c =>
          c.name.toLowerCase().includes(debouncedSearchTerm.toLowerCase()) ||
          c.phone.toLowerCase().includes(debouncedSearchTerm.toLowerCase()) ||
          c.email.toLowerCase().includes(debouncedSearchTerm.toLowerCase())
        );
        setCustomers(filtered);
      } else {
        setCustomers(mockCustomers);
      }
    } finally {
      setLoading(false);
    }
  };

  const handleDelete = async (id: string) => {
    // Optimistic update - remove from UI immediately
    const previousCustomers = [...customers];
    setCustomers(customers.filter(c => c.id !== id));
    
    try {
      await api.delete(`/customers/${id}`);
      toast.success('Customer deleted successfully');
    } catch (error) {
      toast.error('Failed to delete customer');
      // Revert optimistic update on error
      setCustomers(previousCustomers);
    }
  };

  const handleEdit = (customer: any) => {
    setEditingCustomer(customer);
    setShowModal(true);
  };

  const handleViewHistory = async (customer: any) => {
    setSelectedCustomer(customer);
    setShowHistoryModal(true);
    try {
      const response = await api.get(`/customers/${customer.id}/history`);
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
            placeholder="Search customers..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="input pl-10"
          />
        </div>
        <button onClick={() => { setEditingCustomer(null); setShowModal(true); }} className="btn btn-primary flex items-center">
          <Plus className="w-5 h-5 mr-2" />
          Add Customer
        </button>
      </div>

      {/* Recently Added Section */}
      {!searchTerm && customers.length > 0 && (
        <div className="card">
          <h3 className="text-lg font-semibold mb-4">Recently Added</h3>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {customers.slice(0, 3).map((customer) => (
              <div key={customer.id} className="bg-gray-50 rounded-lg p-4 hover:bg-gray-100 transition-colors">
                <div className="flex justify-between items-start">
                  <div>
                    <p className="font-medium">{customer.name}</p>
                    <p className="text-sm text-gray-600">{customer.phone || 'No phone'}</p>
                  </div>
                  <span className="text-xs text-gray-400">
                    {customer.created_at ? new Date(customer.created_at).toLocaleDateString() : 'New'}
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
                <th>Loyalty Points</th>
                <th>Credit Balance</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {customers.map((customer) => (
                <tr key={customer.id}>
                  <td className="font-medium">{customer.name}</td>
                  <td>{customer.phone || '-'}</td>
                  <td>{customer.email || '-'}</td>
                  <td>{customer.loyalty_points || 0}</td>
                  <td>{formatCurrency(customer.credit_balance || 0)}</td>
                  <td>
                    <ActionButtons
                      onView={() => handleViewHistory(customer)}
                      onEdit={() => handleEdit(customer)}
                      onDelete={() => handleDelete(customer.id)}
                      showPrint={false}
                      showDetails={false}
                    />
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        {customers.length === 0 && (
          <div className="text-center py-8 text-gray-500">
            No customers found
          </div>
        )}
      </div>

      {showModal && (
        <CustomerModal
          customer={editingCustomer}
          onClose={() => {
            setShowModal(false);
            setEditingCustomer(null);
          }}
          onSave={(newCustomer?: any) => {
            setShowModal(false);
            setEditingCustomer(null);
            // Optimistic update for create
            if (newCustomer && !editingCustomer) {
              setCustomers([newCustomer, ...customers]);
            } else {
              fetchCustomers();
            }
          }}
        />
      )}

      {showHistoryModal && (
        <HistoryModal
          customer={selectedCustomer}
          purchaseHistory={purchaseHistory}
          onClose={() => {
            setShowHistoryModal(false);
            setSelectedCustomer(null);
            setPurchaseHistory([]);
          }}
        />
      )}
    </div>
  );
};

export default Customers;

const CustomerModal = ({ customer, onClose, onSave }: any) => {
  const [formData, setFormData] = useState({
    name: customer?.name || '',
    phone: customer?.phone || '',
    email: customer?.email || '',
    address: customer?.address || ''
  });
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    try {
      if (customer) {
        await api.put(`/customers/${customer.id}`, formData);
        toast.success('Customer updated successfully');
      } else {
        const response = await api.post('/customers', formData);
        toast.success('Customer created successfully');
        // Pass the new customer data to onSave for optimistic update
        onSave(response.data);
        // Broadcast customer creation
        sendEvent({ type: 'customer:created', payload: response.data });
      }
      if (customer) onSave();
    } catch (error: any) {
      toast.error(error.response?.data?.message || 'Failed to save customer');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4 z-50">
      <div className="bg-white rounded-lg max-w-md w-full">
        <div className="p-6 border-b">
          <h2 className="text-xl font-semibold">
            {customer ? 'Edit Customer' : 'Add New Customer'}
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
              {loading ? 'Saving...' : 'Save Customer'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

const HistoryModal = ({ customer, purchaseHistory, onClose }: any) => {
  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4 z-50">
      <div className="bg-white rounded-lg max-w-2xl w-full max-h-[90vh] overflow-y-auto">
        <div className="p-6 border-b flex justify-between items-center">
          <h2 className="text-xl font-semibold">Purchase History - {customer?.name}</h2>
          <button onClick={onClose} className="text-gray-500 hover:text-gray-700">
            <X className="w-6 h-6" />
          </button>
        </div>
        <div className="p-6">
          {purchaseHistory.length === 0 ? (
            <p className="text-gray-500 text-center py-4">No purchase history found</p>
          ) : (
            <div className="space-y-3">
              {purchaseHistory.map((sale: any) => (
                <div key={sale.id} className="bg-gray-50 rounded-lg p-4">
                  <div className="flex justify-between items-start">
                    <div>
                      <p className="font-medium">{sale.sale_number}</p>
                      <p className="text-sm text-gray-600">{new Date(sale.sale_date).toLocaleDateString()}</p>
                    </div>
                    <p className="font-bold text-green-600">{formatCurrency(sale.total_amount || 0)}</p>
                  </div>
                  <div className="mt-2 text-sm text-gray-600">
                    Items: {sale.item_count || 0}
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
