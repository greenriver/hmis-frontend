import { useCallback } from 'react';

import { kbTopicsForRoute } from '../kbTopics';
import useCurrentPath from '@/hooks/useCurrentPath';
import { useGetKbTopicEntriesLazyQuery } from '@/types/gqlTypes';

/**
 * Knowledge base entries to suggest for the current page.
 *
 * Nothing is fetched until `fetchSuggestions` is called. Call it when the Help menu opens, not on page
 * load, where the query could be batched with the page's own queries and fail them if it raises.
 *
 * Results stay until the component unmounts, so key the component on the pathname.
 */
const useKbSuggestions = () => {
  const topics = kbTopicsForRoute(useCurrentPath());
  const [fetchEntries, { data }] = useGetKbTopicEntriesLazyQuery();

  const fetchSuggestions = useCallback(() => {
    if (topics.length === 0) return;
    fetchEntries({ variables: { topics } });
  }, [fetchEntries, topics]);

  return { suggestions: data?.kbTopic ?? [], fetchSuggestions };
};

export default useKbSuggestions;
