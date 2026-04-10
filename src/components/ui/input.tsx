'use client'

import { cn } from '@/lib/utils'
import { forwardRef } from 'react'

interface InputProps extends React.InputHTMLAttributes<HTMLInputElement> {
  label?: string
  error?: string
  hint?: string
}

const Input = forwardRef<HTMLInputElement, InputProps>(
  ({ className, label, error, hint, id, ...props }, ref) => {
    return (
      <div className="space-y-1">
        {label && (
          <label htmlFor={id} className="block text-sm font-semibold text-amber-900">
            {label}
            {props.required && <span className="text-red-500 ml-0.5">*</span>}
          </label>
        )}
        <input
          ref={ref}
          id={id}
          className={cn(
            'w-full px-4 py-2.5 rounded-xl border bg-white text-amber-900 placeholder:text-amber-300',
            'transition-all duration-200',
            'focus:outline-none focus:ring-2 focus:ring-amber-400/40 focus:border-amber-400',
            error
              ? 'border-red-300 focus:ring-red-400/40 focus:border-red-400'
              : 'border-amber-200 hover:border-amber-300',
            className
          )}
          {...props}
        />
        {hint && !error && (
          <p className="text-xs text-amber-500">{hint}</p>
        )}
        {error && (
          <p className="text-xs text-red-600 font-medium">{error}</p>
        )}
      </div>
    )
  }
)

Input.displayName = 'Input'
export { Input }

interface TextareaProps extends React.TextareaHTMLAttributes<HTMLTextAreaElement> {
  label?: string
  error?: string
}

const Textarea = forwardRef<HTMLTextAreaElement, TextareaProps>(
  ({ className, label, error, id, ...props }, ref) => {
    return (
      <div className="space-y-1">
        {label && (
          <label htmlFor={id} className="block text-sm font-semibold text-amber-900">
            {label}
            {props.required && <span className="text-red-500 ml-0.5">*</span>}
          </label>
        )}
        <textarea
          ref={ref}
          id={id}
          className={cn(
            'w-full px-4 py-2.5 rounded-xl border bg-white text-amber-900 placeholder:text-amber-300',
            'transition-all duration-200 resize-y min-h-[100px]',
            'focus:outline-none focus:ring-2 focus:ring-amber-400/40 focus:border-amber-400',
            error
              ? 'border-red-300 focus:ring-red-400/40 focus:border-red-400'
              : 'border-amber-200 hover:border-amber-300',
            className
          )}
          {...props}
        />
        {error && (
          <p className="text-xs text-red-600 font-medium">{error}</p>
        )}
      </div>
    )
  }
)

Textarea.displayName = 'Textarea'
export { Textarea }

interface SelectProps extends React.SelectHTMLAttributes<HTMLSelectElement> {
  label?: string
  error?: string
  options: { value: string; label: string }[]
  placeholder?: string
}

const Select = forwardRef<HTMLSelectElement, SelectProps>(
  ({ className, label, error, options, placeholder, id, ...props }, ref) => {
    return (
      <div className="space-y-1">
        {label && (
          <label htmlFor={id} className="block text-sm font-semibold text-amber-900">
            {label}
            {props.required && <span className="text-red-500 ml-0.5">*</span>}
          </label>
        )}
        <select
          ref={ref}
          id={id}
          className={cn(
            'w-full px-4 py-2.5 rounded-xl border bg-white text-amber-900',
            'transition-all duration-200',
            'focus:outline-none focus:ring-2 focus:ring-amber-400/40 focus:border-amber-400',
            error
              ? 'border-red-300 focus:ring-red-400/40 focus:border-red-400'
              : 'border-amber-200 hover:border-amber-300',
            className
          )}
          {...props}
        >
          {placeholder && <option value="">{placeholder}</option>}
          {options.map((opt) => (
            <option key={opt.value} value={opt.value}>
              {opt.label}
            </option>
          ))}
        </select>
        {error && (
          <p className="text-xs text-red-600 font-medium">{error}</p>
        )}
      </div>
    )
  }
)

Select.displayName = 'Select'
export { Select }
