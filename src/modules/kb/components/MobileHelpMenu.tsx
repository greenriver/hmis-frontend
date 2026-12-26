import { ExpandLess, ExpandMore } from '@mui/icons-material';
import {
  Collapse,
  List,
  ListItemButton,
  ListItemText,
  ListSubheader,
} from '@mui/material';
import { useState } from 'react';

import useKbSuggestions from '../hooks/useKbSuggestions';
import { kbPagePath } from '../kbPaths';
import RouterLink from '@/components/elements/RouterLink';
import { Routes } from '@/routes/routes';

interface HelpLinkProps {
  title: string;
  to: string;
  onClick: VoidFunction;
}

const HelpLink: React.FC<HelpLinkProps> = ({ title, to, onClick }) => (
  <li>
    <ListItemButton
      component={RouterLink}
      to={to}
      openInNew
      onClick={onClick}
      sx={{ py: 1, px: 3 }}
    >
      <ListItemText primary={title} />
    </ListItemButton>
  </li>
);

interface Props {
  onSelect: VoidFunction;
}

/**
 * Help item for the mobile menu. Key it on the pathname, so that it collapses and forgets its
 * suggestions when the page changes.
 */
const MobileHelpMenu: React.FC<Props> = ({ onSelect }) => {
  const [open, setOpen] = useState(false);
  const { suggestions, fetchSuggestions } = useKbSuggestions();

  const handleToggle = () => {
    // The mobile menu stays mounted while closed, so only fetch once this is expanded
    if (!open) fetchSuggestions();
    setOpen(!open);
  };

  return (
    <li>
      <ListItemButton
        onClick={handleToggle}
        divider={open}
        aria-expanded={open}
      >
        <ListItemText primary='Help' />
        {open ? <ExpandLess /> : <ExpandMore />}
      </ListItemButton>
      <Collapse in={open} timeout='auto' unmountOnExit>
        <List disablePadding>
          <HelpLink title='All help' to={Routes.KB} onClick={onSelect} />
          {suggestions.length > 0 && (
            <ListSubheader disableSticky sx={{ px: 3 }}>
              Suggested
            </ListSubheader>
          )}
          {suggestions.map(({ id, title }) => (
            <HelpLink
              key={id}
              title={title}
              to={kbPagePath(id)}
              onClick={onSelect}
            />
          ))}
        </List>
      </Collapse>
    </li>
  );
};

export default MobileHelpMenu;
