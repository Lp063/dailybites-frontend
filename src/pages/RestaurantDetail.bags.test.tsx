import { cleanup, render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { vi } from 'vitest';
import { RestaurantDetail } from './RestaurantDetail';
import { adminApi, bagApi } from '../lib/api';

vi.mock('../lib/api', async (importOriginal) => {
  const actual = await importOriginal<typeof import('../lib/api')>();

  return {
    ...actual,
    adminApi: {
      getRestaurant: vi.fn(),
      updateRestaurant: vi.fn(),
      updateRestaurantStatus: vi.fn(),
    },
    bagApi: {
      listBags: vi.fn(),
      getBag: vi.fn(),
      createBag: vi.fn(),
      updateBag: vi.fn(),
      deactivateBag: vi.fn(),
    },
    restaurantApi: {
      updateSchedule: vi.fn(),
    },
  };
});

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
  users: { email: 'owner@greenbowl.com', createdAt: '2026-01-01' },
  schedules: [{ dayOfWeek: 1, enabled: true, startTime: '09:00', endTime: '17:00' }],
  bags: [
    {
      id: 'b1',
      size: 'MEDIUM',
      category: 'MEALS',
      displayValue: '$25+',
      sellingPrice: '9.99',
      quantity: 5,
      quantityRemaining: 3,
      isActive: true,
      soldOrLockedAt: null,
    },
  ],
  _count: { orders: 42 },
};

