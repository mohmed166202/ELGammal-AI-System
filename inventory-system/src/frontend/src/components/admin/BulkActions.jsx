import React, { useState } from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { 
  Trash2, 
  Edit, 
  Download, 
  RefreshCw,
  AlertCircle,
  CheckCircle,
  X
} from '../icons/CustomIcons'
import { productsApi } from '../../services/api'
import { formatNumber } from '../../utils/helpers'

export function BulkActions() {
  const [selectedProducts, setSelectedProducts] = useState([])
  const [showConfirmModal, setShowConfirmModal] = useState(false)
  const [actionType, setActionType] = useState('')
  const [bulkUpdateData, setBulkUpdateData] = useState({})

  const queryClient = useQueryClient()

  const { data: products, isLoading } = useQuery({
    queryKey: ['products-bulk'],
    queryFn: () => productsApi.getProducts({ size: 1000 }),
  })

  const bulkUpdateMutation = useMutation({
    mutationFn: async ({ productIds, data }) => {
      const promises = productIds.map(id => productsApi.updateProduct(id, data))
      return Promise.all(promises)
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['products-bulk'] })
      setSelectedProducts([])
      setShowConfirmModal(false)
    },
  })

  const bulkDeleteMutation = useMutation({
    mutationFn: async (productIds) => {
      const promises = productIds.map(id => productsApi.deleteProduct(id))
      return Promise.all(promises)
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['products-bulk'] })
      setSelectedProducts([])
      setShowConfirmModal(false)
    },
  })

  const handleSelectAll = () => {
    if (selectedProducts.length === products?.items?.length) {
      setSelectedProducts([])
    } else {
      setSelectedProducts(products?.items?.map(p => p.id) || [])
    }
  }

  const handleSelectProduct = (productId) => {
    setSelectedProducts(prev => 
      prev.includes(productId) 
        ? prev.filter(id => id !== productId)
        : [...prev, productId]
    )
  }

  const handleBulkAction = (action) => {
    if (selectedProducts.length === 0) {
      alert('Please select at least one product')
      return
    }

    setActionType(action)
    setShowConfirmModal(true)
  }

  const confirmBulkAction = () => {
    if (actionType === 'delete') {
      bulkDeleteMutation.mutate(selectedProducts)
    } else if (actionType === 'update') {
      bulkUpdateMutation.mutate({ 
        productIds: selectedProducts, 
        data: bulkUpdateData 
      })
    }
  }

  const exportSelected = () => {
    if (selectedProducts.length === 0) {
      alert('Please select at least one product')
      return
    }

    const selectedData = products?.items?.filter(p => selectedProducts.includes(p.id))
    const csvContent = [
      'Name,Description,Place,Category,Status,Created At',
      ...selectedData.map(product => 
        `"${product.name}","${product.description || ''}","${product.place || ''}","${product.category || ''}","${product.status}","${product.created_at}"`
      )
    ].join('\n')

    const blob = new Blob([csvContent], { type: 'text/csv' })
    const url = window.URL.createObjectURL(blob)
    const link = document.createElement('a')
    link.href = url
    link.download = `selected_products_${new Date().toISOString().split('T')[0]}.csv`
    document.body.appendChild(link)
    link.click()
    document.body.removeChild(link)
    window.URL.revokeObjectURL(url)
  }

  if (isLoading) {
    return (
      <div className="space-y-4">
        <div className="skeleton h-10 w-full"></div>
        <div className="skeleton h-64 w-full"></div>
      </div>
    )
  }

  return (
    <div className="space-y-6">
      {/* Selection Summary */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-4">
          <label className="flex items-center gap-2">
            <input
              type="checkbox"
              checked={selectedProducts.length === products?.items?.length && products?.items?.length > 0}
              onChange={handleSelectAll}
              className="rounded border-gray-300"
            />
            <span className="text-sm font-medium text-gray-700">
              Select All ({products?.items?.length || 0} products)
            </span>
          </label>
          
          {selectedProducts.length > 0 && (
            <span className="text-sm text-gray-600">
              {selectedProducts.length} selected
            </span>
          )}
        </div>

        <div className="flex items-center gap-2">
          <button
            onClick={() => handleBulkAction('update')}
            disabled={selectedProducts.length === 0}
            className="btn btn-outline btn-sm"
          >
            <Edit className="h-4 w-4 mr-2" />
            Bulk Update
          </button>
          <button
            onClick={() => handleBulkAction('delete')}
            disabled={selectedProducts.length === 0}
            className="btn btn-outline btn-sm text-red-600 hover:text-red-700"
          >
            <Trash2 className="h-4 w-4 mr-2" />
            Bulk Delete
          </button>
          <button
            onClick={exportSelected}
            disabled={selectedProducts.length === 0}
            className="btn btn-outline btn-sm"
          >
            <Download className="h-4 w-4 mr-2" />
            Export Selected
          </button>
        </div>
      </div>

      {/* Products List */}
      <div className="card">
        <div className="overflow-x-auto">
          <table className="table">
            <thead className="table-header">
              <tr>
                <th className="table-head w-12">
                  <input
                    type="checkbox"
                    checked={selectedProducts.length === products?.items?.length && products?.items?.length > 0}
                    onChange={handleSelectAll}
                    className="rounded border-gray-300"
                  />
                </th>
                <th className="table-head">Product Name</th>
                <th className="table-head">Category</th>
                <th className="table-head">Status</th>
                <th className="table-head">Location</th>
                <th className="table-head">Created</th>
              </tr>
            </thead>
            <tbody className="table-body">
              {products?.items?.map((product) => (
                <tr key={product.id} className="table-row">
                  <td className="table-cell">
                    <input
                      type="checkbox"
                      checked={selectedProducts.includes(product.id)}
                      onChange={() => handleSelectProduct(product.id)}
                      className="rounded border-gray-300"
                    />
                  </td>
                  <td className="table-cell">
                    <div>
                      <p className="font-medium text-gray-900">{product.name}</p>
                      <p className="text-sm text-gray-500 truncate max-w-xs">
                        {product.description || 'No description'}
                      </p>
                    </div>
                  </td>
                  <td className="table-cell">
                    <p className="text-sm text-gray-600">{product.category || 'N/A'}</p>
                  </td>
                  <td className="table-cell">
                    <span className={`badge ${getStatusColor(product.status)}`}>
                      {product.status}
                    </span>
                  </td>
                  <td className="table-cell">
                    <p className="text-sm text-gray-600">{product.place || 'N/A'}</p>
                  </td>
                  <td className="table-cell">
                    <p className="text-sm text-gray-600">{formatDate(product.created_at)}</p>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Confirmation Modal */}
      {showConfirmModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black bg-opacity-50">
          <div className="bg-white rounded-lg p-6 max-w-md w-full mx-4">
            <div className="flex items-center gap-3 mb-4">
              <AlertCircle className="h-6 w-6 text-yellow-500" />
              <h3 className="text-lg font-semibold">Confirm Bulk Action</h3>
            </div>
            
            <p className="text-gray-600 mb-6">
              {actionType === 'delete' 
                ? `Are you sure you want to delete ${selectedProducts.length} products? This action cannot be undone.`
                : `Are you sure you want to update ${selectedProducts.length} products?`
              }
            </p>

            {actionType === 'update' && (
              <div className="space-y-4 mb-6">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Update Status
                  </label>
                  <select
                    value={bulkUpdateData.status || ''}
                    onChange={(e) => setBulkUpdateData(prev => ({ ...prev, status: e.target.value }))}
                    className="input"
                  >
                    <option value="">No change</option>
                    <option value="Active">Active</option>
                    <option value="Inactive">Inactive</option>
                    <option value="Discontinued">Discontinued</option>
                  </select>
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Update Category
                  </label>
                  <input
                    type="text"
                    value={bulkUpdateData.category || ''}
                    onChange={(e) => setBulkUpdateData(prev => ({ ...prev, category: e.target.value }))}
                    placeholder="Leave empty for no change"
                    className="input"
                  />
                </div>
              </div>
            )}

            <div className="flex items-center justify-end gap-3">
              <button
                onClick={() => setShowConfirmModal(false)}
                className="btn btn-outline"
              >
                Cancel
              </button>
              <button
                onClick={confirmBulkAction}
                className={`btn ${actionType === 'delete' ? 'btn-error' : 'btn-primary'}`}
                disabled={bulkUpdateMutation.isPending || bulkDeleteMutation.isPending}
              >
                {(bulkUpdateMutation.isPending || bulkDeleteMutation.isPending) && (
                  <div className="loading-spinner mr-2"></div>
                )}
                {actionType === 'delete' ? 'Delete Products' : 'Update Products'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}

// Import helper function
import { getStatusColor, formatDate } from '../../utils/helpers'
