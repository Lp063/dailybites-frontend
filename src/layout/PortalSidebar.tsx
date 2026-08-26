import type { ComponentType } from 'react';
import { NavLink } from 'react-router-dom';
import Box from '@mui/material/Box';
import Divider from '@mui/material/Divider';
import List from '@mui/material/List';
import ListItemButton from '@mui/material/ListItemButton';
import ListItemIcon from '@mui/material/ListItemIcon';
import ListItemText from '@mui/material/ListItemText';
import Tooltip from '@mui/material/Tooltip';
import Typography from '@mui/material/Typography';
import type { SvgIconProps } from '@mui/material/SvgIcon';
import LightModeIcon from '@mui/icons-material/LightMode';
import DarkModeIcon from '@mui/icons-material/DarkMode';
import LogoutIcon from '@mui/icons-material/Logout';

export const DRAWER_WIDTH_EXPANDED = 260;
export const DRAWER_WIDTH_COLLAPSED = 72;

export type NavItem = {
  to: string;
  label: string;
  icon: ComponentType<SvgIconProps>;
  end?: boolean;
};

export function getActiveLabel(navItems: NavItem[], pathname: string): string {
  const match = navItems.find((item) => {
    const isRoot = item.end ?? navItems[0]?.to === item.to;
    return isRoot ? pathname === item.to : pathname.startsWith(item.to);
  });

  return match?.label ?? navItems[0]?.label ?? '';
}

type PortalSidebarProps = {
  navAriaLabel: string;
  brandTitle: string;
  brandSubtitle: string;
  navItems: NavItem[];
  settingsItem: NavItem;
  expanded: boolean;
  onExpand: () => void;
  onCollapse: () => void;
  theme: 'light' | 'dark';
  onToggleTheme: () => void;
  onLogout: () => void;
};

export function PortalSidebar({
  navAriaLabel,
  brandTitle,
  brandSubtitle,
  navItems,
  settingsItem,
  expanded,
  onExpand,
  onCollapse,
  theme,
  onToggleTheme,
  onLogout,
}: PortalSidebarProps) {
  const width = expanded ? DRAWER_WIDTH_EXPANDED : DRAWER_WIDTH_COLLAPSED;
  const themeLabel = theme === 'dark' ? 'Light mode' : 'Dark mode';
  const ThemeIcon = theme === 'dark' ? LightModeIcon : DarkModeIcon;

  const rowSx = {
    borderRadius: 1,
    mx: 1,
    '&.active': {
      bgcolor: 'action.selected',
      '& .MuiListItemIcon-root': { color: 'primary.main' },
      '& .MuiListItemText-primary': { fontWeight: 600 },
    },
  } as const;

  function renderRow(
    key: string,
    icon: JSX.Element,
    label: string,
    extraProps: Record<string, unknown>
  ) {
    const row = (
      <ListItemButton key={key} aria-label={label} sx={rowSx} {...extraProps}>
        <ListItemIcon sx={{ minWidth: 0, justifyContent: 'center', mr: expanded ? 2 : 0 }}>
          {icon}
        </ListItemIcon>
        {expanded && <ListItemText primary={label} />}
      </ListItemButton>
    );

    return expanded ? row : (
      <Tooltip key={key} title={label} placement="right">
        {row}
      </Tooltip>
    );
  }

  return (
    <Box
      component="nav"
      aria-label={navAriaLabel}
      onMouseEnter={onExpand}
      onMouseLeave={onCollapse}
      sx={{
        position: 'fixed',
        top: 0,
        left: 0,
        height: '100vh',
        width,
        zIndex: (t) => t.zIndex.drawer + 1,
        bgcolor: 'background.paper',
        borderRight: 1,
        borderColor: 'divider',
        boxShadow: expanded ? 6 : 'none',
        overflowX: 'hidden',
        display: 'flex',
        flexDirection: 'column',
        transition: (t) =>
          t.transitions.create('width', {
            easing: t.transitions.easing.sharp,
            duration: t.transitions.duration.enteringScreen,
          }),
      }}
    >
      <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.5, px: 2, py: 2, minHeight: 64 }}>
        <Box
          sx={{
            width: 36,
            height: 36,
            borderRadius: 1,
            bgcolor: 'primary.main',
            color: 'primary.contrastText',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            fontWeight: 700,
            flexShrink: 0,
          }}
        >
          DB
        </Box>
        {expanded && (
          <Box>
            <Typography variant="subtitle1" sx={{ fontWeight: 700, lineHeight: 1.2 }}>
              {brandTitle}
            </Typography>
            <Typography variant="caption" color="text.secondary">
              {brandSubtitle}
            </Typography>
          </Box>
        )}
      </Box>

      <Divider />

      <List sx={{ flex: 1, py: 1 }}>
        {navItems.map((item) =>
          renderRow(item.to, <item.icon fontSize="small" />, item.label, {
            component: NavLink,
            to: item.to,
            end: item.end ?? navItems[0]?.to === item.to,
          })
        )}
      </List>

      <Divider />
<<<<<<< Updated upstream
      
      <Box sx={{ py: 1 }}>
        {/*renderRow(settingsItem.to, <settingsItem.icon fontSize="small" />, settingsItem.label, {
          component: NavLink,
          to: settingsItem.to,
        })*/
        }
=======
      <Box sx={{ py: 1 }}>
        {renderRow(settingsItem.to, <settingsItem.icon fontSize="small" />, settingsItem.label, {
          component: NavLink,
          to: settingsItem.to,
        })}
>>>>>>> Stashed changes
        {renderRow('theme-toggle', <ThemeIcon fontSize="small" />, themeLabel, {
          onClick: onToggleTheme,
          role: 'button',
        })}
        {renderRow('logout', <LogoutIcon fontSize="small" />, 'Logout', {
          onClick: onLogout,
          role: 'button',
        })}
      </Box>
    </Box>
  );
}