import { useState } from 'react';
import api from '../lib/api';
import toast from 'react-hot-toast';
import { FileText, Download, Calendar } from 'lucide-react';

const Reports = () => {
  const [reportType, setReportType] = useState('sales');
  const [startDate, setStartDate] = useState(new Date(new Date().setDate(new Date().getDate() - 30)).toISOString().split('T')[0]);
  const [endDate, setEndDate] = useState(new Date().toISOString().split('T')[0]);
  const [loading, setLoading] = useState(false);
  const [reportData, setReportData] = useState<any>(null);

  const reportTypes = [
    { value: 'sales', label: 'Sales Report' },
    { value: 'product-sales', label: 'Product Sales Report' },
    { value: 'profit-loss', label: 'Profit & Loss Report' },
    { value: 'inventory', label: 'Inventory Report' },
    { value: 'cashier', label: 'Cashier Report' },
  ];

  const handleGenerateReport = async () => {
    setLoading(true);
    try {
      const response = await api.get(`/reports/${reportType}`, {
        params: { startDate, endDate }
      });
      setReportData(response.data);
      toast.success('Report generated successfully');
    } catch (error: any) {
      toast.error(error.response?.data?.message || 'Failed to generate report');
    } finally {
      setLoading(false);
    }
  };

  const handleExportExcel = async () => {
    setLoading(true);
    try {
      const response = await api.get(`/reports/export/excel`, {
        params: { reportType, startDate, endDate },
        responseType: 'blob'
      });

      // Create download link
      const url = window.URL.createObjectURL(new Blob([response.data]));
      const link = document.createElement('a');
      link.href = url;
      link.setAttribute('download', `${reportType}_report.xlsx`);
      document.body.appendChild(link);
      link.click();
      link.remove();
      window.URL.revokeObjectURL(url);

      toast.success('Report exported successfully');
    } catch (error: any) {
      toast.error('Failed to export report');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="space-y-6">
      <h2 className="text-2xl font-bold text-gray-900">Reports</h2>

      <div className="card">
        <h3 className="text-lg font-semibold text-gray-900 mb-4">Generate Report</h3>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Report Type</label>
            <select
              value={reportType}
              onChange={(e) => setReportType(e.target.value)}
              className="input"
            >
              {reportTypes.map((type) => (
                <option key={type.value} value={type.value}>
                  {type.label}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Start Date</label>
            <input
              type="date"
              value={startDate}
              onChange={(e) => setStartDate(e.target.value)}
              className="input"
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">End Date</label>
            <input
              type="date"
              value={endDate}
              onChange={(e) => setEndDate(e.target.value)}
              className="input"
            />
          </div>
        </div>
        <div className="flex gap-3">
          <button onClick={handleGenerateReport} disabled={loading} className="btn btn-primary flex items-center disabled:opacity-50">
            <FileText className="w-5 h-5 mr-2" />
            {loading ? 'Generating...' : 'Generate Report'}
          </button>
          <button onClick={handleExportExcel} disabled={loading} className="btn btn-secondary flex items-center disabled:opacity-50">
            <Download className="w-5 h-5 mr-2" />
            {loading ? 'Exporting...' : 'Export to Excel'}
          </button>
        </div>
      </div>

      {reportData && (
        <div className="card">
          <h3 className="text-lg font-semibold text-gray-900 mb-4">Report Results</h3>
          <div className="overflow-x-auto">
            <table className="table">
              <thead>
                <tr>
                  {Object.keys(reportData[0] || {}).map((key) => (
                    <th key={key} className="capitalize">{key.replace(/_/g, ' ')}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {Array.isArray(reportData) ? reportData.map((row: any, index: number) => (
                  <tr key={index}>
                    {Object.values(row).map((value: any, i: number) => (
                      <td key={i}>{typeof value === 'number' && value % 1 !== 0 ? value.toFixed(2) : value}</td>
                    ))}
                  </tr>
                )) : (
                  <tr>
                    {Object.entries(reportData).map(([key, value]: [string, any]) => (
                      <td key={key}>{typeof value === 'number' && value % 1 !== 0 ? value.toFixed(2) : value}</td>
                    ))}
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {reportTypes.map((type) => (
          <div
            key={type.value}
            className="card cursor-pointer hover:shadow-lg transition-shadow"
            onClick={() => setReportType(type.value)}
          >
            <div className="flex items-center justify-between mb-4">
              <FileText className="w-8 h-8 text-primary-600" />
              <Calendar className="w-5 h-5 text-gray-400" />
            </div>
            <h4 className="font-semibold text-gray-900">{type.label}</h4>
            <p className="text-sm text-gray-600 mt-2">
              Generate detailed {type.label.toLowerCase()}
            </p>
          </div>
        ))}
      </div>
    </div>
  );
};

export default Reports;
