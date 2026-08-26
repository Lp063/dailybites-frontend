import { useState } from 'react';
import { Outlet, useLocation } from 'react-router-dom';
import AppBar from '@mui/material/AppBar';
import Toolbar from '@mui/material/Toolbar';
import Box from '@mui/material/Box';
import Typography from '@mui/material/Typography';
import DashboardIcon from '@mui/icons-material/Dashboard';
import StorefrontIcon from '@mui/icons-material/Storefront';
import PeopleIcon from '@mui/icons-material/People';
import FactCheckIcon from '@mui/icons-material/FactCheck';
import SettingsIcon from '@mui/icons-material/Settings';
import { useAuth } from '../context/AuthContext';
import { useTheme } from '../context/ThemeContext';
import { PortalSidebar, DRAWER_WIDTH_COLLAPSED, getActiveLabel, type NavItem } from './PortalSidebar';

const navItems: NavItem[] = [
  { to: '/', label: 'Dashboard', icon: DashboardIcon, end: true },
  { to: '/restaurants', label: 'Restaurants', icon: StorefrontIcon },
  { to: '/users', label: 'Users', icon: PeopleIcon },
  { to: '/audit-logs', label: 'Audit logs', icon: FactCheckIcon },
];

const settingsItem: NavItem = { to: '/settings', label: 'Settings', icon: SettingsIcon };

export default function AppLayout() {
  const { logout } = useAuth();
  const { theme, toggle } = useTheme();
  const location = useLocation();
  const [expanded, setExpanded] = useState(false);

  const activeLabel = getActiveLabel([...navItems, settingsItem], location.pathname);

  return (
    <Box sx={{ minHeight: '100vh', bgcolor: 'background.default' }}>
      <PortalSidebar
        navAriaLabel="Admin navigation"
        brandTitle="DailyBites"
        brandSubtitle="Admin console"
        navItems={navItems}
        settingsItem={settingsItem}
        expanded={expanded}
        onExpand={() => setExpanded(true)}
        onCollapse={() => setExpanded(false)}
        theme={theme}
        onToggleTheme={toggle}
        onLogout={logout}
      />

      <Box sx={{ ml: `${DRAWER_WIDTH_COLLAPSED}px` }}>
        <AppBar position="static" color="default" elevation={0} sx={{ borderBottom: 1, borderColor: 'divider' }}>
          <Toolbar>
            <Box>
              <Typography variant="caption" color="text.secondary" sx={{ display: 'block' }}>
                Operations
              </Typography>
              <Typography variant="h6" component="h1" sx={{ fontWeight: 700 }}>
                {activeLabel}
              </Typography>
            </Box>
          </Toolbar>
        </AppBar>

        <Box component="main" sx={{ maxWidth: 1200, mx: 'auto', p: 3 }}>
          <Outlet />
        </Box>
      </Box>
    </Box>
  );
}