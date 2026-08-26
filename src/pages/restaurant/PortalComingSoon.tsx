import Box from '@mui/material/Box';
import Card from '@mui/material/Card';
import CardContent from '@mui/material/CardContent';
import Stack from '@mui/material/Stack';
import Typography from '@mui/material/Typography';
import type { ReactNode } from 'react';

type PortalComingSoonProps = {
  title: string;
  description: string;
  icon: ReactNode;
};

export function PortalComingSoon({ title, description, icon }: PortalComingSoonProps) {
  return (
    <Stack spacing={3}>
      <Box>
        <Typography variant="caption" color="text.secondary" sx={{ display: 'block' }}>
          Restaurant Portal
        </Typography>
        <Typography variant="h5" component="h2" sx={{ fontWeight: 700 }}>
          {title}
        </Typography>
      </Box>

      <Card variant="outlined">
        <CardContent>
          <Stack spacing={2} sx={{ alignItems: 'center', textAlign: 'center', py: 6 }}>
            <Box sx={{ color: 'text.secondary', fontSize: 48, display: 'flex' }}>{icon}</Box>
            <Typography variant="h6">Coming soon</Typography>
            <Typography variant="body2" color="text.secondary" sx={{ maxWidth: 420 }}>
              {description}
            </Typography>
          </Stack>
        </CardContent>
      </Card>
    </Stack>
  );
}