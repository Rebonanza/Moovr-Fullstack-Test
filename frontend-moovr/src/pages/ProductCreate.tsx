import ProductForm from '../components/ProductForm'

export default function ProductCreate() {
  return (
    <div className="p-6">
      <h1 className="text-2xl font-semibold mb-4">Create Product</h1>
      <ProductForm mode="create" />
    </div>
  )
}
