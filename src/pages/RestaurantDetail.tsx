import { useCallback, useEffect, useState, type ReactNode } from 'react';
import { Link, useParams } from 'react-router-dom';
import Alert from '@mui/material/Alert';
import Box from '@mui/material/Box';
import Breadcrumbs from '@mui/material/Breadcrumbs';
import Button from '@mui/material/Button';
import Card from '@mui/material/Card';
import CardContent from '@mui/material/CardContent';
import Checkbox from '@mui/material/Checkbox';
import CircularProgress from '@mui/material/CircularProgress';
import Dialog from '@mui/material/Dialog';
import DialogActions from '@mui/material/DialogActions';
import DialogContent from '@mui/material/DialogContent';
import DialogTitle from '@mui/material/DialogTitle';
import FormControlLabel from '@mui/material/FormControlLabel';
import Grid from '@mui/material/Grid';
import List from '@mui/material/List';
import ListItem from '@mui/material/ListItem';
import ListItemText from '@mui/material/ListItemText';
import MenuItem from '@mui/material/MenuItem';
import Stack from '@mui/material/Stack';
import Table from '@mui/material/Table';
import TableBody from '@mui/material/TableBody';
import TableCell from '@mui/material/TableCell';
import TableHead from '@mui/material/TableHead';
import TableRow from '@mui/material/TableRow';
import TextField from '@mui/material/TextField';
import Typography from '@mui/material/Typography';
import {
  adminApi,
  bagApi,
  formatCurrency,
  restaurantApi,
  BAG_CATEGORIES,
  BAG_SIZES,
  type BagCategory,
  type BagSize,
  type CreateBagPayload,
  type UpdateBagPayload,
  type UpdateRestaurantPayload,
} from '../lib/api';
import { StatusBadge } from '../components/StatusBadge';
import {
  ScheduleEditorDialog,
  type ScheduleEntry,
} from '../components/ScheduleEditorDialog';

type RestaurantDetailData = {
  id: string;
  name: string;
  description: string | null;
  status: string;
  category: string;
  addressStreet: string | null;
  addressCity: string | null;
  addressPostcode: string | null;
  contactNumber: string | null;
  email: string | null;
  businessLegalName: string | null;
  nzbn: string | null;
  gstNumber: string | null;
  isSoleProprietor: boolean;
  users: {
    email: string;
    createdAt: string;
  };
  schedules: {
    dayOfWeek: number;
    enabled: boolean;
    startTime: string;
    endTime: string;
  }[];
  bags: {
    id: string;
    size: string;
    category: string;
    displayValue: string;
    sellingPrice: string | number;
    quantity: number;
    quantityRemaining: number;
    isActive: boolean;
    soldOrLockedAt?: string | null;
  }[];
  count: {
    orders: number;
  };
};

type RestaurantProfileForm = {
  name: string;
  description: string;
  category: string;
  contactNumber: string;
  email: string;
  addressStreet: string;
  addressCity: string;
  addressPostcode: string;
  businessLegalName: string;
  nzbn: string;
  gstNumber: string;
  isSoleProprietor: boolean;
};

type BagForm = {
  size: BagSize;
  category: BagCategory;
  description: string;
  estimatedValueMin: string;
  pickupStart: string;
  pickupDurationMinutes: string;
  quantity: string;
  sellingPrice: string;
};

const DAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

const EMPTY_BAG_FORM: BagForm = {
  size: 'MEDIUM',
  category: 'MEALS',
  description: '',
  estimatedValueMin: '',
  pickupStart: '',
  pickupDurationMinutes: '60',
  quantity: '1',
  sellingPrice: '',
};

