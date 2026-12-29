import SearchIcon from '@mui/icons-material/Search';
import { Button, Stack } from '@mui/material';
import { useEffect, useState } from 'react';

import CommonSearchInput from '@/modules/search/components/CommonSearchInput';

interface Props {
  query: string;
  onSearch: (query: string) => void;
}

const KbSearchForm: React.FC<Props> = ({ query, onSearch }) => {
  const [value, setValue] = useState(query);

  // Keep up with the URL, for example after using the back button
  useEffect(() => {
    setValue(query);
  }, [query]);

  const handleSearch = () => onSearch(value.trim());

  return (
    <Stack direction={{ xs: 'column', sm: 'row' }} gap={{ xs: 1, sm: 2 }}>
      <CommonSearchInput
        name='search help'
        placeholder='Search help'
        ariaLabel='Search help'
        value={value}
        onChange={setValue}
        onKeyUp={(e) => e.key === 'Enter' && handleSearch()}
        searchAdornment
        clearAdornment
        onClearSearch={() => onSearch('')}
      />
      <Button
        startIcon={<SearchIcon />}
        variant='outlined'
        onClick={handleSearch}
        sx={{ px: 4 }}
      >
        Search
      </Button>
    </Stack>
  );
};

export default KbSearchForm;
