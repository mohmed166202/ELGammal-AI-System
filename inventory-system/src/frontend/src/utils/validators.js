/**
 * Validation utilities for forms and data
 */

/**
 * Required field validator
 */
export function required(value, message = 'This field is required') {
  if (!value || (typeof value === 'string' && !value.trim())) {
    return message
  }
  return null
}

/**
 * Email validator
 */
export function email(value, message = 'Please enter a valid email address') {
  if (!value) return null // Allow empty if not required
  
  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/
  if (!emailRegex.test(value)) {
    return message
  }
  return null
}

/**
 * Minimum length validator
 */
export function minLength(min, message) {
  return (value) => {
    if (!value) return null
    
    if (value.length < min) {
      return message || `Must be at least ${min} characters long`
    }
    return null
  }
}

/**
 * Maximum length validator
 */
export function maxLength(max, message) {
  return (value) => {
    if (!value) return null
    
    if (value.length > max) {
      return message || `Must be no more than ${max} characters long`
    }
    return null
  }
}

/**
 * Number validator
 */
export function number(value, message = 'Must be a valid number') {
  if (!value) return null
  
  if (isNaN(value) || isNaN(parseFloat(value))) {
    return message
  }
  return null
}

/**
 * Positive number validator
 */
export function positiveNumber(value, message = 'Must be a positive number') {
  const numError = number(value)
  if (numError) return numError
  
  if (parseFloat(value) <= 0) {
    return message
  }
  return null
}

/**
 * Integer validator
 */
export function integer(value, message = 'Must be a whole number') {
  if (!value) return null
  
  if (!Number.isInteger(parseFloat(value))) {
    return message
  }
  return null
}

/**
 * URL validator
 */
export function url(value, message = 'Please enter a valid URL') {
  if (!value) return null
  
  try {
    new URL(value)
    return null
  } catch {
    return message
  }
}

/**
 * File type validator
 */
export function fileType(allowedTypes, message) {
  return (file) => {
    if (!file) return null
    
    if (!allowedTypes.includes(file.type)) {
      return message || `File type must be one of: ${allowedTypes.join(', ')}`
    }
    return null
  }
}

/**
 * File size validator
 */
export function fileSize(maxSize, message) {
  return (file) => {
    if (!file) return null
    
    if (file.size > maxSize) {
      const maxSizeMB = (maxSize / (1024 * 1024)).toFixed(1)
      return message || `File size must be less than ${maxSizeMB}MB`
    }
    return null
  }
}

/**
 * Date validator
 */
export function date(value, message = 'Please enter a valid date') {
  if (!value) return null
  
  const date = new Date(value)
  if (isNaN(date.getTime())) {
    return message
  }
  return null
}

/**
 * Future date validator
 */
export function futureDate(value, message = 'Date must be in the future') {
  const dateError = date(value)
  if (dateError) return dateError
  
  if (new Date(value) <= new Date()) {
    return message
  }
  return null
}

/**
 * Past date validator
 */
export function pastDate(value, message = 'Date must be in the past') {
  const dateError = date(value)
  if (dateError) return dateError
  
  if (new Date(value) >= new Date()) {
    return message
  }
  return null
}

/**
 * Custom validator function
 */
export function custom(validator, message) {
  return (value) => {
    if (!value) return null
    
    if (!validator(value)) {
      return message || 'Invalid value'
    }
    return null
  }
}

/**
 * Combine multiple validators
 */
export function combine(...validators) {
  return (value) => {
    for (const validator of validators) {
      const error = validator(value)
      if (error) return error
    }
    return null
  }
}
