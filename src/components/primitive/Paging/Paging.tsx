import { useMemo } from "react"
import Text from "@/components/primitive/Text/Text"
import Button from "@/components/primitive/Button/Button"
import styles from "@/components/primitive/Paging/paging.module.sass"

interface Props {
  current: number
  total: number
  last: number
  hasMore?: boolean
  loading?: boolean
  pageUp: () => void
  pageDown: () => void
  jumpToPage: (page: number) => void
}

const Paging = ({ current, total, last, hasMore = false, loading = false, pageUp, pageDown, jumpToPage }: Props) => {
  const currentPosition = useMemo(() => {
    const start = total === 0 ? 0 : current * 10 - 9
    const count = hasMore ? `at least ${total}` : `${total}`
    return `Showing ${start} to ${Math.min(current * 10, total)} of ${count} entries`
  }, [current, total, hasMore])
  const isActive = (page: number) => { 
    return current === page
  }
  const pageNumbers = useMemo(() => {
    const pages: number[] = []
    
    if (current === 1) {
      for (let i = 0; i < 3; i++) {
        const page = current + i
        if (page <= last) pages.push(page)
      }
    } else if (current === last) {
      for (let i = 0; i < 3; i++) {
        const page = current - i
        if (page >= 1) pages.push(page)
      }
      pages.reverse()
    } else {
      for (let i = -1; i <= 1; i++) {
        const page = current + i
        if (page >= 1 && page <= last) pages.push(page)
      }
    }
    return pages
  }, [current, last])

  return (
    <div className={styles['paging']}>
      <Text text={currentPosition} />
      <div className={styles['paging__buttons']}>
        {current !== 1 && <Button icon={`arrowBack`} ariaLabel="Previous page" onClick={pageDown} size={`s`} disabled={loading}/>}
        {pageNumbers.map(page => {
          return <Button key={page} label={page} isActive={isActive(page)} onClick={() => jumpToPage(page)} size={`s`} disabled={loading}/>
        })}
        {(current < last || hasMore) && <Button icon={`arrowForward`} ariaLabel="Next page" onClick={pageUp} size={`s`} disabled={loading}/>}
      </div>
    </div>
  )
}

export default Paging

  