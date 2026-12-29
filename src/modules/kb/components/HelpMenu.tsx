import { useLocation } from 'react-router';

import useKbSuggestions from '../hooks/useKbSuggestions';
import { kbPagePath } from '../kbPaths';
import CommonMenuButton, {
  CommonMenuItem,
} from '@/components/elements/CommonMenuButton';
import NewTabIcon from '@/components/elements/NewTabIcon';
import { Routes } from '@/routes/routes';

const ALL_HELP_ITEM: CommonMenuItem = {
  key: 'all-help',
  title: 'All help',
  to: Routes.KB,
  openInNew: true,
  Icon: NewTabIcon,
};

const HelpMenuForPage = () => {
  const { suggestions, fetchSuggestions } = useKbSuggestions();

  const items = [ALL_HELP_ITEM];
  if (suggestions.length > 0) {
    const suggestedItems = suggestions.map(({ id, title }) => ({
      key: id,
      title,
      to: kbPagePath(id),
      openInNew: true,
      Icon: NewTabIcon,
    }));

    items.push(
      { key: 'suggested-divider', title: '', divider: true },
      { key: 'suggested-label', title: 'Suggested', groupLabel: true },
      ...suggestedItems
    );
  }

  return (
    <CommonMenuButton
      title='Help'
      items={items}
      onOpen={fetchSuggestions}
      ButtonProps={{
        variant: 'text',
        sx: { fontSize: 14, fontWeight: 600 }, // matches ToolbarMenu
      }}
    />
  );
};

/**
 * Help menu for the desktop toolbar. Links open in a new tab, so that nobody loses an unsaved form.
 */
const HelpMenu = () => {
  const { pathname } = useLocation();

  // Start over on each page, so that suggestions from the previous page aren't shown
  return <HelpMenuForPage key={pathname} />;
};

export default HelpMenu;
