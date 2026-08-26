import { render, screen, fireEvent, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import RestaurantLayout from './RestaurantLayout';
import { AuthProvider } from '../context/AuthContext';
import { ThemeProvider } from '../context/ThemeContext';

function renderRestaurantLayout(initialPath = '/restaurant') {
  return render(
    <ThemeProvider>
      <AuthProvider>
        <MemoryRouter initialEntries={[initialPath]}>
          <Routes>
            <Route element={<RestaurantLayout />}>
              <Route path="/restaurant" element={<div>Dashboard Content</div>} />
              <Route path="/restaurant/bags" element={<div>Bags Content</div>} />
              <Route path="/restaurant/settings" element={<div>Settings Content</div>} />
            </Route>
          </Routes>
        </MemoryRouter>
      </AuthProvider>
    </ThemeProvider>
  );
}

describe('RestaurantLayout', () => {
  beforeEach(() => {
    delete document.documentElement.dataset.theme;
    sessionStorage.clear();
  });

  it('renders collapsed by default: nav and content visible, labels hidden', () => {
    renderRestaurantLayout();

    expect(screen.getByText('Dashboard Content')).toBeInTheDocument();
    expect(screen.getByRole('navigation', { name: 'Restaurant navigation' })).toBeInTheDocument();

    expect(screen.queryByText('DailyBites')).not.toBeInTheDocument();
    expect(screen.queryByText('Bags')).not.toBeInTheDocument();
    expect(screen.queryByText('Settings')).not.toBeInTheDocument();
    expect(screen.queryByText('Logout')).not.toBeInTheDocument();
  });

<<<<<<< Updated upstream
  it('expands and reveals all eight nav labels on hover, then collapses on mouse leave', async () => {
=======
  it('expands and reveals all top nav labels plus the footer Settings item on hover', async () => {
>>>>>>> Stashed changes
    renderRestaurantLayout();
    const nav = screen.getByRole('navigation', { name: 'Restaurant navigation' });

    await userEvent.hover(nav);
<<<<<<< Updated upstream
    expect(await screen.findByText('DailyBites')).toBeInTheDocument();
    expect(screen.getByText('Schedule')).toBeInTheDocument();
    expect(screen.getByText('Performance')).toBeInTheDocument();
    expect(screen.getByText('Financials')).toBeInTheDocument();
    expect(screen.getByText('Milestones')).toBeInTheDocument();
    expect(screen.getByText('Settings')).toBeInTheDocument();
    expect(screen.getByText('Help center')).toBeInTheDocument();
    expect(screen.getByText('Referral management')).toBeInTheDocument();
=======
    expect(await within(nav).findByText('DailyBites')).toBeInTheDocument();
    expect(within(nav).getByText('Bags')).toBeInTheDocument();
    expect(within(nav).getByText('Performance')).toBeInTheDocument();
    expect(within(nav).getByText('Financials')).toBeInTheDocument();
    expect(within(nav).getByText('Milestones')).toBeInTheDocument();
    expect(within(nav).getByText('Help center')).toBeInTheDocument();
    expect(within(nav).getByText('Referral management')).toBeInTheDocument();

    // Settings lives in the fixed footer, not the scrollable top list —
    // confirm it renders alongside theme toggle and logout.
    expect(within(nav).getByText('Settings')).toBeInTheDocument();
    expect(within(nav).getByText('Dark mode')).toBeInTheDocument();
    expect(within(nav).getByText('Logout')).toBeInTheDocument();
>>>>>>> Stashed changes

    await userEvent.unhover(nav);
    expect(within(nav).queryByText('Settings')).not.toBeInTheDocument();
  });

  it('shows the correct page title in the topbar based on current route', () => {
    renderRestaurantLayout('/restaurant/settings');
    expect(screen.getByRole('heading', { name: 'Settings' })).toBeInTheDocument();
    expect(screen.getByText('Settings Content')).toBeInTheDocument();
  });

  it('navigates to the Bags page when its top-nav link is clicked', async () => {
    const user = userEvent.setup();
    renderRestaurantLayout();
    const nav = screen.getByRole('navigation', { name: 'Restaurant navigation' });

    await user.hover(nav);

    const bagsLink = await within(nav).findByRole('link', { name: /Bags/ });
    fireEvent.click(bagsLink);

    expect(await screen.findByText('Bags Content')).toBeInTheDocument();
    expect(screen.queryByText('Dashboard Content')).not.toBeInTheDocument();
  });

  it('navigates to Settings when the footer Settings item is clicked', async () => {
    const user = userEvent.setup();
    renderRestaurantLayout();
    const nav = screen.getByRole('navigation', { name: 'Restaurant navigation' });

    await user.hover(nav);

    const settingsLink = await within(nav).findByRole('link', { name: /Settings/ });
    fireEvent.click(settingsLink);

    expect(await screen.findByText('Settings Content')).toBeInTheDocument();
    expect(screen.queryByText('Dashboard Content')).not.toBeInTheDocument();
  });

  it('toggles theme via the sidebar control', async () => {
    renderRestaurantLayout();
    const nav = screen.getByRole('navigation', { name: 'Restaurant navigation' });
    await userEvent.hover(nav);

    const toggleButton = await screen.findByText('Dark mode');
    await userEvent.click(toggleButton);

    expect(document.documentElement.dataset.theme).toBe('dark');
    expect(await screen.findByText('Light mode')).toBeInTheDocument();
  });

  it('calls logout and clears the stored token when Logout is clicked', async () => {
    sessionStorage.setItem('admin_token', 'restaurant-access-token');
    renderRestaurantLayout();
    const nav = screen.getByRole('navigation', { name: 'Restaurant navigation' });
    await userEvent.hover(nav);

    const logoutButton = await screen.findByText('Logout');
    await userEvent.click(logoutButton);

    expect(sessionStorage.getItem('admin_token')).toBeNull();
  });
});