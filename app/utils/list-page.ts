/** Reads which page of a list the address asks for, from 1. What makes no sense there is the first. */
export function readPageNumber(searchParams: URLSearchParams): number {
  const page = searchParams.get("page") ?? ""
  return /^[1-9]\d{0,8}$/.test(page) ? Number(page) : 1
}

type ListPage<Row> = {
  /** The page that is shown: the last one when a later one was asked for. */
  page: number
  /** At least one, though it may be empty. */
  pageCount: number
  rows: Row[]
}

export function cutListPage<Row>(
  rows: Row[],
  wantedPage: number,
  pageSize: number
): ListPage<Row> {
  const pageCount = Math.max(1, Math.ceil(rows.length / pageSize))
  const page = Math.min(wantedPage, pageCount)
  return {
    page,
    pageCount,
    rows: rows.slice((page - 1) * pageSize, page * pageSize),
  }
}