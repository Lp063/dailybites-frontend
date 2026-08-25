import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter, Routes, Route } from 'react-router-dom';
import { vi } from 'vitest';
import { Login } from './Login';
import { ThemeProvider } from '../context/ThemeContext';
import { AuthProvider } from '../context/AuthContext';
import { authApi } from '../lib/api';

vi.mock('../lib/api', () => ({
  authApi: { login: vi.fn() },
  setTokens: vi.fn(),
}));

function renderLogin() {
  return render(
    <ThemeProvider>
      <AuthProvider>
        <MemoryRouter initialEntries={['/login']}>
          <Routes>
            <Route path="/login" element={<Login />} />
            <Route path="/" element={<div>Dashboard Landing</div>} />
            <Route path="/restaurant" element={<div>Restaurant Landing</div>} />
          </Routes>
        </MemoryRouter>
      </AuthProvider>
    </ThemeProvider>
  );
}

describe('Login', () => {
  beforeEach(() => {
    sessionStorage.clear();
    vi.clearAllMocks();
  });

  it('renders the login form', () => {
    renderLogin();
    expect(screen.getByRole('heading', { name: 'DailyBites Login' })).toBeInTheDocument();
    expect(screen.getByText('Admin and restaurant partner access')).toBeInTheDocument();
    expect(screen.getByLabelText(/email/i)).toBeInTheDocument();
    expect(screen.getByLabelText(/password/i)).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Sign in' })).toBeInTheDocument();
  });

  it('logs in successfully as ADMIN and navigates to the dashboard', async () => {
    (authApi.login as any).mockResolvedValueOnce({
      success: true,
      data: { user: { role: 'ADMIN' }, accessToken: 'tok-123', refreshToken: 'refresh-123' },
    });

    renderLogin();
    await userEvent.type(screen.getByLabelText(/email/i), 'admin@dailybites.com');
    await userEvent.type(screen.getByLabelText(/password/i), 'Password123!');
    await userEvent.click(screen.getByRole('button', { name: 'Sign in' }));

    expect(await screen.findByText('Dashboard Landing')).toBeInTheDocument();
  });

  it('logs in successfully as RESTAURANT and navigates to the partner portal', async () => {
    (authApi.login as any).mockResolvedValueOnce({
      success: true,
      data: { user: { role: 'RESTAURANT' }, accessToken: 'tok-456', refreshToken: 'refresh-456' },
    });

    renderLogin();
    await userEvent.type(screen.getByLabelText(/email/i), 'cafe@example.com');
    await userEvent.type(screen.getByLabelText(/password/i), 'Password123!');
    await userEvent.click(screen.getByRole('button', { name: 'Sign in' }));

    expect(await screen.findByText('Restaurant Landing')).toBeInTheDocument();
  });

  it('rejects CUSTOMER role logins with a coming-soon message', async () => {
    (authApi.login as any).mockResolvedValueOnce({
      success: true,
      data: { user: { role: 'CUSTOMER' }, accessToken: 'tok-789', refreshToken: 'refresh-789' },
    });

    renderLogin();
    await userEvent.type(screen.getByLabelText(/email/i), 'customer1@example.com');
    await userEvent.type(screen.getByLabelText(/password/i), 'Password123!');
    await userEvent.click(screen.getByRole('button', { name: 'Sign in' }));

    expect(
      await screen.findByText(
        'Customer login is coming soon. Please use the mobile app once available.'
      )
    ).toBeInTheDocument();
  });

  it('rejects an unrecognized role with a not-supported message', async () => {
    (authApi.login as any).mockResolvedValueOnce({
      success: true,
      data: { user: { role: 'MODERATOR' }, accessToken: 'tok-000', refreshToken: 'refresh-000' },
    });

    renderLogin();
    await userEvent.type(screen.getByLabelText(/email/i), 'someone@example.com');
    await userEvent.type(screen.getByLabelText(/password/i), 'Password123!');
    await userEvent.click(screen.getByRole('button', { name: 'Sign in' }));

    expect(
      await screen.findByText('This account role is not supported on this platform yet.')
    ).toBeInTheDocument();
  });

  it('shows an error message when the API call fails', async () => {
    (authApi.login as any).mockRejectedValueOnce(new Error('Invalid email or password'));

    renderLogin();
    await userEvent.type(screen.getByLabelText(/email/i), 'wrong@example.com');
    await userEvent.type(screen.getByLabelText(/password/i), 'wrongpass');
    await userEvent.click(screen.getByRole('button', { name: 'Sign in' }));

    expect(await screen.findByText('Invalid email or password')).toBeInTheDocument();
  });

  it('disables the submit button and shows loading text while submitting', async () => {
    let resolveLogin: (value: any) => void;
    (authApi.login as any).mockImplementationOnce(
      () => new Promise((resolve) => { resolveLogin = resolve; })
    );

    renderLogin();
    await userEvent.type(screen.getByLabelText(/email/i), 'admin@dailybites.com');
    await userEvent.type(screen.getByLabelText(/password/i), 'Password123!');
    await userEvent.click(screen.getByRole('button', { name: 'Sign in' }));

    expect(screen.getByRole('button', { name: 'Signing in...' })).toBeDisabled();
    resolveLogin!({
      success: true,
      data: { user: { role: 'ADMIN' }, accessToken: 'tok-999', refreshToken: 'refresh-999' },
    });
    await screen.findByText('Dashboard Landing');
  });

  it('toggles the theme when the theme button is clicked', async () => {
    renderLogin();
    const toggleButton = screen.getByLabelText('Toggle theme');
    const initialTheme = document.documentElement.dataset.theme;
    await userEvent.click(toggleButton);
    expect(document.documentElement.dataset.theme).not.toBe(initialTheme);
  });
});