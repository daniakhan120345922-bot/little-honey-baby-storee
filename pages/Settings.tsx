import { useEffect, useState } from 'react';
import api from '../lib/api';
import toast from 'react-hot-toast';
import { Save, Database, Bell, Palette, Download, Upload, Printer } from 'lucide-react';

import { useSettings } from '../store/settingsContext';

const Settings = () => {
  const ctx = useSettings();
  const [settings, setSettings] = useState<any>(ctx.settings || {});
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [backupLoading, setBackupLoading] = useState(false);

  useEffect(() => {
    fetchSettings();
  }, []);

  const fetchSettings = async () => {
    try {
      const response = await api.get('/settings');
      setSettings(response.data);
    } catch (error) {
      console.error('Error fetching settings:', error);
      // Use mock data for preview
      setSettings({
        store_name: 'Little Honey Baby Store',
        store_address: '123 Main Street, City',
        store_phone: '9876543210',
        store_email: 'contact@littlehoney.com',
        tax_rate: 10,
        currency: 'INR',
        low_stock_alert: true,
        low_stock_threshold: 10,
        enable_notifications: true,
        backup_enabled: true,
        backup_frequency: 'daily',
        dark_mode: 'false',
        auto_print: true,
        receipt_width: '80mm',
        show_logo: true,
        show_customer_details: true,
        show_tax: true
      });
    } finally {
      setLoading(false);
    }
  };

  const handleSave = async () => {
    setSaving(true);
    try {
      await api.post('/settings/bulk', { settings });
      toast.success('Settings saved successfully');
      // Update global settings so other pages pick up changes immediately
      try {
        ctx.setSettings(settings);
      } catch (err) {
        // ignore
      }
    } catch (error) {
      console.error('Error saving settings:', error);
      toast.error('Failed to save settings');
    } finally {
      setSaving(false);
    }
  };

  const handleExportBackup = async () => {
    setBackupLoading(true);
    try {
      const response = await api.get('/settings/backup/export', {
        responseType: 'blob'
      });

      const url = window.URL.createObjectURL(new Blob([response.data]));
      const link = document.createElement('a');
      link.href = url;
      link.setAttribute('download', `backup_${new Date().toISOString().split('T')[0]}.json`);
      document.body.appendChild(link);
      link.click();
      link.remove();
      window.URL.revokeObjectURL(url);

      toast.success('Backup exported successfully');
    } catch (error) {
      console.error('Error exporting backup:', error);
      toast.error('Failed to export backup');
    } finally {
      setBackupLoading(false);
    }
  };

  const handleRestoreBackup = async () => {
    const input = document.createElement('input');
    input.type = 'file';
    input.accept = '.json';
    input.onchange = async (e: any) => {
      const file = e.target.files[0];
      if (!file) return;

      setBackupLoading(true);
      try {
        const text = await file.text();
        const backup = JSON.parse(text);

        await api.post('/settings/restore', { backup });

        toast.success('Backup restored successfully');
      } catch (error) {
        console.error('Error restoring backup:', error);
        toast.error('Failed to restore backup');
      } finally {
        setBackupLoading(false);
      }
    };
    input.click();
  };

  if (loading) {
    return <div className="flex items-center justify-center h-64">Loading...</div>;
  }

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <h2 className="text-2xl font-bold text-gray-900">Settings</h2>
        <button onClick={handleSave} disabled={saving} className="btn btn-primary flex items-center disabled:opacity-50">
          <Save className="w-5 h-5 mr-2" />
          {saving ? 'Saving...' : 'Save Settings'}
        </button>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="card">
          <div className="flex items-center mb-4">
            <Database className="w-5 h-5 text-primary-600 mr-2" />
            <h3 className="text-lg font-semibold">Store Information</h3>
          </div>
          <div className="space-y-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Store Name</label>
              <input
                type="text"
                value={settings.store_name || ''}
                onChange={(e) => setSettings({ ...settings, store_name: e.target.value })}
                className="input"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Address</label>
              <input
                type="text"
                value={settings.store_address || ''}
                onChange={(e) => setSettings({ ...settings, store_address: e.target.value })}
                className="input"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Phone</label>
              <input
                type="text"
                value={settings.store_phone || ''}
                onChange={(e) => setSettings({ ...settings, store_phone: e.target.value })}
                className="input"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Email</label>
              <input
                type="email"
                value={settings.store_email || ''}
                onChange={(e) => setSettings({ ...settings, store_email: e.target.value })}
                className="input"
              />
            </div>
          </div>
        </div>

        <div className="card">
          <div className="flex items-center mb-4">
            <Palette className="w-5 h-5 text-primary-600 mr-2" />
            <h3 className="text-lg font-semibold">Appearance</h3>
          </div>
          <div className="space-y-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Currency</label>
              <input
                type="text"
                value={settings.currency || 'PKR'}
                onChange={(e) => setSettings({ ...settings, currency: e.target.value })}
                className="input"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Tax Rate (%)</label>
              <input
                type="number"
                step="0.1"
                value={settings.tax_rate || '0'}
                onChange={(e) => setSettings({ ...settings, tax_rate: e.target.value })}
                className="input"
              />
            </div>
            <div className="flex items-center justify-between">
              <label className="text-sm font-medium text-gray-700">Dark Mode</label>
              <input
                type="checkbox"
                checked={settings.dark_mode === 'true'}
                onChange={(e) => setSettings({ ...settings, dark_mode: e.target.checked.toString() })}
                className="w-5 h-5"
              />
            </div>
          </div>
        </div>

        <div className="card">
          <div className="flex items-center mb-4">
            <Bell className="w-5 h-5 text-primary-600 mr-2" />
            <h3 className="text-lg font-semibold">Notifications</h3>
          </div>
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <label className="text-sm font-medium text-gray-700">Low Stock Alerts</label>
              <input
                type="checkbox"
                checked={settings.low_stock_alert === true || settings.low_stock_alert === 'true'}
                onChange={(e) => setSettings({ ...settings, low_stock_alert: e.target.checked })}
                className="w-5 h-5"
              />
            </div>
            <div className="flex items-center justify-between">
              <label className="text-sm font-medium text-gray-700">Enable Notifications</label>
              <input
                type="checkbox"
                checked={settings.enable_notifications === true || settings.enable_notifications === 'true'}
                onChange={(e) => setSettings({ ...settings, enable_notifications: e.target.checked })}
                className="w-5 h-5"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Low Stock Threshold</label>
              <input
                type="number"
                value={settings.low_stock_threshold || '5'}
                onChange={(e) => setSettings({ ...settings, low_stock_threshold: e.target.value })}
                className="input"
              />
            </div>
          </div>
        </div>

        <div className="card">
          <div className="flex items-center mb-4">
            <Database className="w-5 h-5 text-primary-600 mr-2" />
            <h3 className="text-lg font-semibold">Backup</h3>
          </div>
          <div className="space-y-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Backup Schedule</label>
              <select
                value={settings.backup_schedule || 'daily'}
                onChange={(e) => setSettings({ ...settings, backup_schedule: e.target.value })}
                className="input"
              >
                <option value="daily">Daily</option>
                <option value="weekly">Weekly</option>
                <option value="monthly">Monthly</option>
              </select>
            </div>
            <div className="flex gap-3">
              <button
                onClick={handleExportBackup}
                disabled={backupLoading}
                className="btn btn-secondary flex-1 flex items-center justify-center disabled:opacity-50"
              >
                <Download className="w-4 h-4 mr-2" />
                {backupLoading ? 'Exporting...' : 'Export Database'}
              </button>
              <button
                onClick={handleRestoreBackup}
                disabled={backupLoading}
                className="btn btn-secondary flex-1 flex items-center justify-center disabled:opacity-50"
              >
                <Upload className="w-4 h-4 mr-2" />
                {backupLoading ? 'Restoring...' : 'Restore Database'}
              </button>
            </div>
          </div>
        </div>

        <div className="card">
          <div className="flex items-center mb-4">
            <Printer className="w-5 h-5 text-primary-600 mr-2" />
            <h3 className="text-lg font-semibold">Print Settings</h3>
          </div>
          <div className="space-y-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Printer Name</label>
              <input
                type="text"
                value={settings.printer_name || ''}
                onChange={(e) => setSettings({ ...settings, printer_name: e.target.value })}
                className="input"
              />
            </div>
            <div className="flex items-center justify-between">
              <label className="text-sm font-medium text-gray-700">Auto Print on Complete Sale</label>
              <input
                type="checkbox"
                checked={settings.auto_print === true || settings.auto_print === 'true'}
                onChange={(e) => setSettings({ ...settings, auto_print: e.target.checked })}
                className="w-5 h-5"
              />
            </div>
            <div className="flex items-center justify-between">
              <label className="text-sm font-medium text-gray-700">Auto Open Cash Drawer</label>
              <input
                type="checkbox"
                checked={settings.auto_open_drawer === true || settings.auto_open_drawer === 'true'}
                onChange={(e) => setSettings({ ...settings, auto_open_drawer: e.target.checked })}
                className="w-5 h-5"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Receipt Header</label>
              <input
                type="text"
                value={settings.receipt_header || ''}
                onChange={(e) => setSettings({ ...settings, receipt_header: e.target.value })}
                className="input"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Footer Message</label>
              <input
                type="text"
                value={settings.receipt_footer || ''}
                onChange={(e) => setSettings({ ...settings, receipt_footer: e.target.value })}
                className="input"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Receipt Width</label>
              <select
                value={settings.receipt_width || '80mm'}
                onChange={(e) => setSettings({ ...settings, receipt_width: e.target.value })}
                className="input"
              >
                <option value="58mm">58mm (Thermal)</option>
                <option value="80mm">80mm (Thermal)</option>
                <option value="a4">A4 (Standard)</option>
              </select>
            </div>
            <div className="flex items-center justify-between">
              <label className="text-sm font-medium text-gray-700">Show Store Logo</label>
              <input
                type="checkbox"
                checked={settings.show_logo === true || settings.show_logo === 'true'}
                onChange={(e) => setSettings({ ...settings, show_logo: e.target.checked })}
                className="w-5 h-5"
              />
            </div>
            <div className="flex items-center justify-between">
              <label className="text-sm font-medium text-gray-700">Show Customer Details</label>
              <input
                type="checkbox"
                checked={settings.show_customer_details === true || settings.show_customer_details === 'true'}
                onChange={(e) => setSettings({ ...settings, show_customer_details: e.target.checked })}
                className="w-5 h-5"
              />
            </div>
            <div className="flex items-center justify-between">
              <label className="text-sm font-medium text-gray-700">Show Tax Information</label>
              <input
                type="checkbox"
                checked={settings.show_tax === true || settings.show_tax === 'true'}
                onChange={(e) => setSettings({ ...settings, show_tax: e.target.checked })}
                className="w-5 h-5"
              />
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default Settings;
