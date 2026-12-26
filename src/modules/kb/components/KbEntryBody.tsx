import { SxProps, Theme } from '@mui/material';
import { MouseEvent, useCallback } from 'react';
import { useNavigate } from 'react-router';

import { kbLinkAction } from '../kbLinkAction';
import CommonHtmlContent from '@/components/elements/CommonHtmlContent';

// The body is rendered from markdown by the backend, so elements are styled by tag. The classes come
// from Kb::EntryMarkdown in hmis-warehouse, whose own styles for them don't come with the HTML.
const bodySx: SxProps<Theme> = {
  overflowWrap: 'break-word',
  'h2, h3': { mt: 0, mb: 1 },
  h2: { typography: 'h4' },
  h3: { typography: 'h5' },
  '* + h2': { mt: 5 },
  '* + h3': { mt: 3 },
  'p, ul, ol, blockquote, .table': { mt: 0, mb: 2 },
  'ul, ol': { pl: 3 },
  li: { mb: 1 },
  'li > ul, li > ol': { mt: 1, mb: 0 },
  a: { color: 'primary.dark', textUnderlineOffset: '0.2rem' },
  code: {
    px: 0.5,
    borderRadius: '3px',
    backgroundColor: 'grayscale.surface',
  },
  '.table': {
    width: '100%',
    borderCollapse: 'collapse',
    'th, td': {
      px: 2,
      py: 1,
      border: '1px solid',
      borderColor: 'borders.light',
      textAlign: 'left',
      verticalAlign: 'top',
    },
    th: { backgroundColor: 'grayscale.surface', fontWeight: 600 },
  },
  '.kb-callout': {
    mb: 2,
    px: 2.5,
    py: 2,
    borderLeft: '4px solid',
    '& > *': { m: 0 },
    '& > * + *': { mt: 1 },
  },
  '.kb-callout--note': {
    borderLeftColor: 'primary.main',
    backgroundColor: 'primary.surface',
  },
  '.kb-callout--warning': {
    borderLeftColor: 'warning.main',
    backgroundColor: 'warning.surface',
  },
  '.kb-callout__label': { fontWeight: 600 },
};

interface Props {
  html: string;
}

const KbEntryBody: React.FC<Props> = ({ html }) => {
  const navigate = useNavigate();

  // The links are plain HTML, so handle clicks on them here
  const handleClick = useCallback(
    (event: MouseEvent<HTMLElement>) => {
      if (!(event.target instanceof Element)) return;

      const href = event.target.closest('a')?.getAttribute('href');
      if (!href) return;

      const { button, altKey, ctrlKey, metaKey, shiftKey } = event;
      const action = kbLinkAction({
        href,
        button,
        altKey,
        ctrlKey,
        metaKey,
        shiftKey,
      });

      if (action === 'router') {
        event.preventDefault();
        navigate(href);
      } else if (action === 'new-tab') {
        event.preventDefault();
        window.open(href, '_blank', 'noopener');
      }
    },
    [navigate]
  );

  return (
    <CommonHtmlContent sx={bodySx} onClick={handleClick}>
      {html}
    </CommonHtmlContent>
  );
};

export default KbEntryBody;
