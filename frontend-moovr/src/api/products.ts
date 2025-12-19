import axios from './axios'

export async function fetchProducts(params = {}) {
  const res = await axios.get('/products', { params })
  return res.data
}

export async function fetchProduct(uuid: string) {
  const res = await axios.get(`/products/${uuid}`)
  return res.data
}

export async function createProduct(payload: any) {
  const res = await axios.post('/products', payload)
  return res.data
}

export async function updateProduct(uuid: string, payload: any) {
  const res = await axios.put(`/products/${uuid}`, payload)
  return res.data
}

export async function duplicateProduct(uuid: string) {
  const res = await axios.post(`/products/${uuid}/duplicate`)
  return res.data
}

export async function deleteProduct(uuid: string) {
  const res = await axios.delete(`/products/${uuid}`)
  return res.data
}

export async function fetchProductAudits(uuid: string) {
  const res = await axios.get(`/products/${uuid}/audits`)
  return res.data
}

export async function exportProducts() {
  const res = await axios.get('/products/export', {
    responseType: 'blob',
  })
  return res.data
}

export async function importProducts(file: File) {
  const formData = new FormData()
  formData.append('file', file)
  const res = await axios.post('/products/import', formData, {
    headers: {
      'Content-Type': 'multipart/form-data',
    },
  })
  return res.data
}
