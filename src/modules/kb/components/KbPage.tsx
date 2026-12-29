import { Alert, Box, Divider, Typography } from '@mui/material';
import { ReactNode, useEffect } from 'react';
import { useLocation } from 'react-router';

import KbCategoryContent from './KbCategoryContent';
import KbEntryBody from './KbEntryBody';
import Loading from '@/components/elements/Loading';
import BasicBreadcrumbPageLayout from '@/components/layout/BasicBreadcrumbPageLayout';
import PageTitle from '@/components/layout/PageTitle';
import NotFound from '@/components/pages/NotFound';
import useSafeParams from '@/hooks/useSafeParams';
import { Routes } from '@/routes/routes';
import { useGetKbPageQuery } from '@/types/gqlTypes';

interface KbPageLayoutProps {
  title: string;
  summary?: string | null;
  children: ReactNode;
}

const KbPageLayout: React.FC<KbPageLayoutProps> = ({
  title,
  summary,
  children,
}) => {
  const { pathname } = useLocation();
  const crumbs = [
    { label: 'Knowledge Base', to: Routes.KB },
    { label: title, to: pathname },
  ];

  return (
    <BasicBreadcrumbPageLayout crumbs={crumbs}>
      <Box sx={{ maxWidth: '48rem' }}>
        <PageTitle title={title} />
        {summary && (
          <Typography color='text.secondary' fontSize={18}>
            {summary}
          </Typography>
        )}
        <Divider sx={{ my: 3 }} />
        {children}
      </Box>
    </BasicBreadcrumbPageLayout>
  );
};

/**
 * A knowledge base entry or top-level category. Both live under /kb, so the path could be either.
 */
const KbPage = () => {
  const { '*': path = '' } = useSafeParams();
  const slug = path.replace(/\/+$/, ''); // ignore trailing slashes

  // Links between entries stay on this route, and the app has no scroll restoration
  useEffect(() => {
    window.scrollTo(0, 0);
  }, [slug]);

  const { data, error } = useGetKbPageQuery({ variables: { slug } });

  if (error) throw error;
  if (!data) return <Loading />;

  const { kbEntry: entry, kbCategory: category } = data;

  if (entry) {
    return (
      <KbPageLayout title={entry.title} summary={entry.summary}>
        {!entry.available && (
          <Alert severity='warning' sx={{ mb: 3 }}>
            This help is for a feature that is not available on this
            installation.
          </Alert>
        )}
        <KbEntryBody html={entry.bodyHtml} />
      </KbPageLayout>
    );
  }

  if (category) {
    return (
      <KbPageLayout title={category.name} summary={category.summary}>
        <KbCategoryContent category={category} />
      </KbPageLayout>
    );
  }

  return <NotFound />;
};

export default KbPage;
