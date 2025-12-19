import { useQuery } from '@tanstack/react-query'
import { fetchProductAudits } from '../api/products'
import { useParams, Link } from 'react-router-dom'

export default function Audits() {
  const params = useParams()
  const id = Number(params.id)
  const { data, isLoading } = useQuery({ queryKey: ['audits', id], queryFn: () => fetchProductAudits(id), enabled: !!id })

  if (isLoading) return <div>Loading...</div>

  return (
    <div className="p-6">
      <div className="flex items-center justify-between mb-4">
        <h2 className="text-xl font-semibold">Audit Trail</h2>
        <Link to="/products" className="text-indigo-600">Back</Link>
      </div>

      <div className="space-y-3">
        {data?.map((a: any) => (
          <div key={a.id} className="p-4 border rounded-md">
            <div className="text-sm text-gray-500">{a.action} — {new Date(a.created_at).toLocaleString()}</div>
            <pre className="text-xs mt-2 bg-gray-50 p-2 rounded">Before: {JSON.stringify(a.before_data, null, 2)}</pre>
            <pre className="text-xs mt-2 bg-gray-50 p-2 rounded">After: {JSON.stringify(a.after_data, null, 2)}</pre>
          </div>
        ))}
      </div>
    </div>
  )
}