describe('RestaurantDetail bag management', () => {
  beforeEach(() => {
    vi.resetAllMocks();
  });

  afterEach(() => {
    cleanup();
  });

  it('opens the Add bag dialog with empty defaults', async () => {
    const user = userEvent.setup();
    (adminApi.getRestaurant as any).mockResolvedValueOnce({ data: baseRestaurant });

    renderDetail();

    await screen.findByRole('heading', { name: 'Green Bowl' });
    await user.click(screen.getByRole('button', { name: 'Add bag' }));

    expect(
      await screen.findByRole('heading', { name: 'Add bag' })
    ).toBeInTheDocument();

    const dialog = screen.getByRole('dialog');
    expect(
      within(dialog).getByLabelText('Quantity', { exact: false })
    ).toHaveValue(1);
    expect(
      within(dialog).getByLabelText('Pickup duration (minutes)', { exact: false })
    ).toHaveValue(60);
  });

  it('creates a new bag and reloads the restaurant detail', async () => {
    const user = userEvent.setup();
    (adminApi.getRestaurant as any)
      .mockResolvedValueOnce({ data: baseRestaurant })
      .mockResolvedValueOnce({
        data: {
          ...baseRestaurant,
          bags: [
            ...baseRestaurant.bags,
            {
              id: 'b2',
              size: 'SMALL',
              category: 'BREAD_PASTRIES',
              displayValue: '$10+',
              sellingPrice: '4.99',
              quantity: 2,
              quantityRemaining: 2,
              isActive: true,
              soldOrLockedAt: null,
            },
          ],
        },
      });
    (bagApi.createBag as any).mockResolvedValueOnce({ success: true });

    renderDetail();

    await screen.findByRole('heading', { name: 'Green Bowl' });
    await user.click(screen.getByRole('button', { name: 'Add bag' }));

    const dialog = screen.getByRole('dialog');

    await user.click(within(dialog).getByLabelText('Size'));
    await user.click(await screen.findByRole('option', { name: 'SMALL' }));

    await user.click(within(dialog).getByLabelText('Category'));
    await user.click(await screen.findByRole('option', { name: 'BREAD PASTRIES' }));

    await user.type(
      within(dialog).getByLabelText('Estimated value ($)', { exact: false }),
      '10'
    );
    await user.type(
      within(dialog).getByLabelText('Selling price ($)', { exact: false }),
      '4.99'
    );
    await user.type(
      within(dialog).getByLabelText('Pickup start', { exact: false }),
      '2026-09-01T10:00'
    );

    const quantityField = within(dialog).getByLabelText('Quantity', { exact: false });
    await user.clear(quantityField);
    await user.type(quantityField, '2');

    await user.click(within(dialog).getByRole('button', { name: 'Save bag' }));

    expect(bagApi.createBag).toHaveBeenCalledWith(
      'r1',
      expect.objectContaining({
        size: 'SMALL',
        category: 'BREAD_PASTRIES',
        estimatedValueMin: 10,
        sellingPrice: 4.99,
        quantity: 2,
        pickupDurationMinutes: 60,
      })
    );

    expect(
      await screen.findByText('Bag created successfully')
    ).toBeInTheDocument();
    expect(await screen.findByText('$10+')).toBeInTheDocument();
  });

  it('shows a validation-style error when bag creation fails', async () => {
    const user = userEvent.setup();
    (adminApi.getRestaurant as any).mockResolvedValueOnce({ data: baseRestaurant });
    (bagApi.createBag as any).mockRejectedValueOnce(new Error('failed'));

    renderDetail();

    await screen.findByRole('heading', { name: 'Green Bowl' });
    await user.click(screen.getByRole('button', { name: 'Add bag' }));

    const dialog = screen.getByRole('dialog');
    await user.type(
      within(dialog).getByLabelText('Estimated value ($)', { exact: false }),
      '10'
    );
    await user.type(
      within(dialog).getByLabelText('Selling price ($)', { exact: false }),
      '4.99'
    );
    await user.type(
      within(dialog).getByLabelText('Pickup start', { exact: false }),
      '2026-09-01T10:00'
    );

    await user.click(within(dialog).getByRole('button', { name: 'Save bag' }));

    expect(await screen.findByText('Failed to create bag')).toBeInTheDocument();
  });

  it('opens a prefilled edit dialog for an existing bag', async () => {
    const user = userEvent.setup();
    (adminApi.getRestaurant as any).mockResolvedValueOnce({ data: baseRestaurant });
    (bagApi.getBag as any).mockResolvedValueOnce({
      data: {
        id: 'b1',
        restaurantId: 'r1',
        size: 'MEDIUM',
        category: 'MEALS',
        description: 'Surprise bag',
        estimatedValueMin: '25',
        displayValue: '$25+',
        sellingPrice: '9.99',
        quantity: 5,
        quantityRemaining: 3,
        pickupStart: '2026-09-01T10:00:00.000Z',
        pickupEnd: '2026-09-01T11:00:00.000Z',
        isActive: true,
        soldOrLockedAt: null,
      },
    });

    renderDetail();

    await screen.findByRole('heading', { name: 'Green Bowl' });
    await user.click(screen.getByRole('button', { name: /edit bag/i }));

    expect(await screen.findByRole('heading', { name: 'Edit bag' })).toBeInTheDocument();

    const dialog = screen.getByRole('dialog');
    await waitFor(() => {
      expect(within(dialog).getByLabelText('Description')).toHaveValue('Surprise bag');
    });
    expect(
      within(dialog).getByLabelText('Selling price ($)', { exact: false })
    ).toHaveValue(9.99);
    expect(
      within(dialog).getByLabelText('Quantity', { exact: false })
    ).toHaveValue(5);
  });

  it('updates an existing bag and shows a success message', async () => {
    const user = userEvent.setup();
    (adminApi.getRestaurant as any)
      .mockResolvedValueOnce({ data: baseRestaurant })
      .mockResolvedValueOnce({
        data: {
          ...baseRestaurant,
          bags: [{ ...baseRestaurant.bags[0], sellingPrice: '7.99' }],
        },
      });
    (bagApi.getBag as any).mockResolvedValueOnce({
      data: {
        id: 'b1',
        restaurantId: 'r1',
        size: 'MEDIUM',
        category: 'MEALS',
        description: 'Surprise bag',
        estimatedValueMin: '25',
        displayValue: '$25+',
        sellingPrice: '9.99',
        quantity: 5,
        quantityRemaining: 3,
        pickupStart: '2026-09-01T10:00:00.000Z',
        pickupEnd: '2026-09-01T11:00:00.000Z',
        isActive: true,
        soldOrLockedAt: null,
      },
    });
    (bagApi.updateBag as any).mockResolvedValueOnce({ success: true });

    renderDetail();

    await screen.findByRole('heading', { name: 'Green Bowl' });
    await user.click(screen.getByRole('button', { name: /edit bag/i }));

    const dialog = await screen.findByRole('dialog');
    await waitFor(() => {
      expect(
        within(dialog).getByLabelText('Selling price ($)', { exact: false })
      ).toHaveValue(9.99);
    });

    const priceField = within(dialog).getByLabelText('Selling price ($)', {
      exact: false,
    });
    await user.clear(priceField);
    await user.type(priceField, '7.99');

    await user.click(within(dialog).getByRole('button', { name: 'Save bag' }));

    expect(bagApi.updateBag).toHaveBeenCalledWith(
      'r1',
      'b1',
      expect.objectContaining({ sellingPrice: 7.99 })
    );
    expect(await screen.findByText('Bag updated successfully')).toBeInTheDocument();
  });

  it('shows a locked-bag warning and blocks quantity/price/pickup fields', async () => {
    const user = userEvent.setup();
    (adminApi.getRestaurant as any).mockResolvedValueOnce({ data: baseRestaurant });
    (bagApi.getBag as any).mockResolvedValueOnce({
      data: {
        id: 'b1',
        restaurantId: 'r1',
        size: 'MEDIUM',
        category: 'MEALS',
        description: 'Surprise bag',
        estimatedValueMin: '25',
        displayValue: '$25+',
        sellingPrice: '9.99',
        quantity: 5,
        quantityRemaining: 3,
        pickupStart: '2026-09-01T10:00:00.000Z',
        pickupEnd: '2026-09-01T11:00:00.000Z',
        isActive: false,
        soldOrLockedAt: '2026-08-20T00:00:00.000Z',
      },
    });

    renderDetail();

    await screen.findByRole('heading', { name: 'Green Bowl' });
    await user.click(screen.getByRole('button', { name: /edit bag/i }));

    const dialog = await screen.findByRole('dialog');
    expect(
      await within(dialog).findByText(/already been ordered/i)
    ).toBeInTheDocument();

    await waitFor(() => {
      expect(
        within(dialog).getByLabelText('Quantity', { exact: false })
      ).toBeDisabled();
    });
    expect(
      within(dialog).getByLabelText('Selling price ($)', { exact: false })
    ).toBeDisabled();
    expect(
      within(dialog).getByLabelText('Pickup start', { exact: false })
    ).toBeDisabled();
  });

  it('surfaces a 423 lock error if the bag is sold between opening and saving', async () => {
    const user = userEvent.setup();
    (adminApi.getRestaurant as any).mockResolvedValueOnce({ data: baseRestaurant });
    (bagApi.getBag as any).mockResolvedValueOnce({
      data: {
        id: 'b1',
        restaurantId: 'r1',
        size: 'MEDIUM',
        category: 'MEALS',
        description: 'Surprise bag',
        estimatedValueMin: '25',
        displayValue: '$25+',
        sellingPrice: '9.99',
        quantity: 5,
        quantityRemaining: 3,
        pickupStart: '2026-09-01T10:00:00.000Z',
        pickupEnd: '2026-09-01T11:00:00.000Z',
        isActive: true,
        soldOrLockedAt: null,
      },
    });
    (bagApi.updateBag as any).mockRejectedValueOnce({ response: { status: 423 } });

    renderDetail();

    await screen.findByRole('heading', { name: 'Green Bowl' });
    await user.click(screen.getByRole('button', { name: /edit bag/i }));

    const dialog = await screen.findByRole('dialog');
    await waitFor(() => {
      expect(within(dialog).getByLabelText('Description')).toHaveValue('Surprise bag');
    });

    await user.click(within(dialog).getByRole('button', { name: 'Save bag' }));

    expect(
      await screen.findByText(/can no longer be edited/i)
    ).toBeInTheDocument();
  });

  it('deactivates a bag after confirming in the dialog', async () => {
    const user = userEvent.setup();
    (adminApi.getRestaurant as any)
      .mockResolvedValueOnce({
        data: {
          ...baseRestaurant,
          bags: [{ ...baseRestaurant.bags[0], isActive: true }],
        },
      })
      .mockResolvedValueOnce({
        data: {
          ...baseRestaurant,
          bags: [{ ...baseRestaurant.bags[0], isActive: false }],
        },
      });
    (bagApi.deactivateBag as any).mockResolvedValueOnce({ success: true });

    renderDetail();

    await screen.findByRole('heading', { name: 'Green Bowl' });

    const deactivateButton = screen.getByRole('button', {
      name: 'Deactivate bag MEDIUM MEALS',
    });
    expect(deactivateButton).toBeEnabled();
    await user.click(deactivateButton);

    expect(
      await screen.findByRole('heading', { name: 'Deactivate bag' })
    ).toBeInTheDocument();

    const dialog = screen.getByRole('dialog');
    await user.click(within(dialog).getByRole('button', { name: 'Deactivate' }));

    expect(bagApi.deactivateBag).toHaveBeenCalledWith('r1', 'b1');
    expect(
      await screen.findByText('Bag deactivated successfully')
    ).toBeInTheDocument();
  });

  it('closes the deactivate dialog without calling the API when Cancel is clicked', async () => {
    const user = userEvent.setup();
    (adminApi.getRestaurant as any).mockResolvedValueOnce({
      data: {
        ...baseRestaurant,
        bags: [{ ...baseRestaurant.bags[0], isActive: true }],
      },
    });

    renderDetail();

    await screen.findByRole('heading', { name: 'Green Bowl' });

    const deactivateButton = screen.getByRole('button', {
      name: 'Deactivate bag MEDIUM MEALS',
    });
    expect(deactivateButton).toBeEnabled();
    await user.click(deactivateButton);

    const dialog = await screen.findByRole('dialog', { name: 'Deactivate bag' });
    await user.click(within(dialog).getByRole('button', { name: 'Cancel' }));

    await waitFor(() => {
      expect(
        screen.queryByRole('heading', { name: 'Deactivate bag' })
      ).not.toBeInTheDocument();
    });
    expect(bagApi.deactivateBag).not.toHaveBeenCalled();
  });

  it('disables the deactivate action for an already-inactive bag', async () => {
    (adminApi.getRestaurant as any).mockResolvedValueOnce({
      data: {
        ...baseRestaurant,
        bags: [{ ...baseRestaurant.bags[0], isActive: false }],
      },
    });

    renderDetail();

    await screen.findByRole('heading', { name: 'Green Bowl' });

    const deactivateButton = screen.getByRole('button', {
      name: 'Deactivate bag MEDIUM MEALS',
    });
    expect(deactivateButton).toBeDisabled();
  });
});