import { useCallback, useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import Alert from '@mui/material/Alert';
import Box from '@mui/material/Box';
import Breadcrumbs from '@mui/material/Breadcrumbs';
import Button from '@mui/material/Button';
import Card from '@mui/material/Card';
import CardContent from '@mui/material/CardContent';
import CircularProgress from '@mui/material/CircularProgress';
import Dialog from '@mui/material/Dialog';
import DialogActions from '@mui/material/DialogActions';
import DialogContent from '@mui/material/DialogContent';
import DialogTitle from '@mui/material/DialogTitle';
import IconButton from '@mui/material/IconButton';
import Link from '@mui/material/Link';
import List from '@mui/material/List';
import ListItem from '@mui/material/ListItem';
import ListItemText from '@mui/material/ListItemText';
import Stack from '@mui/material/Stack';
import TextField from '@mui/material/TextField';
import Typography from '@mui/material/Typography';
import EditIcon from '@mui/icons-material/Edit';
import CalendarMonthIcon from '@mui/icons-material/CalendarMonth';
import { Link as RouterLink } from 'react-router-dom';
import { restaurantApi, bagApi, formatCurrency, type BagDetail as BagDetailType } from '../../lib/api';

export function BagDetail() {
  const { bagId } = useParams<{ bagId: string }>();
  const navigate = useNavigate();

  const [restaurantId, setRestaurantId] = useState<string | null>(null);
  const [bag, setBag] = useState<BagDetailType | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [editMode, setEditMode] = useState(false);
  const [form, setForm] = useState({ description: '', quantity: '', sellingPrice: '' });
  const [saving, setSaving] = useState(false);
  const [saveError, setSaveError] = useState('');

  const [showDeactivateDialog, setShowDeactivateDialog] = useState(false);
  const [deactivating, setDeactivating] = useState(false);

  const load = useCallback(async () => {
    if (!bagId) return;
    setLoading(true);
    setError('');

    try {
      const me = await restaurantApi.getMe();
      setRestaurantId(me.data.id);

      const response = await bagApi.getBag(me.data.id, bagId);
      setBag(response.data);
      setForm({
        description: response.data.description ?? '',
        quantity: String(response.data.quantity),
        sellingPrice: String(response.data.sellingPrice),
      });
    } catch {
      setError('Unable to load this bag');
      setBag(null);
    } finally {
      setLoading(false);
    }
  }, [bagId]);

  useEffect(() => {
    load();
  }, [load]);

  async function saveEdit() {
    if (!restaurantId || !bagId) return;

    setSaving(true);
    setSaveError('');

    try {
      await bagApi.updateBag(restaurantId, bagId, {
        description: form.description.trim() || undefined,
        quantity: Number(form.quantity),
        sellingPrice: Number(form.sellingPrice),
      });
      await load();
      setEditMode(false);
    } catch (err: any) {
      if (err?.response?.status === 423) {
        setSaveError('This bag has already been ordered and can no longer be edited.');
      } else {
        setSaveError('Failed to update bag');
      }
    } finally {
      setSaving(false);
    }
  }

  async function confirmDeactivate() {
    if (!restaurantId || !bagId) return;
    setDeactivating(true);

    try {
      await bagApi.deactivateBag(restaurantId, bagId);
      await load();
      setShowDeactivateDialog(false);
    } finally {
      setDeactivating(false);
    }
  }

  if (loading) {
    return (
      <Box sx={{ p: 4, display: 'flex', justifyContent: 'center' }}>
        <CircularProgress />
      </Box>
    );
  }

  if (error || !bag) {
    return <Alert severity="error">{error || 'Bag not found'}</Alert>;
  }

  const isLocked = bag.soldOrLockedAt !== null;

  return (
    <Stack spacing={3}>
      <Box>
        <Breadcrumbs sx={{ mb: 0.5 }}>
          <Link component={RouterLink} to="/restaurant/bags" underline="hover" color="inherit">
            Listing View
          </Link>
          <Typography color="text.secondary">Bag detail</Typography>
        </Breadcrumbs>

        <Stack direction="row" sx={{ alignItems: 'center', gap: 1 }}>
          <Typography variant="h5" component="h2" sx={{ fontWeight: 700 }}>
            {bag.displayValue}
          </Typography>
          {/* Editing itself is never disabled by lock state — only the
              quantity/price fields inside edit mode are restricted, per
              the "you may still edit the description" warning text below.
              Disabling the toggle entirely would make that message a lie. */}
          <IconButton aria-label="Edit bag" size="small" onClick={() => setEditMode((v) => !v)}>
            <EditIcon fontSize="small" />
          </IconButton>
        </Stack>
      </Box>

      {saveError ? <Alert severity="error">{saveError}</Alert> : null}
      {isLocked ? (
        <Alert severity="warning">
          This bag has already been ordered. Quantity and price can no longer be changed, but you may still edit
          the description.
        </Alert>
      ) : null}

      <Card variant="outlined">
        <CardContent>
          {editMode ? (
            <Stack spacing={2}>
              <TextField
                label="Description"
                value={form.description}
                onChange={(e) => setForm((f) => ({ ...f, description: e.target.value }))}
                disabled={saving}
                multiline
                minRows={2}
                fullWidth
                slotProps={{ htmlInput: { 'data-testid': 'field-description' } }}
              />
              <TextField
                label="Quantity"
                type="number"
                value={form.quantity}
                onChange={(e) => setForm((f) => ({ ...f, quantity: e.target.value }))}
                disabled={saving || isLocked}
                fullWidth
                slotProps={{ htmlInput: { 'data-testid': 'field-quantity' } }}
              />
              <TextField
                label="Selling price"
                type="number"
                value={form.sellingPrice}
                onChange={(e) => setForm((f) => ({ ...f, sellingPrice: e.target.value }))}
                disabled={saving || isLocked}
                fullWidth
                slotProps={{ htmlInput: { 'data-testid': 'field-selling-price' } }}
              />
              <Stack direction="row" spacing={1} sx={{ justifyContent: 'flex-end' }}>
                <Button onClick={() => setEditMode(false)} disabled={saving}>
                  Cancel
                </Button>
                <Button variant="contained" onClick={saveEdit} disabled={saving}>
                  {saving ? 'Saving...' : 'Save changes'}
                </Button>
              </Stack>
            </Stack>
          ) : (
            <List dense disablePadding>
              {[
                ['Size', bag.size],
                ['Category', bag.category],
                ['Description', bag.description ?? '—'],
                ['Selling price', formatCurrency(Number(bag.sellingPrice))],
                ['Quantity remaining', `${bag.quantityRemaining}/${bag.quantity}`],
                ['Active', bag.isActive ? 'Yes' : 'No'],
              ].map(([label, value]) => (
                <ListItem key={label} disableGutters sx={{ display: 'flex', justifyContent: 'space-between' }}>
                  <ListItemText primary={label} />
                  <Typography variant="body2">{value}</Typography>
                </ListItem>
              ))}
            </List>
          )}
        </CardContent>
      </Card>

      <Stack direction="row" spacing={2}>
        <Button
          variant="outlined"
          startIcon={<CalendarMonthIcon />}
          onClick={() => navigate(`/restaurant/bags/${bagId}/schedule`)}
        >
          Manage schedule
        </Button>
        <Button
          variant="outlined"
          color="error"
          disabled={!bag.isActive}
          onClick={() => setShowDeactivateDialog(true)}
        >
          Deactivate
        </Button>
      </Stack>

      <Dialog open={showDeactivateDialog} onClose={() => setShowDeactivateDialog(false)}>
        <DialogTitle>Deactivate bag</DialogTitle>
        <DialogContent>
          <Typography>This bag will no longer be visible to customers. Continue?</Typography>
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setShowDeactivateDialog(false)} disabled={deactivating}>
            Cancel
          </Button>
          <Button variant="contained" color="error" onClick={confirmDeactivate} disabled={deactivating}>
            {deactivating ? 'Deactivating...' : 'Deactivate'}
          </Button>
        </DialogActions>
      </Dialog>
    </Stack>
  );
}