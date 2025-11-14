import axios from 'axios'

// Create axios instance with default config
const api = axios.create({
  baseURL: '/api',
  timeout: 10000,
  headers: {
    'Content-Type': 'application/json',
  },
})

// Request interceptor
api.interceptors.request.use(
  (config) => {
    // Add auth token if available
    const token = localStorage.getItem('auth_token')
    if (token) {
      config.headers.Authorization = `Bearer ${token}`
    }
    return config
  },
  (error) => {
    return Promise.reject(error)
  }
)

// Response interceptor
api.interceptors.response.use(
  (response) => {
    return response
  },
  (error) => {
    if (error.response?.status === 401) {
      // Handle unauthorized access
      localStorage.removeItem('auth_token')
      window.location.href = '/login'
    }
    return Promise.reject(error)
  }
)

// Products API
export const productsApi = {
  // Get paginated products
  getProducts: (params = {}) => api.get('/products', { params }),
  
  // Get single product
  getProduct: (name) => api.get(`/products/${name}`),
  
  // Create product
  createProduct: (data) => api.post('/products', data),
  
  // Update product
  updateProduct: (name, data) => api.put(`/products/${name}`, data),
  
  // Delete product
  deleteProduct: (name) => api.delete(`/products/${name}`),
  
  // Get categories
  getCategories: () => api.get('/products/categories/list'),
  
  // Get product stats
  getStats: () => api.get('/products/stats/summary'),
}

// Transactions API
export const transactionsApi = {
  // Get paginated transactions
  getTransactions: (params = {}) => api.get('/transactions', { params }),
  
  // Get single transaction
  getTransaction: (id) => api.get(`/transactions/${id}`),
  
  // Create transaction
  createTransaction: (data) => api.post('/transactions', data),
  
  // Update transaction
  updateTransaction: (id, data) => api.put(`/transactions/${id}`, data),
  
  // Delete transaction
  deleteTransaction: (id) => api.delete(`/transactions/${id}`),
  
  // Get transaction stats
  getStats: (params = {}) => api.get('/transactions/stats/summary', { params }),
}

// Upload API
export const uploadApi = {
  // Upload file
  uploadFile: (file) => {
    const formData = new FormData()
    formData.append('file', file)
    return api.post('/upload', formData, {
      headers: {
        'Content-Type': 'multipart/form-data',
      },
    })
  },
  
  // Process uploaded file
  processFile: (fileId, columnMapping) => {
    console.log('API processFile called with:', { fileId, columnMapping });
    
    // Create FormData for multipart/form-data submission
    const formData = new FormData();
    
    // Ensure file_id is valid
    if (!fileId) {
      console.error('Missing file_id');
      fileId = 'unknown_file';
    }
    formData.append('file_id', fileId);
    
    // Ensure columnMapping is properly handled
    try {
      if (columnMapping && typeof columnMapping === 'object') {
        // Ensure we're sending a clean JSON string without escaped quotes
        const mappingStr = JSON.stringify(columnMapping);
        formData.append('column_mapping', mappingStr);
        console.log('API sending column_mapping:', mappingStr);
        console.log('API sending column_mapping type:', typeof mappingStr);
      } else {
        // If columnMapping is not an object, send an empty object
        formData.append('column_mapping', JSON.stringify({}));
        console.log('API sending empty column_mapping');
      }
    } catch (error) {
      console.error('Error processing column mapping:', error);
      formData.append('column_mapping', JSON.stringify({}));
    }
    
    console.log('Sending file_id:', fileId);
    
    // Log the actual FormData content
    for (let pair of formData.entries()) {
      console.log(pair[0] + ': ' + pair[1]);
    }
    
    return api.post('/upload/process', formData, {
      headers: {
        'Content-Type': 'multipart/form-data',
      },
    });
  },
  
  // Import data
  importData: (data) => api.post('/upload/import', data),
  
  // Get CSV template
  getCsvTemplate: () => api.get('/upload/templates/csv'),
  
  // Get Excel template
  getExcelTemplate: () => api.get('/upload/templates/excel'),
}

// Admin API
export const adminApi = {
  // Get dashboard stats
  getDashboardStats: () => api.get('/admin/dashboard'),
  
  // Get inventory report
  getInventoryReport: () => api.get('/admin/reports/inventory'),
  
  // Get transaction report
  getTransactionReport: () => api.get('/admin/reports/transactions'),
  
  // Export data
  exportData: (format = 'csv') => api.get(`/admin/export?format=${format}`),
  
  // Create backup
  createBackup: () => api.post('/admin/backup'),
  
  // Clear cache
  clearCache: () => api.post('/admin/clear-cache'),
  
  // Cleanup old data
  cleanupData: () => api.post('/admin/maintenance/cleanup'),
  
  // Get system info
  getSystemInfo: () => api.get('/admin/system/info'),
}

// Health check
export const healthApi = {
  check: () => api.get('/health'),
}

// Backend-AI RAG API
export const ragApi = {
  // Use absolute base in dev to avoid proxy issues
  ingest: (formData) => api.post('http://localhost:8000/api/ai/ingest', formData, {
    headers: { 'Content-Type': 'multipart/form-data' },
  }),
  ask: (data) => api.post('http://localhost:8000/api/ai/ask', data),
  searchAndFetch: (data) => api.post('http://localhost:8000/api/ai/search', data),
  saveDatasheet: (data) => api.post('http://localhost:8000/api/ai/save-datasheet', data),
  reindex: () => api.post('http://localhost:8000/api/ai/reindex'),
}

export default api
