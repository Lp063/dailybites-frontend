import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { Orders } from './Orders';
import { orderApi } from '../../lib/api';

vi.mock('../../lib/api', async () => {
  const actual = await vi.importActual<typeof import('../../lib/api')>('../../lib/api');
  return {
    ...actual,
    orderApi: {
      listIncoming: vi.fn(),
      verifyPickup: vi.fn(),
    },
  };
});

const sampleOrders = [
  {
    id: 'order-1',
    status: 'READY',
    quantity: 2,
    totalAmount: '19.98',
    pickupCode: 'ABC123',
    createdAt: '2026-08-27T08:00:00.000Z',
    bags: {
      size: 'MEDIUM',
      category: 'MEALS',
      pickupStart: '2026-08-27T12:00:00.000Z',
      pickupEnd: '2026-08-27T13:00:00.000Z',
    },
    customers: { firstName: 'Jane', lastName: 'Doe', phoneNumber: '+64211234567' },
  },
  {
    id: 'order-2',
    status: 'COLLECTED',
    quantity: 1,
    totalAmount: '9.99',
    pickupCode: 'XYZ789',
    createdAt: '2026-08-26T08:00:00.000Z',
    bags: {
      size: 'SMALL',
      category: 'BREAD_PASTRIES',
      pickupStart: '2026-08-26T12:00:00.000Z',
      pickupEnd: '2026-08-26T13:00:00.000Z',
    },
    customers: { firstName: 'John', lastName: 'Smith', phoneNumber: null },
  },
];

function mockListIncoming(orders: typeof sampleOrders, total = orders.length) {
  (orderApi.listIncoming as any).mockResolvedValue({
    success: true,
    data: { orders, total, page: 1, limit: 20, totalPages: 1 },
  });
}

describe('Orders (incoming orders + pickup verification)', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('renders orders returned from the API', async () => {
    mockListIncoming(sampleOrders);

    render(<Orders />);

    expect(await screen.findByText('Jane Doe')).toBeInTheDocument();
    expect(screen.getByText('John Smith')).toBeInTheDocument();
    expect(screen.getByText('MEDIUM \u00b7 MEALS')).toBeInTheDocument();
  });

  it('shows an empty state when there are no orders', async () => {
    mockListIncoming([], 0);

    render(<Orders />);

    expect(await screen.findByText('No orders found for this filter.')).toBeInTheDocument();
  });

  it('refetches with the selected status filter', async () => {
    mockListIncoming(sampleOrders);
    const user = userEvent.setup();

    render(<Orders />);
    await screen.findByText('Jane Doe');

    mockListIncoming([sampleOrders[1]], 1);

    await user.click(screen.getByLabelText('Status'));
    await user.click(screen.getByRole('option', { name: 'Collected' }));

    await waitFor(() => {
      expect(orderApi.listIncoming).toHaveBeenLastCalledWith(
        expect.objectContaining({ status: 'COLLECTED', page: 1 })
      );
    });
  });

  it('toggles sort direction between desc and asc', async () => {
    mockListIncoming(sampleOrders);
    const user = userEvent.setup();

    render(<Orders />);
    await screen.findByText('Jane Doe');

    await user.click(screen.getByRole('button', { name: /newest pickup first/i }));

    await waitFor(() => {
      expect(orderApi.listIncoming).toHaveBeenLastCalledWith(
        expect.objectContaining({ sortDir: 'asc' })
      );
    });
  });

  it('opens the order detail dialog when a row is clicked', async () => {
    mockListIncoming(sampleOrders);
    const user = userEvent.setup();

    render(<Orders />);
    await screen.findByText('Jane Doe');

    await user.click(screen.getByText('Jane Doe'));

    expect(screen.getByText('Order details')).toBeInTheDocument();
    expect(screen.getByText('ABC123')).toBeInTheDocument();
  });
});