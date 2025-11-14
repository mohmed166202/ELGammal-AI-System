import React, { useState } from 'react'
import { useFileUpload } from '../../hooks/useFileUpload'
import { Upload, File, X, CheckCircle, AlertCircle, Download } from '../icons/CustomIcons'
import { formatFileSize } from '../../utils/helpers'

export function FileUpload() {
  const [showPreview, setShowPreview] = useState(false)
  const [previewData, setPreviewData] = useState(null)

  const {
    getRootProps,
    getInputProps,
    isDragActive,
    isDragReject,
    uploading,
    uploadProgress,
    uploadedFile,
    uploadError,
    resetUpload,
  } = useFileUpload({
    onSuccess: (response, file) => {
      setPreviewData(response.preview)
      setShowPreview(true)
    },
    onError: (error, file) => {
      console.error('Upload error:', error)
    },
  })

  const [columnMapping, setColumnMapping] = useState({})
  const [processingError, setProcessingError] = useState(null)

  const handleImport = async () => {
    if (uploadedFile) {
      try {
        console.log('uploadedFile object:', uploadedFile);
        console.log('uploadedFile.response:', uploadedFile.response);
        
        setProcessingError(null)
        
        // Ensure we have a valid response object
        if (!uploadedFile.response) {
          throw new Error('Invalid file upload response');
        }
        
        // Create a default column mapping if none exists
        const mapping = Object.keys(columnMapping).length > 0 ? columnMapping : {
          // Default mapping based on preview data headers
          ...Object.keys(previewData[0] || {}).reduce((acc, key) => {
            acc[key] = key; // Map each column to itself by default
            return acc;
          }, {})
        }

        console.log('Sending mapping:', mapping);
        console.log('Mapping type:', typeof mapping);
        console.log('Mapping stringified:', JSON.stringify(mapping));
        
        // Process the file with column mapping
        const fileId = uploadedFile.response?.filename || "unknown_file";
        console.log('Using file_id:', fileId);
        
        // Validate the mapping object before sending
        if (!mapping || typeof mapping !== 'object') {
          throw new Error('Invalid column mapping format');
        }
        
        // Ensure all mapping values are strings
        const cleanMapping = {};
        Object.keys(mapping).forEach(key => {
          cleanMapping[key] = String(mapping[key]);
        });
        
        console.log('Clean mapping:', cleanMapping);
        
        // Process the file
        const processResponse = await uploadApi.processFile(
          fileId,
          cleanMapping
        )
        
        console.log('Processing response:', processResponse.data)
        
        // Check if the response indicates an error
        if (processResponse.data && processResponse.data.success === false) {
          throw new Error(processResponse.data.error || 'Error processing file');
        }

        // Check if data was already imported during processing
        if (processResponse.data.status === 'imported') {
          console.log('Data already imported during processing');
          alert(`File processed and imported successfully! Imported ${processResponse.data.imported_count} products.`);
          
          // Refresh the page to show new products
          window.location.reload();
          return;
        }

        // If data is ready for import, now import it
        if (processResponse.data.status === 'ready_for_import' && processResponse.data.preview_data) {
          console.log('Importing processed data...');
          
          const importResponse = await uploadApi.importData(processResponse.data.preview_data);
          console.log('Import response:', importResponse.data);
          
          if (importResponse.data.success) {
            alert(`File imported successfully! Imported ${importResponse.data.imported_count} products, skipped ${importResponse.data.skipped_count} duplicates.`);
            
            // Refresh the page to show new products
            window.location.reload();
          } else {
            throw new Error(importResponse.data.error || 'Import failed');
          }
        } else {
          throw new Error('No data ready for import');
        }
        
      } catch (error) {
        console.error('Processing error:', error)
        console.error('Error response:', error.response)
        console.error('Error data:', error.response?.data)
        setProcessingError(error.response?.data?.detail || error.message || 'Error processing file')
      }
    }
  }

  const downloadTemplate = () => {
    // Create a sample CSV template
    const csvContent = [
      'Name,Description,Place,Category,Status,Shop_4_Qty,Store_1_Qty,Total_Qty,Current_QTY_Price,Current_User_Price',
      'Sample Product 1,Sample description,Warehouse A,Electronics,Active,10,5,15,25.50,30.00',
      'Sample Product 2,Another description,Warehouse B,Components,Active,20,10,30,15.75,18.50'
    ].join('\n')
    
    const blob = new Blob([csvContent], { type: 'text/csv' })
    const url = window.URL.createObjectURL(blob)
    const link = document.createElement('a')
    link.href = url
    link.download = 'inventory_template.csv'
    document.body.appendChild(link)
    link.click()
    document.body.removeChild(link)
    window.URL.revokeObjectURL(url)
  }

  return (
    <div className="space-y-6">
      {/* Upload Area */}
      <div
        {...getRootProps()}
        className={`
          border-2 border-dashed rounded-lg p-8 text-center cursor-pointer transition-colors
          ${isDragActive ? 'border-primary-500 bg-primary-50' : 'border-gray-300'}
          ${isDragReject ? 'border-red-500 bg-red-50' : ''}
          ${uploading ? 'pointer-events-none opacity-50' : ''}
        `}
      >
        <input {...getInputProps()} />
        
        {uploading ? (
          <div className="space-y-4">
            <div className="loading-spinner mx-auto h-8 w-8"></div>
            <div>
              <p className="text-lg font-medium text-gray-900">Uploading...</p>
              <div className="w-full bg-gray-200 rounded-full h-2 mt-2">
                <div 
                  className="bg-primary-600 h-2 rounded-full transition-all duration-300"
                  style={{ width: `${uploadProgress}%` }}
                ></div>
              </div>
              <p className="text-sm text-gray-600 mt-1">{uploadProgress}% complete</p>
            </div>
          </div>
        ) : (
          <div className="space-y-4">
            <Upload className="mx-auto h-12 w-12 text-gray-400" />
            <div>
              <p className="text-lg font-medium text-gray-900">
                {isDragActive ? 'Drop the file here' : 'Upload CSV or Excel file'}
              </p>
              <p className="text-sm text-gray-600">
                Drag and drop your file here, or click to browse
              </p>
              <p className="text-xs text-gray-500 mt-2">
                Supported formats: CSV, XLS, XLSX (Max 10MB)
              </p>
            </div>
          </div>
        )}
      </div>

      {/* Upload Error */}
      {uploadError && (
        <div className="bg-red-50 border border-red-200 rounded-lg p-4">
          <div className="flex items-center gap-2">
            <AlertCircle className="h-5 w-5 text-red-600" />
            <p className="text-red-800 font-medium">Upload Error</p>
          </div>
          <p className="text-red-700 mt-1">{uploadError}</p>
          <button
            onClick={resetUpload}
            className="mt-3 text-sm text-red-600 hover:text-red-800 underline"
          >
            Try again
          </button>
        </div>
      )}

      {/* Upload Success */}
      {uploadedFile && (
        <div className="bg-green-50 border border-green-200 rounded-lg p-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <CheckCircle className="h-5 w-5 text-green-600" />
              <div>
                <p className="text-green-800 font-medium">File uploaded successfully</p>
                <p className="text-green-700 text-sm">
                  {uploadedFile.file.name} ({formatFileSize(uploadedFile.file.size)})
                </p>
              </div>
            </div>
            <button
              onClick={resetUpload}
              className="text-green-600 hover:text-green-800"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>
      )}

      {/* Preview Data */}
      {showPreview && previewData && (
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="text-lg font-semibold">Preview Data</h3>
            <button
              onClick={() => setShowPreview(false)}
              className="text-gray-400 hover:text-gray-600"
            >
              <X className="h-5 w-5" />
            </button>
          </div>
          
          <div className="bg-gray-50 rounded-lg p-4">
            <div className="overflow-x-auto">
              <table className="min-w-full text-sm">
                <thead>
                  <tr className="border-b border-gray-200">
                    {Object.keys(previewData[0] || {}).map((key) => (
                      <th key={key} className="text-left py-2 px-3 font-medium text-gray-700">
                        {key}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {previewData.slice(0, 5).map((row, index) => (
                    <tr key={index} className="border-b border-gray-100">
                      {Object.values(row).map((value, cellIndex) => (
                        <td key={cellIndex} className="py-2 px-3 text-gray-600">
                          {String(value)}
                        </td>
                      ))}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            {previewData.length > 5 && (
              <p className="text-sm text-gray-500 mt-2">
                Showing first 5 rows of {previewData.length} total rows
              </p>
            )}
          </div>
        </div>
      )}

      {/* Processing Error */}
      {processingError && (
        <div className="bg-red-50 border border-red-200 rounded-lg p-4">
          <div className="flex items-center gap-2">
            <AlertCircle className="h-5 w-5 text-red-600" />
            <p className="text-red-800 font-medium">Processing Error</p>
          </div>
          <p className="text-red-700 mt-1">{processingError}</p>
        </div>
      )}

      {/* Column Mapping */}
      {uploadedFile && previewData && previewData.length > 0 && (
        <div className="space-y-4">
          <h3 className="text-lg font-semibold">Column Mapping</h3>
          <p className="text-sm text-gray-600">Map the columns from your file to the system fields</p>
          
          <div className="bg-gray-50 rounded-lg p-4">
            <div className="grid grid-cols-2 gap-4">
              {Object.keys(previewData[0] || {}).map((key) => (
                <div key={key} className="flex flex-col">
                  <label className="text-sm font-medium text-gray-700 mb-1">{key}</label>
                  <select
                    className="form-select rounded-md border-gray-300 shadow-sm"
                    value={columnMapping[key] || key}
                    onChange={(e) => setColumnMapping(prev => ({
                      ...prev,
                      [key]: e.target.value
                    }))}
                  >
                    <option value={key}>{key}</option>
                    {/* Add other system field options here */}
                    <option value="name">Product Name</option>
                    <option value="description">Description</option>
                    <option value="category">Category</option>
                    <option value="place">Location</option>
                    <option value="quantity">Quantity</option>
                    <option value="price">Price</option>
                  </select>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* Actions */}
      <div className="flex items-center justify-between pt-4 border-t border-gray-200">
        <button
          onClick={downloadTemplate}
          className="btn btn-outline"
        >
          <Download className="h-4 w-4 mr-2" />
          Download Template
        </button>
        
        <div className="flex items-center gap-3">
          {uploadedFile && (
            <button
              onClick={resetUpload}
              className="btn btn-outline"
            >
              Cancel
            </button>
          )}
          {uploadedFile && (
            <button
              onClick={handleImport}
              className="btn btn-primary"
            >
              Process & Import Data
            </button>
          )}
        </div>
      </div>
    </div>
  )
}
