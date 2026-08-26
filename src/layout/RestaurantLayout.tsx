import { useState } from 'react';
import { Outlet, useLocation } from 'react-router-dom';
import AppBar from '@mui/material/AppBar';
import Toolbar from '@mui/material/Toolbar';
import Box from '@mui/material/Box';
import Typography from '@mui/material/Typography';
import DashboardIcon from '@mui/icons-material/Dashboard';
import StorefrontIcon from '@mui/icons-material/Storefront';
import TrendingUpIcon from '@mui/icons-material/TrendingUp';
import AccountBalanceWalletIcon from '@mui/icons-material/AccountBalanceWallet';
import FlagIcon from '@mui/icons-material/Flag';
import SettingsIcon from '@mui/icons-material/Settings';
import HelpOutlinedIcon from '@mui/icons-material/HelpOutlined';
import CardGiftcardIcon from '@mui/icons-material/CardGiftcard';
import ScheduleIcon from '@mui/icons-material/Schedule';
import { useAuth } from '../context/AuthContext';
import { useTheme } from '../context/ThemeContext';
import { PortalSidebar, DRAWER_WIDTH_COLLAPSED, getActiveLabel, type NavItem } from './PortalSidebar';

const navItems: NavItem[] = [
  { to: '/restaurant', label: 'Dashboard', icon: DashboardIcon, end: true },
<<<<<<< Updated upstream
  { to: '/restaurant/schedule', label: 'Schedule', icon: ScheduleIcon },
=======
  { to: '/restaurant/bags', label: 'Bags', icon: StorefrontIcon },
>>>>>>> Stashed changes
  { to: '/restaurant/performance', label: 'Performance', icon: TrendingUpIcon },
  { to: '/restaurant/financials', label: 'Financials', icon: AccountBalanceWalletIcon },
  { to: '/restaurant/milestones', label: 'Milestones', icon: FlagIcon },
  { to: '/restaurant/help-center', label: 'Help center', icon: HelpOutlinedIcon },
  { to: '/restaurant/referrals', label: 'Referral management', icon: CardGiftcardIcon },
];

const settingsItem: NavItem = {
  to: '/restaurant/settings',
  label: 'Settings',
  icon: SettingsIcon,
};

export default function RestaurantLayout() {
  const { logout } = useAuth();
  const { theme, toggle } = useTheme();
  const location = useLocation();
  const [expanded, setExpanded] = useState(false);

  const activeLabel = getActiveLabel([...navItems, settingsItem], location.pathname);

  return (
    <Box sx={{ minHeight: '100vh', bgcolor: 'background.default' }}>
      <PortalSidebar
        navAriaLabel="Restaurant navigation"
        brandTitle="DailyBites"
        brandSubtitle="Partner Portal"
        navItems={navItems}
        settingsItem={settingsItem}
        expanded={expanded}
        settingsItem={settingsItem}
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
                Restaurant Portal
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