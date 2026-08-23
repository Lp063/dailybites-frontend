import { useEffect, useState } from 'react';
import Alert from '@mui/material/Alert';
import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import Checkbox from '@mui/material/Checkbox';
import Dialog from '@mui/material/Dialog';
import DialogActions from '@mui/material/DialogActions';
import DialogContent from '@mui/material/DialogContent';
import DialogTitle from '@mui/material/DialogTitle';
import FormControlLabel from '@mui/material/FormControlLabel';
import TextField from '@mui/material/TextField';
import Typography from '@mui/material/Typography';

export type ScheduleEntry = {
  dayofweek: number;
  enabled: boolean;
  startTime: string;
  endTime: string;
};

type ExistingScheduleEntry = {
  dayOfWeek: number;
  enabled: boolean;
  startTime: string;
  endTime: string;
};

type ScheduleEditorDialogProps = {
  open: boolean;
  schedules: ExistingScheduleEntry[];
  saving: boolean;
  onClose: () => void;
  onSave: (schedules: ScheduleEntry[]) => Promise<void>;
};

const DAYS = [
  'Sunday',
  'Monday',
  'Tuesday',
  'Wednesday',
  'Thursday',
  'Friday',
  'Saturday',
];

function normalizeSchedules(schedules: ExistingScheduleEntry[]): ScheduleEntry[] {
  const scheduleByDay = new Map(
    schedules.map((schedule) => [schedule.dayOfWeek, schedule])
  );

  return DAYS.map((_, dayofweek) => {
    const existing = scheduleByDay.get(dayofweek);

    return {
      dayofweek,
      enabled: existing?.enabled ?? false,
      startTime: existing?.startTime ?? '09:00',
      endTime: existing?.endTime ?? '17:00',
    };
  });
}

export function ScheduleEditorDialog({
  open,
  schedules,
  saving,
  onClose,
  onSave,
}: ScheduleEditorDialogProps) {
  const [draft, setDraft] = useState<ScheduleEntry[]>([]);
  const [error, setError] = useState('');

  useEffect(() => {
    if (open) {
      setDraft(normalizeSchedules(schedules));
      setError('');
    }
  }, [open, schedules]);

  function updateDay(
    dayofweek: number,
    field: 'enabled' | 'startTime' | 'endTime',
    value: boolean | string
  ) {
    setDraft((current) =>
      current.map((schedule) =>
        schedule.dayofweek === dayofweek
          ? {
              ...schedule,
              [field]: value,
            }
          : schedule
      )
    );
  }

  async function submit() {
    setError('');

    if (draft.length !== 7) {
      setError('Schedule must include all 7 days of the week');
      return;
    }

    try {
      await onSave(draft);
    } catch {
      setError('Failed to update restaurant schedule');
    }
  }

  return (
    <Dialog
      open={open}
      onClose={saving ? undefined : onClose}
      fullWidth
      maxWidth="md"
    >
      <DialogTitle>Edit weekly schedule</DialogTitle>

      <DialogContent>
        {error ? (
          <Alert severity="error" sx={{ mb: 2 }}>
            {error}
          </Alert>
        ) : null}

        <Box sx={{ display: 'grid', gap: 1.5, pt: 1 }}>
          {draft.map((schedule) => (
            <Box
              key={schedule.dayofweek}
              sx={{
                display: 'grid',
                gridTemplateColumns: {
                  xs: '1fr',
                  sm: '180px 1fr 1fr',
                },
                alignItems: 'center',
                gap: 1.5,
                p: 1.5,
                border: 1,
                borderColor: 'divider',
                borderRadius: 1,
              }}
            >
              <FormControlLabel
                control={
                  <Checkbox
                    checked={schedule.enabled}
                    onChange={(event) =>
                      updateDay(
                        schedule.dayofweek,
                        'enabled',
                        event.target.checked
                      )
                    }
                    disabled={saving}
                  />
                }
                label={DAYS[schedule.dayofweek]}
              />

              <TextField
                label="Start time"
                type="time"
                value={schedule.startTime}
                onChange={(event) =>
                  updateDay(
                    schedule.dayofweek,
                    'startTime',
                    event.target.value
                  )
                }
                disabled={saving || !schedule.enabled}
                slotProps={{
                  inputLabel: {
                    shrink: true,
                  },
                  htmlInput: {
                    step: 300,
                  },
                }}
                fullWidth
              />

              <TextField
                label="End time"
                type="time"
                value={schedule.endTime}
                onChange={(event) =>
                  updateDay(
                    schedule.dayofweek,
                    'endTime',
                    event.target.value
                  )
                }
                disabled={saving || !schedule.enabled}
                slotProps={{
                  inputLabel: {
                    shrink: true,
                  },
                  htmlInput: {
                    step: 300,
                  },
                }}
                fullWidth
              />
            </Box>
          ))}
        </Box>

        <Typography
          variant="caption"
          color="text.secondary"
          sx={{ display: 'block', mt: 2 }}
        >
          Closed days remain in the schedule but their time controls are disabled.
        </Typography>
      </DialogContent>

      <DialogActions>
        <Button onClick={onClose} disabled={saving}>
          Cancel
        </Button>

        <Button variant="contained" onClick={submit} disabled={saving}>
          {saving ? 'Saving...' : 'Save schedule'}
        </Button>
      </DialogActions>
    </Dialog>
  );
}