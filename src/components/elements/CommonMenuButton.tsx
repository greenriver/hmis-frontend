import ArrowDropDownIcon from '@mui/icons-material/ArrowDropDown';
import {
  Button,
  ButtonProps,
  Divider,
  IconButton,
  ListItemIcon,
  ListSubheader,
  Menu,
  MenuItem,
  MenuProps,
  SvgIconProps,
  Stack,
  Typography,
} from '@mui/material';
import { ComponentType, ReactNode, useId, useState } from 'react';
import { To } from 'react-router';

import RouterLink from './RouterLink';
import { MoreMenuIcon } from './SemanticIcons';
import { LocationState } from '@/routes/routeUtil';

export type CommonMenuItem = {
  key: string;
  title: ReactNode;
  Icon?: ComponentType<SvgIconProps>;
  to?: To;
  onClick?: VoidFunction;
  divider?: boolean;
  groupLabel?: boolean; // show the title as a label for the items after it
  disabled?: boolean;
  disabledReason?: string;
  helperText?: string;
  ariaLabel?: string;
  linkState?: LocationState;
  openInNew?: boolean;
};

interface Props {
  title: ReactNode;
  items: CommonMenuItem[];
  iconButton?: boolean; // use an icon button instead of a text button
  MenuProps?: Omit<MenuProps, 'open'>;
  ButtonProps?: ButtonProps;
  onOpen?: VoidFunction;
}

const CommonMenuButton = ({
  title,
  items,
  iconButton,
  MenuProps,
  ButtonProps,
  onOpen,
}: Props) => {
  const id = useId();
  const [anchorEl, setAnchorEl] = useState<null | HTMLElement>(null);
  const open = Boolean(anchorEl);
  const handleClick = (event: React.MouseEvent<HTMLButtonElement>) => {
    event.preventDefault();
    event.stopPropagation();
    setAnchorEl(event.currentTarget);
    if (onOpen) onOpen();
  };
  const handleClose = (event: React.MouseEvent<HTMLButtonElement>) => {
    event.preventDefault();
    event.stopPropagation();
    setAnchorEl(null);
  };
  // pull out variant/color which can't be used for IconButton
  const { variant, color, ...buttonProps } = ButtonProps || {};

  const { MenuListProps, ...menuProps } = MenuProps || {};

  const buttonId = buttonProps.id || `${id}-button`;
  const menuId = menuProps.id || `${id}-menu`;

  return (
    <>
      {iconButton ? (
        <IconButton
          id={buttonId}
          aria-controls={open ? menuId : undefined}
          aria-haspopup='true'
          aria-expanded={open ? 'true' : undefined}
          onClick={handleClick}
          {...buttonProps}
        >
          <MoreMenuIcon fontSize='inherit' />
        </IconButton>
      ) : (
        <Button
          id={buttonId}
          aria-controls={open ? menuId : undefined}
          aria-haspopup='true'
          aria-expanded={open ? 'true' : undefined}
          onClick={handleClick}
          endIcon={<ArrowDropDownIcon />}
          variant={variant}
          color={color}
          {...buttonProps}
        >
          {title}
        </Button>
      )}

      <Menu
        id={menuId}
        anchorEl={anchorEl}
        open={open}
        onClose={handleClose}
        MenuListProps={{
          'aria-labelledby': buttonId,
          ...MenuListProps,
        }}
        anchorOrigin={{
          vertical: 'bottom',
          horizontal: 'right',
        }}
        transformOrigin={{
          vertical: 'top',
          horizontal: 'right',
        }}
        // Bug: Opening the CommonMenu applies padding to the body, which can look weird on mobile.
        // It's sort of fixable with disableScrollLock, but that seems to introduce other scroll problems.
        // disableScrollLock={true}
        {...menuProps}
      >
        {items.map(
          ({
            key,
            to,
            title,
            Icon,
            divider,
            groupLabel,
            onClick,
            disabled,
            disabledReason,
            helperText,
            ariaLabel,
            openInNew,
            linkState,
          }) => {
            if (divider) return <Divider key={key} />;
            if (groupLabel) {
              return (
                <ListSubheader key={key} role='presentation' disableSticky>
                  {title}
                </ListSubheader>
              );
            }

            const props = {
              'aria-label': ariaLabel,
              disabled,
            };

            const menuItemLabel = (
              <Stack direction='row'>
                {Icon && (
                  <ListItemIcon>
                    <Icon />
                  </ListItemIcon>
                )}
                <Stack direction='column'>
                  {title}
                  {disabled && disabledReason && (
                    // We often use tooltips to indicate the reason something is disabled,
                    // but in this case it's more difficult because the MenuItem must be the direct child of Menu
                    // (otherwise tab navigation doesn't work correctly).
                    // As a quick-fix, just put the disabled reason here below the label
                    <Typography
                      variant={'caption'}
                      sx={{ fontStyle: 'italic' }}
                    >
                      {disabledReason}
                    </Typography>
                  )}
                  {helperText && (
                    <Typography
                      variant={'caption'}
                      sx={{ fontStyle: 'italic' }}
                    >
                      {helperText}
                    </Typography>
                  )}
                </Stack>
              </Stack>
            );

            if (to) {
              return (
                <MenuItem
                  key={key}
                  {...props}
                  component={RouterLink}
                  to={to}
                  state={linkState}
                  onClick={() => setAnchorEl(null)}
                  openInNew={openInNew}
                  Icon={openInNew ? false : undefined} // use menu icon instead of link icon
                >
                  {menuItemLabel}
                </MenuItem>
              );
            }

            return (
              <MenuItem
                key={key}
                {...props}
                onClick={() => {
                  if (onClick) {
                    // close menu before triggering onClick
                    setAnchorEl(null);
                    onClick();
                  }
                }}
              >
                {menuItemLabel}
              </MenuItem>
            );
          }
        )}
      </Menu>
    </>
  );
};

export default CommonMenuButton;
