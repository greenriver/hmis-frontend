import { Box, Stack, Typography } from '@mui/material';
import { useCallback } from 'react';
import { useNavigate, useSearchParams } from 'react-router';

import { kbPagePath } from '../kbPaths';
import KbEntryList from './KbEntryList';
import KbSearchForm from './KbSearchForm';
import Loading from '@/components/elements/Loading';
import RouterLink from '@/components/elements/RouterLink';
import PageContainer from '@/components/layout/PageContainer';
import ApolloErrorAlert from '@/modules/errors/components/ApolloErrorAlert';
import { Routes } from '@/routes/routes';
import {
  useGetKbCategoriesQuery,
  useGetKbSearchResultsQuery,
} from '@/types/gqlTypes';

const KbCategories = () => {
  const { data, error } = useGetKbCategoriesQuery();

  if (error) return <ApolloErrorAlert error={error} inline />;
  if (!data) return <Loading />;

  const categories = data.kbCategories;
  if (categories.length === 0) {
    return <Typography>No help is available yet.</Typography>;
  }

  return (
    <Stack gap={4}>
      {categories.map(({ id, name, summary }) => (
        <Box component='section' key={id}>
          <Typography variant='h4' component='h2' sx={{ mb: 1 }}>
            <RouterLink to={kbPagePath(id)}>{name}</RouterLink>
          </Typography>
          {summary && <Typography>{summary}</Typography>}
        </Box>
      ))}
    </Stack>
  );
};

const KbSearchResults = ({ query }: { query: string }) => {
  const { data, error } = useGetKbSearchResultsQuery({ variables: { query } });

  if (error) return <ApolloErrorAlert error={error} inline />;
  if (!data) return <Loading />;

  const entries = data.kbSearch;
  if (entries.length === 0) {
    return <Typography>No help matches your search.</Typography>;
  }

  return <KbEntryList entries={entries} />;
};

/**
 * Knowledge base home: browse categories, or search with `?q=`
 */
const KbIndexPage = () => {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const query = (searchParams.get('q') ?? '').trim();

  const handleSearch = useCallback(
    (newQuery: string) => {
      if (newQuery === query) return;

      const search = newQuery
        ? new URLSearchParams({ q: newQuery }).toString()
        : '';
      navigate({ pathname: Routes.KB, search });
    },
    [navigate, query]
  );

  return (
    <PageContainer title='Knowledge Base'>
      <Stack gap={4} sx={{ maxWidth: '48rem' }}>
        <KbSearchForm query={query} onSearch={handleSearch} />
        {query ? (
          <>
            <RouterLink to={Routes.KB} variant='body1'>
              All help
            </RouterLink>
            <KbSearchResults query={query} />
          </>
        ) : (
          <KbCategories />
        )}
      </Stack>
    </PageContainer>
  );
};

export default KbIndexPage;
