import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { Schedule } from './Schedule';
import { restaurantApi } from '../../lib/api';

vi.mock('../../lib/api', () => ({
  restaurantApi: {
    getMe: vi.fn(),
    updateSchedule: vi.fn(),
  },
}));

function renderSchedule() {
  return render(
    <MemoryRouter>
      <Routes>
        <Route path="/" element={<Schedule />} />
      </Routes>
    </MemoryRouter>
  );
}

const baseRestaurant = {
  id: 'r1',
  name: 'Green Leaf Café',
  description: null,
  status: 'APPROVED',
  category: 'MEALS',
  addressStreet: null,
  addressCity: null,
  addressPostcode: null,
  contactNumber: null,
  email: null,
  businessLegalName: null,
  nzbn: null,
  gstNumber: null,
  isSoleProprietor: false,
  users: { email: 'cafe@example.com', createdAt: '2026-01-01' },
  schedules: [
    { dayOfWeek: 1, enabled: true, startTime: '09:00', endTime: '17:00' },
  ],
  bags: [],
  _count: { orders: 0 },
};

describe('Schedule', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('renders the weekly schedule from the API', async () => {
    (restaurantApi.getMe as any).mockResolvedValueOnce({ data: baseRestaurant });
    renderSchedule();

    expect(await screen.findByText('Mon')).toBeInTheDocument();
    expect(screen.getByText('09:00 - 17:00')).toBeInTheDocument();
  });

  it('shows an error state when the schedule fails to load', async () => {
    (restaurantApi.getMe as any).mockRejectedValueOnce(new Error('network error'));
    renderSchedule();

    expect(await screen.findByText('Unable to load your restaurant schedule')).toBeInTheDocument();
  });

  it('opens the schedule editor dialog and saves changes', async () => {
    const user = userEvent.setup();
    (restaurantApi.getMe as any)
      .mockResolvedValueOnce({ data: baseRestaurant })
      .mockResolvedValueOnce({
        data: {
          ...baseRestaurant,
          schedules: [{ dayOfWeek: 1, enabled: true, startTime: '10:00', endTime: '18:00' }],
        },
      });
    (restaurantApi.updateSchedule as any).mockResolvedValueOnce({ success: true });

    renderSchedule();
    await screen.findByText('Mon');

    await user.click(screen.getByRole('button', { name: 'Edit schedule' }));
    expect(await screen.findByRole('heading', { name: 'Edit weekly schedule' })).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: 'Save schedule' }));

    expect(restaurantApi.updateSchedule).toHaveBeenCalled();
    expect(await screen.findByText('Schedule updated successfully')).toBeInTheDocument();
  });
});