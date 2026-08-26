import { useCallback, useEffect, useState } from 'react';
import Alert from '@mui/material/Alert';
import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import Card from '@mui/material/Card';
import CardContent from '@mui/material/CardContent';
import CircularProgress from '@mui/material/CircularProgress';
import List from '@mui/material/List';
import ListItem from '@mui/material/ListItem';
import ListItemText from '@mui/material/ListItemText';
import Stack from '@mui/material/Stack';
import Typography from '@mui/material/Typography';
import {
  restaurantApi,
  type RestaurantMeResponse,
  type UpdateSchedulePayload,
} from '../../lib/api';
import { ScheduleEditorDialog, type ScheduleEntry } from '../../components/ScheduleEditorDialog';

const DAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

export function Schedule() {
  const [restaurant, setRestaurant] = useState<RestaurantMeResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [showScheduleDialog, setShowScheduleDialog] = useState(false);
  const [scheduleSaving, setScheduleSaving] = useState(false);
  const [scheduleSuccess, setScheduleSuccess] = useState('');

  const load = useCallback(async () => {
    setLoading(true);
    setError('');

    try {
      const response = await restaurantApi.getMe();
      setRestaurant(response.data);
    } catch {
      setError('Unable to load your restaurant schedule');
      setRestaurant(null);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  async function saveSchedule(schedules: ScheduleEntry[]) {
    if (!restaurant) {
      return;
    }

    const payload: UpdateSchedulePayload = { schedules };

    setScheduleSaving(true);
    setScheduleSuccess('');

    try {
      await restaurantApi.updateSchedule(restaurant.id, payload);
      await load();
      setShowScheduleDialog(false);
      setScheduleSuccess('Schedule updated successfully');
    } finally {
      setScheduleSaving(false);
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
    return <Alert severity="error">{error || 'Restaurant schedule not found'}</Alert>;
  }

  return (
    <Stack spacing={3}>
      <Stack direction="row" sx={{ alignItems: 'flex-start', justifyContent: 'space-between' }}>
        <Box>
          <Typography variant="caption" color="text.secondary" sx={{ display: 'block' }}>
            Restaurant Portal
          </Typography>
          <Typography variant="h5" component="h2" sx={{ fontWeight: 700 }}>
            Weekly schedule
          </Typography>
        </Box>

        <Button
          variant="outlined"
          onClick={() => {
            setScheduleSuccess('');
            setShowScheduleDialog(true);
          }}
        >
          Edit schedule
        </Button>
      </Stack>

      {scheduleSuccess ? <Alert severity="success">{scheduleSuccess}</Alert> : null}

      <Card variant="outlined">
        <CardContent>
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
                  sx={{ display: 'flex', justifyContent: 'space-between' }}
                >
                  <ListItemText primary={DAYS[slot.dayOfWeek] ?? slot.dayOfWeek} />
                  <Typography
                    variant="body2"
                    color={slot.enabled ? 'text.primary' : 'text.secondary'}
                  >
                    {slot.enabled ? `${slot.startTime} - ${slot.endTime}` : 'Closed'}
                  </Typography>
                </ListItem>
              ))}
            </List>
          )}
        </CardContent>
      </Card>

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