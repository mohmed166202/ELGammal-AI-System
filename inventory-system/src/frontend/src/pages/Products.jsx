import React, { useState, useMemo } from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { 
  Plus, 
  Search, 
  Filter, 
  Edit, 
  Trash2, 
  Eye,
  Package,
  DollarSign,
  Tag
} from '../components/icons/CustomIcons'
import { DataTable } from '../components/common/DataTable'
import { Modal, ModalContent, ModalFooter } from '../components/common/Modal'
import { productsApi } from '../services/api'
import { formatCurrency, formatDate, getStatusColor } from '../utils/helpers'
import { ProductForm } from '../components/product/ProductForm'
import { ProductDetails } from '../components/product/ProductDetails'

export default function Products() {
  const [searchTerm, setSearchTerm] = useState('')
  const [selectedCategory, setSelectedCategory] = useState('')
  const [selectedStatus, setSelectedStatus] = useState('')
  const [showAddModal, setShowAddModal] = useState(false)
  const [showEditModal, setShowEditModal] = useState(false)
  const [showDetailsModal, setShowDetailsModal] = useState(false)
  const [selectedProduct, setSelectedProduct] = useState(null)
  const [currentPage, setCurrentPage] = useState(1)

  const queryClient = useQueryClient()

  // Fetch products
  const { data: productsData, isLoading } = useQuery({
    queryKey: ['products', currentPage, searchTerm, selectedCategory, selectedStatus],
    queryFn: () => productsApi.getProducts({
      page: currentPage,
      size: 20,
      search: searchTerm,
      category: selectedCategory,
      status: selectedStatus,
    }),
  })

  // Fetch categories
  const { data: categories } = useQuery({
    queryKey: ['categories'],
    queryFn: () => productsApi.getCategories(),
  })

  // Delete product mutation
  const deleteProductMutation = useMutation({
    mutationFn: (name) => productsApi.deleteProduct(name),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['products'] })
    },
  })

  // Table columns
  const columns = useMemo(() => [
    {
      accessorKey: 'Name',
      header: 'Product Name',
      cell: ({ row }) => (
        <div className="flex items-center gap-3">
          <div className="h-8 w-8 bg-primary-100 rounded-lg flex items-center justify-center">
            <Package className="h-4 w-4 text-primary-600" />
          </div>
          <div>
            <p className="font-medium text-gray-900">{row.original.Name}</p>
            <p className="text-sm text-gray-500">{row.original.Category}</p>
          </div>
        </div>
      ),
    },
    {
      accessorKey: 'Place',
      header: 'Location',
      cell: ({ row }) => (
        <span className="text-sm text-gray-600">{row.original.Place || 'N/A'}</span>
      ),
    },
    {
      accessorKey: 'Status',
      header: 'Status',
      cell: ({ row }) => (
        <span className={`badge ${getStatusColor(row.original.Status)}`}>
          {row.original.Status}
        </span>
      ),
    },
    {
      accessorKey: 'Total_Qty',
      header: 'Total Quantity',
      cell: ({ row }) => (
        <span className="text-sm text-gray-600">
          {row.original.Total_Qty || 0}
        </span>
      ),
    },
    {
      id: 'actions',
      header: 'Actions',
      cell: ({ row }) => (
        <div className="flex items-center gap-2">
          <button
            onClick={() => {
              setSelectedProduct(row.original)
              setShowDetailsModal(true)
            }}
            className="p-1 rounded-md hover:bg-gray-100 transition-colors"
            title="View Details"
          >
            <Eye className="h-4 w-4 text-gray-600" />
          </button>
          <button
            onClick={() => {
              setSelectedProduct(row.original)
              setShowEditModal(true)
            }}
            className="p-1 rounded-md hover:bg-gray-100 transition-colors"
            title="Edit Product"
          >
            <Edit className="h-4 w-4 text-gray-600" />
          </button>
          <button
            onClick={() => {
              if (window.confirm('Are you sure you want to delete this product?')) {
                deleteProductMutation.mutate(row.original.Name)
              }
            }}
            className="p-1 rounded-md hover:bg-gray-100 transition-colors"
            title="Delete Product"
          >
            <Trash2 className="h-4 w-4 text-red-600" />
          </button>
        </div>
      ),
    },
  ], [deleteProductMutation])

  const handleRowClick = (product) => {
    setSelectedProduct(product)
    setShowDetailsModal(true)
  }

  return (
    <div className="space-y-6">
      {/* Page Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Products</h1>
          <p className="text-gray-600">Manage your product inventory</p>
        </div>
        <button
          onClick={() => setShowAddModal(true)}
          className="btn btn-primary"
        >
          <Plus className="h-4 w-4 mr-2" />
          Add Product
        </button>
      </div>

      {/* Filters */}
      <div className="card">
        <div className="card-content">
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
            <select
              value={selectedStatus}
              onChange={(e) => setSelectedStatus(e.target.value)}
              className="input"
            >
              <option value="">All Status</option>
              <option value="Active">Active</option>
              <option value="Inactive">Inactive</option>
              <option value="Discontinued">Discontinued</option>
            </select>
            <button className="btn btn-outline">
              <Filter className="h-4 w-4 mr-2" />
              More Filters
            </button>
          </div>
        </div>
      </div>

      {/* Products Table */}
      <DataTable
        data={productsData?.items || []}
        columns={columns}
        loading={isLoading}
        onRowClick={handleRowClick}
        searchable={false}
        pagination={false}
      />

      {/* Pagination */}
      {productsData && productsData.pages > 1 && (
        <div className="flex items-center justify-between">
          <p className="text-sm text-gray-600">
            Showing {productsData.items.length} of {productsData.total} products
          </p>
          <div className="flex items-center gap-2">
            <button
              onClick={() => setCurrentPage(prev => Math.max(1, prev - 1))}
              disabled={currentPage === 1}
              className="btn btn-outline btn-sm"
            >
              Previous
            </button>
            <span className="text-sm text-gray-600">
              Page {currentPage} of {productsData.pages}
            </span>
            <button
              onClick={() => setCurrentPage(prev => Math.min(productsData.pages, prev + 1))}
              disabled={currentPage === productsData.pages}
              className="btn btn-outline btn-sm"
            >
              Next
            </button>
          </div>
        </div>
      )}

      {/* Add Product Modal */}
      <Modal
        isOpen={showAddModal}
        onClose={() => setShowAddModal(false)}
        title="Add New Product"
        size="lg"
      >
        <ModalContent>
          <ProductForm
            onSuccess={() => {
              setShowAddModal(false)
              queryClient.invalidateQueries({ queryKey: ['products'] })
            }}
            onCancel={() => setShowAddModal(false)}
          />
        </ModalContent>
      </Modal>

      {/* Edit Product Modal */}
      <Modal
        isOpen={showEditModal}
        onClose={() => setShowEditModal(false)}
        title="Edit Product"
        size="lg"
      >
        <ModalContent>
          {selectedProduct && (
            <ProductForm
              product={selectedProduct}
              onSuccess={() => {
                setShowEditModal(false)
                queryClient.invalidateQueries({ queryKey: ['products'] })
              }}
              onCancel={() => setShowEditModal(false)}
            />
          )}
        </ModalContent>
      </Modal>

      {/* Product Details Modal */}
      <Modal
        isOpen={showDetailsModal}
        onClose={() => setShowDetailsModal(false)}
        title="Product Details"
        size="xl"
      >
        <ModalContent>
          {selectedProduct && (
            <ProductDetails
              product={selectedProduct}
              onEdit={() => {
                setShowDetailsModal(false)
                setShowEditModal(true)
              }}
            />
          )}
        </ModalContent>
      </Modal>
    </div>
  )
}
