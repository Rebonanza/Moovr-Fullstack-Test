import React from 'react'

type CheckboxProps = React.InputHTMLAttributes<HTMLInputElement>

const Checkbox = React.forwardRef<HTMLInputElement, CheckboxProps>(({ className = '', ...props }, ref) => {
  return (
    <input ref={ref} type="checkbox" className={['h-4 w-4 text-indigo-600 rounded', className].join(' ')} {...props} />
  )
})

export default Checkbox
