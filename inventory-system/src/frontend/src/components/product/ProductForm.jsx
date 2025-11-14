import React from 'react'
import { useForm } from 'react-hook-form'
import { useMutation, useQuery } from '@tanstack/react-query'
import { productsApi } from '../../services/api'
import { required, minLength, maxLength } from '../../utils/validators'

export function ProductForm({ product, onSuccess, onCancel }) {
  const isEditing = !!product

  const { register, handleSubmit, formState: { errors }, reset } = useForm({
    defaultValues: product || {
      Name: '',
      Description: '',
      Place: '',
      Shop_4_Qty: 0,
      Store_1_Qty: 0,
      Total_Qty: 0,
      Current_QTY_Price: 0,
      Current_User_Price: 0,
      Category: '',
      Status: 'Active',
    }
  })

  const { data: categories } = useQuery({
    queryKey: ['categories'],
    queryFn: () => productsApi.getCategories(),
  })

  const createMutation = useMutation({
    mutationFn: (data) => productsApi.createProduct(data),
    onSuccess: () => {
      reset()
      onSuccess?.()
    },
  })

  const updateMutation = useMutation({
    mutationFn: (data) => productsApi.updateProduct(product.Name, data),
    onSuccess: () => {
      onSuccess?.()
    },
  })

  const onSubmit = (data) => {
    if (isEditing) {
      updateMutation.mutate(data)
    } else {
      createMutation.mutate(data)
    }
  }

  const isLoading = createMutation.isPending || updateMutation.isPending

  return (
    <form onSubmit={handleSubmit(onSubmit)} className="space-y-6">
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {/* Product Name */}
        <div className="md:col-span-2">
          <label className="block text-sm font-medium text-gray-700 mb-2">
            Product Name *
          </label>
          <input
            {...register('Name', {
              validate: required('Product name is required')
            })}
            className="input"
            placeholder="Enter product name"
          />
          {errors.Name && (
            <p className="text-sm text-red-600 mt-1">{errors.Name.message}</p>
          )}
        </div>

        {/* Description */}
        <div className="md:col-span-2">
          <label className="block text-sm font-medium text-gray-700 mb-2">
            Description
          </label>
          <textarea
            {...register('Description')}
            rows={3}
            className="input"
            placeholder="Enter product description"
          />
        </div>

        {/* Place */}
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-2">
            Location
          </label>
          <input
            {...register('Place')}
            className="input"
            placeholder="e.g., Warehouse A"
          />
        </div>

        {/* Category */}
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-2">
            Category
          </label>
          <select {...register('Category')} className="input">
            <option value="">Select category</option>
            {categories?.map((category) => (
              <option key={category} value={category}>
                {category}
              </option>
            ))}
          </select>
        </div>

        {/* Status */}
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-2">
            Status
          </label>
          <select {...register('Status')} className="input">
            <option value="Active">Active</option>
            <option value="Inactive">Inactive</option>
            <option value="Discontinued">Discontinued</option>
          </select>
        </div>

        {/* Shop 4 Quantity */}
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-2">
            Shop 4 Quantity
          </label>
          <input
            {...register('Shop_4_Qty', { valueAsNumber: true })}
            type="number"
            min="0"
            className="input"
            placeholder="0"
          />
        </div>

        {/* Store 1 Quantity */}
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-2">
            Store 1 Quantity
          </label>
          <input
            {...register('Store_1_Qty', { valueAsNumber: true })}
            type="number"
            min="0"
            className="input"
            placeholder="0"
          />
        </div>

        {/* Total Quantity */}
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-2">
            Total Quantity
          </label>
          <input
            {...register('Total_Qty', { valueAsNumber: true })}
            type="number"
            min="0"
            className="input"
            placeholder="0"
          />
        </div>

        {/* Current QTY Price */}
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-2">
            Current QTY Price
          </label>
          <input
            {...register('Current_QTY_Price', { valueAsNumber: true })}
            type="number"
            min="0"
            className="input"
            placeholder="0"
          />
        </div>

        {/* Current User Price */}
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-2">
            Current User Price
          </label>
          <input
            {...register('Current_User_Price', { valueAsNumber: true })}
            type="number"
            min="0"
            className="input"
            placeholder="0"
          />
        </div>
      </div>

      {/* Form Actions */}
      <div className="flex items-center justify-end gap-3 pt-6 border-t border-gray-200">
        <button
          type="button"
          onClick={onCancel}
          className="btn btn-outline"
          disabled={isLoading}
        >
          Cancel
        </button>
        <button
          type="submit"
          className="btn btn-primary"
          disabled={isLoading}
        >
          {isLoading ? (
            <div className="loading-spinner mr-2"></div>
          ) : null}
          {isEditing ? 'Update Product' : 'Create Product'}
        </button>
      </div>
    </form>
  )
}
