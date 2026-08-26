import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { Bags } from './Bags';
import { restaurantApi, bagApi } from '../../lib/api';

vi.mock('../../lib/api', () => ({
  restaurantApi: { getMe: vi.fn() },
  bagApi: { listBags: vi.fn(), createBag: vi.fn() },
  formatCurrency: (value: number | null | undefined) =>
    value == null || Number.isNaN(value) ? '—' : `$${Number(value).toFixed(2)}`,
  BAG_CATEGORIES: ['MEALS', 'BREAD_PASTRIES', 'GROCERIES', 'FLOWER_PLANTS', 'PET_FOOD', 'OTHER'],
  BAG_SIZES: ['SMALL', 'MEDIUM', 'LARGE'],
}));

function renderBags() {
  return render(
    <MemoryRouter initialEntries={['/restaurant/bags']}>
      <Routes>
        <Route path="/restaurant/bags" element={<Bags />} />
        <Route path="/restaurant/bags/:bagId" element={<div>Bag Detail Page</div>} />
      </Routes>
    </MemoryRouter>
  );
}

const sampleBags = [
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
];

describe('Bags (Listing View)', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('renders bag cards returned from the API', async () => {
    (restaurantApi.getMe as any).mockResolvedValueOnce({ data: { id: 'r1' } });
    (bagApi.listBags as any).mockResolvedValueOnce({ data: { items: sampleBags } });

    renderBags();

    expect(await screen.findByText('Surprise bag')).toBeInTheDocument();
    expect(screen.getByText('MEALS · MEDIUM')).toBeInTheDocument();
    expect(screen.getByText('3/5 left')).toBeInTheDocument();
    expect(screen.getByText('Active')).toBeInTheDocument();
  });

  it('shows an empty state when there are no bags', async () => {
    (restaurantApi.getMe as any).mockResolvedValueOnce({ data: { id: 'r1' } });
    (bagApi.listBags as any).mockResolvedValueOnce({ data: { items: [] } });

    renderBags();

    expect(
      await screen.findByText('No bags yet — click Add bag to create your first listing.')
    ).toBeInTheDocument();
  });

  it('shows an error state when bags fail to load', async () => {
    (restaurantApi.getMe as any).mockRejectedValueOnce(new Error('network error'));

    renderBags();

    expect(await screen.findByText('Unable to load your bags')).toBeInTheDocument();
  });

  it('navigates to the bag detail page when a card is clicked', async () => {
    const user = userEvent.setup();
    (restaurantApi.getMe as any).mockResolvedValueOnce({ data: { id: 'r1' } });
    (bagApi.listBags as any).mockResolvedValueOnce({ data: { items: sampleBags } });

    renderBags();
    await screen.findByText('Surprise bag');

    await user.click(screen.getByText('Surprise bag'));

    expect(await screen.findByText('Bag Detail Page')).toBeInTheDocument();
  });

  it('opens the Add bag dialog and creates a bag', async () => {
    const user = userEvent.setup();
    (restaurantApi.getMe as any)
      .mockResolvedValueOnce({ data: { id: 'r1' } })
      .mockResolvedValueOnce({ data: { id: 'r1' } });
    (bagApi.listBags as any)
      .mockResolvedValueOnce({ data: { items: [] } })
      .mockResolvedValueOnce({ data: { items: sampleBags } });
    (bagApi.createBag as any).mockResolvedValueOnce({ data: sampleBags[0] });

    renderBags();
    await screen.findByText('No bags yet — click Add bag to create your first listing.');

    await user.click(screen.getByRole('button', { name: 'Add bag' }));
    expect(await screen.findByRole('heading', { name: 'Add bag' })).toBeInTheDocument();

    await user.type(screen.getByTestId('field-estimated-value'), '15');
    await user.type(screen.getByTestId('field-selling-price'), '9.99');
    await user.type(screen.getByTestId('field-pickup-start'), '2026-09-01T10:00');
    await user.clear(screen.getByTestId('field-pickup-duration'));
    await user.type(screen.getByTestId('field-pickup-duration'), '60');
    await user.clear(screen.getByTestId('field-quantity'));
    await user.type(screen.getByTestId('field-quantity'), '5');

    await user.click(screen.getByRole('button', { name: 'Create bag' }));

    expect(bagApi.createBag).toHaveBeenCalledWith(
      'r1',
      expect.objectContaining({
        estimatedValueMin: 15,
        sellingPrice: 9.99,
        quantity: 5,
      })
    );
    expect(await screen.findByText('Surprise bag')).toBeInTheDocument();
  });
});