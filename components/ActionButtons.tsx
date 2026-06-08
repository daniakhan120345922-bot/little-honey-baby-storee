import { Eye, Edit, Trash2, Printer, FileText } from 'lucide-react';
import { useState } from 'react';

interface ActionButtonsProps {
  onView?: () => void;
  onEdit?: () => void;
  onDelete?: () => void;
  onPrint?: () => void;
  onDetails?: () => void;
  loading?: boolean;
  showView?: boolean;
  showEdit?: boolean;
  showDelete?: boolean;
  showPrint?: boolean;
  showDetails?: boolean;
}

const ActionButtons = ({
  onView,
  onEdit,
  onDelete,
  onPrint,
  onDetails,
  loading = false,
  showView = true,
  showEdit = true,
  showDelete = true,
  showPrint = false,
  showDetails = false,
}: ActionButtonsProps) => {
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);

  const handleDeleteClick = () => {
    setShowDeleteConfirm(true);
  };

  const handleDeleteConfirm = () => {
    setShowDeleteConfirm(false);
    if (onDelete) {
      onDelete();
    }
  };

  const handleDeleteCancel = () => {
    setShowDeleteConfirm(false);
  };

  return (
    <>
      <div className="flex items-center gap-1 flex-wrap">
        {showView && onView && (
          <button
            onClick={onView}
            disabled={loading}
            className="p-2 text-blue-600 hover:bg-blue-50 rounded-lg transition-colors disabled:opacity-50"
            title="Details"
          >
            <Eye className="w-4 h-4" />
          </button>
        )}
        {showEdit && onEdit && (
          <button
            onClick={onEdit}
            disabled={loading}
            className="p-2 text-green-600 hover:bg-green-50 rounded-lg transition-colors disabled:opacity-50"
            title="Edit"
          >
            <Edit className="w-4 h-4" />
          </button>
        )}
        {showPrint && onPrint && (
          <button
            onClick={onPrint}
            disabled={loading}
            className="p-2 text-purple-600 hover:bg-purple-50 rounded-lg transition-colors disabled:opacity-50"
            title="Print"
          >
            <Printer className="w-4 h-4" />
          </button>
        )}
        {showDetails && onDetails && (
          <button
            onClick={onDetails}
            disabled={loading}
            className="p-2 text-indigo-600 hover:bg-indigo-50 rounded-lg transition-colors disabled:opacity-50"
            title="Details"
          >
            <FileText className="w-4 h-4" />
          </button>
        )}
        {showDelete && onDelete && (
          <button
            onClick={handleDeleteClick}
            disabled={loading}
            className="p-2 text-red-600 hover:bg-red-50 rounded-lg transition-colors disabled:opacity-50"
            title="Delete"
          >
            <Trash2 className="w-4 h-4" />
          </button>
        )}
      </div>

      {showDeleteConfirm && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4 z-50">
          <div className="bg-white rounded-lg max-w-md w-full p-6">
            <h3 className="text-lg font-semibold text-gray-900 mb-2">Confirm Delete</h3>
            <p className="text-gray-600 mb-6">
              Are you sure you want to delete this item? This action cannot be undone.
            </p>
            <div className="flex justify-end gap-3">
              <button
                onClick={handleDeleteCancel}
                className="btn btn-secondary"
              >
                Cancel
              </button>
              <button
                onClick={handleDeleteConfirm}
                className="btn btn-danger"
              >
                Delete
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
};

export default ActionButtons;
