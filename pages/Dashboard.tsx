import { useEffect, useState } from 'react';
import api from '../lib/api';
import { subscribe } from '../lib/broadcast';
import { 
  DollarSign, 
  Package, 
  AlertTriangle, 
  TrendingUp,
  ShoppingCart
} from 'lucide-react';
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer, BarChart, Bar } from 'recharts';

interface DashboardStats {
  todaySales: number;
  monthlySales: number;
  yearlySales: number;
  totalProducts: number;
  lowStockItems: number;
  pendingPurchases: number;
  todayOrders: number;
  topSellingProducts: any[];
  profitSummary: {
    revenue: number;
    cost: number;
    profit: number;
  };
}

const Dashboard = () => {
  const [stats, setStats] = useState<DashboardStats | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchDashboardStats();
  }, []);

  useEffect(() => {
    const unsub = subscribe((event) => {
      if (!event || !event.type) return;
      if (event.type.startsWith('sale:') || event.type.startsWith('purchase:') || event.type.startsWith('product:') || event.type.startsWith('customer:') || event.type.startsWith('supplier:')) {
        fetchDashboardStats();
      }
    });

    return () => unsub();
  }, []);

  const fetchDashboardStats = async () => {
    try {
      const response = await api.get('/dashboard/stats');
      setStats(response.data);
    } catch (error) {
      console.error('Error fetching dashboard stats:', error);
      // Use mock data for preview
      setStats({
        todaySales: 12500.50,
        monthlySales: 345000.00,
        yearlySales: 4125000.00,
        totalProducts: 156,
        lowStockItems: 12,
        pendingPurchases: 5,
        todayOrders: 45,
        topSellingProducts: [
          { product_name: 'Baby Diapers Premium', sku: 'SKU001', total_sold: 234, total_revenue: 128700.00 },
          { product_name: 'Baby Formula Stage 1', sku: 'SKU002', total_sold: 189, total_revenue: 179550.00 },
          { product_name: 'Baby Wipes 80pcs', sku: 'SKU003', total_sold: 156, total_revenue: 28080.00 },
          { product_name: 'Baby Lotion 200ml', sku: 'SKU004', total_sold: 134, total_revenue: 33500.00 },
          { product_name: 'Baby Shampoo 200ml', sku: 'SKU005', total_sold: 112, total_revenue: 24640.00 }
        ],
        profitSummary: {
          revenue: 12500.50,
          cost: 8500.00,
          profit: 4000.50
        }
      });
    } finally {
      setLoading(false);
    }
  };

  const salesData = [
    { month: 'Jan', sales: 280000 },
    { month: 'Feb', sales: 320000 },
    { month: 'Mar', sales: 290000 },
    { month: 'Apr', sales: 350000 },
    { month: 'May', sales: 345000 },
    { month: 'Jun', sales: 380000 },
  ];

  const topProductsData = stats?.topSellingProducts?.map(p => ({
    name: p.product_name,
    sales: p.total_sold,
    revenue: p.total_revenue
  })) || [];

  if (loading) {
    return (
      <div className="flex items-center justify-center h-screen bg-gray-50">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mx-auto mb-4"></div>
          <p className="text-gray-600">Loading Dashboard...</p>
        </div>
      </div>
    );
  }

  if (!stats) {
    return (
      <div className="flex items-center justify-center h-screen bg-gray-50">
        <p className="text-red-600">Failed to load dashboard data</p>
      </div>
    );
  }

  return (
    <div className="bg-gray-50 min-h-screen p-6">
      {/* Top Summary Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-6">
        <div className="bg-white rounded-xl shadow-md p-6 border-l-4 border-green-500">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm font-medium text-gray-600">Today's Sales</p>
              <p className="text-2xl font-bold text-gray-900 mt-2">₹{stats.todaySales.toFixed(2)}</p>
            </div>
            <div className="bg-green-500 p-3 rounded-full">
              <DollarSign className="w-6 h-6 text-white" />
            </div>
          </div>
        </div>

        <div className="bg-white rounded-xl shadow-md p-6 border-l-4 border-blue-500">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm font-medium text-gray-600">Monthly Sales</p>
              <p className="text-2xl font-bold text-gray-900 mt-2">₹{stats.monthlySales.toFixed(2)}</p>
            </div>
            <div className="bg-blue-500 p-3 rounded-full">
              <TrendingUp className="w-6 h-6 text-white" />
            </div>
          </div>
        </div>

        <div className="bg-white rounded-xl shadow-md p-6 border-l-4 border-purple-500">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm font-medium text-gray-600">Yearly Sales</p>
              <p className="text-2xl font-bold text-gray-900 mt-2">₹{stats.yearlySales.toFixed(2)}</p>
            </div>
            <div className="bg-purple-500 p-3 rounded-full">
              <DollarSign className="w-6 h-6 text-white" />
            </div>
          </div>
        </div>

        <div className="bg-white rounded-xl shadow-md p-6 border-l-4 border-orange-500">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm font-medium text-gray-600">Total Products</p>
              <p className="text-2xl font-bold text-gray-900 mt-2">{stats.totalProducts}</p>
            </div>
            <div className="bg-orange-500 p-3 rounded-full">
              <Package className="w-6 h-6 text-white" />
            </div>
          </div>
        </div>
      </div>

      {/* Second Row */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-6">
        <div className="bg-white rounded-xl shadow-md p-6 border-l-4 border-red-500">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm font-medium text-gray-600">Low Stock Products</p>
              <p className="text-2xl font-bold text-gray-900 mt-2">{stats.lowStockItems}</p>
            </div>
            <div className="bg-red-500 p-3 rounded-full">
              <AlertTriangle className="w-6 h-6 text-white" />
            </div>
          </div>
        </div>

        <div className="bg-white rounded-xl shadow-md p-6 border-l-4 border-yellow-500">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm font-medium text-gray-600">Pending Purchases</p>
              <p className="text-2xl font-bold text-gray-900 mt-2">{stats.pendingPurchases}</p>
            </div>
            <div className="bg-yellow-500 p-3 rounded-full">
              <ShoppingCart className="w-6 h-6 text-white" />
            </div>
          </div>
        </div>

        <div className="bg-white rounded-xl shadow-md p-6 border-l-4 border-indigo-500">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm font-medium text-gray-600">Today's Orders</p>
              <p className="text-2xl font-bold text-gray-900 mt-2">{stats.todayOrders}</p>
            </div>
            <div className="bg-indigo-500 p-3 rounded-full">
              <ShoppingCart className="w-6 h-6 text-white" />
            </div>
          </div>
        </div>

        <div className="bg-white rounded-xl shadow-md p-6 border-l-4 border-green-600">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm font-medium text-gray-600">Profit</p>
              <p className="text-2xl font-bold text-gray-900 mt-2">₹{stats.profitSummary?.profit?.toFixed(2) || '0.00'}</p>
            </div>
            <div className="bg-green-600 p-3 rounded-full">
              <TrendingUp className="w-6 h-6 text-white" />
            </div>
          </div>
        </div>
      </div>

      {/* Charts */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mb-6">
        <div className="bg-white rounded-xl shadow-md p-6">
          <h3 className="text-lg font-bold text-gray-900 mb-4">Sales Trend</h3>
          <ResponsiveContainer width="100%" height={300}>
            <LineChart data={salesData}>
              <CartesianGrid strokeDasharray="3 3" />
              <XAxis dataKey="month" />
              <YAxis />
              <Tooltip />
              <Legend />
              <Line type="monotone" dataKey="sales" stroke="#3b82f6" strokeWidth={2} />
            </LineChart>
          </ResponsiveContainer>
        </div>

        <div className="bg-white rounded-xl shadow-md p-6">
          <h3 className="text-lg font-bold text-gray-900 mb-4">Monthly Revenue</h3>
          <ResponsiveContainer width="100%" height={300}>
            <BarChart data={salesData}>
              <CartesianGrid strokeDasharray="3 3" />
              <XAxis dataKey="month" />
              <YAxis />
              <Tooltip />
              <Legend />
              <Bar dataKey="sales" fill="#3b82f6" />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>

      {/* Top Selling Products */}
      <div className="bg-white rounded-xl shadow-md p-6">
        <h3 className="text-lg font-bold text-gray-900 mb-4">Top Selling Products</h3>
        {stats.topSellingProducts.length > 0 ? (
          <ResponsiveContainer width="100%" height={300}>
            <BarChart data={topProductsData}>
              <CartesianGrid strokeDasharray="3 3" />
              <XAxis dataKey="name" />
              <YAxis />
              <Tooltip />
              <Legend />
              <Bar dataKey="sales" fill="#10b981" name="Units Sold" />
            </BarChart>
          </ResponsiveContainer>
        ) : (
          <p className="text-gray-600 text-center py-4">No sales data available</p>
        )}
      </div>
    </div>
  );
};

export default Dashboard;