function profileFormFromRestaurant(
  restaurant: RestaurantDetailData
): RestaurantProfileForm {
  return {
    name: restaurant.name ?? '',
    description: restaurant.description ?? '',
    category: restaurant.category ?? 'MEALS',
    contactNumber: restaurant.contactNumber ?? '',
    email: restaurant.email ?? '',
    addressStreet: restaurant.addressStreet ?? '',
    addressCity: restaurant.addressCity ?? '',
    addressPostcode: restaurant.addressPostcode ?? '',
    businessLegalName: restaurant.businessLegalName ?? '',
    nzbn: restaurant.nzbn ?? '',
    gstNumber: restaurant.gstNumber ?? '',
    isSoleProprietor: restaurant.isSoleProprietor ?? false,
  };
}

// All BAG_CATEGORIES values are already SCREAMING_SNAKE_CASE
// (e.g. "BREAD_PASTRIES"), so the only transform needed is underscore -> space.
// Do not add a camelCase-splitting regex here — it will mangle already-correct
// all-caps strings into single spaced-out letters.
function categoryLabel(category: string) {
  return category.replace(/_/g, ' ');
}

// Converts an ISO pickupStart/pickupEnd pair on an existing bag into the
// local <input type="datetime-local"> string plus a duration in minutes,
// so the edit dialog can prefill both fields from what the API returns.
function toDatetimeLocalInput(iso: string): string {
  const date = new Date(iso);
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(
    date.getDate()
  )}T${pad(date.getHours())}:${pad(date.getMinutes())}`;
}

export function RestaurantDetail() {
  const { id } = useParams<{ id: string }>();

  const [restaurant, setRestaurant] = useState<RestaurantDetailData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [actionError, setActionError] = useState('');
  const [busy, setBusy] = useState(false);
  const [showModal, setShowModal] = useState(false);
  const [nextStatus, setNextStatus] = useState<'APPROVED' | 'SUSPENDED'>(
    'APPROVED'
  );

  const [showEditDialog, setShowEditDialog] = useState(false);
  const [profileForm, setProfileForm] = useState<RestaurantProfileForm | null>(null);
  const [profileSaving, setProfileSaving] = useState(false);
  const [profileError, setProfileError] = useState('');
  const [profileSuccess, setProfileSuccess] = useState('');
  const [showScheduleDialog, setShowScheduleDialog] = useState(false);
  const [scheduleSaving, setScheduleSaving] = useState(false);
  const [scheduleSuccess, setScheduleSuccess] = useState('');

  // Bag management state
  const [showBagDialog, setShowBagDialog] = useState(false);
  const [bagDialogMode, setBagDialogMode] = useState<'create' | 'edit'>('create');
  const [editingBagId, setEditingBagId] = useState<string | null>(null);
  const [bagLocked, setBagLocked] = useState(false);
  const [bagForm, setBagForm] = useState<BagForm>(EMPTY_BAG_FORM);
  const [bagSaving, setBagSaving] = useState(false);
  const [bagError, setBagError] = useState('');
  const [bagSuccess, setBagSuccess] = useState('');
  const [showDeactivateDialog, setShowDeactivateDialog] = useState(false);
  const [deactivatingBagId, setDeactivatingBagId] = useState<string | null>(null);
  const [deactivating, setDeactivating] = useState(false);
  const [deactivateError, setDeactivateError] = useState('');

  const load = useCallback(async () => {
    if (!id) {
      return;
    }

    setLoading(true);
    setError('');

    try {
      const response = await adminApi.getRestaurant(id);
      setRestaurant(response.data);
    } catch {
      setError('Unable to load restaurant');
      setRestaurant(null);
    } finally {
      setLoading(false);
    }
  }, [id]);

  useEffect(() => {
    load();
  }, [load]);

  async function confirmStatusChange() {
    if (!id) {
      return;
    }

    setBusy(true);
    setActionError('');

    try {
      await adminApi.updateRestaurantStatus(id, nextStatus);
      setShowModal(false);
      await load();
    } catch {
      setActionError('Failed to update status');
    } finally {
      setBusy(false);
    }
  }

  function openEditDialog() {
    if (!restaurant) {
      return;
    }

    setProfileError('');
    setProfileSuccess('');
    setProfileForm(profileFormFromRestaurant(restaurant));
    setShowEditDialog(true);
  }

  function closeEditDialog() {
    if (profileSaving) {
      return;
    }

    setShowEditDialog(false);
    setProfileError('');
  }

  function updateProfileField<K extends keyof RestaurantProfileForm>(
    field: K,
    value: RestaurantProfileForm[K]
  ) {
    setProfileForm((current) => {
      if (!current) {
        return current;
      }

      return {
        ...current,
        [field]: value,
      };
    });
  }

  async function saveProfile() {
    if (!id || !profileForm) {
      return;
    }

    const payload: UpdateRestaurantPayload = {
      name: profileForm.name.trim(),
      description: profileForm.description.trim(),
      category: profileForm.category,
      contactNumber: profileForm.contactNumber.trim(),
      email: profileForm.email.trim(),
      addressStreet: profileForm.addressStreet.trim(),
      addressCity: profileForm.addressCity.trim(),
      addressPostcode: profileForm.addressPostcode.trim(),
      businessLegalName: profileForm.businessLegalName.trim(),
      nzbn: profileForm.nzbn.trim(),
      gstNumber: profileForm.gstNumber.trim(),
      isSoleProprietor: profileForm.isSoleProprietor,
    };

    setProfileSaving(true);
    setProfileError('');
    setProfileSuccess('');

    try {
      await adminApi.updateRestaurant(id, payload);
      await load();

      setShowEditDialog(false);
      setProfileSuccess('Restaurant profile updated successfully');
    } catch {
      setProfileError('Failed to update restaurant profile');
    } finally {
      setProfileSaving(false);
    }
  }

  async function saveSchedule(schedules: ScheduleEntry[]) {
    if (!id) {
      return;
    }

    setScheduleSaving(true);
    setScheduleSuccess('');

    try {
      await restaurantApi.updateSchedule(id, { schedules });
      await load();

      setShowScheduleDialog(false);
      setScheduleSuccess('Restaurant schedule updated successfully');
    } finally {
      setScheduleSaving(false);
    }
  }

  function openCreateBagDialog() {
    setBagDialogMode('create');
    setEditingBagId(null);
    setBagLocked(false);
    setBagError('');
    setBagForm(EMPTY_BAG_FORM);
    setShowBagDialog(true);
  }

  async function openEditBagDialog(bagId: string) {
    if (!id) {
      return;
    }

    setBagDialogMode('edit');
    setEditingBagId(bagId);
    setBagLocked(false);
    setBagError('');
    setBagSuccess('');
    setShowBagDialog(true);

    try {
      const response = await bagApi.getBag(id, bagId);
      const bag = response.data;

      setBagLocked(bag.soldOrLockedAt !== null);
      setBagForm({
        size: bag.size as BagSize,
        category: bag.category as BagCategory,
        description: bag.description ?? '',
        estimatedValueMin: String(bag.estimatedValueMin),
        pickupStart: toDatetimeLocalInput(bag.pickupStart),
        pickupDurationMinutes: String(
          Math.round(
            (new Date(bag.pickupEnd).getTime() - new Date(bag.pickupStart).getTime()) /
              60000
          )
        ),
        quantity: String(bag.quantity),
        sellingPrice: String(bag.sellingPrice),
      });
    } catch {
      setBagError('Unable to load bag details');
    }
  }

  function closeBagDialog() {
    if (bagSaving) {
      return;
    }

    setShowBagDialog(false);
    setBagError('');
  }

  function updateBagField<K extends keyof BagForm>(field: K, value: BagForm[K]) {
    setBagForm((current) => ({
      ...current,
      [field]: value,
    }));
  }

  async function saveBag() {
    if (!id) {
      return;
    }

    setBagSaving(true);
    setBagError('');
    setBagSuccess('');

    try {
      if (bagDialogMode === 'create') {
        const payload: CreateBagPayload = {
          size: bagForm.size,
          category: bagForm.category,
          description: bagForm.description.trim() || undefined,
          estimatedValueMin: Number(bagForm.estimatedValueMin),
          pickupStart: new Date(bagForm.pickupStart).toISOString(),
          pickupDurationMinutes: Number(bagForm.pickupDurationMinutes),
          quantity: Number(bagForm.quantity),
          sellingPrice: Number(bagForm.sellingPrice),
        };

        await bagApi.createBag(id, payload);
        setBagSuccess('Bag created successfully');
      } else if (editingBagId) {
        const payload: UpdateBagPayload = {
          description: bagForm.description.trim() || undefined,
          quantity: Number(bagForm.quantity),
          sellingPrice: Number(bagForm.sellingPrice),
          pickupStart: new Date(bagForm.pickupStart).toISOString(),
          pickupDurationMinutes: Number(bagForm.pickupDurationMinutes),
        };

        await bagApi.updateBag(id, editingBagId, payload);
        setBagSuccess('Bag updated successfully');
      }

      await load();
      setShowBagDialog(false);
    } catch (err: any) {
      if (err?.response?.status === 423) {
        setBagError('This bag has already been ordered and can no longer be edited.');
      } else {
        setBagError(
          bagDialogMode === 'create' ? 'Failed to create bag' : 'Failed to update bag'
        );
      }
    } finally {
      setBagSaving(false);
    }
  }

  function openDeactivateDialog(bagId: string) {
    setDeactivatingBagId(bagId);
    setDeactivateError('');
    setShowDeactivateDialog(true);
  }

  function closeDeactivateDialog() {
    if (deactivating) {
      return;
    }

    setShowDeactivateDialog(false);
    setDeactivateError('');
  }

  async function confirmDeactivateBag() {
    if (!id || !deactivatingBagId) {
      return;
    }

    setDeactivating(true);
    setDeactivateError('');

    try {
      await bagApi.deactivateBag(id, deactivatingBagId);
      await load();
      setShowDeactivateDialog(false);
      setBagSuccess('Bag deactivated successfully');
    } catch {
      setDeactivateError('Failed to deactivate bag');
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

  if (error || !restaurant) {
    return <Alert severity="error">{error || 'Restaurant not found'}</Alert>;
  }

  const detailRows: [string, ReactNode][] = [
    ['Owner email', restaurant.users.email],
    ['Category', categoryLabel(restaurant.category)],
    ['Description', restaurant.description],
    [
      'Address',
      [restaurant.addressStreet, restaurant.addressCity, restaurant.addressPostcode]
        .filter(Boolean)
        .join(', ') || '—',
    ],
    ['Contact', restaurant.contactNumber],
    ['Restaurant email', restaurant.email],
    ['Business', restaurant.businessLegalName],
    ['Sole proprietor', restaurant.isSoleProprietor ? 'Yes' : 'No'],
    ['NZBN', restaurant.nzbn],
    ['GST', restaurant.gstNumber],
    ['Total orders', restaurant.count.orders],
  ];

  const isBagFormValid =
    bagForm.estimatedValueMin.trim() !== '' &&
    bagForm.pickupStart.trim() !== '' &&
    bagForm.pickupDurationMinutes.trim() !== '' &&
    bagForm.quantity.trim() !== '' &&
    bagForm.sellingPrice.trim() !== '';

  return (
    <Stack spacing={3}>
      <Box
        sx={{
          display: 'flex',
          alignItems: 'flex-start',
          justifyContent: 'space-between',
          gap: 2,
          flexWrap: 'wrap',
        }}
      >
        <Box>
          <Breadcrumbs sx={{ mb: 0.5 }}>
            <Link to="/restaurants" style={{ color: 'inherit', textDecoration: 'none' }}>
              Restaurants
            </Link>
            <Typography color="text.secondary">Detail</Typography>
          </Breadcrumbs>

          <Typography variant="h5" component="h2" sx={{ fontWeight: 700 }}>
            {restaurant.name}
          </Typography>
        </Box>

        <Box sx={{ display: 'flex', gap: 1, flexWrap: 'wrap' }}>
          <Button variant="outlined" onClick={openEditDialog}>
            Edit profile
          </Button>

          {restaurant.status !== 'APPROVED' ? (
            <Button
              variant="contained"
              onClick={() => {
                setNextStatus('APPROVED');
                setShowModal(true);
              }}
            >
              Approve
            </Button>
          ) : null}

          {restaurant.status !== 'SUSPENDED' ? (
            <Button
              variant="outlined"
              color="error"
              onClick={() => {
                setNextStatus('SUSPENDED');
                setShowModal(true);
              }}
            >
              Suspend
            </Button>
          ) : null}
        </Box>
      </Box>

      {actionError ? <Alert severity="error">{actionError}</Alert> : null}

      {profileSuccess ? <Alert severity="success">{profileSuccess}</Alert> : null}
      {scheduleSuccess ? (
        <Alert severity="success">{scheduleSuccess}</Alert>
      ) : null}
      {bagSuccess ? <Alert severity="success">{bagSuccess}</Alert> : null}

      <Grid container spacing={2}>
        <Grid size={{ xs: 12, md: 6 }}>
          <Card variant="outlined">
            <CardContent>
              <Box
                sx={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  gap: 1,
                  mb: 1,
                }}
              >
                <Typography variant="h6">Profile</Typography>
                <StatusBadge status={restaurant.status} />
              </Box>

              <List dense disablePadding>
                {detailRows.map(([label, value]) => (
                  <ListItem
                    key={label}
                    disableGutters
                    sx={{
                      display: 'flex',
                      justifyContent: 'space-between',
                      gap: 2,
                    }}
                  >
                    <ListItemText primary={label} sx={{ flex: '0 0 40%' }} />

                    <Typography
                      variant="body2"
                      sx={{
                        textAlign: 'right',
                        flex: 1,
                        overflowWrap: 'anywhere',
                      }}
                    >
                      {value ?? '—'}
                    </Typography>
                  </ListItem>
                ))}
              </List>
            </CardContent>
          </Card>
        </Grid>

        <Grid size={{ xs: 12, md: 6 }}>
          <Card variant="outlined">
            <CardContent>
              <Box
                sx={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  gap: 1,
                  mb: 1,
                }}
              >
                <Typography variant="h6">Weekly schedule</Typography>

                <Button
                  size="small"
                  variant="outlined"
                  onClick={() => {
                    setScheduleSuccess('');
                    setShowScheduleDialog(true);
                  }}
                >
                  Edit schedule
                </Button>
              </Box>

              {restaurant.schedules.length === 0 ? (
                <Typography variant="body2" color="text.secondary">
                  No schedule configured
                </Typography>
              ) : (
                <List dense disablePadding>
                  {restaurant.schedules.map((slot) => (
                    <ListItem
                      key={slot.dayOfWeek}
                      disableGutters
                      sx={{
                        display: 'flex',
                        justifyContent: 'space-between',
                      }}
                    >
                      <ListItemText primary={DAYS[slot.dayOfWeek] ?? slot.dayOfWeek} />

                      <Typography
                        variant="body2"
                        color={slot.enabled ? 'text.primary' : 'text.secondary'}
                      >
                        {slot.enabled
                          ? `${slot.startTime} - ${slot.endTime}`
                          : 'Closed'}
                      </Typography>
                    </ListItem>
                  ))}
                </List>
              )}
            </CardContent>
          </Card>
        </Grid>

        <Grid size={{ xs: 12 }}>
          <Card variant="outlined">
            <CardContent>
              <Box
                sx={{
                  display: 'flex',
                  alignItems: 'baseline',
                  justifyContent: 'space-between',
                  gap: 1,
                  mb: 1,
                }}
              >
                <Box sx={{ display: 'flex', alignItems: 'baseline', gap: 1.5 }}>
                  <Typography variant="h6">Bags</Typography>

                  <Typography variant="caption" color="text.secondary">
                    {restaurant.bags.length} configured
                  </Typography>
                </Box>

                <Button variant="outlined" size="small" onClick={openCreateBagDialog}>
                  Add bag
                </Button>
              </Box>

              {restaurant.bags.length === 0 ? (
                <Typography variant="body2" color="text.secondary">
                  No bags yet
                </Typography>
              ) : (
                <Table size="small">
                  <TableHead>
                    <TableRow>
                      <TableCell>Size</TableCell>
                      <TableCell>Category</TableCell>
                      <TableCell>Value</TableCell>
                      <TableCell>Price</TableCell>
                      <TableCell>Qty left</TableCell>
                      <TableCell>Active</TableCell>
                      <TableCell align="right">Actions</TableCell>
                    </TableRow>
                  </TableHead>

                  <TableBody>
                    {restaurant.bags.map((bag) => (
                      <TableRow key={bag.id}>
                        <TableCell>{bag.size}</TableCell>
                        <TableCell>{categoryLabel(bag.category)}</TableCell>
                        <TableCell>{bag.displayValue}</TableCell>
                        <TableCell>{formatCurrency(Number(bag.sellingPrice))}</TableCell>
                        <TableCell>
                          {bag.quantityRemaining}/{bag.quantity}
                        </TableCell>
                        <TableCell>{bag.isActive ? 'Yes' : 'No'}</TableCell>
                        <TableCell align="right">
                          <Button
                            size="small"
                            aria-label={`Edit bag ${bag.size} ${bag.category}`}
                            onClick={() => openEditBagDialog(bag.id)}
                          >
                            Edit
                          </Button>

                          <Button
                            size="small"
                            color="error"
                            aria-label={`Deactivate bag ${bag.size} ${bag.category}`}
                            onClick={() => openDeactivateDialog(bag.id)}
                            disabled={!bag.isActive}
                          >
                            Deactivate
                          </Button>
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              )}
            </CardContent>
          </Card>
        </Grid>
      </Grid>

      <Dialog open={showModal} onClose={() => setShowModal(false)}>
        <DialogTitle>
          {nextStatus === 'APPROVED' ? 'Approve restaurant' : 'Suspend restaurant'}
        </DialogTitle>

        <DialogContent>
          <Box
            sx={{
              display: 'flex',
              alignItems: 'center',
              gap: 1,
              flexWrap: 'wrap',
            }}
          >
            <Typography>
              Set <strong>{restaurant.name}</strong> to
            </Typography>
            <StatusBadge status={nextStatus} />
            <Typography>?</Typography>
          </Box>
        </DialogContent>

        <DialogActions>
          <Button onClick={() => setShowModal(false)} disabled={busy}>
            Cancel
          </Button>

          <Button variant="contained" onClick={confirmStatusChange} disabled={busy}>
            {busy ? 'Saving...' : 'Confirm'}
          </Button>
        </DialogActions>
      </Dialog>

      <Dialog open={showEditDialog} onClose={closeEditDialog} fullWidth maxWidth="md">
        <DialogTitle>Edit restaurant profile</DialogTitle>

        <DialogContent>
          {profileError ? (
            <Alert severity="error" sx={{ mb: 2 }}>
              {profileError}
            </Alert>
          ) : null}

          {profileForm ? (
            <Box
              sx={{
                display: 'grid',
                gridTemplateColumns: {
                  xs: '1fr',
                  md: '1fr 1fr',
                },
                gap: 2,
                pt: 1,
              }}
            >
              <TextField
                label="Restaurant name"
                value={profileForm.name}
                onChange={(event) => updateProfileField('name', event.target.value)}
                disabled={profileSaving}
                required
                fullWidth
              />

              <TextField
                label="Category"
                select
                value={profileForm.category}
                onChange={(event) => updateProfileField('category', event.target.value)}
                disabled={profileSaving}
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
                value={profileForm.description}
                onChange={(event) =>
                  updateProfileField('description', event.target.value)
                }
                disabled={profileSaving}
                multiline
                minRows={3}
                fullWidth
                sx={{ gridColumn: { md: '1 / -1' } }}
              />

              <TextField
                label="Contact number"
                value={profileForm.contactNumber}
                onChange={(event) =>
                  updateProfileField('contactNumber', event.target.value)
                }
                disabled={profileSaving}
                placeholder="+64211234567"
                fullWidth
              />

              <TextField
                label="Restaurant email"
                type="email"
                value={profileForm.email}
                onChange={(event) => updateProfileField('email', event.target.value)}
                disabled={profileSaving}
                fullWidth
              />

              <TextField
                label="Street address"
                value={profileForm.addressStreet}
                onChange={(event) =>
                  updateProfileField('addressStreet', event.target.value)
                }
                disabled={profileSaving}
                fullWidth
              />

              <TextField
                label="City"
                value={profileForm.addressCity}
                onChange={(event) =>
                  updateProfileField('addressCity', event.target.value)
                }
                disabled={profileSaving}
                fullWidth
              />

              <TextField
                label="Postcode"
                value={profileForm.addressPostcode}
                onChange={(event) =>
                  updateProfileField('addressPostcode', event.target.value)
                }
                disabled={profileSaving}
                fullWidth
              />

              <TextField
                label="Business legal name"
                value={profileForm.businessLegalName}
                onChange={(event) =>
                  updateProfileField('businessLegalName', event.target.value)
                }
                disabled={profileSaving}
                fullWidth
              />

              <TextField
                label="NZBN"
                value={profileForm.nzbn}
                onChange={(event) => updateProfileField('nzbn', event.target.value)}
                disabled={profileSaving}
                fullWidth
              />

              <TextField
                label="GST number"
                value={profileForm.gstNumber}
                onChange={(event) =>
                  updateProfileField('gstNumber', event.target.value)
                }
                disabled={profileSaving}
                fullWidth
              />

              <Box sx={{ gridColumn: { md: '1 / -1' } }}>
                <FormControlLabel
                  control={
                    <Checkbox
                      checked={profileForm.isSoleProprietor}
                      onChange={(event) =>
                        updateProfileField(
                          'isSoleProprietor',
                          event.target.checked
                        )
                      }
                      disabled={profileSaving}
                    />
                  }
                  label="This business is operated by a sole proprietor"
                />
              </Box>
            </Box>
          ) : null}
        </DialogContent>

        <DialogActions>
          <Button onClick={closeEditDialog} disabled={profileSaving}>
            Cancel
          </Button>

          <Button
            variant="contained"
            onClick={saveProfile}
            disabled={profileSaving || !profileForm?.name.trim()}
          >
            {profileSaving ? 'Saving...' : 'Save changes'}
          </Button>
        </DialogActions>
      </Dialog>

      <Dialog open={showBagDialog} onClose={closeBagDialog} fullWidth maxWidth="md">
        <DialogTitle>{bagDialogMode === 'create' ? 'Add bag' : 'Edit bag'}</DialogTitle>

        <DialogContent>
          {bagError ? (
            <Alert severity="error" sx={{ mb: 2 }}>
              {bagError}
            </Alert>
          ) : null}

          {bagLocked ? (
            <Alert severity="warning" sx={{ mb: 2 }}>
              This bag has already been ordered. Quantity, price, and pickup time can
              no longer be changed, but you may still edit the description.
            </Alert>
          ) : null}

          <Box
            sx={{
              display: 'grid',
              gridTemplateColumns: {
                xs: '1fr',
                md: '1fr 1fr',
              },
              gap: 2,
              pt: 1,
            }}
          >
            <TextField
              label="Size"
              select
              value={bagForm.size}
              onChange={(event) =>
                updateBagField('size', event.target.value as BagSize)
              }
              disabled={bagSaving || bagDialogMode === 'edit'}
              fullWidth
            >
              {BAG_SIZES.map((size) => (
                <MenuItem key={size} value={size}>
                  {size}
                </MenuItem>
              ))}
            </TextField>

            <TextField
              label="Category"
              select
              value={bagForm.category}
              onChange={(event) =>
                updateBagField('category', event.target.value as BagCategory)
              }
              disabled={bagSaving || bagDialogMode === 'edit'}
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
              value={bagForm.description}
              onChange={(event) => updateBagField('description', event.target.value)}
              disabled={bagSaving}
              multiline
              minRows={2}
              fullWidth
              sx={{ gridColumn: { md: '1 / -1' } }}
            />

            <TextField
              label="Estimated value ($)"
              type="number"
              value={bagForm.estimatedValueMin}
              onChange={(event) =>
                updateBagField('estimatedValueMin', event.target.value)
              }
              disabled={bagSaving || bagDialogMode === 'edit' || bagLocked}
              required
              fullWidth
            />

            <TextField
              label="Selling price ($)"
              type="number"
              value={bagForm.sellingPrice}
              onChange={(event) => updateBagField('sellingPrice', event.target.value)}
              disabled={bagSaving || bagLocked}
              required
              fullWidth
            />

            <TextField
              label="Pickup start"
              type="datetime-local"
              value={bagForm.pickupStart}
              onChange={(event) => updateBagField('pickupStart', event.target.value)}
              disabled={bagSaving || bagLocked}
              required
              fullWidth
              slotProps={{ inputLabel: { shrink: true } }}
            />

            <TextField
              label="Pickup duration (minutes)"
              type="number"
              value={bagForm.pickupDurationMinutes}
              onChange={(event) =>
                updateBagField('pickupDurationMinutes', event.target.value)
              }
              disabled={bagSaving || bagLocked}
              required
              fullWidth
            />

            <TextField
              label="Quantity"
              type="number"
              value={bagForm.quantity}
              onChange={(event) => updateBagField('quantity', event.target.value)}
              disabled={bagSaving || bagLocked}
              required
              fullWidth
            />
          </Box>
        </DialogContent>

        <DialogActions>
          <Button onClick={closeBagDialog} disabled={bagSaving}>
            Cancel
          </Button>

          <Button
            variant="contained"
            onClick={saveBag}
            disabled={bagSaving || !isBagFormValid}
          >
            {bagSaving ? 'Saving...' : 'Save bag'}
          </Button>
        </DialogActions>
      </Dialog>

      <Dialog open={showDeactivateDialog} onClose={closeDeactivateDialog}>
        <DialogTitle>Deactivate bag</DialogTitle>

        <DialogContent>
          {deactivateError ? (
            <Alert severity="error" sx={{ mb: 2 }}>
              {deactivateError}
            </Alert>
          ) : null}

          <Typography>
            This bag will no longer be visible to customers. This action cannot be
            undone from here. Continue?
          </Typography>
        </DialogContent>

        <DialogActions>
          <Button onClick={closeDeactivateDialog} disabled={deactivating}>
            Cancel
          </Button>

          <Button
            variant="contained"
            color="error"
            onClick={confirmDeactivateBag}
            disabled={deactivating}
          >
            {deactivating ? 'Deactivating...' : 'Deactivate'}
          </Button>
        </DialogActions>
      </Dialog>

      <ScheduleEditorDialog
        open={showScheduleDialog}
        schedules={restaurant.schedules}
        saving={scheduleSaving}
        onClose={() => setShowScheduleDialog(false)}
        onSave={saveSchedule}
      />
    </Stack>
  );
}