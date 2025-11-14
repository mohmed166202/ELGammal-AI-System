import React, { useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import { 
  Edit, 
  Package, 
  MapPin, 
  Tag, 
  Calendar,
  DollarSign,
  BarChart3,
  Eye,
  EyeOff
} from '../icons/CustomIcons'
import { productsApi } from '../../services/api'
import { formatCurrency, formatDate, getStatusColor } from '../../utils/helpers'
import { Modal } from '../common/Modal'

export function ProductDetails({ product, onEdit }) {
  const [showQuantityModal, setShowQuantityModal] = useState(false)
  const [showPricingModal, setShowPricingModal] = useState(false)

  const { data: productDetails, isLoading } = useQuery({
    queryKey: ['product', product.Name],
    queryFn: () => productsApi.getProduct(product.Name),
    enabled: !!product.Name,
  })

  if (isLoading) {
    return (
      <div className="space-y-6">
        <div className="skeleton h-8 w-1/2"></div>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <div className="skeleton h-32"></div>
          <div className="skeleton h-32"></div>
        </div>
        <div className="skeleton h-64"></div>
      </div>
    )
  }

  const productData = productDetails || product

  return (
    <div className="space-y-6">
      {/* Product Header */}
      <div className="flex items-start justify-between">
        <div className="flex items-center gap-4">
          <div className="h-12 w-12 bg-primary-100 rounded-lg flex items-center justify-center">
            <Package className="h-6 w-6 text-primary-600" />
          </div>
          <div>
            <h2 className="text-xl font-semibold text-gray-900">{productData.name}</h2>
            <p className="text-gray-600">{productData.description}</p>
          </div>
        </div>
        <button
          onClick={onEdit}
          className="btn btn-outline btn-sm"
        >
          <Edit className="h-4 w-4 mr-2" />
          Edit
        </button>
      </div>

      {/* Product Info Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        <div className="card">
          <div className="card-content">
            <div className="flex items-center gap-3">
              <MapPin className="h-5 w-5 text-gray-400" />
              <div>
                <p className="text-sm font-medium text-gray-600">Location</p>
                <p className="text-lg font-semibold text-gray-900">
                  {productData.place || 'Not specified'}
                </p>
              </div>
            </div>
          </div>
        </div>

        <div className="card">
          <div className="card-content">
            <div className="flex items-center gap-3">
              <Tag className="h-5 w-5 text-gray-400" />
              <div>
                <p className="text-sm font-medium text-gray-600">Category</p>
                <p className="text-lg font-semibold text-gray-900">
                  {productData.category || 'Uncategorized'}
                </p>
              </div>
            </div>
          </div>
        </div>

        <div className="card">
          <div className="card-content">
            <div className="flex items-center gap-3">
              <Calendar className="h-5 w-5 text-gray-400" />
              <div>
                <p className="text-sm font-medium text-gray-600">Status</p>
                <span className={`badge ${getStatusColor(productData.status)}`}>
                  {productData.status}
                </span>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Inventory and Pricing */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Inventory Summary */}
        <div className="card">
          <div className="card-header">
            <div className="flex items-center justify-between">
              <h3 className="text-lg font-semibold">Inventory</h3>
              <button
                onClick={() => setShowQuantityModal(true)}
                className="btn btn-outline btn-sm"
              >
                <Eye className="h-4 w-4 mr-2" />
                View Details
              </button>
            </div>
          </div>
          <div className="card-content">
            <div className="space-y-4">
              {productData.inventory?.map((item, index) => (
                <div key={index} className="flex items-center justify-between p-3 bg-gray-50 rounded-lg">
                  <div>
                    <p className="font-medium text-gray-900">{item.location}</p>
                    <p className="text-sm text-gray-600">Location</p>
                  </div>
                  <div className="text-right">
                    <p className="text-lg font-semibold text-gray-900">{item.quantity}</p>
                    <p className="text-sm text-gray-600">Units</p>
                  </div>
                </div>
              ))}
              {(!productData.inventory || productData.inventory.length === 0) && (
                <p className="text-gray-500 text-center py-4">No inventory data available</p>
              )}
            </div>
          </div>
        </div>

        {/* Pricing Summary */}
        <div className="card">
          <div className="card-header">
            <div className="flex items-center justify-between">
              <h3 className="text-lg font-semibold">Pricing</h3>
              <button
                onClick={() => setShowPricingModal(true)}
                className="btn btn-outline btn-sm"
              >
                <Eye className="h-4 w-4 mr-2" />
                View History
              </button>
            </div>
          </div>
          <div className="card-content">
            <div className="space-y-4">
              {productData.pricing?.slice(0, 2).map((price, index) => (
                <div key={index} className="flex items-center justify-between p-3 bg-gray-50 rounded-lg">
                  <div>
                    <p className="font-medium text-gray-900">{formatDate(price.date)}</p>
                    <p className="text-sm text-gray-600">Last updated</p>
                  </div>
                  <div className="text-right">
                    <p className="text-lg font-semibold text-gray-900">
                      {formatCurrency(price.user_price)}
                    </p>
                    <p className="text-sm text-gray-600">User Price</p>
                  </div>
                </div>
              ))}
              {(!productData.pricing || productData.pricing.length === 0) && (
                <p className="text-gray-500 text-center py-4">No pricing data available</p>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Recent Transactions */}
      <div className="card">
        <div className="card-header">
          <h3 className="text-lg font-semibold">Recent Transactions</h3>
        </div>
        <div className="card-content">
          <div className="space-y-3">
            {productData.transactions?.slice(0, 5).map((transaction) => (
              <div key={transaction.id} className="flex items-center justify-between p-3 border border-gray-200 rounded-lg">
                <div className="flex items-center gap-3">
                  <div className="h-8 w-8 bg-primary-100 rounded-full flex items-center justify-center">
                    <BarChart3 className="h-4 w-4 text-primary-600" />
                  </div>
                  <div>
                    <p className="font-medium text-gray-900 capitalize">{transaction.type}</p>
                    <p className="text-sm text-gray-600">{formatDate(transaction.date)}</p>
                  </div>
                </div>
                <div className="text-right">
                  <p className="font-medium text-gray-900">Qty: {transaction.quantity}</p>
                  <p className="text-sm text-gray-600">{formatCurrency(transaction.price)}</p>
                </div>
              </div>
            ))}
            {(!productData.transactions || productData.transactions.length === 0) && (
              <p className="text-gray-500 text-center py-4">No transactions found</p>
            )}
          </div>
        </div>
      </div>

      {/* Quantity Details Modal */}
      <Modal
        isOpen={showQuantityModal}
        onClose={() => setShowQuantityModal(false)}
        title="Inventory Details"
        size="lg"
      >
        <div className="space-y-4">
          <p className="text-gray-600">Detailed inventory information for {productData.name}</p>
          <div className="space-y-3">
            {productData.inventory?.map((item, index) => (
              <div key={index} className="flex items-center justify-between p-4 border border-gray-200 rounded-lg">
                <div>
                  <p className="font-medium text-gray-900">{item.location}</p>
                  <p className="text-sm text-gray-600">Last updated: {formatDate(item.updated_at)}</p>
                </div>
                <div className="text-right">
                  <p className="text-2xl font-bold text-gray-900">{item.quantity}</p>
                  <p className="text-sm text-gray-600">Units in stock</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </Modal>

      {/* Pricing History Modal */}
      <Modal
        isOpen={showPricingModal}
        onClose={() => setShowPricingModal(false)}
        title="Pricing History"
        size="lg"
      >
        <div className="space-y-4">
          <p className="text-gray-600">Pricing history for {productData.name}</p>
          <div className="space-y-3">
            {productData.pricing?.map((price, index) => (
              <div key={index} className="flex items-center justify-between p-4 border border-gray-200 rounded-lg">
                <div>
                  <p className="font-medium text-gray-900">{formatDate(price.date)}</p>
                  <p className="text-sm text-gray-600">Price update</p>
                </div>
                <div className="text-right">
                  <p className="text-lg font-semibold text-gray-900">
                    {formatCurrency(price.user_price)}
                  </p>
                  <p className="text-sm text-gray-600">User Price</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </Modal>
    </div>
  )
}
