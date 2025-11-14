import React from 'react'
import { Menu, Bell, User, Settings, LogOut } from '../icons/CustomIcons'
import { useSidebar } from '../../hooks/useLocalStorage'

export function Header() {
  const { toggle } = useSidebar()

  return (
    <header className="bg-white border-b border-gray-200 px-6 py-4">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-4">
          <button
            onClick={toggle}
            className="p-2 rounded-md hover:bg-gray-100 transition-colors"
          >
            <Menu className="h-5 w-5" />
          </button>
          <h1 className="text-xl font-semibold text-gray-900">
            Inventory Management System
          </h1>
        </div>
        
        <div className="flex items-center gap-4">
          <button className="p-2 rounded-md hover:bg-gray-100 transition-colors relative">
            <Bell className="h-5 w-5" />
            <span className="absolute -top-1 -right-1 h-3 w-3 bg-red-500 rounded-full"></span>
          </button>
          
          <div className="flex items-center gap-2">
            <div className="h-8 w-8 bg-primary-600 rounded-full flex items-center justify-center">
              <User className="h-4 w-4 text-white" />
            </div>
            <div className="hidden md:block">
              <p className="text-sm font-medium text-gray-900">Admin User</p>
              <p className="text-xs text-gray-500">admin@example.com</p>
            </div>
          </div>
          
          <div className="flex items-center gap-1">
            <button className="p-2 rounded-md hover:bg-gray-100 transition-colors">
              <Settings className="h-4 w-4" />
            </button>
            <button className="p-2 rounded-md hover:bg-gray-100 transition-colors">
              <LogOut className="h-4 w-4" />
            </button>
          </div>
        </div>
      </div>
    </header>
  )
}
