import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { OrderDetailDialog } from './OrderDetailDialog';
import { orderApi } from '../lib/api';

vi.mock('../lib/api', async () => {
  const actual = await vi.importActual<typeof import('../lib/api')>('../lib/api');
  return {
    ...actual,
    orderApi: {
      listIncoming: vi.fn(),
      verifyPickup: vi.fn(),
    },
  };
});

const readyOrder = {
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
};

const collectedOrder = { ...readyOrder, id: 'order-2', status: 'COLLECTED' };
const pendingOrder = { ...readyOrder, id: 'order-3', status: 'PENDING' };

describe('OrderDetailDialog', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('renders nothing when order is null', () => {
    const { container } = render(
      <OrderDetailDialog order={null} onClose={vi.fn()} onVerified={vi.fn()} />
    );
    expect(container).toBeEmptyDOMElement();
  });

  it('displays order details and the pickup code for a READY order', () => {
    render(<OrderDetailDialog order={readyOrder} onClose={vi.fn()} onVerified={vi.fn()} />);

    expect(screen.getByText('Order details')).toBeInTheDocument();
    expect(screen.getByText('Jane Doe · +64211234567')).toBeInTheDocument();
    expect(screen.getByText('MEDIUM · MEALS')).toBeInTheDocument();
    expect(screen.getByText('ABC123')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Verify pickup' })).toBeEnabled();
  });

  it('disables verification for a non-READY, non-COLLECTED order', () => {
    render(<OrderDetailDialog order={pendingOrder} onClose={vi.fn()} onVerified={vi.fn()} />);

    expect(screen.getByRole('button', { name: 'Verify pickup' })).toBeDisabled();
    expect(
      screen.getByText("This order isn't in READY status and can't be verified yet.")
    ).toBeInTheDocument();
  });

  it('shows a success message for an already-COLLECTED order', () => {
    render(<OrderDetailDialog order={collectedOrder} onClose={vi.fn()} onVerified={vi.fn()} />);

    expect(screen.getByRole('button', { name: 'Verify pickup' })).toBeDisabled();
    expect(screen.getByText('This order has already been collected.')).toBeInTheDocument();
  });

  it('calls verifyPickup with the order id and stored pickup code, then onVerified', async () => {
    (orderApi.verifyPickup as any).mockResolvedValueOnce({
      success: true,
      data: { ...readyOrder, status: 'COLLECTED' },
    });
    const onVerified = vi.fn();
    const user = userEvent.setup();

    render(<OrderDetailDialog order={readyOrder} onClose={vi.fn()} onVerified={onVerified} />);
    await user.click(screen.getByRole('button', { name: 'Verify pickup' }));

    await waitFor(() => {
      expect(orderApi.verifyPickup).toHaveBeenCalledWith('order-1', 'ABC123');
      expect(onVerified).toHaveBeenCalled();
    });
  });

  it('shows an error message when verification fails', async () => {
    (orderApi.verifyPickup as any).mockRejectedValueOnce({
      response: { data: { message: 'Invalid pickup code' } },
    });
    const user = userEvent.setup();

    render(<OrderDetailDialog order={readyOrder} onClose={vi.fn()} onVerified={vi.fn()} />);
    await user.click(screen.getByRole('button', { name: 'Verify pickup' }));

    expect(await screen.findByText('Invalid pickup code')).toBeInTheDocument();
  });

  it('calls onClose when Close is clicked', async () => {
    const onClose = vi.fn();
    const user = userEvent.setup();

    render(<OrderDetailDialog order={readyOrder} onClose={onClose} onVerified={vi.fn()} />);
    await user.click(screen.getByRole('button', { name: 'Close' }));

    expect(onClose).toHaveBeenCalled();
  });
});