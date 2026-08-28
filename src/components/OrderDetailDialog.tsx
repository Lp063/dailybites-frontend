import { useState } from 'react';
import Dialog from '@mui/material/Dialog';
import DialogTitle from '@mui/material/DialogTitle';
import DialogContent from '@mui/material/DialogContent';
import DialogActions from '@mui/material/DialogActions';
import Button from '@mui/material/Button';
import Stack from '@mui/material/Stack';
import Typography from '@mui/material/Typography';
import Alert from '@mui/material/Alert';
import Chip from '@mui/material/Chip';
import { orderApi, formatCurrency, type OrderListItem } from '../lib/api';
import { StatusBadge } from './StatusBadge';

type OrderDetailDialogProps = {
  order: OrderListItem | null;
  onClose: () => void;
  onVerified: () => void;
};

export function OrderDetailDialog({ order, onClose, onVerified }: OrderDetailDialogProps) {
  const [verifying, setVerifying] = useState(false);
  const [error, setError] = useState<string | null>(null);

  if (!order) return null;

  const canVerify = order.status === 'READY';

  const handleVerify = async () => {
    setVerifying(true);
    setError(null);
    try {
      await orderApi.verifyPickup(order.id, order.pickupCode);
      onVerified();
    } catch (err: any) {
      setError(err?.response?.data?.message ?? 'Failed to verify pickup');
    } finally {
      setVerifying(false);
    }
  };

  return (
    <Dialog open onClose={onClose} maxWidth="sm" fullWidth>
      <DialogTitle>Order details</DialogTitle>
      <DialogContent>
        <Stack spacing={2} sx={{ mt: 1 }}>
          <Stack direction="row" sx={{ justifyContent: 'space-between', alignItems: 'center' }}>
            <Typography variant="body2" color="text.secondary">
              Status
            </Typography>
            <StatusBadge status={order.status} />
          </Stack>

          <Stack direction="row" sx={{ justifyContent: 'space-between' }}>
            <Typography variant="body2" color="text.secondary">
              Customer
            </Typography>
            <Typography variant="body2">
              {order.customers.firstName} {order.customers.lastName}
              {order.customers.phoneNumber ? ` · ${order.customers.phoneNumber}` : ''}
            </Typography>
          </Stack>

          <Stack direction="row" sx={{ justifyContent: 'space-between' }}>
            <Typography variant="body2" color="text.secondary">
              Bag
            </Typography>
            <Typography variant="body2">
              {order.bags.size} · {order.bags.category}
            </Typography>
          </Stack>

          <Stack direction="row" sx={{ justifyContent: 'space-between' }}>
            <Typography variant="body2" color="text.secondary">
              Pickup window
            </Typography>
            <Typography variant="body2">
              {new Date(order.bags.pickupStart).toLocaleTimeString('en-NZ')} –{' '}
              {new Date(order.bags.pickupEnd).toLocaleTimeString('en-NZ')}
            </Typography>
          </Stack>

          <Stack direction="row" sx={{ justifyContent: 'space-between' }}>
            <Typography variant="body2" color="text.secondary">
              Quantity / Total
            </Typography>
            <Typography variant="body2">
              {order.quantity} · {formatCurrency(Number(order.totalAmount))}
            </Typography>
          </Stack>

          <Stack spacing={1} sx={{ alignItems: 'center', pt: 1 }}>
            <Typography variant="body2" color="text.secondary">
              Pickup code — cross-check against the customer's order confirmation
            </Typography>
            <Chip
              label={order.pickupCode}
              sx={{ fontSize: '1.25rem', fontWeight: 700, letterSpacing: 2, py: 3, px: 2 }}
              color={canVerify ? 'primary' : 'default'}
            />
          </Stack>

          {error && <Alert severity="error">{error}</Alert>}
          {!canVerify && order.status !== 'COLLECTED' && (
            <Alert severity="info">This order isn't in READY status and can't be verified yet.</Alert>
          )}
          {order.status === 'COLLECTED' && (
            <Alert severity="success">This order has already been collected.</Alert>
          )}
        </Stack>
      </DialogContent>
      <DialogActions>
        <Button onClick={onClose}>Close</Button>
        <Button variant="contained" disabled={!canVerify || verifying} onClick={handleVerify}>
          {verifying ? 'Verifying…' : 'Verify pickup'}
        </Button>
      </DialogActions>
    </Dialog>
  );
}