import ProductForm from '../components/ProductForm'

export default function ProductEdit() {
  return (
    <div className="p-6">
      <h1 className="text-2xl font-semibold mb-4">Edit Product</h1>
      <ProductForm mode="edit" />
    </div>
  )
}
