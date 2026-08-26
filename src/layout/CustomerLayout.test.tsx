import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import CustomerLayout from './CustomerLayout';
import { AuthProvider } from '../context/AuthContext';
import { ThemeProvider } from '../context/ThemeContext';

function renderCustomerLayout(initialPath = '/customer') {
  return render(
    <ThemeProvider>
      <AuthProvider>
        <MemoryRouter initialEntries={[initialPath]}>
          <Routes>
            <Route element={<CustomerLayout />}>
              <Route path="/customer" element={<div>Welcome Content</div>} />
              <Route path="/customer/settings" element={<div>Settings Content</div>} />
            </Route>
          </Routes>
        </MemoryRouter>
      </AuthProvider>
    </ThemeProvider>
  );
}

describe('CustomerLayout', () => {
  beforeEach(() => {
    delete document.documentElement.dataset.theme;
    sessionStorage.clear();
  });

  it('renders the nav landmark, routed content, and reveals labels on hover', async () => {
    renderCustomerLayout();

    expect(screen.getByText('Welcome Content')).toBeInTheDocument();
    const nav = screen.getByRole('navigation', { name: 'Customer navigation' });
    expect(nav).toBeInTheDocument();

    await userEvent.hover(nav);

    // Nav label matches the corrected spec: "bags/restaurant", not "Home".
    expect(await within(nav).findByText('Bags/Restaurant')).toBeInTheDocument();

    // Settings lives in the fixed footer alongside theme toggle and logout.
    expect(within(nav).getByText('Settings')).toBeInTheDocument();
    expect(within(nav).getByText('Logout')).toBeInTheDocument();
  });

  it('shows the correct page title in the topbar based on current route', () => {
    renderCustomerLayout('/customer/settings');
    expect(screen.getByRole('heading', { name: 'Settings' })).toBeInTheDocument();
    expect(screen.getByText('Settings Content')).toBeInTheDocument();
  });

  it('calls logout and clears the stored token when Logout is clicked', async () => {
    sessionStorage.setItem('admin_token', 'customer-access-token');
    renderCustomerLayout();
    const nav = screen.getByRole('navigation', { name: 'Customer navigation' });
    await userEvent.hover(nav);

    await userEvent.click(within(nav).getByText('Logout'));

    expect(sessionStorage.getItem('admin_token')).toBeNull();
  });
});