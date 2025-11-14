import React from 'react'
import { NavLink } from 'react-router-dom'
import { 
  Home, 
  Package, 
  BarChart3, 
  Settings, 
  Upload,
  FileText,
  DollarSign,
  Tag
} from '../icons/CustomIcons'
import { useSidebar } from '../../hooks/useLocalStorage'
import { cn } from '../../utils/helpers'

const navigation = [
  { name: 'Dashboard', href: '/', icon: Home },
  { name: 'Products', href: '/products', icon: Package },
  { name: 'Transactions', href: '/transactions', icon: FileText },
  { name: 'Pricing', href: '/pricing', icon: DollarSign },
  { name: 'Categories', href: '/categories', icon: Tag },
  { name: 'Admin Panel', href: '/admin', icon: BarChart3 },
  { name: 'Gamma-pt', href: '/gamma-pt', icon: BarChart3 },
  { name: 'Settings', href: '/settings', icon: Settings },
]

export function Sidebar() {
  const { isOpen } = useSidebar()

  return (
    <div className={cn(
      'fixed left-0 top-0 z-40 h-full bg-white border-r border-gray-200 transition-all duration-300',
      isOpen ? 'w-64' : 'w-16'
    )}>
      <div className="flex h-full flex-col">
        {/* Logo */}
        <div className="flex h-16 items-center border-b border-gray-200 px-4">
          <div className="flex items-center gap-3">
            <div className="h-8 w-8 bg-primary-600 rounded-lg flex items-center justify-center">
              <Package className="h-5 w-5 text-white" />
            </div>
            {isOpen && (
              <span className="text-lg font-semibold text-gray-900">
                Inventory
              </span>
            )}
          </div>
        </div>

        {/* Navigation */}
        <nav className="flex-1 space-y-1 p-4">
          {navigation.map((item) => (
            <NavLink
              key={item.name}
              to={item.href}
              className={({ isActive }) =>
                cn(
                  'flex items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium transition-colors',
                  isActive
                    ? 'bg-primary-100 text-primary-700'
                    : 'text-gray-600 hover:bg-gray-100 hover:text-gray-900'
                )
              }
            >
              <item.icon className="h-5 w-5 flex-shrink-0" />
              {isOpen && <span>{item.name}</span>}
            </NavLink>
          ))}
        </nav>

        {/* Upload Section removed by request */}
      </div>
    </div>
  )
}
