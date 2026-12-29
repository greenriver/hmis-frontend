import { Box, Stack, Typography } from '@mui/material';

import KbEntryList from './KbEntryList';
import { KbCategoryFieldsFragment } from '@/types/gqlTypes';

interface Props {
  category: KbCategoryFieldsFragment;
}

const KbCategoryContent: React.FC<Props> = ({ category }) => (
  <Stack gap={5}>
    {category.entries.length > 0 && <KbEntryList entries={category.entries} />}
    {category.subcategories.map(({ id, name, summary, entries }) => (
      <Box component='section' key={id}>
        <Typography variant='h4' component='h2' sx={{ mb: 2 }}>
          {name}
        </Typography>
        {summary && <Typography sx={{ mb: 2 }}>{summary}</Typography>}
        <KbEntryList entries={entries} />
      </Box>
    ))}
  </Stack>
);

export default KbCategoryContent;
