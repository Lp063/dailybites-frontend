import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { BagDetail } from './BagDetail';
import { restaurantApi, bagApi } from '../../lib/api';

vi.mock('../../lib/api', () => ({
  restaurantApi: { getMe: vi.fn() },
  bagApi: { getBag: vi.fn(), updateBag: vi.fn(), deactivateBag: vi.fn() },
  formatCurrency: (value: number | null | undefined) =>
    value == null || Number.isNaN(value) ? '—' : `$${Number(value).toFixed(2)}`,
}));

function renderBagDetail() {
  return render(
    <MemoryRouter initialEntries={['/restaurant/bags/b1']}>
      <Routes>
        <Route path="/restaurant/bags" element={<div>Listing View Page</div>} />
        <Route path="/restaurant/bags/:bagId" element={<BagDetail />} />
        <Route path="/restaurant/bags/:bagId/schedule" element={<div>Bag Schedule Page</div>} />
      </Routes>
    </MemoryRouter>
  );
}

const baseBag = {
  id: 'b1',
  restaurantId: 'r1',
  size: 'MEDIUM',
  category: 'MEALS',
  description: 'Fresh pastries',
  estimatedValueMin: '15',
  displayValue: 'Surprise bag',
  sellingPrice: '9.99',
  quantity: 5,
  quantityRemaining: 3,
  pickupStart: '2026-09-01T10:00:00Z',
  pickupEnd: '2026-09-01T11:00:00Z',
  isActive: true,
  soldOrLockedAt: null,
};

describe('BagDetail', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('renders bag details from the API', async () => {
    (restaurantApi.getMe as any).mockResolvedValueOnce({ data: { id: 'r1' } });
    (bagApi.getBag as any).mockResolvedValueOnce({ data: baseBag });

    renderBagDetail();

    expect(await screen.findByRole('heading', { name: 'Surprise bag' })).toBeInTheDocument();
    expect(screen.getByText('Fresh pastries')).toBeInTheDocument();
    expect(screen.getByText('3/5')).toBeInTheDocument();
  });

  it('shows an error state when the bag fails to load', async () => {
    (restaurantApi.getMe as any).mockRejectedValueOnce(new Error('network error'));

    renderBagDetail();

    expect(await screen.findByText('Unable to load this bag')).toBeInTheDocument();
  });

  it('switches to edit mode when the pencil icon is clicked, and saves changes', async () => {
    const user = userEvent.setup();
    (restaurantApi.getMe as any)
      .mockResolvedValueOnce({ data: { id: 'r1' } })
      .mockResolvedValueOnce({ data: { id: 'r1' } });
    (bagApi.getBag as any)
      .mockResolvedValueOnce({ data: baseBag })
      // quantity 5→8 (delta +3): quantityRemaining increases by the same
      // delta per the backend's actual updateBag logic, 3→6.
      .mockResolvedValueOnce({
        data: { ...baseBag, quantity: 8, quantityRemaining: 6, sellingPrice: '12.00' },
      });
    (bagApi.updateBag as any).mockResolvedValueOnce({ data: baseBag });

    renderBagDetail();
    await screen.findByRole('heading', { name: 'Surprise bag' });

    await user.click(screen.getByRole('button', { name: 'Edit bag' }));

    const quantityField = screen.getByTestId('field-quantity');
    await user.clear(quantityField);
    await user.type(quantityField, '8');

    await user.click(screen.getByRole('button', { name: 'Save changes' }));

    expect(bagApi.updateBag).toHaveBeenCalledWith(
      'r1',
      'b1',
      expect.objectContaining({ quantity: 8 })
    );
    expect(await screen.findByText('6/8')).toBeInTheDocument();
  });

  it('shows a locked-bag warning, allows entering edit mode, and disables quantity/price fields', async () => {
    const user = userEvent.setup();
    (restaurantApi.getMe as any).mockResolvedValueOnce({ data: { id: 'r1' } });
    (bagApi.getBag as any).mockResolvedValueOnce({
      data: { ...baseBag, soldOrLockedAt: '2026-08-26T00:00:00Z' },
    });

    renderBagDetail();
    await screen.findByRole('heading', { name: 'Surprise bag' });

    expect(screen.getByText(/This bag has already been ordered/)).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: 'Edit bag' }));

    expect(screen.getByTestId('field-quantity')).toBeDisabled();
    expect(screen.getByTestId('field-selling-price')).toBeDisabled();
    expect(screen.getByTestId('field-description')).not.toBeDisabled();
  });

  it('deactivates the bag after confirming in the dialog', async () => {
    const user = userEvent.setup();
    (restaurantApi.getMe as any)
      .mockResolvedValueOnce({ data: { id: 'r1' } })
      .mockResolvedValueOnce({ data: { id: 'r1' } });
    (bagApi.getBag as any)
      .mockResolvedValueOnce({ data: baseBag })
      .mockResolvedValueOnce({ data: { ...baseBag, isActive: false } });
    (bagApi.deactivateBag as any).mockResolvedValueOnce({ success: true });

    renderBagDetail();
    await screen.findByRole('heading', { name: 'Surprise bag' });

    await user.click(screen.getByRole('button', { name: 'Deactivate' }));

    const dialog = await screen.findByRole('dialog');
    await user.click(within(dialog).getByRole('button', { name: 'Deactivate' }));

    expect(bagApi.deactivateBag).toHaveBeenCalledWith('r1', 'b1');
  });

  it('navigates to the bag schedule page when Manage schedule is clicked', async () => {
    const user = userEvent.setup();
    (restaurantApi.getMe as any).mockResolvedValueOnce({ data: { id: 'r1' } });
    (bagApi.getBag as any).mockResolvedValueOnce({ data: baseBag });

    renderBagDetail();
    await screen.findByRole('heading', { name: 'Surprise bag' });

    await user.click(screen.getByRole('button', { name: 'Manage schedule' }));

    expect(await screen.findByText('Bag Schedule Page')).toBeInTheDocument();
  });
});