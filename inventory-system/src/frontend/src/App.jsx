import React, { useState } from 'react'

function App() {
  const [currentView, setCurrentView] = useState('home')
  const [products, setProducts] = useState([])
  const [loading, setLoading] = useState(false)
  const [uploadStatus, setUploadStatus] = useState('')
  const [adminMessage, setAdminMessage] = useState('')
  const [searchTerm, setSearchTerm] = useState('')
  const [editingProduct, setEditingProduct] = useState(null)
  const [showEditModal, setShowEditModal] = useState(false)
  const [selectedProduct, setSelectedProduct] = useState(null)
  const [detailsTab, setDetailsTab] = useState(null) // 'location' | 'prices' | 'image'
  // Simple session state per page
  const [isAdminAuthed, setIsAdminAuthed] = useState(() => {
    try { return localStorage.getItem('admin_authed') === 'true' } catch { return false }
  })
  const [isProductsAuthed, setIsProductsAuthed] = useState(() => {
    try { return localStorage.getItem('products_authed') === 'true' } catch { return false }
  })
  const [adminLogin, setAdminLogin] = useState({ username: '', email: '', password: '' })
  const [adminLoginError, setAdminLoginError] = useState('')
  // Users management state
  const [users, setUsers] = useState([])
  const [usersLoading, setUsersLoading] = useState(false)
  const [userForm, setUserForm] = useState({ id: null, username: '', email: '', password: '', role: 'sales_man', is_active: true, is_admin: false })
  const [userMsg, setUserMsg] = useState('')
  // Invoices page state
  const [isInvoicesAuthed, setIsInvoicesAuthed] = useState(() => {
    try { return localStorage.getItem('invoices_authed') === 'true' } catch { return false }
  })
  const [invoicesLogin, setInvoicesLogin] = useState({ username: '', email: '', password: '' })
  const [invoicesLoginError, setInvoicesLoginError] = useState('')
  // Current signed-in user for any page (admin, pill_entry, sales_man)
  const [currentSalesMan, setCurrentSalesMan] = useState(null)
  const [productsLogin, setProductsLogin] = useState({ username: '', email: '', password: '' })
  const [productsLoginError, setProductsLoginError] = useState('')
  
  // Invoice creation state
  const [invoiceItems, setInvoiceItems] = useState([])
  const [invoiceSearch, setInvoiceSearch] = useState('')
  const [invoiceSearchResults, setInvoiceSearchResults] = useState([])
  const [invoiceMsg, setInvoiceMsg] = useState('')
  const [invoiceNote, setInvoiceNote] = useState('')
  const [invoicesTab, setInvoicesTab] = useState('create') // 'create' | 'history'
  
  // Purchase history state (for viewing existing invoices)
  const [purchaseHistory, setPurchaseHistory] = useState([])
  const [historyLoading, setHistoryLoading] = useState(false)
  const [historyError, setHistoryError] = useState('')
  const [newHistory, setNewHistory] = useState({ quantity: '', price: '', note: '' })

  // Load products without changing the current view
  const loadProducts = async () => {
    setLoading(true)
    try {
      const response = await fetch('http://localhost:8000/api/products/')
      if (response.ok) {
        const data = await response.json()
        const items = data.items || []
        setProducts(items)
        // If a product is selected, refresh it from the new list to keep footer in sync (e.g., Image_URL)
        if (selectedProduct) {
          const refreshed = items.find(p => p.Name === selectedProduct.Name)
          if (refreshed) setSelectedProduct(refreshed)
        }
      } else {
        console.error('Failed to fetch products:', response.statusText)
        alert('Failed to fetch products. Check if backend is running.')
      }
    } catch (error) {
      console.error('Error fetching products:', error)
      alert('Error connecting to backend. Make sure it\'s running on port 8000.')
    } finally {
      setLoading(false)
    }
  }

  const handleViewProducts = async () => {
    setCurrentView('products')
    if (isProductsAuthed) {
      await loadProducts()
    }
  }

  const handleViewDashboard = () => {
    // Reset invoices auth state when accessing invoices page
    setIsInvoicesAuthed(false)
    try { localStorage.removeItem('invoices_authed') } catch {}
    setInvoicesLogin({ username: '', email: '', password: '' })
    setInvoicesLoginError('')
    setCurrentView('dashboard')
    setInvoicesTab('create')
  }

  const handleViewAdmin = () => {
    // Reset admin auth state when accessing admin
    setIsAdminAuthed(false)
    try { localStorage.removeItem('admin_authed') } catch {}
    setAdminLogin({ username: '', email: '', password: '' })
    setAdminLoginError('')
    setCurrentView('admin')
  }

  const handleBackToHome = () => {
    setCurrentView('home')
    setSearchTerm('')
  }

  // Filter products based on search term
  const filteredProducts = products.filter(product => 
    product.Name?.toLowerCase().includes(searchTerm.toLowerCase()) ||
    product.Description?.toLowerCase().includes(searchTerm.toLowerCase()) ||
    product.Category?.toLowerCase().includes(searchTerm.toLowerCase()) ||
    product.Place?.toLowerCase().includes(searchTerm.toLowerCase())
  )

  // Handle edit product
  const handleEditProduct = (product) => {
    setEditingProduct(product)
    setShowEditModal(true)
  }

  // Close edit modal
  const handleCloseEditModal = () => {
    setShowEditModal(false)
    setEditingProduct(null)
  }

  // Update product
  const handleUpdateProduct = async (updatedData) => {
    try {
      const response = await fetch(`http://localhost:8000/api/products/${encodeURIComponent(editingProduct.Name)}`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(updatedData),
      })
      
      if (response.ok) {
        setAdminMessage('✅ Product updated successfully!')
        // Update local selection immediately for instant UI reflection (e.g., Image_URL)
        if (selectedProduct && (selectedProduct.Name === editingProduct.Name)) {
          setSelectedProduct({ ...selectedProduct, ...updatedData })
        }
        handleViewProducts() // Refresh products list (keeps state consistent)
        handleCloseEditModal()
      } else {
        setAdminMessage('❌ Failed to update product')
      }
    } catch (error) {
      setAdminMessage('❌ Error updating product')
    }
  }

  const handleFileUpload = async (event) => {
    const file = event.target.files[0]
    if (!file) return

    setUploadStatus('Uploading...')
    const formData = new FormData()
    formData.append('file', file)

    try {
      const response = await fetch('http://localhost:8000/api/upload/process', {
        method: 'POST',
        body: formData
      })

      if (response.ok) {
        const result = await response.json()
        setUploadStatus(`✅ Successfully uploaded ${result.total_rows} products!`)
        // Refresh products list
        handleViewProducts()
      } else {
        setUploadStatus('❌ Upload failed. Check file format.')
      }
    } catch (error) {
      console.error('Upload error:', error)
      setUploadStatus('❌ Upload error. Check backend connection.')
    }
  }

  const handleExportData = async () => {
    setAdminMessage('Exporting data...')
    try {
      const response = await fetch('http://localhost:8000/api/admin/export')
      if (response.ok) {
        const blob = await response.blob()
        const url = window.URL.createObjectURL(blob)
        const a = document.createElement('a')
        a.href = url
        a.download = 'inventory_export.csv'
        document.body.appendChild(a)
        a.click()
        window.URL.revokeObjectURL(url)
        document.body.removeChild(a)
        setAdminMessage('✅ Data exported successfully!')
      } else {
        setAdminMessage('❌ Export failed.')
      }
    } catch (error) {
      console.error('Export error:', error)
      setAdminMessage('❌ Export error. Check backend connection.')
    }
  }

  const handleBackupDatabase = async () => {
    setAdminMessage('Creating backup...')
    try {
      const response = await fetch('http://localhost:8000/api/admin/backup', {
        method: 'POST'
      })
      if (response.ok) {
        setAdminMessage('✅ Database backup created successfully!')
      } else {
        setAdminMessage('❌ Backup failed.')
      }
    } catch (error) {
      console.error('Backup error:', error)
      setAdminMessage('❌ Backup error. Check backend connection.')
    }
  }

  const handleClearCache = async () => {
    setAdminMessage('Clearing cache...')
    try {
      const response = await fetch('http://localhost:8000/api/admin/clear-cache', {
        method: 'POST'
      })
      if (response.ok) {
        setAdminMessage('✅ Cache cleared successfully!')
      } else {
        setAdminMessage('❌ Cache clear failed.')
      }
    } catch (error) {
      console.error('Cache clear error:', error)
      setAdminMessage('❌ Cache clear error. Check backend connection.')
    }
  }

  // Users Management helpers
  const loadUsers = async () => {
    setUsersLoading(true)
    setUserMsg('')
    try {
      const res = await fetch('http://localhost:8000/api/admin/users')
      if (!res.ok) throw new Error('failed')
      const data = await res.json()
      setUsers(Array.isArray(data) ? data : [])
    } catch (e) {
      setUserMsg('❌ Failed to load users')
    } finally {
      setUsersLoading(false)
    }
  }

  const submitUser = async (e) => {
    e.preventDefault()
    try {
      setUserMsg('')
      const payload = {
        username: userForm.username,
        email: userForm.email,
        password: userForm.password || undefined,
        role: userForm.role,
        is_active: userForm.is_active,
        is_admin: userForm.is_admin,
      }
      const url = userForm.id ? `http://localhost:8000/api/admin/users/${userForm.id}` : 'http://localhost:8000/api/admin/users'
      const method = userForm.id ? 'PUT' : 'POST'
      const res = await fetch(url, {
        method,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
      })
      if (!res.ok) throw new Error('failed')
      setUserMsg('✅ User saved')
      setUserForm({ id: null, username: '', email: '', password: '', role: 'sales_man', is_active: true, is_admin: false })
      loadUsers()
    } catch (e) {
      setUserMsg('❌ Failed to save user')
    }
  }

  const editUser = (u) => {
    setUserForm({ id: u.id, username: u.username, email: u.email, password: '', role: u.role || 'sales_man', is_active: !!u.is_active, is_admin: !!u.is_admin })
  }

  const deleteUser = async (u) => {
    if (!window.confirm(`Delete user "${u.username}"?`)) return
    try {
      const res = await fetch(`http://localhost:8000/api/admin/users/${u.id}`, { method: 'DELETE' })
      if (!res.ok) throw new Error('failed')
      setUserMsg('✅ User deleted')
      loadUsers()
    } catch (e) {
      setUserMsg('❌ Failed to delete user')
    }
  }

  // Invoice Management helpers
  const searchProducts = async (searchTerm) => {
    if (!searchTerm || searchTerm.length < 2) {
      setInvoiceSearchResults([])
      return
    }
    
    const filtered = products.filter(product => 
      product.Name.toLowerCase().includes(searchTerm.toLowerCase()) ||
      (product.Category && product.Category.toLowerCase().includes(searchTerm.toLowerCase()))
    )
    setInvoiceSearchResults(filtered.slice(0, 10)) // Limit to 10 results
  }

  const addProductToInvoice = (product) => {
    const existingItem = invoiceItems.find(item => item.Name === product.Name)
    if (existingItem) {
      setInvoiceItems(invoiceItems.map(item => 
        item.Name === product.Name 
          ? { ...item, quantity: item.quantity + 1 }
          : item
      ))
    } else {
      setInvoiceItems([...invoiceItems, {
        ...product,
        quantity: 1,
        salePrice: product.Current_User_Price || 0,
        total: (product.Current_User_Price || 0) * 1
      }])
    }
    setInvoiceSearch('')
    setInvoiceSearchResults([])
  }

  const updateInvoiceItem = (productName, field, value) => {
    setInvoiceItems(invoiceItems.map(item => {
      if (item.Name === productName) {
        const updated = { ...item, [field]: value }
        if (field === 'quantity' || field === 'salePrice') {
          updated.total = updated.quantity * updated.salePrice
        }
        return updated
      }
      return item
    }))
  }

  const removeInvoiceItem = (productName) => {
    setInvoiceItems(invoiceItems.filter(item => item.Name !== productName))
  }

  const calculateInvoiceTotal = () => {
    return invoiceItems.reduce((total, item) => total + (item.total || 0), 0)
  }

  const calculateDeductions = () => {
    return invoiceItems.filter(item => {
      const minPrice = item.Current_QTY_Price || 0
      const salePrice = item.salePrice || 0
      return salePrice < minPrice
    }).map(item => ({
      ...item,
      deduction: (item.Current_QTY_Price - item.salePrice) * item.quantity
    }))
  }

  const saveInvoice = async () => {
    if (invoiceItems.length === 0) {
      setInvoiceMsg('❌ Please add at least one product to the invoice')
      return
    }

    try {
      setInvoiceMsg('')

      const invoiceData = {
        sales_man: currentSalesMan?.username || 'Unknown',
        note: invoiceNote,
        items: invoiceItems.map(item => ({
          product_name: item.Name,
          quantity: item.quantity,
          price: item.salePrice,
        })),
      }

      const res = await fetch('http://localhost:8000/api/invoices/', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(invoiceData)
      })
      if (!res.ok) throw new Error('failed')
      const data = await res.json()
      setInvoiceMsg(`✅ Invoice #${data.id} saved (Total: ${data.total})`)
      setInvoiceItems([])
      setInvoiceNote('')
      // Refresh products so quantities reflect deductions
      try { await loadProducts() } catch {}
    } catch (e) {
      setInvoiceMsg('❌ Failed to save invoice')
    }
  }

  if (currentView === 'products') {
    // Require simple login for Products: allow roles admin | pill_entry | sales_man
    if (!isProductsAuthed) {
      return (
        <div className="min-h-screen bg-gray-50 p-8">
          <div className="max-w-md mx-auto">
            <div className="bg-white rounded-lg shadow-md p-6">
              <h1 className="text-2xl font-bold text-gray-900 mb-2">📦 Products Login</h1>
              <p className="text-gray-600 mb-6">Enter credentials to access products.</p>
              {productsLoginError && (
                <div className="mb-4 p-3 rounded bg-red-50 text-red-700 text-sm">{productsLoginError}</div>
              )}
              <form onSubmit={async (e) => {
                e.preventDefault()
                setProductsLoginError('')
                try {
                  const res = await fetch('http://localhost:8000/api/admin/users')
                  if (!res.ok) throw new Error('Failed to fetch users')
                  const users = await res.json()
                  const user = users.find(u =>
                    u.username === productsLogin.username &&
                    u.email === productsLogin.email &&
                    (u.role === 'admin' || u.role === 'pill_entry' || u.role === 'sales_man' || u.is_admin === true) &&
                    u.is_active === true
                  )
                  if (user) {
                    if (productsLogin.password === 'Mm@01151800275$') {
                      try { localStorage.setItem('products_authed', 'true') } catch {}
                      setIsProductsAuthed(true)
                      setCurrentSalesMan(user)
                      // Admin should access all pages; set admin/invoices auth as well for convenience
                      if (user.role === 'admin' || user.is_admin) {
                        try { localStorage.setItem('admin_authed', 'true') } catch {}
                        setIsAdminAuthed(true)
                        try { localStorage.setItem('invoices_authed', 'true') } catch {}
                        setIsInvoicesAuthed(true)
                      }
                      await loadProducts()
                    } else {
                      setProductsLoginError('Invalid password')
                    }
                  } else {
                    setProductsLoginError('Invalid credentials or insufficient permissions')
                  }
                } catch (error) {
                  setProductsLoginError('Failed to verify credentials')
                }
              }}>
                <div className="space-y-4">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">Username</label>
                    <input
                      type="text"
                      value={productsLogin.username}
                      onChange={(e) => setProductsLogin({ ...productsLogin, username: e.target.value })}
                      className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                      placeholder="Enter username"
                      required
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">Email</label>
                    <input
                      type="email"
                      value={productsLogin.email}
                      onChange={(e) => setProductsLogin({ ...productsLogin, email: e.target.value })}
                      className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                      placeholder="Enter email"
                      required
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">Password</label>
                    <input
                      type="password"
                      value={productsLogin.password}
                      onChange={(e) => setProductsLogin({ ...productsLogin, password: e.target.value })}
                      className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                      placeholder="Enter password"
                      required
                    />
                  </div>
                  <div className="flex items-center justify-between">
                    <button type="submit" className="bg-blue-500 text-white px-4 py-2 rounded hover:bg-blue-600">Login</button>
                    <button type="button" onClick={handleBackToHome} className="text-gray-600 hover:text-gray-800">← Back</button>
                  </div>
                </div>
              </form>
            </div>
          </div>
        </div>
      )
    }
    return (
      <div className="min-h-screen bg-gray-50 p-8">
        <div className="max-w-6xl mx-auto">
          <div className="flex items-center justify-between mb-8">
            <h1 className="text-4xl font-bold text-gray-900">📦 Products</h1>
            <button 
              onClick={handleBackToHome}
              className="bg-gray-500 text-white px-4 py-2 rounded hover:bg-gray-600"
            >
              ← Back to Home
            </button>
          </div>
          {currentSalesMan && (
            <div className="mb-4 p-3 rounded bg-blue-50 text-blue-800 text-sm">
              Signed in as: <span className="font-semibold">{currentSalesMan.username}</span> · Role: <span className="uppercase">{currentSalesMan.role || (currentSalesMan.is_admin ? 'admin' : '-')}</span>
            </div>
          )}
          
          {/* Search Bar */}
          <div className="mb-6">
            <div className="bg-white rounded-lg shadow-md p-4">
              <div className="flex items-center gap-4">
                <div className="flex-1">
                  <input
                    type="text"
                    placeholder="🔍 Search products by name, description, category, or location..."
                    value={searchTerm}
                    onChange={(e) => setSearchTerm(e.target.value)}
                    className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                  />
                </div>
                {searchTerm && (
                  <button
                    onClick={() => setSearchTerm('')}
                    className="bg-gray-200 text-gray-600 px-4 py-2 rounded-lg hover:bg-gray-300 transition-colors"
                  >
                    Clear
                  </button>
                )}
              </div>
              {searchTerm && (
                <div className="mt-2 text-sm text-gray-600">
                  Showing {filteredProducts.length} of {products.length} products
                </div>
              )}
            </div>
            </div>
          
          {loading ? (
            <div className="text-center py-8">
              <div className="text-lg">Loading products...</div>
            </div>
          ) : (
            <div className="bg-white rounded-lg shadow-md p-6">
              <h2 className="text-2xl font-semibold mb-4">Product Inventory</h2>
              {filteredProducts.length > 0 ? (
                <div className="overflow-x-auto">
                  <table className="min-w-full table-auto">
                    <thead>
                      <tr className="bg-gray-100">
                        <th className="px-4 py-2 text-left">Name</th>
                        <th className="px-4 py-2 text-left">Description</th>
                        <th className="px-4 py-2 text-left">Category</th>
                        <th className="px-4 py-2 text-left">Status</th>
                        <th className="px-4 py-2 text-left">Total Qty</th>
                        <th className="px-4 py-2 text-left">Place</th>
                      </tr>
                    </thead>
                    <tbody>
                      {filteredProducts.map((product) => (
                        <tr
                          key={product.Name}
                          className={`border-b hover:bg-gray-50 cursor-pointer ${selectedProduct?.Name === product.Name ? 'bg-blue-50' : ''}`}
                          onClick={() => {
                            setSelectedProduct(product)
                            setDetailsTab('location')
                            setPurchaseHistory([])
                            setHistoryError('')
                            setNewHistory({ quantity: '', price: '', note: '' })
                          }}
                        >
                          <td className="px-4 py-2 font-medium">{product.Name}</td>
                          <td className="px-4 py-2">{product.Description || 'N/A'}</td>
                          <td className="px-4 py-2">{product.Category || 'N/A'}</td>
                          <td className="px-4 py-2">
                            <span className={`px-2 py-1 rounded text-sm ${
                              product.Status === 'Active' ? 'bg-green-100 text-green-800' : 'bg-red-100 text-red-800'
                            }`}>
                              {product.Status}
                            </span>
                          </td>
                          <td className="px-4 py-2">{product.Total_Qty || 0}</td>
                          <td className="px-4 py-2">{product.Place || 'N/A'}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              ) : (
                <div className="text-center py-8 text-gray-500">
                  {searchTerm ? (
                    <>
                      No products found matching "{searchTerm}". 
                      <button 
                        onClick={() => setSearchTerm('')}
                        className="ml-2 text-blue-600 hover:text-blue-800 underline"
                      >
                        Clear search
                      </button>
                    </>
                  ) : (
                    "No products found. The database might be empty."
                  )}
                </div>
              )}
            </div>
          )}
          {selectedProduct && (
            <div className="fixed left-0 right-0 bottom-0 bg-white border-t border-gray-200 shadow-[0_-2px_10px_rgba(0,0,0,0.05)]">
              <div className="max-w-6xl mx-auto p-4">
                <div className="flex items-center justify-between">
                  <div>
                    <div className="text-sm text-gray-500">Selected product</div>
                    <div className="text-lg font-semibold">{selectedProduct.Name}</div>
                  </div>
                  <div className="flex gap-2">
                    <button
                      className={`px-3 py-2 rounded ${detailsTab === 'location' ? 'bg-blue-500 text-white' : 'bg-gray-100 text-gray-700'}`}
                      onClick={() => setDetailsTab('location')}
                    >
                      📍 Location
                    </button>
                    <button
                      className={`px-3 py-2 rounded ${detailsTab === 'prices' ? 'bg-blue-500 text-white' : 'bg-gray-100 text-gray-700'}`}
                      onClick={async () => {
                        setDetailsTab('prices')
                        if (selectedProduct?.Name) {
                          try {
                            setHistoryLoading(true)
                            setHistoryError('')
                            const res = await fetch(`http://localhost:8000/api/products/${encodeURIComponent(selectedProduct.Name)}/history`)
                            if (!res.ok) throw new Error('Failed to load history')
                            const data = await res.json()
                            setPurchaseHistory(Array.isArray(data) ? data : [])
                          } catch (err) {
                            setHistoryError('Failed to load purchase history')
                          } finally {
                            setHistoryLoading(false)
                          }
                        }
                      }}
                    >
                      💲 فواتير / Invoices
                    </button>
                    <button
                      className={`px-3 py-2 rounded ${detailsTab === 'image' ? 'bg-blue-500 text-white' : 'bg-gray-100 text-gray-700'}`}
                      onClick={() => setDetailsTab('image')}
                    >
                      🖼️ Image
                    </button>
                    <button
                      className="px-3 py-2 rounded bg-gray-100 text-gray-700"
                      onClick={() => { setSelectedProduct(null); setDetailsTab(null) }}
                    >
                      ✖ Close
                    </button>
                  </div>
                </div>
                <div className="mt-4">
                  {detailsTab === 'location' && (
                    <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                      <div className="p-4 bg-gray-50 rounded">
                        <div className="text-sm text-gray-600">Primary Location</div>
                        <div className="text-lg font-medium">{selectedProduct.Place || 'N/A'}</div>
                      </div>
                      <div className="p-4 bg-gray-50 rounded">
                        <div className="text-sm text-gray-600">Shop 4 Qty</div>
                        <div className="text-lg font-medium">{selectedProduct.Shop_4_Qty ?? 0}</div>
                      </div>
                      <div className="p-4 bg-gray-50 rounded">
                        <div className="text-sm text-gray-600">Store 1 Qty</div>
                        <div className="text-lg font-medium">{selectedProduct.Store_1_Qty ?? 0}</div>
                      </div>
                    </div>
                  )}
                  {detailsTab === 'prices' && (
                    <div className="space-y-4">
                      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                        <div className="p-4 bg-gray-50 rounded">
                          <div className="text-sm text-gray-600">User Price</div>
                          <div className="text-2xl font-semibold text-gray-900">{selectedProduct.Current_User_Price ?? 0}</div>
                        </div>
                        <div className="p-4 bg-gray-50 rounded">
                          <div className="text-sm text-gray-600">Qty Price</div>
                          <div className="text-2xl font-semibold text-gray-900">{selectedProduct.Current_QTY_Price ?? 0}</div>
                        </div>
                        {/* Removed Add Invoice form from Products footer as requested */}
                      </div>
                      <div className="p-4 bg-white border rounded">
                        <div className="text-sm font-medium text-gray-700 mb-2">📋 سجل الفواتير / Invoice History</div>
                        {historyLoading ? (
                          <div className="text-gray-500 text-sm">Loading...</div>
                        ) : purchaseHistory.length === 0 ? (
                          <div className="text-gray-500 text-sm">No invoices yet.</div>
                        ) : (
                          <div className="max-h-56 overflow-y-auto">
                            <table className="min-w-full text-sm">
                              <thead>
                                <tr className="text-left text-gray-600">
                                  <th className="py-1 pr-4">Date</th>
                                  <th className="py-1 pr-4">Quantity</th>
                                  <th className="py-1 pr-4">Price</th>
                                  <th className="py-1 pr-4">Total</th>
                                  <th className="py-1 pr-4">Note</th>
                                  <th className="py-1 pr-4">Actions</th>
                                </tr>
                              </thead>
                              <tbody>
                                {purchaseHistory.map((h) => (
                                  <tr key={h.id} className="border-t">
                                    <td className="py-1 pr-4">{h.created_at ? new Date(h.created_at).toLocaleString() : ''}</td>
                                    <td className="py-1 pr-4">{h.quantity}</td>
                                    <td className="py-1 pr-4">{h.price}</td>
                                    <td className="py-1 pr-4">{(Number(h.quantity) || 0) * (Number(h.price) || 0)}</td>
                                    <td className="py-1 pr-4">{h.note || ''}</td>
                                    <td className="py-1 pr-4">
                                      <div className="flex gap-1">
                                        <button 
                                          onClick={() => editInvoice(h, selectedProduct.Name)}
                                          className="px-2 py-1 bg-blue-500 text-white rounded text-xs"
                                        >
                                          Edit
                                        </button>
                                        <button 
                                          onClick={() => deleteInvoice(h, selectedProduct.Name)}
                                          className="px-2 py-1 bg-red-500 text-white rounded text-xs"
                                        >
                                          Delete
                                        </button>
                                      </div>
                                    </td>
                                  </tr>
                                ))}
                              </tbody>
                            </table>
                          </div>
                        )}
                      </div>
                    </div>
                  )}
                  {detailsTab === 'image' && (
                    <div className="flex items-start gap-6 p-4 bg-gray-50 rounded">
                      <div>
                        <img
                          key={selectedProduct.Image_URL || 'no-image'}
                          src={selectedProduct.Image_URL || 'https://via.placeholder.com/300?text=No+Image'}
                          alt={selectedProduct.Name}
                          className="w-48 h-48 object-cover rounded border"
                          onError={(e) => { e.currentTarget.src = 'https://via.placeholder.com/300?text=No+Image' }}
                        />
                        {!selectedProduct.Image_URL && (
                          <div className="mt-2 text-sm text-gray-600">If no image is available, a placeholder is shown.</div>
                        )}
                      </div>
                      <div className="flex-1">
                        <div className="text-sm font-medium text-gray-700 mb-2">Data Sheet</div>
                        {selectedProduct.DataSheet_URL ? (
                          <a
                            href={selectedProduct.DataSheet_URL}
                            target="_blank"
                            rel="noreferrer"
                            className="inline-flex items-center px-3 py-2 bg-white border rounded hover:bg-gray-50 text-blue-600"
                          >
                            📄 Open Data Sheet
                          </a>
                        ) : (
                          <div className="text-sm text-gray-500">No data sheet provided.</div>
                        )}
                      </div>
                    </div>
                  )}
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    )
  }

  if (currentView === 'dashboard') {
    // Invoices page authentication
    if (!isInvoicesAuthed) {
      return (
        <div className="min-h-screen bg-gray-50 p-8">
          <div className="max-w-md mx-auto">
            <div className="bg-white rounded-lg shadow-md p-6">
              <h1 className="text-2xl font-bold text-gray-900 mb-2">📋 فواتير / Invoices Entry Login</h1>
              <p className="text-gray-600 mb-6">Enter credentials to access invoices management.</p>
              {invoicesLoginError && (
                <div className="mb-4 p-3 rounded bg-red-50 text-red-700 text-sm">{invoicesLoginError}</div>
              )}
              <form onSubmit={async (e) => {
                e.preventDefault()
                setInvoicesLoginError('')
                try {
                  // Check if user exists and has admin or pill_entry role
                  const res = await fetch('http://localhost:8000/api/admin/users')
                  if (!res.ok) throw new Error('Failed to fetch users')
                  const users = await res.json()
                  const user = users.find(u => 
                    u.username === invoicesLogin.username && 
                    u.email === invoicesLogin.email && 
                    (u.role === 'admin' || u.role === 'pill_entry') &&
                    u.is_active === true
                  )
                  
                  if (user) {
                    // For now, we'll use the seeded password check
                    if (invoicesLogin.password === 'Mm@01151800275$') {
                      try { localStorage.setItem('invoices_authed', 'true') } catch {}
                      setIsInvoicesAuthed(true)
                      setCurrentSalesMan(user) // Track current user
                      setInvoicesTab('create')
                      // Also allow Products access for invoice role
                      try { localStorage.setItem('products_authed', 'true') } catch {}
                      setIsProductsAuthed(true)
                      // If admin, auto-auth admin page too
                      if (user.role === 'admin') {
                        try { localStorage.setItem('admin_authed', 'true') } catch {}
                        setIsAdminAuthed(true)
                      }
                      await loadProducts() // Load products to show in invoices management
                    } else {
                      setInvoicesLoginError('Invalid password')
                    }
                  } else {
                    setInvoicesLoginError('Invalid credentials or insufficient permissions')
                  }
                } catch (error) {
                  setInvoicesLoginError('Failed to verify credentials')
                }
              }}>
                <div className="space-y-4">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">Username</label>
                    <input
                      type="text"
                      value={invoicesLogin.username}
                      onChange={(e) => setInvoicesLogin({ ...invoicesLogin, username: e.target.value })}
                      className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                      placeholder="Enter username"
                      required
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">Email</label>
                    <input
                      type="email"
                      value={invoicesLogin.email}
                      onChange={(e) => setInvoicesLogin({ ...invoicesLogin, email: e.target.value })}
                      className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                      placeholder="Enter email"
                      required
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">Password</label>
                    <input
                      type="password"
                      value={invoicesLogin.password}
                      onChange={(e) => setInvoicesLogin({ ...invoicesLogin, password: e.target.value })}
                      className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                      placeholder="Enter password"
                      required
                    />
                  </div>
                  <div className="flex items-center justify-between">
                    <button type="submit" className="bg-blue-500 text-white px-4 py-2 rounded hover:bg-blue-600">Login</button>
                    <button type="button" onClick={handleBackToHome} className="text-gray-600 hover:text-gray-800">← Back</button>
                  </div>
                </div>
              </form>
            </div>
          </div>
        </div>
      )
    }

    // Invoices Management Page
    return (
      <div className="min-h-screen bg-gray-50">
        <div className="flex min-h-screen">
          {/* Sidebar */}
          <aside className="w-72 bg-white border-r p-6 sticky top-0 h-screen">
            <div className="flex items-center justify-between mb-8">
              <h1 className="text-xl font-bold text-gray-900">📋 فواتير / Invoices</h1>
              <button 
                onClick={handleBackToHome}
                className="text-gray-600 hover:text-gray-900"
              >
                ← Home
              </button>
            </div>
            <nav className="space-y-2">
              <button
                onClick={() => setInvoicesTab('create')}
                className={`w-full text-left px-3 py-2 rounded ${invoicesTab==='create' ? 'bg-blue-50 text-blue-700' : 'hover:bg-gray-50'}`}
              >
                ➕ Create Invoice
              </button>
              <button
                onClick={() => setInvoicesTab('history')}
                className={`w-full text-left px-3 py-2 rounded ${invoicesTab==='history' ? 'bg-blue-50 text-blue-700' : 'hover:bg-gray-50'}`}
              >
                🕘 History Invoices
              </button>
            </nav>
            
            {/* Current User Info */}
            {currentSalesMan && (
              <div className="mt-8 p-4 bg-blue-50 rounded">
                <div className="text-sm font-medium text-blue-800">Signed in</div>
                <div className="text-lg font-bold text-blue-900">{currentSalesMan.username}</div>
                <div className="text-sm text-blue-600">{currentSalesMan.email}</div>
                <div className="text-xs text-blue-700 mt-1">Role: {currentSalesMan.role || (currentSalesMan.is_admin ? 'admin' : '-')}</div>
              </div>
            )}
          </aside>

          {/* Content */}
          <main className="flex-1 p-8">
            {invoicesTab === 'create' ? (
            <div className="bg-white rounded-lg shadow-md p-6">
              <div className="flex items-center justify-between mb-6">
                <div>
                  <h2 className="text-2xl font-semibold">📋 إنشاء فاتورة جديدة / Create New Invoice</h2>
                  <p className="text-gray-600 mt-1">Add products to create a multi-product invoice.</p>
                </div>
                <button
                  onClick={() => {
                    setInvoiceItems([])
                    setInvoiceNote('')
                    setInvoiceMsg('')
                  }}
                  className="bg-gray-500 text-white px-4 py-2 rounded hover:bg-gray-600"
                >
                  Clear Invoice
                </button>
              </div>
              
              {invoiceMsg && <div className="mb-4 p-3 rounded border text-sm">{invoiceMsg}</div>}
              
              {/* Product Search */}
              <div className="mb-6">
                <h3 className="text-lg font-semibold mb-3">🔍 Search & Add Products</h3>
                <div className="relative">
                  <input
                    type="text"
                    value={invoiceSearch}
                    onChange={(e) => {
                      setInvoiceSearch(e.target.value)
                      searchProducts(e.target.value)
                    }}
                    className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                    placeholder="Type product name to search..."
                  />
                  
                  {/* Search Results Dropdown */}
                  {invoiceSearchResults.length > 0 && (
                    <div className="absolute z-10 w-full mt-1 bg-white border border-gray-300 rounded-lg shadow-lg max-h-60 overflow-y-auto">
                      {invoiceSearchResults.map(product => (
                        <div
                          key={product.Name}
                          onClick={() => addProductToInvoice(product)}
                          className="p-3 hover:bg-gray-50 cursor-pointer border-b border-gray-100"
                        >
                          <div className="font-medium">{product.Name}</div>
                          <div className="text-sm text-gray-500">
                            Category: {product.Category || 'N/A'} | 
                            Available: {product.Total_Qty || 0} | 
                            Min Price: {product.Current_QTY_Price || 0}
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>

              {/* Invoice Items */}
              {invoiceItems.length > 0 && (
                <div className="mb-6">
                  <h3 className="text-lg font-semibold mb-3">📦 Invoice Items</h3>
                  <div className="overflow-x-auto">
                    <table className="min-w-full border border-gray-300 rounded-lg">
                      <thead className="bg-gray-50">
                        <tr>
                          <th className="px-4 py-3 text-left border-b">Product</th>
                          <th className="px-4 py-3 text-left border-b">Min Price</th>
                          <th className="px-4 py-3 text-left border-b">Sale Price</th>
                          <th className="px-4 py-3 text-left border-b">Quantity</th>
                          <th className="px-4 py-3 text-left border-b">Total</th>
                          <th className="px-4 py-3 text-left border-b">Actions</th>
                        </tr>
                      </thead>
                      <tbody>
                        {invoiceItems.map(item => (
                          <tr key={item.Name} className="border-b">
                            <td className="px-4 py-3">
                              <div className="font-medium">{item.Name}</div>
                              <div className="text-sm text-gray-500">{item.Category || 'N/A'}</div>
                            </td>
                            <td className="px-4 py-3">{item.Current_QTY_Price || 0}</td>
                            <td className="px-4 py-3">
                              <input
                                type="number"
                                min="0"
                                value={item.salePrice}
                                onChange={(e) => updateInvoiceItem(item.Name, 'salePrice', parseFloat(e.target.value) || 0)}
                                className="w-20 px-2 py-1 border rounded"
                              />
                            </td>
                            <td className="px-4 py-3">
                              <input
                                type="number"
                                min="1"
                                value={item.quantity}
                                onChange={(e) => updateInvoiceItem(item.Name, 'quantity', parseInt(e.target.value) || 1)}
                                className="w-16 px-2 py-1 border rounded"
                              />
                            </td>
                            <td className="px-4 py-3 font-medium">{item.total || 0}</td>
                            <td className="px-4 py-3">
                              <button
                                onClick={() => removeInvoiceItem(item.Name)}
                                className="px-2 py-1 bg-red-500 text-white rounded text-sm hover:bg-red-600"
                              >
                                Remove
                              </button>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              )}

              {/* Deduction Alerts */}
              {calculateDeductions().length > 0 && (
                <div className="mb-6 p-4 bg-red-50 border border-red-200 rounded-lg">
                  <h4 className="text-red-800 font-semibold mb-2">⚠️ Price Deduction Alert</h4>
                  <div className="text-red-700 text-sm">
                    The following products were sold below minimum price:
                  </div>
                  {calculateDeductions().map(item => (
                    <div key={item.Name} className="text-red-600 text-sm mt-1">
                      • {item.Name}: Deduction of {item.deduction} (sold at {item.salePrice}, minimum is {item.Current_QTY_Price})
                    </div>
                  ))}
                </div>
              )}

              {/* Invoice Summary */}
              {invoiceItems.length > 0 && (
                <div className="mb-6 p-4 bg-gray-50 rounded-lg">
                  <h3 className="text-lg font-semibold mb-3">📊 Invoice Summary</h3>
                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-1">Invoice Note</label>
                      <textarea
                        value={invoiceNote}
                        onChange={(e) => setInvoiceNote(e.target.value)}
                        className="w-full px-3 py-2 border rounded"
                        rows="2"
                        placeholder="Add a note to this invoice..."
                      />
                    </div>
                    <div className="flex flex-col justify-end">
                      <div className="text-right">
                        <div className="text-2xl font-bold text-gray-900">
                          Total: {calculateInvoiceTotal()}
                        </div>
                        <div className="text-sm text-gray-600">
                          Items: {invoiceItems.length}
                        </div>
                      </div>
                    </div>
                  </div>
                  
                  <div className="mt-4 flex justify-end">
                    <button
                      onClick={saveInvoice}
                      className="bg-green-500 text-white px-6 py-3 rounded-lg hover:bg-green-600 text-lg font-semibold"
                    >
                      💾 Save Invoice
                    </button>
                  </div>
                </div>
              )}
            </div>
            ) : (
              <InvoicesHistory />
            )}
          </main>
        </div>
      </div>
    )
  }

  if (currentView === 'admin') {
    // Require simple admin auth before showing admin panel
    if (!isAdminAuthed) {
      return (
        <div className="min-h-screen bg-gray-50 p-8">
          <div className="max-w-md mx-auto">
            <div className="bg-white rounded-lg shadow-md p-6">
              <h1 className="text-2xl font-bold text-gray-900 mb-2">🔐 Admin Login</h1>
              <p className="text-gray-600 mb-6">Enter admin credentials to access the panel.</p>
              {adminLoginError && (
                <div className="mb-4 p-3 rounded bg-red-50 text-red-700 text-sm">{adminLoginError}</div>
              )}
              <form onSubmit={async (e) => {
                e.preventDefault()
                setAdminLoginError('')
                try {
                  // Check if user exists and is admin
                  const res = await fetch('http://localhost:8000/api/admin/users')
                  if (!res.ok) throw new Error('Failed to fetch users')
                  const users = await res.json()
                  const adminUser = users.find(u => 
                    u.username === adminLogin.username && 
                    u.email === adminLogin.email && 
                    u.is_admin === true && 
                    u.is_active === true
                  )
                  
                  if (adminUser) {
                    // For now, we'll use the seeded password check
                    // In production, you'd verify the password hash
                    if (adminLogin.password === 'Mm@01151800275$') {
                      try { localStorage.setItem('admin_authed', 'true') } catch {}
                      setIsAdminAuthed(true)
                      if (products.length === 0) {
                        loadProducts()
                      }
                    } else {
                      setAdminLoginError('Invalid password')
                    }
                  } else {
                    setAdminLoginError('Invalid credentials or user is not an admin')
                  }
                } catch (error) {
                  setAdminLoginError('Failed to verify credentials')
                }
              }}>
                <div className="space-y-4">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">Username</label>
                    <input
                      type="text"
                      value={adminLogin.username}
                      onChange={(e) => setAdminLogin({ ...adminLogin, username: e.target.value })}
                      className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                      placeholder="Enter username"
                      required
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">Email</label>
                    <input
                      type="email"
                      value={adminLogin.email}
                      onChange={(e) => setAdminLogin({ ...adminLogin, email: e.target.value })}
                      className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                      placeholder="Enter email"
                      required
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">Password</label>
                    <input
                      type="password"
                      value={adminLogin.password}
                      onChange={(e) => setAdminLogin({ ...adminLogin, password: e.target.value })}
                      className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                      placeholder="Enter password"
                      required
                    />
                  </div>
                  <div className="flex items-center justify-between">
                    <button type="submit" className="bg-blue-500 text-white px-4 py-2 rounded hover:bg-blue-600">Login</button>
                    <button type="button" onClick={handleBackToHome} className="text-gray-600 hover:text-gray-800">← Back</button>
                  </div>
                </div>
              </form>
            </div>
          </div>
        </div>
      )
    }
    return (
      <div className="min-h-screen bg-gray-50">
        <div className="flex min-h-screen">
          {/* Sidebar */}
          <aside className="w-72 bg-white border-r p-6 sticky top-0 h-screen">
            <div className="flex items-center justify-between mb-8">
              <h1 className="text-xl font-bold text-gray-900">⚙️ Admin</h1>
              <button 
                onClick={handleBackToHome}
                className="text-gray-600 hover:text-gray-900"
              >
                ← Home
              </button>
            </div>
            <nav className="space-y-2">
              <button
                onClick={() => setCurrentView('admin')}
                className="w-full text-left px-3 py-2 rounded bg-purple-50 text-purple-700"
              >
                Products Management
              </button>
              <button
                onClick={() => { setCurrentView('admin-users'); loadUsers() }}
                className="w-full text-left px-3 py-2 rounded hover:bg-gray-50"
              >
                Users Management
              </button>
            </nav>
            {currentSalesMan && (
              <div className="mt-8 p-4 bg-purple-50 rounded">
                <div className="text-sm font-medium text-purple-800">Signed in</div>
                <div className="text-lg font-bold text-purple-900">{currentSalesMan.username}</div>
                <div className="text-sm text-purple-600">{currentSalesMan.email}</div>
                <div className="text-xs text-purple-700 mt-1">Role: {currentSalesMan.role || (currentSalesMan.is_admin ? 'admin' : '-')}</div>
              </div>
            )}
          </aside>

          {/* Content */}
          <main className="flex-1 p-8">
          {/* Add Product Form */}
          <div className="bg-white rounded-lg shadow-md p-6 mb-8">
            <h2 className="text-2xl font-semibold mb-6">➕ Add New Product</h2>
            <form onSubmit={async (e) => {
              e.preventDefault()
              const formData = new FormData(e.target)
              const shopQty = Math.max(0, parseInt(formData.get('shop_4_qty')) || 0)
              const storeQty = Math.max(0, parseInt(formData.get('store_1_qty')) || 0)
              const totalQty = shopQty + storeQty
              const productData = {
                Name: formData.get('name'),
                Description: formData.get('description'),
                Place: formData.get('place'),
                Image_URL: formData.get('image_url') || undefined,
                DataSheet_URL: formData.get('datasheet_url') || undefined,
                Shop_4_Qty: shopQty,
                Store_1_Qty: storeQty,
                Total_Qty: totalQty,
                Current_QTY_Price: Math.max(0, parseInt(formData.get('qty_price')) || 0),
                Current_User_Price: Math.max(0, parseInt(formData.get('user_price')) || 0),
                Category: formData.get('category'),
                Status: totalQty > 0 ? 'Active' : 'Inactive'
              }
              
              try {
                const response = await fetch('http://localhost:8000/api/products/', {
                  method: 'POST',
                  headers: {
                    'Content-Type': 'application/json',
                  },
                  body: JSON.stringify(productData),
                })
                
                if (response.ok) {
                  setAdminMessage('✅ Product added successfully!')
                  e.target.reset()
                  handleViewProducts() // Refresh products list
                } else {
                  setAdminMessage('❌ Failed to add product')
                }
              } catch (error) {
                setAdminMessage('❌ Error adding product')
              }
            }}>
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Product Name *</label>
                  <input
                    type="text"
                    name="name"
                    required
                    className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                    placeholder="Enter product name"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Category</label>
                  <input
                    type="text"
                    name="category"
                    className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                    placeholder="Enter category"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Location</label>
                  <input
                    type="text"
                    name="place"
                    className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                    placeholder="Enter location"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Image URL</label>
                  <input
                    type="url"
                    name="image_url"
                    className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                    placeholder="https://..."
                  />
                  <div className="mt-2 flex items-center gap-2">
                    <input
                      type="file"
                      accept="image/*"
                      onChange={async (e) => {
                        const file = e.target.files?.[0]
                        if (!file) return
                        const fd = new FormData()
                        fd.append('file', file)
                        try {
                          const res = await fetch('http://localhost:8000/api/upload/image', { method: 'POST', body: fd })
                          if (!res.ok) throw new Error('Upload failed')
                          const data = await res.json()
                          const form = e.target.closest('form')
                          const input = form?.querySelector('input[name="image_url"]')
                          if (input) input.value = data.url.startsWith('http') ? data.url : `http://localhost:8000${data.url}`
                        } catch (err) {
                          alert('Image upload failed')
                        }
                      }}
                      className="block text-sm"
                    />
                    <span className="text-xs text-gray-500">Upload to auto-fill URL</span>
                  </div>
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Data Sheet URL</label>
                  <input
                    type="url"
                    name="datasheet_url"
                    className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                    placeholder="https://... (.pdf or image)"
                  />
                  <div className="mt-2 flex items-center gap-2">
                    <input
                      type="file"
                      accept=".pdf,image/*"
                      onChange={async (e) => {
                        const file = e.target.files?.[0]
                        if (!file) return
                        const fd = new FormData()
                        fd.append('file', file)
                        try {
                          const res = await fetch('http://localhost:8000/api/upload/datasheet', { method: 'POST', body: fd })
                          if (!res.ok) throw new Error('Upload failed')
                          const data = await res.json()
                          const form = e.target.closest('form')
                          const input = form?.querySelector('input[name="datasheet_url"]')
                          if (input) input.value = data.url.startsWith('http') ? data.url : `http://localhost:8000${data.url}`
                        } catch (err) {
                          alert('Datasheet upload failed')
                        }
                      }}
                      className="block text-sm"
                    />
                    <span className="text-xs text-gray-500">Upload to auto-fill URL</span>
                  </div>
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Shop 4 Qty</label>
                  <input
                    type="number"
                    name="shop_4_qty"
                    min="0"
                    className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                    placeholder="0"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Store 1 Qty</label>
                  <input
                    type="number"
                    name="store_1_qty"
                    min="0"
                    className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                    placeholder="0"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Total Qty (auto)</label>
                  <input
                    type="number"
                    name="total_qty"
                    min="0"
                    readOnly
                    value={0}
                    className="w-full px-3 py-2 border border-gray-300 rounded-md bg-gray-50 focus:outline-none"
                    placeholder="Auto-calculated"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Qty Price</label>
                  <input
                    type="number"
                    name="qty_price"
                    min="0"
                    className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                    placeholder="0"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">User Price</label>
                  <input
                    type="number"
                    name="user_price"
                    min="0"
                    className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                    placeholder="0"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Status</label>
                  <select
                    name="status"
                    className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                  >
                    <option value="Active">Active</option>
                    <option value="Inactive">Inactive</option>
                    <option value="Discontinued">Discontinued</option>
                  </select>
                </div>
              </div>
              <div className="mt-4">
                <label className="block text-sm font-medium text-gray-700 mb-1">Description</label>
                <textarea
                  name="description"
                  rows={3}
                  className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                  placeholder="Enter product description"
                />
              </div>
              <div className="mt-6">
                <button
                  type="submit"
                  className="bg-blue-500 text-white px-6 py-2 rounded-md hover:bg-blue-600 focus:outline-none focus:ring-2 focus:ring-blue-500"
                >
                  Add Product
                </button>
              </div>
            </form>
          </div>

          {/* Products Management Table */}
          <div className="bg-white rounded-lg shadow-md p-6">
            <div className="flex items-center justify-between mb-6">
              <h2 className="text-2xl font-semibold">📦 Manage Products</h2>
              <button 
                onClick={loadProducts}
                className="bg-green-500 text-white px-4 py-2 rounded hover:bg-green-600"
              >
                🔄 Refresh Products
              </button>
            </div>
            
            {products.length > 0 ? (
              <div className="overflow-x-auto">
                <table className="min-w-full table-auto">
                  <thead>
                    <tr className="bg-gray-100">
                      <th className="px-4 py-2 text-left">Name</th>
                      <th className="px-4 py-2 text-left">Category</th>
                      <th className="px-4 py-2 text-left">Status</th>
                      <th className="px-4 py-2 text-left">Total Qty</th>
                      <th className="px-4 py-2 text-left">Place</th>
                      <th className="px-4 py-2 text-left">Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {products.map((product) => (
                      <tr key={product.Name} className="border-b">
                        <td className="px-4 py-2 font-medium">{product.Name}</td>
                        <td className="px-4 py-2">{product.Category || 'N/A'}</td>
                        <td className="px-4 py-2">
                          <span className={`px-2 py-1 rounded text-sm ${
                            product.Status === 'Active' ? 'bg-green-100 text-green-800' : 'bg-red-100 text-red-800'
                          }`}>
                            {product.Status}
                          </span>
                        </td>
                        <td className="px-4 py-2">{product.Total_Qty || 0}</td>
                        <td className="px-4 py-2">{product.Place || 'N/A'}</td>
                        <td className="px-4 py-2">
                          <div className="flex gap-2">
                            <button
                              onClick={async () => {
                                if (window.confirm(`Are you sure you want to delete "${product.Name}"?`)) {
                                  try {
                                    const response = await fetch(`http://localhost:8000/api/products/${encodeURIComponent(product.Name)}`, {
                                      method: 'DELETE',
                                    })
                                    if (response.ok) {
                                      setAdminMessage('✅ Product deleted successfully!')
                                      handleViewProducts() // Refresh products list
                                    } else {
                                      setAdminMessage('❌ Failed to delete product')
                                    }
                                  } catch (error) {
                                    setAdminMessage('❌ Error deleting product')
                                  }
                                }
                              }}
                              className="bg-red-500 text-white px-3 py-1 rounded text-sm hover:bg-red-600"
                            >
                              🗑️ Delete
                            </button>
                            <button
                              onClick={() => handleEditProduct(product)}
                              className="bg-blue-500 text-white px-3 py-1 rounded text-sm hover:bg-blue-600"
                            >
                              ✏️ Edit
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            ) : (
              <div className="text-center py-8 text-gray-500">
                No products found. Add some products using the form above.
              </div>
            )}
            </div>
          {/* Status Messages */}
          {adminMessage && (
            <div className="mt-6 p-4 bg-blue-50 border border-blue-200 rounded-lg">
              <p className="text-blue-800">{adminMessage}</p>
            </div>
          )}

          {/* Advanced Edit Modal */}
          {showEditModal && editingProduct && (
            <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
              <div className="bg-white rounded-lg shadow-xl max-w-4xl w-full mx-4 max-h-[90vh] overflow-y-auto">
                <div className="p-6">
                  <div className="flex items-center justify-between mb-6">
                    <h2 className="text-2xl font-semibold text-gray-900">✏️ Edit Product: {editingProduct.Name}</h2>
                    <button
                      onClick={handleCloseEditModal}
                      className="text-gray-400 hover:text-gray-600 text-2xl font-bold"
                    >
                      ×
                    </button>
                  </div>

                  <form onSubmit={async (e) => {
                    e.preventDefault()
                    const formData = new FormData(e.target)
                    const shopQty = Math.max(0, parseInt(formData.get('shop_4_qty')) || 0)
                    const storeQty = Math.max(0, parseInt(formData.get('store_1_qty')) || 0)
                    const totalQty = shopQty + storeQty
                    const updatedData = {
                      Name: formData.get('name'),
                      Description: formData.get('description'),
                      Place: formData.get('place'),
                      Image_URL: formData.get('image_url') || undefined,
                      DataSheet_URL: formData.get('datasheet_url') || undefined,
                      Shop_4_Qty: shopQty,
                      Store_1_Qty: storeQty,
                      Total_Qty: totalQty,
                      Current_QTY_Price: Math.max(0, parseInt(formData.get('qty_price')) || 0),
                      Current_User_Price: Math.max(0, parseInt(formData.get('user_price')) || 0),
                      Category: formData.get('category'),
                      Status: totalQty > 0 ? 'Active' : 'Inactive'
                    }
                    await handleUpdateProduct(updatedData)
                  }}>
                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                      <div className="md:col-span-2">
                        <label className="block text-sm font-medium text-gray-700 mb-2">Product Name *</label>
                        <input
                          type="text"
                          name="name"
                          defaultValue={editingProduct.Name}
                          required
                          className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                          placeholder="Enter product name"
                        />
                      </div>
                      <div>
                        <label className="block text-sm font-medium text-gray-700 mb-2">Status</label>
                        <select
                          name="status"
                          defaultValue={editingProduct.Status}
                          className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                        >
                          <option value="Active">Active</option>
                          <option value="Inactive">Inactive</option>
                          <option value="Discontinued">Discontinued</option>
                        </select>
                      </div>
                      <div>
                        <label className="block text-sm font-medium text-gray-700 mb-2">Category</label>
                        <input
                          type="text"
                          name="category"
                          defaultValue={editingProduct.Category || ''}
                          className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                          placeholder="Enter category"
                        />
                      </div>
                      <div>
                        <label className="block text-sm font-medium text-gray-700 mb-2">Location</label>
                        <input
                          type="text"
                          name="place"
                          defaultValue={editingProduct.Place || ''}
                          className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                          placeholder="Enter location"
                        />
                      </div>
                      <div>
                        <label className="block text-sm font-medium text-gray-700 mb-2">Image URL</label>
                        <input
                          type="url"
                          name="image_url"
                          defaultValue={editingProduct.Image_URL || ''}
                          className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                          placeholder="https://..."
                        />
                        <div className="mt-2 flex items-center gap-2">
                          <input
                            type="file"
                            accept="image/*"
                            onChange={async (e) => {
                              const file = e.target.files?.[0]
                              if (!file) return
                              const fd = new FormData()
                              fd.append('file', file)
                              try {
                                const res = await fetch('http://localhost:8000/api/upload/image', { method: 'POST', body: fd })
                                if (!res.ok) throw new Error('Upload failed')
                                const data = await res.json()
                                const form = e.target.closest('form')
                                const input = form?.querySelector('input[name="image_url"]')
                                if (input) input.value = data.url.startsWith('http') ? data.url : `http://localhost:8000${data.url}`
                              } catch (err) {
                                alert('Image upload failed')
                              }
                            }}
                            className="block text-sm"
                          />
                          <span className="text-xs text-gray-500">Upload to auto-fill URL</span>
                        </div>
                      </div>
                      <div>
                        <label className="block text-sm font-medium text-gray-700 mb-2">Data Sheet URL</label>
                        <input
                          type="url"
                          name="datasheet_url"
                          defaultValue={editingProduct.DataSheet_URL || ''}
                          className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                          placeholder="https://... (.pdf or image)"
                        />
                        <div className="mt-2 flex items-center gap-2">
                          <input
                            type="file"
                            accept=".pdf,image/*"
                            onChange={async (e) => {
                              const file = e.target.files?.[0]
                              if (!file) return
                              const fd = new FormData()
                              fd.append('file', file)
                              try {
                                const res = await fetch('http://localhost:8000/api/upload/datasheet', { method: 'POST', body: fd })
                                if (!res.ok) throw new Error('Upload failed')
                                const data = await res.json()
                                const form = e.target.closest('form')
                                const input = form?.querySelector('input[name="datasheet_url"]')
                                if (input) input.value = data.url.startsWith('http') ? data.url : `http://localhost:8000${data.url}`
                              } catch (err) {
                                alert('Datasheet upload failed')
                              }
                            }}
                            className="block text-sm"
                          />
                          <span className="text-xs text-gray-500">Upload to auto-fill URL</span>
                        </div>
                      </div>
                      <div>
                        <label className="block text-sm font-medium text-gray-700 mb-2">Shop 4 Quantity</label>
                        <input
                          type="number"
                          name="shop_4_qty"
                          defaultValue={editingProduct.Shop_4_Qty || 0}
                          min="0"
                          className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                          placeholder="0"
                        />
                      </div>
                      <div>
                        <label className="block text-sm font-medium text-gray-700 mb-2">Store 1 Quantity</label>
                        <input
                          type="number"
                          name="store_1_qty"
                          defaultValue={editingProduct.Store_1_Qty || 0}
                          min="0"
                          className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                          placeholder="0"
                        />
                      </div>
                      <div>
                        <label className="block text-sm font-medium text-gray-700 mb-2">Total Quantity (auto)</label>
                        <input
                          type="number"
                          name="total_qty"
                          defaultValue={editingProduct.Total_Qty || 0}
                          min="0"
                          readOnly
                          className="w-full px-4 py-3 border border-gray-300 rounded-lg bg-gray-50 focus:outline-none"
                          placeholder="Auto-calculated"
                        />
                      </div>
                      <div>
                        <label className="block text-sm font-medium text-gray-700 mb-2">Qty Price</label>
                        <input
                          type="number"
                          name="qty_price"
                          defaultValue={editingProduct.Current_QTY_Price || 0}
                          min="0"
                          className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                          placeholder="0"
                        />
                      </div>
                      <div>
                        <label className="block text-sm font-medium text-gray-700 mb-2">User Price</label>
                        <input
                          type="number"
                          name="user_price"
                          defaultValue={editingProduct.Current_User_Price || 0}
                          min="0"
                          className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                          placeholder="0"
                        />
                      </div>
                    </div>

                    <div className="mt-6">
                      <label className="block text-sm font-medium text-gray-700 mb-2">Description</label>
                      <textarea
                        name="description"
                        defaultValue={editingProduct.Description || ''}
                        rows={4}
                        className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                        placeholder="Enter product description"
                      />
                    </div>

                    {/* Current Values Display */}
                    <div className="mt-6 p-4 bg-gray-50 rounded-lg">
                      <h3 className="text-lg font-medium text-gray-900 mb-3">📊 Current Values</h3>
                      <div className="grid grid-cols-2 md:grid-cols-4 gap-4 text-sm">
                        <div>
                          <span className="font-medium text-gray-600">Shop 4 Qty:</span>
                          <span className="ml-2 text-gray-900">{editingProduct.Shop_4_Qty || 0}</span>
                        </div>
                        <div>
                          <span className="font-medium text-gray-600">Store 1 Qty:</span>
                          <span className="ml-2 text-gray-900">{editingProduct.Store_1_Qty || 0}</span>
                        </div>
                        <div>
                          <span className="font-medium text-gray-600">Total Qty:</span>
                          <span className="ml-2 text-gray-900">{editingProduct.Total_Qty || 0}</span>
                        </div>
                        <div>
                          <span className="font-medium text-gray-600">Status:</span>
                          <span className={`ml-2 px-2 py-1 rounded text-xs ${
                            editingProduct.Status === 'Active' ? 'bg-green-100 text-green-800' : 'bg-red-100 text-red-800'
                          }`}>
                            {editingProduct.Status}
                          </span>
                        </div>
                      </div>
                    </div>

                    <div className="flex items-center justify-end gap-4 mt-8 pt-6 border-t border-gray-200">
                      <button
                        type="button"
                        onClick={handleCloseEditModal}
                        className="px-6 py-3 border border-gray-300 text-gray-700 rounded-lg hover:bg-gray-50 focus:outline-none focus:ring-2 focus:ring-gray-500"
                      >
                        Cancel
                      </button>
                      <button
                        type="submit"
                        className="px-6 py-3 bg-blue-500 text-white rounded-lg hover:bg-blue-600 focus:outline-none focus:ring-2 focus:ring-blue-500"
                      >
                        💾 Update Product
                      </button>
                    </div>
                  </form>
                </div>
              </div>
            </div>
          )}
          </main>
        </div>
      </div>
    )
  }

  // Admin Users view
  if (currentView === 'admin-users') {
    if (!isAdminAuthed) {
      return (
        <div className="min-h-screen bg-gray-50 p-8">
          <div className="max-w-md mx-auto">
            <div className="bg-white rounded-lg shadow-md p-6">
              <h1 className="text-2xl font-bold text-gray-900 mb-2">🔐 Admin Login</h1>
              <p className="text-gray-600 mb-6">Enter admin credentials to access the panel.</p>
              {adminLoginError && (
                <div className="mb-4 p-3 rounded bg-red-50 text-red-700 text-sm">{adminLoginError}</div>
              )}
              <form onSubmit={async (e) => {
                e.preventDefault()
                setAdminLoginError('')
                try {
                  // Check if user exists and is admin
                  const res = await fetch('http://localhost:8000/api/admin/users')
                  if (!res.ok) throw new Error('Failed to fetch users')
                  const users = await res.json()
                  const adminUser = users.find(u => 
                    u.username === adminLogin.username && 
                    u.email === adminLogin.email && 
                    u.is_admin === true && 
                    u.is_active === true
                  )
                  
                  if (adminUser) {
                    // For now, we'll use the seeded password check
                    // In production, you'd verify the password hash
                    if (adminLogin.password === 'Mm@01151800275$') {
                      try { localStorage.setItem('admin_authed', 'true') } catch {}
                      setIsAdminAuthed(true)
                      loadUsers()
                    } else {
                      setAdminLoginError('Invalid password')
                    }
                  } else {
                    setAdminLoginError('Invalid credentials or user is not an admin')
                  }
                } catch (error) {
                  setAdminLoginError('Failed to verify credentials')
                }
              }}>
                <div className="space-y-4">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">Username</label>
                    <input
                      type="text"
                      value={adminLogin.username}
                      onChange={(e) => setAdminLogin({ ...adminLogin, username: e.target.value })}
                      className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                      placeholder="Enter username"
                      required
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">Email</label>
                    <input
                      type="email"
                      value={adminLogin.email}
                      onChange={(e) => setAdminLogin({ ...adminLogin, email: e.target.value })}
                      className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                      placeholder="Enter email"
                      required
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">Password</label>
                    <input
                      type="password"
                      value={adminLogin.password}
                      onChange={(e) => setAdminLogin({ ...adminLogin, password: e.target.value })}
                      className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                      placeholder="Enter password"
                      required
                    />
                  </div>
                  <div className="flex items-center justify-between">
                    <button type="submit" className="bg-blue-500 text-white px-4 py-2 rounded hover:bg-blue-600">Login</button>
                    <button type="button" onClick={() => setCurrentView('admin')} className="text-gray-600 hover:text-gray-800">← Back</button>
                  </div>
                </div>
              </form>
            </div>
          </div>
        </div>
      )
    }
    return (
      <div className="min-h-screen bg-gray-50">
        <div className="flex min-h-screen">
          {/* Sidebar */}
          <aside className="w-72 bg-white border-r p-6 sticky top-0 h-screen">
            <div className="flex items-center justify-between mb-8">
              <h1 className="text-xl font-bold text-gray-900">⚙️ Admin</h1>
              <button 
                onClick={() => setCurrentView('admin')}
                className="text-gray-600 hover:text-gray-900"
              >
                ← Products
              </button>
            </div>
            <nav className="space-y-2">
              <button
                onClick={() => setCurrentView('admin')}
                className="w-full text-left px-3 py-2 rounded hover:bg-gray-50"
              >
                Products Management
              </button>
              <button
                onClick={() => { setCurrentView('admin-users'); loadUsers() }}
                className="w-full text-left px-3 py-2 rounded bg-purple-50 text-purple-700"
              >
                Users Management
              </button>
            </nav>
            {currentSalesMan && (
              <div className="mt-8 p-4 bg-purple-50 rounded">
                <div className="text-sm font-medium text-purple-800">Signed in</div>
                <div className="text-lg font-bold text-purple-900">{currentSalesMan.username}</div>
                <div className="text-sm text-purple-600">{currentSalesMan.email}</div>
                <div className="text-xs text-purple-700 mt-1">Role: {currentSalesMan.role || (currentSalesMan.is_admin ? 'admin' : '-')}</div>
              </div>
            )}
          </aside>

          {/* Content */}
          <main className="flex-1 p-8">
              <div className="bg-white rounded-lg shadow-md p-6">
                <div className="flex items-center justify-between mb-6">
                  <div>
                    <h2 className="text-2xl font-semibold">Manage Users</h2>
                    <p className="text-gray-600 mt-1">Add or edit users with roles: Admin, Pill Entry, Sales Man.</p>
                  </div>
                  <button
                    onClick={() => setUserForm({ id: null, username: '', email: '', password: '', role: 'sales_man', is_active: true, is_admin: false })}
                    className="bg-green-500 text-white px-4 py-2 rounded hover:bg-green-600 flex items-center gap-2"
                  >
                    ➕ Add New User
                  </button>
                </div>
                {userMsg && <div className="mb-4 p-3 rounded border text-sm">{userMsg}</div>}
                <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                  <form onSubmit={submitUser} className="space-y-4">
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-1">Username</label>
                      <input value={userForm.username} onChange={(e)=>setUserForm({...userForm, username:e.target.value})} className="w-full px-3 py-2 border rounded" required />
                    </div>
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-1">Email</label>
                      <input type="email" value={userForm.email} onChange={(e)=>setUserForm({...userForm, email:e.target.value})} className="w-full px-3 py-2 border rounded" required />
                    </div>
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-1">Password</label>
                      <input type="password" value={userForm.password} onChange={(e)=>setUserForm({...userForm, password:e.target.value})} className="w-full px-3 py-2 border rounded" placeholder={userForm.id ? '(leave blank to keep)' : ''} required={!userForm.id} />
                    </div>
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-1">Role</label>
                      <select value={userForm.role} onChange={(e)=>setUserForm({...userForm, role:e.target.value})} className="w-full px-3 py-2 border rounded" required>
                        <option value="admin">Admin</option>
                        <option value="pill_entry">Pill Entry</option>
                        <option value="sales_man">Sales Man</option>
                      </select>
                    </div>
                    <div className="flex items-center gap-4">
                      <label className="flex items-center gap-2 text-sm">
                        <input type="checkbox" checked={userForm.is_active} onChange={(e)=>setUserForm({...userForm, is_active:e.target.checked})} className="rounded" /> Active
                      </label>
                      <label className="flex items-center gap-2 text-sm">
                        <input type="checkbox" checked={userForm.is_admin} onChange={(e)=>setUserForm({...userForm, is_admin:e.target.checked})} className="rounded" /> Is Admin
                      </label>
                    </div>
                    <div className="flex items-center gap-2">
                      <button type="submit" className="bg-blue-500 text-white px-4 py-2 rounded">{userForm.id ? 'Update User' : 'Save User'}</button>
                      {userForm.id && (
                        <button type="button" onClick={()=>setUserForm({ id: null, username: '', email: '', password: '', role: 'sales_man', is_active: true, is_admin: false })} className="px-3 py-2 rounded border">Clear</button>
                      )}
                    </div>
                  </form>

                  <div>
                    <h3 className="text-lg font-semibold mb-2">Existing Users</h3>
                    <div className="text-sm text-gray-500 mb-2">Click edit to load into the form.</div>
                    <div className="mt-2 bg-white border rounded">
                      {usersLoading ? (
                        <div className="p-4 text-gray-600">Loading...</div>
                      ) : users.length === 0 ? (
                        <div className="p-4 text-gray-600">No users.</div>
                      ) : (
                        <div className="overflow-x-auto">
                          <table className="min-w-full text-sm">
                            <thead>
                              <tr className="bg-gray-50">
                                <th className="text-left p-2">Username</th>
                                <th className="text-left p-2">Email</th>
                                <th className="text-left p-2">Role</th>
                                <th className="text-left p-2">Active</th>
                                <th className="text-left p-2">Admin</th>
                                <th className="text-left p-2">Actions</th>
                              </tr>
                            </thead>
                            <tbody>
                              {users.map(u => (
                                <tr key={u.id} className="border-t">
                                  <td className="p-2">{u.username}</td>
                                  <td className="p-2">{u.email}</td>
                                  <td className="p-2 capitalize">{u.role || '-'}</td>
                                  <td className="p-2">{u.is_active ? 'Yes' : 'No'}</td>
                                  <td className="p-2">{u.is_admin ? 'Yes' : 'No'}</td>
                                  <td className="p-2">
                                    <div className="flex items-center gap-2">
                                      <button onClick={()=>editUser(u)} className="px-2 py-1 rounded border">Edit</button>
                                      <button onClick={()=>deleteUser(u)} className="px-2 py-1 rounded bg-red-500 text-white">Delete</button>
                                    </div>
                                  </td>
                                </tr>
                              ))}
                            </tbody>
                          </table>
                        </div>
                      )}
                    </div>
                  </div>
                </div>
              </div>
          </main>
        </div>
      </div>
    )
  }

  // Home view
  return (
    <div className="min-h-screen bg-gray-50 p-8">
      <div className="max-w-4xl mx-auto">
        <h1 className="text-4xl font-bold text-gray-900 mb-8">
          🎉 Inventory Management System
        </h1>
        
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 mb-8">
          <div className="bg-white p-6 rounded-lg shadow-md">
            <h2 className="text-xl font-semibold mb-4">📦 Products</h2>
            <p className="text-gray-600">Manage your product inventory</p>
            <button 
              onClick={handleViewProducts}
              className="mt-4 bg-blue-500 text-white px-4 py-2 rounded hover:bg-blue-600"
            >
              View Products
            </button>
          </div>
          
          <div className="bg-white p-6 rounded-lg shadow-md">
            <h2 className="text-xl font-semibold mb-4">📋 فواتير / Invoices Entry</h2>
            <p className="text-gray-600">Manage invoice entries and purchase history</p>
            <button 
              onClick={handleViewDashboard}
              className="mt-4 bg-green-500 text-white px-4 py-2 rounded hover:bg-green-600"
            >
              📋 فواتير / Invoices Entry
            </button>
          </div>
          
          <div className="bg-white p-6 rounded-lg shadow-md">
            <h2 className="text-xl font-semibold mb-4">⚙️ Admin</h2>
            <p className="text-gray-600">System administration</p>
            <button 
              onClick={handleViewAdmin}
              className="mt-4 bg-purple-500 text-white px-4 py-2 rounded hover:bg-purple-600"
            >
              Admin Panel
            </button>
          </div>

          <div className="bg-white p-6 rounded-lg shadow-md">
            <h2 className="text-xl font-semibold mb-4"><span className="text-orange-500">G</span><span className="text-gray-900">amma-pt</span></h2>
            <p className="text-gray-600">AI RAG over documents and web datasheets</p>
            <a
              href="/gamma-pt"
              className="mt-4 inline-block bg-gray-800 text-white px-4 py-2 rounded hover:bg-gray-900"
            >
              Open Gamma-pt
            </a>
          </div>
        </div>
        
        <div className="bg-white p-6 rounded-lg shadow-md">
          <h2 className="text-xl font-semibold mb-4">🚀 System Status</h2>
          <div className="space-y-2">
            <div className="flex items-center">
              <div className="w-3 h-3 bg-green-500 rounded-full mr-3"></div>
              <span>Frontend: Running on port 3001</span>
            </div>
            <div className="flex items-center">
              <div className="w-3 h-3 bg-green-500 rounded-full mr-3"></div>
              <span>Backend: Running on port 8000</span>
            </div>
            <div className="flex items-center">
              <div className="w-3 h-3 bg-green-500 rounded-full mr-3"></div>
              <span>Database: SQLite ready</span>
            </div>
          </div>
        </div>
        
        <div className="mt-8 text-center">
          <p className="text-gray-600">
            ✅ System is working! Click the buttons above to explore the features.
          </p>
        </div>
      </div>
    </div>
  )
}

export default App

// --- Inline component: Invoices History page ---
function InvoicesHistory() {
  const [product, setProduct] = React.useState('')
  const [start, setStart] = React.useState('')
  const [end, setEnd] = React.useState('')
  const [items, setItems] = React.useState([])
  const [page, setPage] = React.useState(1)
  const [pages, setPages] = React.useState(1)
  const [total, setTotal] = React.useState(0)
  const [loading, setLoading] = React.useState(false)
  const [error, setError] = React.useState('')
  const [selected, setSelected] = React.useState(null)

  const fetchPage = async (p, reset=false) => {
    setLoading(true)
    setError('')
    try {
      const params = new URLSearchParams()
      params.set('page', String(p))
      params.set('size', '5')
      if (product) params.set('product_name', product)
      if (start) params.set('start_date', new Date(start).toISOString())
      if (end) params.set('end_date', new Date(end).toISOString())
      const res = await fetch(`http://localhost:8000/api/invoices/?${params.toString()}`)
      if (!res.ok) throw new Error('failed')
      const data = await res.json()
      setPage(data.page || p)
      setPages(data.pages || 1)
      setTotal(data.total || 0)
      setItems(prev => reset ? (data.items || []) : [...prev, ...(data.items || [])])
    } catch (e) {
      setError('Failed to load history')
    } finally {
      setLoading(false)
    }
  }

  const onSearch = () => {
    setItems([])
    setSelected(null)
    fetchPage(1, true)
  }

  React.useEffect(() => {
    fetchPage(1, true)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  return (
    <div className="bg-white rounded-lg shadow-md p-6">
      {error && (
        <div className="mb-3 p-3 rounded border border-red-200 text-sm text-red-700 bg-red-50">{error}</div>
      )}
      <div className="flex items-end gap-3 mb-4">
        <div className="flex-1">
          <label className="block text-sm text-gray-700 mb-1">Search product</label>
          <input value={product} onChange={(e)=>setProduct(e.target.value)} placeholder="Type product name" className="w-full px-3 py-2 border rounded" />
        </div>
        <div>
          <label className="block text-sm text-gray-700 mb-1">Start date</label>
          <input type="datetime-local" value={start} onChange={(e)=>setStart(e.target.value)} className="px-3 py-2 border rounded" />
        </div>
        <div>
          <label className="block text-sm text-gray-700 mb-1">End date</label>
          <input type="datetime-local" value={end} onChange={(e)=>setEnd(e.target.value)} className="px-3 py-2 border rounded" />
        </div>
        <button onClick={onSearch} disabled={loading} className="h-10 px-4 bg-blue-500 text-white rounded hover:bg-blue-600">{loading ? 'Searching...' : 'Search'}</button>
        <button onClick={() => { setProduct(''); setStart(''); setEnd(''); setItems([]); fetchPage(1, true) }} className="h-10 px-3 border rounded">Clear</button>
      </div>

      <div className="flex items-center justify-between mb-3 text-sm text-gray-600">
        <div>Total: {total}</div>
        <div>Page {page} of {pages}</div>
      </div>

      <div className="border rounded divide-y">
        {items.length === 0 && !loading && !error && (
          <div className="p-4 text-gray-500">No history found.</div>
        )}
        {selected ? (
          <InvoiceDetails invoiceId={selected} onBack={() => setSelected(null)} />
        ) : (
          items.map(inv => (
            <div key={inv.id} className="p-4">
              <div className="flex items-center justify-between">
                <div className="font-medium text-gray-900">Invoice #{inv.id}</div>
                <div className="text-xs text-gray-500">{inv.created_at ? new Date(inv.created_at).toLocaleString() : ''}</div>
              </div>
              <div className="text-sm text-gray-700">Items: {inv.items_count} · Total: {inv.total}</div>
              {inv.sales_man && <div className="text-xs text-gray-600">Sales Man: {inv.sales_man}</div>}
              {inv.note && <div className="text-xs text-gray-500 mt-1">{inv.note}</div>}
              <div className="mt-2">
                <button onClick={() => setSelected(inv.id)} className="px-3 py-1 text-sm bg-gray-100 rounded hover:bg-gray-200">View details</button>
              </div>
            </div>
          ))
        )}
        {loading && <div className="p-4 text-sm text-gray-500">Loading...</div>}
      </div>

      {!selected && (
      <div className="mt-3 flex items-center justify-between">
        <button
          disabled={loading}
          onClick={() => { setItems([]); fetchPage(1, true) }}
          className="px-3 py-2 border rounded"
        >
          Refresh
        </button>
        <button
          disabled={loading || page >= pages}
          onClick={() => fetchPage(page + 1)}
          className={`px-4 py-2 rounded ${page < pages ? 'bg-gray-100 hover:bg-gray-200' : 'bg-gray-50 text-gray-400'}`}
        >
          {page < pages ? 'Load more' : 'No more'}
        </button>
      </div>
      )}
    </div>
  )
}

function InvoiceDetails({ invoiceId, onBack }) {
  const [data, setData] = React.useState(null)
  const [loading, setLoading] = React.useState(true)
  const [error, setError] = React.useState('')

  React.useEffect(() => {
    let active = true
    ;(async () => {
      setLoading(true)
      setError('')
      try {
        const res = await fetch(`http://localhost:8000/api/invoices/${invoiceId}`)
        if (!res.ok) throw new Error('failed')
        const j = await res.json()
        if (active) setData(j)
      } catch (e) {
        if (active) setError('Failed to load invoice details')
      } finally {
        if (active) setLoading(false)
      }
    })()
    return () => { active = false }
  }, [invoiceId])

  if (loading) return <div className="p-4 text-sm text-gray-500">Loading invoice...</div>
  if (error) return (
    <div className="p-4">
      <div className="mb-2 text-sm text-red-600">{error}</div>
      <button onClick={onBack} className="px-3 py-2 border rounded">Back</button>
    </div>
  )
  if (!data) return null

  return (
    <div className="p-4">
      <button onClick={onBack} className="mb-3 px-3 py-1 text-sm border rounded">← Back to list</button>
      <div className="flex items-center justify-between mb-2">
        <div className="text-lg font-semibold">Invoice #{data.id}</div>
        <div className="text-xs text-gray-500">{data.created_at ? new Date(data.created_at).toLocaleString() : ''}</div>
      </div>
      {data.sales_man && <div className="text-sm text-gray-700">Sales Man: {data.sales_man}</div>}
      {data.note && <div className="text-sm text-gray-600">Note: {data.note}</div>}
      <div className="mt-4 border rounded">
        <div className="px-4 py-2 bg-gray-50 text-sm font-medium">Items</div>
        <div className="divide-y">
          {data.items?.map(it => (
            <div key={it.id} className="p-3">
              <div className="flex items-center justify-between">
                <div className="font-medium text-gray-900">{it.product_name}</div>
                <div className="text-sm text-gray-700">Total: {it.total}</div>
              </div>
              <div className="text-xs text-gray-600">Qty: {it.quantity} · Price: {it.price}</div>
            </div>
          ))}
        </div>
        <div className="px-4 py-2 text-right text-sm font-semibold">Grand Total: {data.total}</div>
      </div>
    </div>
  )
}
