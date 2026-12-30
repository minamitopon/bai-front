import Heading from "@/components/primitive/Heading/Heading";
import Text from "@/components/primitive/Text/Text";
import MatchTable from "@/components/pages/matches/MatchTable/MatchTable";
import Paging from "@/components/primitive/Paging/Paging";
import Container from "@/components/primitive/Container/Container";
import styles from "@/pages/matches/matchesRecentList.module.sass";
import { useMatches } from "@/hooks/useMatches";
import { useState } from "react";

const MatchesRecentList = () => {
  const { matches, hasLoaded, hasMore, isLoading, error, loadMore, retry } = useMatches();
  const [currentPage, setCurrentPage] = useState(1);
  const lastPage = Math.max(1, Math.ceil(matches.length / 10));
  const pagedContents = matches.slice((currentPage - 1) * 10, currentPage * 10);

  const pageUp = async () => {
    if (isLoading) return;
    if (currentPage < lastPage) {
      setCurrentPage(currentPage + 1);
    } else if (hasMore) {
      const count = await loadMore();
      if (count !== null && matches.length >= currentPage * 10 && matches.length + count > currentPage * 10) setCurrentPage(previous => previous + 1);
    }
  };

  return (
    <div className={styles['matches-recent-list']}>
      <Container space="s">
        <Heading text="Recent Matches" level={1} />
      </Container>
      <Container space="l">
        <Text text="Browse competitive bridge matches worldwide." />
      </Container>
      {isLoading && <p role="status">Loading matches...</p>}
      {error && <div role="alert">{error} <button type="button" onClick={() => { void retry(); }}>Retry</button></div>}
      <div className={styles['matches-recent-list--table-container']}>
        <div className={styles['matches-recent-list--table']}>
          <MatchTable records={pagedContents} />
        </div>
        <Paging
          current={currentPage}
          last={lastPage}
          total={matches.length}
          hasMore={hasMore}
          loading={isLoading || !hasLoaded}
          pageUp={() => { void pageUp(); }}
          pageDown={() => setCurrentPage(previous => Math.max(1, previous - 1))}
          jumpToPage={setCurrentPage}
        />
      </div>
    </div>
  );
};

export default MatchesRecentList;