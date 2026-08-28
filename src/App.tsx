import { Navigate, Route, Routes } from 'react-router-dom';
import { Login } from './pages/Login';
import { Dashboard } from './pages/Dashboard';
import { Restaurants } from './pages/Restaurants';
import { RestaurantDetail } from './pages/RestaurantDetail';
import UsersPage from './pages/admin/Users';
import { ProtectedRoute } from './routes/ProtectedRoute';
import AppLayout from './layout/AppLayout';
import RestaurantLayout from './layout/RestaurantLayout';
import CustomerLayout from './layout/CustomerLayout';
import { Profile } from './pages/restaurant/Profile';
import { Settings } from './pages/restaurant/Settings';
import { Bags } from './pages/restaurant/Bags';
import { BagDetail } from './pages/restaurant/BagDetail';
import { BagSchedule } from './pages/restaurant/BagSchedule';
import { Orders } from './pages/restaurant/Orders';
import { PortalComingSoon } from './pages/restaurant/PortalComingSoon';
import TrendingUpIcon from '@mui/icons-material/TrendingUp';
import AccountBalanceWalletIcon from '@mui/icons-material/AccountBalanceWallet';
import FlagIcon from '@mui/icons-material/Flag';
import HelpOutlinedIcon from '@mui/icons-material/HelpOutlined';
import CardGiftcardIcon from '@mui/icons-material/CardGiftcard';
import { Schedule } from './pages/restaurant/Schedule';

function CustomerPortalLanding() {
  return (
    <div>
      <h2>Welcome to DailyBites</h2>
      <p>The customer portal is coming soon.</p>
    </div>
  );
}

export function App() {
  return (
    <Routes>
      <Route path="/login" element={<Login />} />

      <Route element={<ProtectedRoute allowedRoles={['ADMIN']} />}>
        <Route element={<AppLayout />}>
          <Route path="/" element={<Dashboard />} />
          <Route path="/restaurants" element={<Restaurants />} />
          <Route path="/restaurants/:id" element={<RestaurantDetail />} />
          <Route path="/users" element={<UsersPage />} />
        </Route>
      </Route>

      <Route element={<ProtectedRoute allowedRoles={['RESTAURANT']} />}>
        <Route element={<RestaurantLayout />}>
          <Route path="/restaurant" element={<Profile />} />
          <Route path="/restaurant/schedule" element={<Schedule />} />
          <Route
            path="/restaurant/performance"
            element={
              <PortalComingSoon
                title="Performance"
                description="Order volume, pickup rates, and demand trends for your restaurant will appear here once restaurant-owner analytics (Task 18) ships."
                icon={<TrendingUpIcon fontSize="inherit" />}
              />
            }
          />
          <Route
            path="/restaurant/financials"
            element={
              <PortalComingSoon
                title="Financials"
                description="Revenue, payouts, and settlement history will appear here once restaurant-owner analytics (Task 18) ships."
                icon={<AccountBalanceWalletIcon fontSize="inherit" />}
              />
            }
          />
          <Route
            path="/restaurant/milestones"
            element={
              <PortalComingSoon
                title="Milestones"
                description="Milestones and achievements for your restaurant are planned but not yet specced or built."
                icon={<FlagIcon fontSize="inherit" />}
              />
            }
          />
          <Route path="/restaurant/bags" element={<Bags />} />
          <Route path="/restaurant/bags/:bagId" element={<BagDetail />} />
          <Route path="/restaurant/bags/:bagId/schedule" element={<BagSchedule />} />
           <Route path="/restaurant/orders" element={<Orders />} />
          <Route path="/restaurant/settings" element={<Settings />} />
          <Route
            path="/restaurant/help-center"
            element={
              <PortalComingSoon
                title="Help center"
                description="Support articles and contact options for restaurant partners are planned but not yet specced or built."
                icon={<HelpOutlinedIcon fontSize="inherit" />}
              />
            }
          />
          <Route
            path="/restaurant/referrals"
            element={
              <PortalComingSoon
                title="Referral management"
                description="Referral tracking and rewards for restaurant partners are planned but not yet specced or built."
                icon={<CardGiftcardIcon fontSize="inherit" />}
              />
            }
          />
        </Route>
      </Route>

      <Route element={<ProtectedRoute allowedRoles={['CUSTOMER']} />}>
        <Route element={<CustomerLayout />}>
          <Route path="/customer" element={<CustomerPortalLanding />} />
          <Route 
            path="/customer/settings" 
            element={
              <PortalComingSoon title="Settings" 
                description="Profile Settings."
                icon={<FlagIcon fontSize="inherit" />} />
              }
            />
        </Route>
      </Route>

      <Route path="*" element={<Navigate to="/login" replace />} />
    </Routes>
  );
}