import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
// import { toast } from 'react-hot-toast'

/**
 * Generic hook for GET requests
 */
export function useApiQuery(key, apiCall, options = {}) {
  return useQuery({
    queryKey: key,
    queryFn: apiCall,
    ...options,
  })
}

/**
 * Generic hook for mutations (POST, PUT, DELETE)
 */
export function useApiMutation(apiCall, options = {}) {
  const queryClient = useQueryClient()
  
  return useMutation({
    mutationFn: apiCall,
    onSuccess: (data, variables, context) => {
      // Show success message
      if (options.successMessage) {
        console.log('Success:', options.successMessage)
      }
      
      // Invalidate related queries
      if (options.invalidateQueries) {
        options.invalidateQueries.forEach(queryKey => {
          queryClient.invalidateQueries({ queryKey })
        })
      }
      
      // Call custom onSuccess
      if (options.onSuccess) {
        options.onSuccess(data, variables, context)
      }
    },
    onError: (error, variables, context) => {
      // Show error message
      const errorMessage = error.response?.data?.detail || error.message || 'An error occurred'
      console.error('Error:', errorMessage)
      
      // Call custom onError
      if (options.onError) {
        options.onError(error, variables, context)
      }
    },
  })
}

/**
 * Hook for paginated data
 */
export function usePaginatedQuery(key, apiCall, params = {}, options = {}) {
  return useQuery({
    queryKey: [...key, params],
    queryFn: () => apiCall(params),
    keepPreviousData: true,
    ...options,
  })
}

/**
 * Hook for infinite scroll data
 */
export function useInfiniteQuery(key, apiCall, options = {}) {
  return useInfiniteQuery({
    queryKey: key,
    queryFn: ({ pageParam = 1 }) => apiCall({ page: pageParam }),
    getNextPageParam: (lastPage) => {
      if (lastPage.page < lastPage.pages) {
        return lastPage.page + 1
      }
      return undefined
    },
    ...options,
  })
}
