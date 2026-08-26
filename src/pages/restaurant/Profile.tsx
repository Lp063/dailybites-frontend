import { useCallback, useEffect, useState, type ReactNode } from 'react';
import Alert from '@mui/material/Alert';
import Box from '@mui/material/Box';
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
import TextField from '@mui/material/TextField';
import Typography from '@mui/material/Typography';
import {
  restaurantApi,
  BAG_CATEGORIES,
  type RestaurantMeResponse,
  type UpdateRestaurantPayload,
} from '../../lib/api';
import { StatusBadge } from '../../components/StatusBadge';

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

// All BAG_CATEGORIES values are already SCREAMING_SNAKE_CASE
// (e.g. "BREAD_PASTRIES"), so the only transform needed is underscore -> space.
// Do not add a camelCase-splitting regex here — it will mangle already-correct
// all-caps strings into single spaced-out letters.
function categoryLabel(category: string) {
  return category.replace(/_/g, ' ');
}

function profileFormFromRestaurant(
  restaurant: RestaurantMeResponse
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

export function Profile() {
  const [restaurant, setRestaurant] = useState<RestaurantMeResponse | null>(
    null
  );
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [showEditDialog, setShowEditDialog] = useState(false);
  const [profileForm, setProfileForm] =
    useState<RestaurantProfileForm | null>(null);
  const [profileSaving, setProfileSaving] = useState(false);
  const [profileError, setProfileError] = useState('');
  const [profileSuccess, setProfileSuccess] = useState('');

  const load = useCallback(async () => {
    setLoading(true);
    setError('');

    try {
      const response = await restaurantApi.getMe();
      setRestaurant(response.data);
    } catch {
      setError('Unable to load your restaurant profile');
      setRestaurant(null);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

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
    if (!restaurant || !profileForm) {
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
      await restaurantApi.updateProfile(restaurant.id, payload);
      await load();
      setShowEditDialog(false);
      setProfileSuccess('Profile updated successfully');
    } catch {
      setProfileError('Failed to update your profile');
    } finally {
      setProfileSaving(false);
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
    return <Alert severity="error">{error || 'Restaurant profile not found'}</Alert>;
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
    ['Total orders', restaurant._count.orders],
  ];

  return (
    <Stack spacing={3}>
      <Stack
        direction="row"
        sx={{ alignItems: 'flex-start', justifyContent: 'space-between' }}
      >
        <Box>
          <Typography variant="caption" color="text.secondary" sx={{ display: 'block' }}>
            Restaurant Portal
          </Typography>
          <Typography variant="h5" component="h2" sx={{ fontWeight: 700 }}>
            {restaurant.name}
          </Typography>
        </Box>

        <Button variant="outlined" onClick={openEditDialog}>
          Edit profile
        </Button>
      </Stack>

      {profileSuccess ? <Alert severity="success">{profileSuccess}</Alert> : null}

      <Grid container spacing={2}>
        <Grid size={{ xs: 12, md: 6 }}>
          <Card variant="outlined">
            <CardContent>
              <Stack
                direction="row"
                sx={{ justifyContent: 'space-between', alignItems: 'center', mb: 1 }}
              >
                <Typography variant="h6">Profile</Typography>
                <StatusBadge status={restaurant.status} />
              </Stack>

              <List dense disablePadding>
                {detailRows.map(([label, value]) => (
                  <ListItem
                    key={label}
                    disableGutters
                    sx={{ display: 'flex', justifyContent: 'space-between', gap: 2 }}
                  >
                    <ListItemText primary={label} sx={{ flex: '0 0 40%' }} />
                    <Typography
                      variant="body2"
                      sx={{ textAlign: 'right', flex: 1, overflowWrap: 'anywhere' }}
                    >
                      {value ?? '—'}
                    </Typography>
                  </ListItem>
                ))}
              </List>
            </CardContent>
          </Card>
        </Grid>
      </Grid>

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
                gridTemplateColumns: { xs: '1fr', md: '1fr 1fr' },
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
                onChange={(event) => updateProfileField('description', event.target.value)}
                disabled={profileSaving}
                multiline
                minRows={3}
                fullWidth
                sx={{ gridColumn: { md: '1 / -1' } }}
              />

              <TextField
                label="Contact number"
                value={profileForm.contactNumber}
                onChange={(event) => updateProfileField('contactNumber', event.target.value)}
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
                onChange={(event) => updateProfileField('addressStreet', event.target.value)}
                disabled={profileSaving}
                fullWidth
              />

              <TextField
                label="City"
                value={profileForm.addressCity}
                onChange={(event) => updateProfileField('addressCity', event.target.value)}
                disabled={profileSaving}
                fullWidth
              />

              <TextField
                label="Postcode"
                value={profileForm.addressPostcode}
                onChange={(event) => updateProfileField('addressPostcode', event.target.value)}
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
                onChange={(event) => updateProfileField('gstNumber', event.target.value)}
                disabled={profileSaving}
                fullWidth
              />

              <Box sx={{ gridColumn: { md: '1 / -1' } }}>
                <FormControlLabel
                  control={
                    <Checkbox
                      checked={profileForm.isSoleProprietor}
                      onChange={(event) =>
                        updateProfileField('isSoleProprietor', event.target.checked)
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
    </Stack>
  );
}