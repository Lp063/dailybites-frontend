import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import CustomerLayout from './CustomerLayout';
import { AuthProvider } from '../context/AuthContext';
import { ThemeProvider } from '../context/ThemeContext';

function renderCustomerLayout() {
  return render(
    <ThemeProvider>
      <AuthProvider>
        <MemoryRouter initialEntries={['/customer']}>
          <Routes>
            <Route element={<CustomerLayout />}>
              <Route path="/customer" element={<div>Welcome Content</div>} />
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

    // Scoped to the nav landmark to avoid colliding with the topbar
    // heading, which also renders the active route's label ("Home").
    expect(await within(nav).findByText('Home')).toBeInTheDocument();
    expect(within(nav).getByText('Logout')).toBeInTheDocument();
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