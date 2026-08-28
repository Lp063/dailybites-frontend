import { useCallback, useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import Alert from '@mui/material/Alert';
import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import Card from '@mui/material/Card';
import CardActionArea from '@mui/material/CardActionArea';
import CardContent from '@mui/material/CardContent';
import CircularProgress from '@mui/material/CircularProgress';
import Chip from '@mui/material/Chip';
import Dialog from '@mui/material/Dialog';
import DialogActions from '@mui/material/DialogActions';
import DialogContent from '@mui/material/DialogContent';
import DialogTitle from '@mui/material/DialogTitle';
import Grid from '@mui/material/Grid';
import MenuItem from '@mui/material/MenuItem';
import Stack from '@mui/material/Stack';
import TextField from '@mui/material/TextField';
import Typography from '@mui/material/Typography';
import {
  restaurantApi,
  bagApi,
  formatCurrency,
  BAG_CATEGORIES,
  BAG_SIZES,
  type BagListItem,
  type BagSize,
  type BagCategory,
  type CreateBagPayload,
} from '../../lib/api';

const EMPTY_FORM = {
  size: 'MEDIUM' as BagSize,
  category: 'MEALS' as BagCategory,
  description: '',
  estimatedValueMin: '',
  pickupStart: '',
  pickupDurationMinutes: '60',
  quantity: '1',
  sellingPrice: '',
};

function categoryLabel(category: string) {
  return category.replace(/_/g, ' ');
}

export function Bags() {
  const navigate = useNavigate();
  const [restaurantId, setRestaurantId] = useState<string | null>(null);
  const [bags, setBags] = useState<BagListItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [showCreateDialog, setShowCreateDialog] = useState(false);
  const [form, setForm] = useState(EMPTY_FORM);
  const [saving, setSaving] = useState(false);
  const [saveError, setSaveError] = useState('');

  const load = useCallback(async () => {
    setLoading(true);
    setError('');

    try {
      const me = await restaurantApi.getMe();
      setRestaurantId(me.data.id);

      const response = await bagApi.listBags(me.data.id);
      setBags(response.data.bags);
    } catch {
      setError('Unable to load your bags');
      setBags([]);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  function openCreateDialog() {
    setForm(EMPTY_FORM);
    setSaveError('');
    setShowCreateDialog(true);
  }

  function updateField<K extends keyof typeof EMPTY_FORM>(field: K, value: (typeof EMPTY_FORM)[K]) {
    setForm((current) => ({ ...current, [field]: value }));
  }

  async function createBag() {
    if (!restaurantId) {
      return;
    }

    const payload: CreateBagPayload = {
      size: form.size,
      category: form.category,
      description: form.description.trim() || undefined,
      estimatedValueMin: Number(form.estimatedValueMin),
      pickupStart: new Date(form.pickupStart).toISOString(),
      pickupDurationMinutes: Number(form.pickupDurationMinutes),
      quantity: Number(form.quantity),
      sellingPrice: Number(form.sellingPrice),
    };

    setSaving(true);
    setSaveError('');

    try {
      await bagApi.createBag(restaurantId, payload);
      await load();
      setShowCreateDialog(false);
    } catch {
      setSaveError('Failed to create bag');
    } finally {
      setSaving(false);
    }
  }

  const isFormValid =
    form.estimatedValueMin.trim() !== '' &&
    form.pickupStart.trim() !== '' &&
    form.pickupDurationMinutes.trim() !== '' &&
    form.quantity.trim() !== '' &&
    form.sellingPrice.trim() !== '';

  if (loading) {
    return (
      <Box sx={{ p: 4, display: 'flex', justifyContent: 'center' }}>
        <CircularProgress />
      </Box>
    );
  }

  if (error) {
    return <Alert severity="error">{error}</Alert>;
  }

  return (
    <Stack spacing={3}>
      <Stack direction="row" sx={{ alignItems: 'flex-start', justifyContent: 'space-between' }}>
        <Box>
          <Typography variant="caption" color="text.secondary" sx={{ display: 'block' }}>
            Restaurant Portal
          </Typography>
          <Typography variant="h5" component="h2" sx={{ fontWeight: 700 }}>
            Listing View
          </Typography>
        </Box>

        <Button variant="outlined" onClick={openCreateDialog}>
          Add bag
        </Button>
      </Stack>

      {bags.length === 0 ? (
        <Typography variant="body2" color="text.secondary">
          No bags yet — click Add bag to create your first listing.
        </Typography>
      ) : (
        <Grid container spacing={2}>
          {bags.map((bag) => (
            <Grid key={bag.id} size={{ xs: 12, sm: 6, md: 4 }}>
              <Card variant="outlined">
                <CardActionArea onClick={() => navigate(`/restaurant/bags/${bag.id}`)}>
                  <Box
                    sx={{
                      height: 120,
                      bgcolor: 'action.hover',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                    }}
                  >
                    <Typography variant="caption" color="text.secondary">
                      No image
                    </Typography>
                  </Box>
                  <CardContent>
                    <Stack direction="row" sx={{ alignItems: 'center', justifyContent: 'space-between' }}>
                      <Typography variant="subtitle1" sx={{ fontWeight: 700 }}>
                        {bag.displayValue}
                      </Typography>
                      <Chip
                        label={bag.isActive ? 'Active' : 'Inactive'}
                        size="small"
                        color={bag.isActive ? 'success' : 'default'}
                      />
                    </Stack>
                    <Typography variant="body2" color="text.secondary">
                      {categoryLabel(bag.category)} · {bag.size}
                    </Typography>

                    {/* Split into two separate Typography nodes so tests
                        can target the price and the quantity text
                        independently — a single combined string forces
                        exact-substring matching in RTL, which is brittle. */}
                    <Typography variant="body2">
                      {formatCurrency(Number(bag.sellingPrice))}
                    </Typography>
                    <Typography variant="caption" color="text.secondary">
                      {bag.quantityRemaining}/{bag.quantity} left
                    </Typography>
                  </CardContent>
                </CardActionArea>
              </Card>
            </Grid>
          ))}
        </Grid>
      )}

      <Dialog
        open={showCreateDialog}
        onClose={() => !saving && setShowCreateDialog(false)}
        fullWidth
        maxWidth="md"
      >
        <DialogTitle>Add bag</DialogTitle>
        <DialogContent>
          {saveError ? (
            <Alert severity="error" sx={{ mb: 2 }}>
              {saveError}
            </Alert>
          ) : null}

          <Box
            sx={{
              display: 'grid',
              gridTemplateColumns: { xs: '1fr', md: '1fr 1fr' },
              gap: 2,
              pt: 1,
            }}
          >
            <TextField
              select
              label="Size"
              value={form.size}
              onChange={(e) => updateField('size', e.target.value as BagSize)}
              disabled={saving}
              fullWidth
            >
              {BAG_SIZES.map((size) => (
                <MenuItem key={size} value={size}>
                  {size}
                </MenuItem>
              ))}
            </TextField>

            <TextField
              select
              label="Category"
              value={form.category}
              onChange={(e) => updateField('category', e.target.value as BagCategory)}
              disabled={saving}
              fullWidth
            >
              {BAG_CATEGORIES.map((category) => (
                <MenuItem key={category} value={category}>
                  {categoryLabel(category)}
                </MenuItem>
              ))}
            </TextField>

            <TextField
              label="Description"
              value={form.description}
              onChange={(e) => updateField('description', e.target.value)}
              disabled={saving}
              multiline
              minRows={2}
              fullWidth
              sx={{ gridColumn: { md: '1 / -1' } }}
            />

            {/* data-testid added on the underlying input via slotProps —
                MUI's outlined TextField renders the label text in more
                than one DOM node (the floating label plus the notched
                legend), which makes getByLabelText unreliable here even
                with a selector filter. data-testid is deterministic. */}
            <TextField
              label="Estimated value ($)"
              type="number"
              value={form.estimatedValueMin}
              onChange={(e) => updateField('estimatedValueMin', e.target.value)}
              disabled={saving}
              required
              fullWidth
              slotProps={{ htmlInput: { 'data-testid': 'field-estimated-value' } }}
            />

            <TextField
              label="Selling price ($)"
              type="number"
              value={form.sellingPrice}
              onChange={(e) => updateField('sellingPrice', e.target.value)}
              disabled={saving}
              required
              fullWidth
              slotProps={{ htmlInput: { 'data-testid': 'field-selling-price' } }}
            />

            <TextField
              label="Pickup start"
              type="datetime-local"
              value={form.pickupStart}
              onChange={(e) => updateField('pickupStart', e.target.value)}
              disabled={saving}
              required
              fullWidth
              slotProps={{
                inputLabel: { shrink: true },
                htmlInput: { 'data-testid': 'field-pickup-start' },
              }}
            />

            <TextField
              label="Pickup duration (minutes)"
              type="number"
              value={form.pickupDurationMinutes}
              onChange={(e) => updateField('pickupDurationMinutes', e.target.value)}
              disabled={saving}
              required
              fullWidth
              slotProps={{ htmlInput: { 'data-testid': 'field-pickup-duration' } }}
            />

            <TextField
              label="Quantity"
              type="number"
              value={form.quantity}
              onChange={(e) => updateField('quantity', e.target.value)}
              disabled={saving}
              required
              fullWidth
              slotProps={{ htmlInput: { 'data-testid': 'field-quantity' } }}
            />
          </Box>
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setShowCreateDialog(false)} disabled={saving}>
            Cancel
          </Button>
          <Button variant="contained" onClick={createBag} disabled={saving || !isFormValid}>
            {saving ? 'Saving...' : 'Create bag'}
          </Button>
        </DialogActions>
      </Dialog>
    </Stack>
  );
}