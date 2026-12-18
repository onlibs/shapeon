import { Pagination } from '@shapeon/react/pagination'
import { useState } from 'react'

export function Results() {
  const [page, setPage] = useState(1)
  return (
    <div>
      <Pagination pageCount={20} page={page} onPageChange={setPage} />
      <output>page: {page}</output>
    </div>
  )
}
