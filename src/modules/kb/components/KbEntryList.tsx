import { Stack, Typography } from '@mui/material';

import { kbPagePath } from '../kbPaths';
import RouterLink from '@/components/elements/RouterLink';
import { KbEntrySummaryFieldsFragment } from '@/types/gqlTypes';

interface Props {
  entries: KbEntrySummaryFieldsFragment[];
}

const KbEntryList: React.FC<Props> = ({ entries }) => (
  <Stack component='ul' gap={2} sx={{ listStyle: 'none', p: 0, m: 0 }}>
    {entries.map(({ id, title, summary }) => (
      <li key={id}>
        <RouterLink to={kbPagePath(id)} variant='body1' fontWeight={600}>
          {title}
        </RouterLink>
        <Typography color='text.secondary'>{summary}</Typography>
      </li>
    ))}
  </Stack>
);

export default KbEntryList;
