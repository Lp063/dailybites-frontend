import { PortalComingSoon } from './PortalComingSoon';
import CalendarMonthIcon from '@mui/icons-material/CalendarMonth';

export function BagSchedule() {
  return (
    <PortalComingSoon
      title="Bag schedule"
      description="Recurring weekly bag schedules (daily quantity caps, per-day enable/disable, per-day pickup windows) require a new backend data model that hasn't been built yet. Bags are currently created one at a time from the Listing View."
      icon={<CalendarMonthIcon fontSize="inherit" />}
    />
  );
}