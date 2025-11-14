import React, { useState } from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { 
  Edit, 
  Save, 
  X, 
  Plus, 
  Trash2,
  RefreshCw,
  Search,
  Filter
} from '../icons/CustomIcons'
import { productsApi } from '../../services/api'
import { formatDate, getStatusColor } from '../../utils/helpers'

export function DataEditor() {
  const [editingRow, setEditingRow] = useState(null)
  const [searchTerm, setSearchTerm] = useState('')
  const [selectedCategory, setSelectedCategory] = useState('')
  const [showAddForm, setShowAddForm] = useState(false)

  const queryClient = useQueryClient()

  const { data: products, isLoading } = useQuery({
    queryKey: ['products-editor'],
    queryFn: () => productsApi.getProducts({ size: 100 }),
  })

  const { data: categories } = useQuery({
    queryKey: ['categories'],
    queryFn: () => productsApi.getCategories(),
  })

  const updateMutation = useMutation({
    mutationFn: ({ id, data }) => productsApi.updateProduct(id, data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['products-editor'] })
      setEditingRow(null)
    },
  })

  const deleteMutation = useMutation({
    mutationFn: (id) => productsApi.deleteProduct(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['products-editor'] })
    },
  })

  const filteredProducts = products?.items?.filter(product => {
    const matchesSearch = product.name.toLowerCase().includes(searchTerm.toLowerCase())
    const matchesCategory = !selectedCategory || product.category === selectedCategory
    return matchesSearch && matchesCategory
  }) || []

  const handleEdit = (product) => {
    setEditingRow(product.id)
  }

  const handleSave = (productId, data) => {
    updateMutation.mutate({ id: productId, data })
  }

  const handleCancel = () => {
    setEditingRow(null)
  }

  const handleDelete = (productId) => {
    if (window.confirm('Are you sure you want to delete this product?')) {
      deleteMutation.mutate(productId)
    }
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
      {/* Controls */}
      <div className="flex flex-col sm:flex-row gap-4">
        <div className="flex-1">
          <div className="relative">
            <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-gray-400" />
            <input
              type="text"
              placeholder="Search products..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="input pl-10"
            />
          </div>
        </div>
        <select
          value={selectedCategory}
          onChange={(e) => setSelectedCategory(e.target.value)}
          className="input"
        >
          <option value="">All Categories</option>
          {categories?.map((category) => (
            <option key={category} value={category}>
              {category}
            </option>
          ))}
        </select>
        <button
          onClick={() => setShowAddForm(true)}
          className="btn btn-primary"
        >
          <Plus className="h-4 w-4 mr-2" />
          Add Product
        </button>
      </div>

      {/* Data Table */}
      <div className="card">
        <div className="overflow-x-auto">
          <table className="table">
            <thead className="table-header">
              <tr>
                <th className="table-head">Product Name</th>
                <th className="table-head">Description</th>
                <th className="table-head">Location</th>
                <th className="table-head">Category</th>
                <th className="table-head">Status</th>
                <th className="table-head">Created</th>
                <th className="table-head">Actions</th>
              </tr>
            </thead>
            <tbody className="table-body">
              {filteredProducts.map((product) => (
                <tr key={product.id} className="table-row">
                  {editingRow === product.id ? (
                    <EditableRow
                      product={product}
                      onSave={handleSave}
                      onCancel={handleCancel}
                    />
                  ) : (
                    <ReadOnlyRow
                      product={product}
                      onEdit={handleEdit}
                      onDelete={handleDelete}
                    />
                  )}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Add Product Form */}
      {showAddForm && (
        <div className="card">
          <div className="card-header">
            <h3 className="text-lg font-semibold">Add New Product</h3>
          </div>
          <div className="card-content">
            <ProductForm
              onSuccess={() => {
                setShowAddForm(false)
                queryClient.invalidateQueries({ queryKey: ['products-editor'] })
              }}
              onCancel={() => setShowAddForm(false)}
            />
          </div>
        </div>
      )}
    </div>
  )
}

function ReadOnlyRow({ product, onEdit, onDelete }) {
  return (
    <>
      <td className="table-cell">
        <div>
          <p className="font-medium text-gray-900">{product.name}</p>
        </div>
      </td>
      <td className="table-cell">
        <p className="text-sm text-gray-600 max-w-xs truncate">
          {product.description || 'No description'}
        </p>
      </td>
      <td className="table-cell">
        <p className="text-sm text-gray-600">{product.place || 'N/A'}</p>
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
        <p className="text-sm text-gray-600">{formatDate(product.created_at)}</p>
      </td>
      <td className="table-cell">
        <div className="flex items-center gap-2">
          <button
            onClick={() => onEdit(product)}
            className="p-1 rounded-md hover:bg-gray-100 transition-colors"
            title="Edit"
          >
            <Edit className="h-4 w-4 text-gray-600" />
          </button>
          <button
            onClick={() => onDelete(product.id)}
            className="p-1 rounded-md hover:bg-gray-100 transition-colors"
            title="Delete"
          >
            <Trash2 className="h-4 w-4 text-red-600" />
          </button>
        </div>
      </td>
    </>
  )
}

function EditableRow({ product, onSave, onCancel }) {
  const [formData, setFormData] = useState({
    name: product.name,
    description: product.description || '',
    place: product.place || '',
    category: product.category || '',
    status: product.status,
  })

  const handleSubmit = (e) => {
    e.preventDefault()
    onSave(product.id, formData)
  }

  return (
    <>
      <td className="table-cell">
        <input
          type="text"
          value={formData.name}
          onChange={(e) => setFormData(prev => ({ ...prev, name: e.target.value }))}
          className="input text-sm"
        />
      </td>
      <td className="table-cell">
        <input
          type="text"
          value={formData.description}
          onChange={(e) => setFormData(prev => ({ ...prev, description: e.target.value }))}
          className="input text-sm"
        />
      </td>
      <td className="table-cell">
        <input
          type="text"
          value={formData.place}
          onChange={(e) => setFormData(prev => ({ ...prev, place: e.target.value }))}
          className="input text-sm"
        />
      </td>
      <td className="table-cell">
        <input
          type="text"
          value={formData.category}
          onChange={(e) => setFormData(prev => ({ ...prev, category: e.target.value }))}
          className="input text-sm"
        />
      </td>
      <td className="table-cell">
        <select
          value={formData.status}
          onChange={(e) => setFormData(prev => ({ ...prev, status: e.target.value }))}
          className="input text-sm"
        >
          <option value="Active">Active</option>
          <option value="Inactive">Inactive</option>
          <option value="Discontinued">Discontinued</option>
        </select>
      </td>
      <td className="table-cell">
        <p className="text-sm text-gray-600">{formatDate(product.created_at)}</p>
      </td>
      <td className="table-cell">
        <div className="flex items-center gap-2">
          <button
            onClick={handleSubmit}
            className="p-1 rounded-md hover:bg-gray-100 transition-colors"
            title="Save"
          >
            <Save className="h-4 w-4 text-green-600" />
          </button>
          <button
            onClick={onCancel}
            className="p-1 rounded-md hover:bg-gray-100 transition-colors"
            title="Cancel"
          >
            <X className="h-4 w-4 text-gray-600" />
          </button>
        </div>
      </td>
    </>
  )
}

// Import ProductForm component
import { ProductForm } from '../product/ProductForm'
