import { useState } from 'react';
import { Outlet, useLocation } from 'react-router-dom';
import AppBar from '@mui/material/AppBar';
import Toolbar from '@mui/material/Toolbar';
import Box from '@mui/material/Box';
import Typography from '@mui/material/Typography';
<<<<<<< Updated upstream
import HomeIcon from '@mui/icons-material/Home';
=======
import StorefrontIcon from '@mui/icons-material/Storefront';
>>>>>>> Stashed changes
import SettingsIcon from '@mui/icons-material/Settings';
import { useAuth } from '../context/AuthContext';
import { useTheme } from '../context/ThemeContext';
import { PortalSidebar, DRAWER_WIDTH_COLLAPSED, getActiveLabel, type NavItem } from './PortalSidebar';

<<<<<<< Updated upstream

=======
>>>>>>> Stashed changes
const navItems: NavItem[] = [
  { to: '/customer', label: 'Bags/Restaurant', icon: StorefrontIcon, end: true },
];

const settingsItem: NavItem = { to: '/customer/settings', label: 'Settings', icon: SettingsIcon };

export default function CustomerLayout() {
  const { logout } = useAuth();
  const { theme, toggle } = useTheme();
  const location = useLocation();
  const [expanded, setExpanded] = useState(false);

  const activeLabel = getActiveLabel([...navItems, settingsItem], location.pathname);

  return (
    <Box sx={{ minHeight: '100vh', bgcolor: 'background.default' }}>
      <PortalSidebar
        navAriaLabel="Customer navigation"
        brandTitle="DailyBites"
        brandSubtitle="Customer"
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
                DailyBites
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