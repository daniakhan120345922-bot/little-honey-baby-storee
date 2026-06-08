import { useEffect, useState } from 'react';
import api from '../lib/api';
import toast from 'react-hot-toast';
import { Search, Printer, Download, X } from 'lucide-react';
import { printReceipt, downloadReceiptPDF } from '../utils/receiptPrinter';
import { formatCurrency } from '../lib/currency';

const SalesHistory = () => {
  const [sales, setSales] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [showReceiptModal, setShowReceiptModal] = useState(false);
  const [selectedSale, setSelectedSale] = useState<any>(null);
  const [printSettings] = useState({
    autoPrint: true,
    receiptWidth: '80mm' as '58mm' | '80mm' | 'a4',
    showLogo: true,
    showCustomerDetails: true,
    showTax: true,
    storePhone: '9876543210',
    storeName: 'Little Honey Baby Store'
  });

  useEffect(() => {
    fetchSales();
  }, [searchTerm]);

  const fetchSales = async () => {
    try {
      const response = await api.get('/sales', { params: { search: searchTerm } });
      setSales(response.data);
    } catch (error) {
      console.error('Error fetching sales:', error);
      // Use mock data for preview with search filter
      const mockSales = [
        { id: '1', sale_number: 'SALE-20240601-0001', customer_name: 'John Smith', sale_date: '2024-06-01T10:30:00', total_amount: 605.00, payment_method: 'cash', cashier_name: 'Admin', items: [] },
        { id: '2', sale_number: 'SALE-20240601-0002', customer_name: 'Sarah Johnson', sale_date: '2024-06-01T11:45:00', total_amount: 1250.00, payment_method: 'card', cashier_name: 'Admin', items: [] },
        { id: '3', sale_number: 'SALE-20240601-0003', customer_name: 'Mike Williams', sale_date: '2024-06-01T14:20:00', total_amount: 890.00, payment_method: 'mobile_wallet', cashier_name: 'Admin', items: [] },
        { id: '4', sale_number: 'SALE-20240601-0004', customer_name: 'Emily Brown', sale_date: '2024-06-01T15:30:00', total_amount: 450.00, payment_method: 'cash', cashier_name: 'Admin', items: [] }
      ];
      
      if (searchTerm) {
        const filtered = mockSales.filter(s => 
          s.sale_number.toLowerCase().includes(searchTerm.toLowerCase()) ||
          s.customer_name.toLowerCase().includes(searchTerm.toLowerCase())
        );
        setSales(filtered);
      } else {
        setSales(mockSales);
      }
    } finally {
      setLoading(false);
    }
  };

  const handleViewReceipt = async (sale: any) => {
    setSelectedSale(sale);
    setShowReceiptModal(true);
  };

  const handlePrintReceipt = async (sale: any) => {
    try {
      const receipt = {
        saleNumber: sale.sale_number,
        date: sale.sale_date,
        customer: sale.customer_name || 'Walk-in Customer',
        items: sale.items || [],
        subtotal: sale.subtotal || sale.total_amount * 0.9,
        discountTotal: sale.discount_amount || 0,
        tax: sale.tax_amount || sale.total_amount * 0.1,
        total: sale.total_amount,
        paymentMethod: sale.payment_method,
        cashier: sale.cashier_name
      };
      
      await printReceipt(receipt, printSettings);
      toast.success('Receipt printed successfully');
    } catch (error) {
      console.error('Print error:', error);
      toast.error('Failed to print receipt');
    }
  };

  const handleDownloadReceipt = async (sale: any) => {
    try {
      const receipt = {
        saleNumber: sale.sale_number,
        date: sale.sale_date,
        customer: sale.customer_name || 'Walk-in Customer',
        items: sale.items || [],
        subtotal: sale.subtotal || sale.total_amount * 0.9,
        discountTotal: sale.discount_amount || 0,
        tax: sale.tax_amount || sale.total_amount * 0.1,
        total: sale.total_amount,
        paymentMethod: sale.payment_method,
        cashier: sale.cashier_name
      };
      
      await downloadReceiptPDF(receipt, printSettings);
      toast.success('Receipt downloaded successfully');
    } catch (error) {
      console.error('Download error:', error);
      toast.error('Failed to download receipt');
    }
  };

  if (loading) {
    return <div className="flex items-center justify-center h-64">Loading...</div>;
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <h2 className="text-2xl font-bold text-gray-900">Sales History</h2>
        <div className="relative flex-1 max-w-md">
          <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 w-5 h-5" />
          <input
            type="text"
            placeholder="Search sales..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="input pl-10"
          />
        </div>
      </div>

      <div className="card overflow-hidden">
        <div className="overflow-x-auto">
          <table className="table">
            <thead>
              <tr>
                <th>Sale Number</th>
                <th>Date</th>
                <th>Customer</th>
                <th>Total</th>
                <th>Payment</th>
                <th>Cashier</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {sales.map((sale) => (
                <tr key={sale.id}>
                  <td className="font-medium">{sale.sale_number}</td>
                  <td>{new Date(sale.sale_date).toLocaleString()}</td>
                  <td>{sale.customer_name || 'Walk-in'}</td>
                  <td className="font-semibold">{formatCurrency(sale.total_amount)}</td>
                  <td className="capitalize">{sale.payment_method.replace('_', ' ')}</td>
                  <td>{sale.cashier_name}</td>
                  <td>
                    <div className="flex gap-2">
                      <button
                        onClick={() => handleViewReceipt(sale)}
                        className="text-blue-600 hover:text-blue-700 text-sm flex items-center"
                      >
                        View
                      </button>
                      <button
                        onClick={() => handlePrintReceipt(sale)}
                        className="text-green-600 hover:text-green-700 text-sm flex items-center gap-1"
                      >
                        <Printer className="w-4 h-4" />
                        Print
                      </button>
                      <button
                        onClick={() => handleDownloadReceipt(sale)}
                        className="text-purple-600 hover:text-purple-700 text-sm flex items-center gap-1"
                      >
                        <Download className="w-4 h-4" />
                        PDF
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        {sales.length === 0 && (
          <div className="text-center py-8 text-gray-500">
            No sales found
          </div>
        )}
      </div>

      {showReceiptModal && selectedSale && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4 z-50">
          <div className="bg-white rounded-lg max-w-md w-full max-h-[90vh] overflow-y-auto">
            <div className="p-6 border-b flex justify-between items-center">
              <h2 className="text-xl font-semibold">Receipt - {selectedSale.sale_number}</h2>
              <button onClick={() => setShowReceiptModal(false)} className="text-gray-500 hover:text-gray-700">
                <X className="w-6 h-6" />
              </button>
            </div>
            <div className="p-6">
              <div className="space-y-2 text-sm">
                <div className="flex justify-between">
                  <span className="text-gray-600">Date:</span>
                  <span>{new Date(selectedSale.sale_date).toLocaleString()}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-gray-600">Customer:</span>
                  <span>{selectedSale.customer_name || 'Walk-in'}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-gray-600">Payment:</span>
                  <span className="capitalize">{selectedSale.payment_method.replace('_', ' ')}</span>
                </div>
                <div className="flex justify-between font-semibold text-lg pt-4 border-t">
                  <span>Total:</span>
                  <span>{formatCurrency(selectedSale.total_amount)}</span>
                </div>
              </div>
              <div className="flex gap-2 mt-6">
                <button
                  onClick={() => handlePrintReceipt(selectedSale)}
                  className="flex-1 bg-blue-500 text-white py-2 rounded-lg hover:bg-blue-600 transition-colors flex items-center justify-center gap-2"
                >
                  <Printer className="w-4 h-4" />
                  Print Receipt
                </button>
                <button
                  onClick={() => handleDownloadReceipt(selectedSale)}
                  className="flex-1 bg-gray-500 text-white py-2 rounded-lg hover:bg-gray-600 transition-colors flex items-center justify-center gap-2"
                >
                  <Download className="w-4 h-4" />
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

export default SalesHistory;
