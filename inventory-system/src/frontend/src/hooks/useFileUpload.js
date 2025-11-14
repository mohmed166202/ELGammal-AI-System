import { useState, useCallback } from 'react'
import { useDropzone } from 'react-dropzone'
import { uploadApi } from '../services/api'
// import { toast } from 'react-hot-toast'

export function useFileUpload(options = {}) {
  const [uploading, setUploading] = useState(false)
  const [uploadProgress, setUploadProgress] = useState(0)
  const [uploadedFile, setUploadedFile] = useState(null)
  const [uploadError, setUploadError] = useState(null)

  const onDrop = useCallback(async (acceptedFiles) => {
    const file = acceptedFiles[0]
    if (!file) return

    setUploading(true)
    setUploadError(null)
    setUploadProgress(0)

    try {
      // Validate file type
      const allowedTypes = options.allowedTypes || [
        'text/csv',
        'application/vnd.ms-excel',
        'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'
      ]
      
      if (!allowedTypes.includes(file.type)) {
        throw new Error('Invalid file type. Please upload a CSV or Excel file.')
      }

      // Validate file size
      const maxSize = options.maxSize || 10 * 1024 * 1024 // 10MB
      if (file.size > maxSize) {
        throw new Error(`File size must be less than ${(maxSize / (1024 * 1024)).toFixed(1)}MB`)
      }

      // Simulate upload progress
      const progressInterval = setInterval(() => {
        setUploadProgress(prev => {
          if (prev >= 90) {
            clearInterval(progressInterval)
            return 90
          }
          return prev + 10
        })
      }, 100)

      // Upload file
      const response = await uploadApi.uploadFile(file)
      
      clearInterval(progressInterval)
      setUploadProgress(100)
      
      setUploadedFile({
        file,
        response: response.data,
        preview: response.data.preview_data
      })

      if (options.onSuccess) {
        options.onSuccess(response.data, file)
      }

      console.log('File uploaded successfully!')

    } catch (error) {
      setUploadError(error.message)
      if (options.onError) {
        options.onError(error, file)
      }
      console.error('Upload error:', error.message)
    } finally {
      setUploading(false)
      setTimeout(() => setUploadProgress(0), 1000)
    }
  }, [options])

  const { getRootProps, getInputProps, isDragActive, isDragReject } = useDropzone({
    onDrop,
    accept: {
      'text/csv': ['.csv'],
      'application/vnd.ms-excel': ['.xls'],
      'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet': ['.xlsx']
    },
    multiple: false,
    maxSize: options.maxSize || 10 * 1024 * 1024,
  })

  const resetUpload = useCallback(() => {
    setUploadedFile(null)
    setUploadError(null)
    setUploadProgress(0)
  }, [])

  return {
    // Dropzone props
    getRootProps,
    getInputProps,
    isDragActive,
    isDragReject,
    
    // Upload state
    uploading,
    uploadProgress,
    uploadedFile,
    uploadError,
    
    // Actions
    resetUpload,
  }
}
