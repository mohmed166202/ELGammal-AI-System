import React from 'react'
import { Header } from './Header'
import { Sidebar } from './Sidebar'
import { useSidebar } from '../../hooks/useLocalStorage'

export function Layout({ children }) {
  const { isOpen } = useSidebar()

  return (
    <div className="flex h-screen bg-gray-50">
      <Sidebar />
      <div className={`flex-1 flex flex-col transition-all duration-300 ${isOpen ? 'ml-64' : 'ml-16'}`}>
        <Header />
        <main className="flex-1 overflow-auto p-6">
          {children}
        </main>
      </div>
    </div>
  )
}
