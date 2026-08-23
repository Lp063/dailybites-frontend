import { render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { vi } from 'vitest';
import { RestaurantDetail } from './RestaurantDetail';
import { adminApi, restaurantApi } from '../lib/api';

vi.mock('../lib/api', () => ({
  adminApi: {
    getRestaurant: vi.fn(),
    updateRestaurant: vi.fn(),
    updateRestaurantStatus: vi.fn(),
  },
  restaurantApi: {
    updateSchedule: vi.fn(),
  },
  formatCurrency: (value: number | null | undefined) =>
    value == null || Number.isNaN(value) ? '—' : `$${Number(value).toFixed(2)}`,
}));

function renderDetail() {
  return render(
    <MemoryRouter initialEntries={['/restaurants/r1']}>
      <Routes>
        <Route path="/restaurants/:id" element={<RestaurantDetail />} />
      </Routes>
    </MemoryRouter>
  );
}

const baseRestaurant = {
  id: 'r1',
  name: 'Green Bowl',
  description: 'Healthy bowls',
  status: 'PENDING',
  category: 'MEALS',
  addressStreet: '1 Main St',
  addressCity: 'Wellington',
  addressPostcode: '6011',
  contactNumber: '+64211234567',
  email: 'hello@greenbowl.example',
  businessLegalName: 'Green Bowl Ltd',
  nzbn: '123456789',
  gstNumber: 'GST-1',
  isSoleProprietor: false,
  users: {
    email: 'owner@greenbowl.com',
    createdAt: '2026-01-01',
  },
  schedules: [
    {
      dayOfWeek: 1,
      enabled: true,
      startTime: '09:00',
      endTime: '17:00',
    },
  ],
  bags: [
    {
      id: 'b1',
      size: 'MEDIUM',
      category: 'MEALS',
      displayValue: 'Surprise bag',
      sellingPrice: '9.99',
      quantity: 5,
      quantityRemaining: 3,
      isActive: true,
    },
  ],
  count: {
    orders: 42,
  },
};

describe('RestaurantDetail', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('renders restaurant profile, schedule, and bags', async () => {
    (adminApi.getRestaurant as any).mockResolvedValueOnce({ data: baseRestaurant });
    renderDetail();

    expect(await screen.findByRole('heading', { name: 'Green Bowl' })).toBeInTheDocument();
    expect(screen.getByText('owner@greenbowl.com')).toBeInTheDocument();
    expect(screen.getByText('hello@greenbowl.example')).toBeInTheDocument();
    expect(screen.getByText('Mon')).toBeInTheDocument();
    expect(screen.getByText('09:00 - 17:00')).toBeInTheDocument();
    expect(screen.getByText('Surprise bag')).toBeInTheDocument();
    expect(screen.getByText('3/5')).toBeInTheDocument();
  });

  it('shows an error state when the restaurant fails to load', async () => {
    (adminApi.getRestaurant as any).mockRejectedValueOnce(new Error('network error'));
    renderDetail();

    expect(await screen.findByText('Unable to load restaurant')).toBeInTheDocument();
  });

  it('approves a restaurant after confirming in the dialog', async () => {
    const user = userEvent.setup();

    (adminApi.getRestaurant as any)
      .mockResolvedValueOnce({ data: baseRestaurant })
      .mockResolvedValueOnce({
        data: {
          ...baseRestaurant,
          status: 'APPROVED',
        },
      });

    (adminApi.updateRestaurantStatus as any).mockResolvedValueOnce({});

    renderDetail();

    await screen.findByRole('heading', { name: 'Green Bowl' });
    await user.click(screen.getByRole('button', { name: 'Approve' }));

    expect(await screen.findByRole('heading', { name: 'Approve restaurant' })).toBeInTheDocument();

    const dialog = screen.getByRole('dialog');
    await user.click(within(dialog).getByRole('button', { name: 'Confirm' }));

    expect(adminApi.updateRestaurantStatus).toHaveBeenCalledWith('r1', 'APPROVED');
    expect(await screen.findByRole('button', { name: 'Suspend' })).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Approve' })).not.toBeInTheDocument();
  });

  it('suspends a restaurant after confirming in the dialog', async () => {
    const user = userEvent.setup();

    (adminApi.getRestaurant as any)
      .mockResolvedValueOnce({
        data: {
          ...baseRestaurant,
          status: 'APPROVED',
        },
      })
      .mockResolvedValueOnce({
        data: {
          ...baseRestaurant,
          status: 'SUSPENDED',
        },
      });

    (adminApi.updateRestaurantStatus as any).mockResolvedValueOnce({});

    renderDetail();

    await screen.findByRole('heading', { name: 'Green Bowl' });
    await user.click(screen.getByRole('button', { name: 'Suspend' }));

    const dialog = screen.getByRole('dialog');
    await user.click(within(dialog).getByRole('button', { name: 'Confirm' }));

    expect(adminApi.updateRestaurantStatus).toHaveBeenCalledWith('r1', 'SUSPENDED');
  });

  it('closes the status dialog without updating when Cancel is clicked', async () => {
    const user = userEvent.setup();

    (adminApi.getRestaurant as any).mockResolvedValueOnce({ data: baseRestaurant });

    renderDetail();

    await screen.findByRole('heading', { name: 'Green Bowl' });
    await user.click(screen.getByRole('button', { name: 'Approve' }));

    expect(await screen.findByRole('heading', { name: 'Approve restaurant' })).toBeInTheDocument();

    const dialog = screen.getByRole('dialog');
    await user.click(within(dialog).getByRole('button', { name: 'Cancel' }));

    await waitFor(() => {
      expect(
        screen.queryByRole('heading', { name: 'Approve restaurant' })
      ).not.toBeInTheDocument();
    });

    expect(adminApi.updateRestaurantStatus).not.toHaveBeenCalled();
  });

  it('shows an action error when the status update fails', async () => {
    const user = userEvent.setup();

    (adminApi.getRestaurant as any).mockResolvedValueOnce({ data: baseRestaurant });
    (adminApi.updateRestaurantStatus as any).mockRejectedValueOnce(new Error('failed'));

    renderDetail();

    await screen.findByRole('heading', { name: 'Green Bowl' });
    await user.click(screen.getByRole('button', { name: 'Approve' }));

    const dialog = screen.getByRole('dialog');
    await user.click(within(dialog).getByRole('button', { name: 'Confirm' }));

    expect(await screen.findByText('Failed to update status')).toBeInTheDocument();
  });

  it('opens a prefilled edit profile dialog', async () => {
    const user = userEvent.setup();

    (adminApi.getRestaurant as any).mockResolvedValueOnce({ data: baseRestaurant });

    renderDetail();

    await screen.findByRole('heading', { name: 'Green Bowl' });
    await user.click(screen.getByRole('button', { name: 'Edit profile' }));

    expect(
      await screen.findByRole('heading', { name: 'Edit restaurant profile' })
    ).toBeInTheDocument();

    const dialog = screen.getByRole('dialog');

    expect(
      within(dialog).getByRole('textbox', { name: /restaurant name/i })
    ).toHaveValue('Green Bowl');

    expect(within(dialog).getByLabelText('Description')).toHaveValue('Healthy bowls');
    expect(within(dialog).getByLabelText('Contact number')).toHaveValue('+64211234567');
    expect(within(dialog).getByLabelText('Restaurant email')).toHaveValue(
      'hello@greenbowl.example'
    );
    expect(within(dialog).getByLabelText('Street address')).toHaveValue('1 Main St');
    expect(within(dialog).getByLabelText('City')).toHaveValue('Wellington');
    expect(within(dialog).getByLabelText('Postcode')).toHaveValue('6011');
    expect(within(dialog).getByLabelText('Business legal name')).toHaveValue(
      'Green Bowl Ltd'
    );
    expect(within(dialog).getByLabelText('NZBN')).toHaveValue('123456789');
    expect(within(dialog).getByLabelText('GST number')).toHaveValue('GST-1');
    expect(
      within(dialog).getByLabelText(
        'This business is operated by a sole proprietor'
      )
    ).not.toBeChecked();
  });

  it('updates a restaurant profile and reloads the detail page', async () => {
    const user = userEvent.setup();

    (adminApi.getRestaurant as any)
      .mockResolvedValueOnce({ data: baseRestaurant })
      .mockResolvedValueOnce({
        data: {
          ...baseRestaurant,
          name: 'Green Bowl Kitchen',
          addressCity: 'Auckland',
        },
      });

    (adminApi.updateRestaurant as any).mockResolvedValueOnce({
      success: true,
    });

    renderDetail();

    await screen.findByRole('heading', { name: 'Green Bowl' });
    await user.click(screen.getByRole('button', { name: 'Edit profile' }));

    const dialog = screen.getByRole('dialog');
    const nameField = within(dialog).getByRole('textbox', {
      name: /restaurant name/i,
    });
    const cityField = within(dialog).getByRole('textbox', {
      name: 'City',
    });

    await user.clear(nameField);
    await user.type(nameField, 'Green Bowl Kitchen');

    await user.clear(cityField);
    await user.type(cityField, 'Auckland');

    await user.click(
      within(dialog).getByRole('button', { name: 'Save changes' })
    );

    expect(adminApi.updateRestaurant).toHaveBeenCalledWith('r1', {
      name: 'Green Bowl Kitchen',
      description: 'Healthy bowls',
      category: 'MEALS',
      contactNumber: '+64211234567',
      email: 'hello@greenbowl.example',
      addressStreet: '1 Main St',
      addressCity: 'Auckland',
      addressPostcode: '6011',
      businessLegalName: 'Green Bowl Ltd',
      nzbn: '123456789',
      gstNumber: 'GST-1',
      isSoleProprietor: false,
    });

    expect(
      await screen.findByText('Restaurant profile updated successfully')
    ).toBeInTheDocument();

    expect(
      await screen.findByRole('heading', { name: 'Green Bowl Kitchen' })
    ).toBeInTheDocument();
  });

  it('closes the profile edit dialog without saving when Cancel is clicked', async () => {
    const user = userEvent.setup();

    (adminApi.getRestaurant as any).mockResolvedValueOnce({ data: baseRestaurant });

    renderDetail();

    await screen.findByRole('heading', { name: 'Green Bowl' });
    await user.click(screen.getByRole('button', { name: 'Edit profile' }));

    expect(
      await screen.findByRole('heading', { name: 'Edit restaurant profile' })
    ).toBeInTheDocument();

    const dialog = screen.getByRole('dialog');
    await user.click(within(dialog).getByRole('button', { name: 'Cancel' }));

    await waitFor(() => {
      expect(
        screen.queryByRole('heading', {
          name: 'Edit restaurant profile',
        })
      ).not.toBeInTheDocument();
    });

    expect(adminApi.updateRestaurant).not.toHaveBeenCalled();
  });

  it('shows an error when saving the restaurant profile fails', async () => {
    const user = userEvent.setup();

    (adminApi.getRestaurant as any).mockResolvedValueOnce({ data: baseRestaurant });
    (adminApi.updateRestaurant as any).mockRejectedValueOnce(new Error('update failed'));

    renderDetail();

    await screen.findByRole('heading', { name: 'Green Bowl' });
    await user.click(screen.getByRole('button', { name: 'Edit profile' }));

    const dialog = screen.getByRole('dialog');
    await user.click(
      within(dialog).getByRole('button', { name: 'Save changes' })
    );

    expect(
      await screen.findByText('Failed to update restaurant profile')
    ).toBeInTheDocument();

    expect(
      screen.getByRole('heading', { name: 'Edit restaurant profile' })
    ).toBeInTheDocument();
  });

    it('opens a schedule editor containing all seven days', async () => {
    const user = userEvent.setup();

    (adminApi.getRestaurant as any).mockResolvedValueOnce({
      data: baseRestaurant,
    });

    renderDetail();

    await screen.findByRole('heading', { name: 'Green Bowl' });
    await user.click(screen.getByRole('button', { name: 'Edit schedule' }));

    expect(
      await screen.findByRole('heading', { name: 'Edit weekly schedule' })
    ).toBeInTheDocument();

    const dialog = screen.getByRole('dialog');

    expect(within(dialog).getByText('Sunday')).toBeInTheDocument();
    expect(within(dialog).getByText('Monday')).toBeInTheDocument();
    expect(within(dialog).getByText('Tuesday')).toBeInTheDocument();
    expect(within(dialog).getByText('Wednesday')).toBeInTheDocument();
    expect(within(dialog).getByText('Thursday')).toBeInTheDocument();
    expect(within(dialog).getByText('Friday')).toBeInTheDocument();
    expect(within(dialog).getByText('Saturday')).toBeInTheDocument();
  });

  it('prefills existing schedule values and disables closed day times', async () => {
    const user = userEvent.setup();

    (adminApi.getRestaurant as any).mockResolvedValueOnce({
      data: {
        ...baseRestaurant,
        schedules: [
          {
            dayOfWeek: 1,
            enabled: true,
            startTime: '08:00',
            endTime: '16:00',
          },
        ],
      },
    });

    renderDetail();

    await screen.findByRole('heading', { name: 'Green Bowl' });
    await user.click(screen.getByRole('button', { name: 'Edit schedule' }));

    const dialog = screen.getByRole('dialog');

    expect(within(dialog).getByLabelText('Monday')).toBeChecked();

    expect(
      within(dialog).getAllByLabelText('Start time')[1]
    ).toHaveValue('08:00');

    expect(
      within(dialog).getAllByLabelText('End time')[1]
    ).toHaveValue('16:00');

    expect(within(dialog).getByLabelText('Sunday')).not.toBeChecked();

    expect(
      within(dialog).getAllByLabelText('Start time')[0]
    ).toBeDisabled();

    expect(
      within(dialog).getAllByLabelText('End time')[0]
    ).toBeDisabled();
  });

  it('allows an admin to close a scheduled day', async () => {
    const user = userEvent.setup();

    (adminApi.getRestaurant as any).mockResolvedValueOnce({
      data: baseRestaurant,
    });

    renderDetail();

    await screen.findByRole('heading', { name: 'Green Bowl' });
    await user.click(screen.getByRole('button', { name: 'Edit schedule' }));

    const dialog = screen.getByRole('dialog');
    const mondayCheckbox = within(dialog).getByLabelText('Monday');

    expect(mondayCheckbox).toBeChecked();

    await user.click(mondayCheckbox);

    expect(mondayCheckbox).not.toBeChecked();

    expect(
      within(dialog).getAllByLabelText('Start time')[1]
    ).toBeDisabled();

    expect(
      within(dialog).getAllByLabelText('End time')[1]
    ).toBeDisabled();
  });

  it('saves a normalized seven-day schedule and reloads the restaurant', async () => {
    const user = userEvent.setup();

    const updatedSchedules = Array.from({ length: 7 }, (_, dayOfWeek) => ({
      dayOfWeek,
      enabled: dayOfWeek === 1,
      startTime: dayOfWeek === 1 ? '08:00' : '09:00',
      endTime: dayOfWeek === 1 ? '16:00' : '17:00',
    }));

    (adminApi.getRestaurant as any)
      .mockResolvedValueOnce({
        data: baseRestaurant,
      })
      .mockResolvedValueOnce({
        data: {
          ...baseRestaurant,
          schedules: updatedSchedules,
        },
      });

    (restaurantApi.updateSchedule as any).mockResolvedValueOnce({
      success: true,
    });

    renderDetail();

    await screen.findByRole('heading', { name: 'Green Bowl' });
    await user.click(screen.getByRole('button', { name: 'Edit schedule' }));

    const dialog = screen.getByRole('dialog');

    await user.click(within(dialog).getByLabelText('Monday'));

    await user.click(
      within(dialog).getByRole('button', { name: 'Save schedule' })
    );

    expect(restaurantApi.updateSchedule).toHaveBeenCalledWith('r1', {
      schedules: [
        {
          dayofweek: 0,
          enabled: false,
          startTime: '09:00',
          endTime: '17:00',
        },
        {
          dayofweek: 1,
          enabled: false,
          startTime: '09:00',
          endTime: '17:00',
        },
        {
          dayofweek: 2,
          enabled: false,
          startTime: '09:00',
          endTime: '17:00',
        },
        {
          dayofweek: 3,
          enabled: false,
          startTime: '09:00',
          endTime: '17:00',
        },
        {
          dayofweek: 4,
          enabled: false,
          startTime: '09:00',
          endTime: '17:00',
        },
        {
          dayofweek: 5,
          enabled: false,
          startTime: '09:00',
          endTime: '17:00',
        },
        {
          dayofweek: 6,
          enabled: false,
          startTime: '09:00',
          endTime: '17:00',
        },
      ],
    });

    expect(
      await screen.findByText('Restaurant schedule updated successfully')
    ).toBeInTheDocument();
  });

  it('shows an error when saving the restaurant schedule fails', async () => {
    const user = userEvent.setup();

    (adminApi.getRestaurant as any).mockResolvedValueOnce({
      data: baseRestaurant,
    });

    (restaurantApi.updateSchedule as any).mockRejectedValueOnce(
      new Error('schedule update failed')
    );

    renderDetail();

    await screen.findByRole('heading', { name: 'Green Bowl' });
    await user.click(screen.getByRole('button', { name: 'Edit schedule' }));

    const dialog = screen.getByRole('dialog');

    await user.click(
      within(dialog).getByRole('button', { name: 'Save schedule' })
    );

    expect(
      await screen.findByText('Failed to update restaurant schedule')
    ).toBeInTheDocument();

    expect(
      screen.getByRole('heading', { name: 'Edit weekly schedule' })
    ).toBeInTheDocument();
  });

});