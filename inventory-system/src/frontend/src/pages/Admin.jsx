import React, { useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import { 
  Upload, 
  Download, 
  BarChart3, 
  FileText,
  Database,
  Settings,
  RefreshCw,
  AlertCircle
} from '../components/icons/CustomIcons'
import { adminApi } from '../services/api'
import { formatNumber, formatCurrency } from '../utils/helpers'
// Upload removed by request
import { DataEditor } from '../components/admin/DataEditor'
import { BulkActions } from '../components/admin/BulkActions'

function AdminCard({ title, description, icon: Icon, onClick, color = 'primary' }) {
  const colorClasses = {
    primary: 'bg-primary-50 text-primary-600 hover:bg-primary-100',
    success: 'bg-green-50 text-green-600 hover:bg-green-100',
    warning: 'bg-yellow-50 text-yellow-600 hover:bg-yellow-100',
    error: 'bg-red-50 text-red-600 hover:bg-red-100',
  }

  return (
    <button
      onClick={onClick}
      className={`card p-6 text-left transition-all duration-200 hover:shadow-md ${colorClasses[color]}`}
    >
      <div className="flex items-center gap-4">
        <div className="p-3 rounded-lg bg-white">
          <Icon className="h-6 w-6" />
        </div>
        <div>
          <h3 className="font-semibold text-gray-900">{title}</h3>
          <p className="text-sm text-gray-600">{description}</p>
        </div>
      </div>
    </button>
  )
}

function SystemStats() {
  const { data: dashboardData, isLoading } = useQuery({
    queryKey: ['dashboard-stats'],
    queryFn: () => adminApi.getDashboardStats(),
  })

  if (isLoading) {
    return (
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        {[...Array(4)].map((_, i) => (
          <div key={i} className="card">
            <div className="card-content">
              <div className="skeleton h-20"></div>
            </div>
          </div>
        ))}
      </div>
    )
  }

  return (
    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
      <div className="card">
        <div className="card-content">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm font-medium text-gray-600">Total Products</p>
              <p className="text-2xl font-bold text-gray-900">
                {formatNumber(dashboardData?.products?.total || 0)}
              </p>
            </div>
            <div className="p-3 bg-primary-50 rounded-lg">
              <Database className="h-6 w-6 text-primary-600" />
            </div>
          </div>
        </div>
      </div>

      <div className="card">
        <div className="card-content">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm font-medium text-gray-600">Active Products</p>
              <p className="text-2xl font-bold text-gray-900">
                {formatNumber(dashboardData?.products?.active || 0)}
              </p>
            </div>
            <div className="p-3 bg-green-50 rounded-lg">
              <BarChart3 className="h-6 w-6 text-green-600" />
            </div>
          </div>
        </div>
      </div>

      <div className="card">
        <div className="card-content">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm font-medium text-gray-600">Low Stock Items</p>
              <p className="text-2xl font-bold text-gray-900">
                {formatNumber(dashboardData?.inventory?.low_stock_products || 0)}
              </p>
            </div>
            <div className="p-3 bg-yellow-50 rounded-lg">
              <AlertCircle className="h-6 w-6 text-yellow-600" />
            </div>
          </div>
        </div>
      </div>

      <div className="card">
        <div className="card-content">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm font-medium text-gray-600">Total Transactions</p>
              <p className="text-2xl font-bold text-gray-900">
                {formatNumber(dashboardData?.transactions?.total || 0)}
              </p>
            </div>
            <div className="p-3 bg-blue-50 rounded-lg">
              <FileText className="h-6 w-6 text-blue-600" />
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}

export default function Admin() {
  const [activeTab, setActiveTab] = useState('overview')
  // Upload removed by request
  const [showDataEditor, setShowDataEditor] = useState(false)
  const [showBulkActions, setShowBulkActions] = useState(false)

  const tabs = [
    { id: 'overview', name: 'Overview', icon: BarChart3 },
    { id: 'editor', name: 'Data Editor', icon: FileText },
    { id: 'bulk', name: 'Bulk Actions', icon: Settings },
  ]

  return (
    <div className="space-y-6">
      {/* Page Header */}
      <div>
        <h1 className="text-2xl font-bold text-gray-900">Admin Panel</h1>
        <p className="text-gray-600">Manage your inventory system and data</p>
      </div>

      {/* Tab Navigation */}
      <div className="border-b border-gray-200">
        <nav className="-mb-px flex space-x-8">
          {tabs.map((tab) => (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id)}
              className={`flex items-center gap-2 py-2 px-1 border-b-2 font-medium text-sm ${
                activeTab === tab.id
                  ? 'border-primary-500 text-primary-600'
                  : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'
              }`}
            >
              <tab.icon className="h-4 w-4" />
              {tab.name}
            </button>
          ))}
        </nav>
      </div>

      {/* Tab Content */}
      <div className="space-y-6">
        {activeTab === 'overview' && (
          <div className="space-y-6">
            <SystemStats />
            
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {/* Upload card removed */}
              <AdminCard
                title="Data Editor"
                description="Edit and manage your inventory data directly"
                icon={FileText}
                onClick={() => setShowDataEditor(true)}
                color="success"
              />
              <AdminCard
                title="Bulk Actions"
                description="Perform bulk operations on your data"
                icon={Settings}
                onClick={() => setShowBulkActions(true)}
                color="warning"
              />
              <AdminCard
                title="Export Data"
                description="Export your inventory data to various formats"
                icon={Download}
                onClick={() => {/* Handle export */}}
                color="primary"
              />
              <AdminCard
                title="System Maintenance"
                description="Clean up old data and optimize system performance"
                icon={RefreshCw}
                onClick={() => {/* Handle maintenance */}}
                color="error"
              />
              <AdminCard
                title="Reports"
                description="Generate comprehensive inventory reports"
                icon={BarChart3}
                onClick={() => {/* Handle reports */}}
                color="success"
              />
            </div>
          </div>
        )}

        {/* Upload tab removed */}

        {activeTab === 'editor' && (
          <div className="space-y-6">
            <div className="card">
              <div className="card-header">
                <h3 className="text-lg font-semibold">Data Editor</h3>
                <p className="text-gray-600">Edit and manage your inventory data directly</p>
              </div>
              <div className="card-content">
                <DataEditor />
              </div>
            </div>
          </div>
        )}

        {activeTab === 'bulk' && (
          <div className="space-y-6">
            <div className="card">
              <div className="card-header">
                <h3 className="text-lg font-semibold">Bulk Actions</h3>
                <p className="text-gray-600">Perform bulk operations on your data</p>
              </div>
              <div className="card-content">
                <BulkActions />
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Modals */}
      {/* Upload modal removed */}
    </div>
  )
}
