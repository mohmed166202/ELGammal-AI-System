import React from 'react'
import { useQuery } from '@tanstack/react-query'
import { 
  Package, 
  TrendingUp, 
  AlertCircle, 
  DollarSign,
  BarChart3,
  Activity
} from '../components/icons/CustomIcons'
import { adminApi } from '../services/api'
import { formatNumber, formatCurrency } from '../utils/helpers'

function StatCard({ title, value, icon: Icon, trend, color = 'primary' }) {
  const colorClasses = {
    primary: 'bg-primary-50 text-primary-600',
    success: 'bg-green-50 text-green-600',
    warning: 'bg-yellow-50 text-yellow-600',
    error: 'bg-red-50 text-red-600',
  }

  return (
    <div className="card">
      <div className="card-content">
        <div className="flex items-center justify-between">
          <div>
            <p className="text-sm font-medium text-gray-600">{title}</p>
            <p className="text-2xl font-bold text-gray-900">{value}</p>
            {trend && (
              <div className="flex items-center mt-1">
                <TrendingUp className="h-4 w-4 text-green-500 mr-1" />
                <span className="text-sm text-green-600">{trend}</span>
              </div>
            )}
          </div>
          <div className={`p-3 rounded-lg ${colorClasses[color]}`}>
            <Icon className="h-6 w-6" />
          </div>
        </div>
      </div>
    </div>
  )
}

function RecentActivity() {
  const { data: transactions, isLoading } = useQuery({
    queryKey: ['recent-transactions'],
    queryFn: () => adminApi.getTransactionReport(),
  })

  if (isLoading) {
    return (
      <div className="card">
        <div className="card-header">
          <h3 className="text-lg font-semibold">Recent Activity</h3>
        </div>
        <div className="card-content">
          <div className="space-y-3">
            {[...Array(5)].map((_, i) => (
              <div key={i} className="flex items-center space-x-3">
                <div className="skeleton h-8 w-8 rounded-full"></div>
                <div className="flex-1">
                  <div className="skeleton h-4 w-3/4 mb-1"></div>
                  <div className="skeleton h-3 w-1/2"></div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    )
  }

  return (
    <div className="card">
      <div className="card-header">
        <h3 className="text-lg font-semibold">Recent Activity</h3>
      </div>
      <div className="card-content">
        <div className="space-y-3">
          {transactions?.transactions?.slice(0, 5).map((transaction) => (
            <div key={transaction.id} className="flex items-center space-x-3">
              <div className="h-8 w-8 bg-primary-100 rounded-full flex items-center justify-center">
                <Activity className="h-4 w-4 text-primary-600" />
              </div>
              <div className="flex-1">
                <p className="text-sm font-medium text-gray-900">
                  {transaction.type} - {transaction.product_name}
                </p>
                <p className="text-xs text-gray-500">
                  {transaction.date} • Qty: {transaction.quantity}
                </p>
              </div>
              <div className="text-right">
                <p className="text-sm font-medium text-gray-900">
                  {formatCurrency(transaction.price)}
                </p>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  )
}

function LowStockAlert() {
  const { data: dashboardData, isLoading } = useQuery({
    queryKey: ['dashboard-stats'],
    queryFn: () => adminApi.getDashboardStats(),
  })

  if (isLoading) {
    return (
      <div className="card">
        <div className="card-header">
          <h3 className="text-lg font-semibold">Low Stock Alert</h3>
        </div>
        <div className="card-content">
          <div className="skeleton h-20"></div>
        </div>
      </div>
    )
  }

  return (
    <div className="card">
      <div className="card-header">
        <h3 className="text-lg font-semibold">Low Stock Alert</h3>
      </div>
      <div className="card-content">
        <div className="text-center py-8">
          <AlertCircle className="h-12 w-12 text-yellow-500 mx-auto mb-4" />
          <p className="text-lg font-semibold text-gray-900">
            {dashboardData?.inventory?.low_stock_products || 0} Products
          </p>
          <p className="text-sm text-gray-600 mb-4">
            Need attention due to low stock levels
          </p>
          <button className="btn btn-warning btn-sm">
            View Details
          </button>
        </div>
      </div>
    </div>
  )
}

export default function Dashboard() {
  const { data: dashboardData, isLoading } = useQuery({
    queryKey: ['dashboard-stats'],
    queryFn: () => adminApi.getDashboardStats(),
  })

  if (isLoading) {
    return (
      <div className="space-y-6">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
          {[...Array(4)].map((_, i) => (
            <div key={i} className="card">
              <div className="card-content">
                <div className="skeleton h-20"></div>
              </div>
            </div>
          ))}
        </div>
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <div className="card">
            <div className="card-content">
              <div className="skeleton h-64"></div>
            </div>
          </div>
          <div className="card">
            <div className="card-content">
              <div className="skeleton h-64"></div>
            </div>
          </div>
        </div>
      </div>
    )
  }

  return (
    <div className="space-y-6">
      {/* Page Header */}
      <div>
        <h1 className="text-2xl font-bold text-gray-900">Dashboard</h1>
        <p className="text-gray-600">Overview of your inventory management system</p>
      </div>

      {/* Stats Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        <StatCard
          title="Total Products"
          value={formatNumber(dashboardData?.products?.total || 0)}
          icon={Package}
          color="primary"
        />
        <StatCard
          title="Active Products"
          value={formatNumber(dashboardData?.products?.active || 0)}
          icon={BarChart3}
          color="success"
        />
        <StatCard
          title="Low Stock Items"
          value={formatNumber(dashboardData?.inventory?.low_stock_products || 0)}
          icon={AlertCircle}
          color="warning"
        />
        <StatCard
          title="Total Inventory"
          value={formatNumber(dashboardData?.inventory?.total_quantity || 0)}
          icon={DollarSign}
          color="primary"
        />
      </div>

      {/* Charts and Activity */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <RecentActivity />
        <LowStockAlert />
      </div>

      {/* Quick Actions */}
      <div className="card">
        <div className="card-header">
          <h3 className="text-lg font-semibold">Quick Actions</h3>
        </div>
        <div className="card-content">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <button className="btn btn-primary">
              <Package className="h-4 w-4 mr-2" />
              Add New Product
            </button>
            <button className="btn btn-outline">
              <DollarSign className="h-4 w-4 mr-2" />
              Record Transaction
            </button>
            <button className="btn btn-outline">
              <BarChart3 className="h-4 w-4 mr-2" />
              Generate Report
            </button>
          </div>
        </div>
      </div>
    </div>
  )
}
