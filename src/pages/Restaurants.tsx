import { FormEvent, useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import Alert from '@mui/material/Alert';
import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import Card from '@mui/material/Card';
import Chip from '@mui/material/Chip';
import CircularProgress from '@mui/material/CircularProgress';
import Pagination from '@mui/material/Pagination';
import Stack from '@mui/material/Stack';
import Table from '@mui/material/Table';
import TableBody from '@mui/material/TableBody';
import TableCell from '@mui/material/TableCell';
import TableHead from '@mui/material/TableHead';
import TableRow from '@mui/material/TableRow';
import TextField from '@mui/material/TextField';
import Typography from '@mui/material/Typography';
import { adminApi, type RestaurantListItem } from '../lib/api';
import { StatusBadge } from '../components/StatusBadge';

const STATUS_FILTERS = [
  'ALL',
  'PENDING',
  'APPROVED',
  'SUSPENDED',
  'TRIAL',
] as const;

export function Restaurants() {
  const [items, setItems] = useState<RestaurantListItem[]>([]);
  const [status, setStatus] =
    useState<(typeof STATUS_FILTERS)[number]>('ALL');
  const [search, setSearch] = useState('');
  const [query, setQuery] = useState('');
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const load = useCallback(async () => {
    setLoading(true);
    setError('');

    try {
      const response = await adminApi.listRestaurants({
        page,
        search: query || undefined,
        status: status === 'ALL' ? undefined : status,
      });

      setItems(response.data.items);
      setTotalPages(response.data.pagination.totalPages || 1);
    } catch {
      setError('Unable to load restaurants');
      setItems([]);
    } finally {
      setLoading(false);
    }
  }, [page, query, status]);

  useEffect(() => {
    load();
  }, [load]);

  function onSearch(event: FormEvent) {
    event.preventDefault();
    setPage(1);
    setQuery(search.trim());
  }

  function onFilterClick(value: (typeof STATUS_FILTERS)[number]) {
    setStatus(value);
    setPage(1);
  }

  return (
    <Stack spacing={3}>
      <Box>
        <Typography
          variant="caption"
          color="text.secondary"
          sx={{ display: 'block' }}
        >
          Operations
        </Typography>

        <Typography variant="h5" component="h2" sx={{ fontWeight: 700 }}>
          Restaurants
        </Typography>
      </Box>

      <Box
        sx={{
          display: 'flex',
          flexDirection: {
            xs: 'column',
            md: 'row',
          },
          gap: 2,
          justifyContent: 'space-between',
        }}
      >
        <Box
          component="form"
          onSubmit={onSearch}
          sx={{
            display: 'flex',
            gap: 1,
            flexWrap: 'wrap',
          }}
        >
          <TextField
            size="small"
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            placeholder="Search name, city, or email"
            sx={{ minWidth: 280 }}
          />

          <Button type="submit" variant="contained">
            Search
          </Button>
        </Box>

        <Stack direction="row" spacing={1} sx={{ flexWrap: 'wrap' }}>
          {STATUS_FILTERS.map((value) => (
            <Chip
              key={value}
              label={value.replace(/_/g, ' ')}
              onClick={() => onFilterClick(value)}
              color={status === value ? 'primary' : 'default'}
              variant={status === value ? 'filled' : 'outlined'}
            />
          ))}
        </Stack>
      </Box>

      {error ? <Alert severity="error">{error}</Alert> : null}

      <Card variant="outlined">
        {loading ? (
          <Box
            sx={{
              p: 4,
              display: 'flex',
              justifyContent: 'center',
            }}
          >
            <CircularProgress />
          </Box>
        ) : items.length === 0 ? (
          <Box sx={{ p: 4 }}>
            <Typography color="text.secondary">
              No restaurants found
            </Typography>
          </Box>
        ) : (
          <Table>
            <TableHead>
              <TableRow>
                <TableCell>Name</TableCell>
                <TableCell>Status</TableCell>
                <TableCell>City</TableCell>
                <TableCell>Owner</TableCell>
                <TableCell>Bags</TableCell>
                <TableCell>Orders</TableCell>
                <TableCell align="right">Actions</TableCell>
              </TableRow>
            </TableHead>

            <TableBody>
              {items.map((row) => (
                <TableRow key={row.id} hover>
                  <TableCell>
                    <Typography sx={{ fontWeight: 700 }}>
                      {row.name}
                    </Typography>

                    <Typography variant="caption" color="text.secondary">
                      {row.category.replace(/_/g, ' ')}
                    </Typography>
                  </TableCell>

                  <TableCell>
                    <StatusBadge status={row.status} />
                  </TableCell>

                  <TableCell>{row.addressCity ?? '—'}</TableCell>
                  <TableCell>{row.ownerEmail}</TableCell>
                  <TableCell>{row.bagCount}</TableCell>
                  <TableCell>{row.orderCount}</TableCell>

                  <TableCell align="right">
                    <Button
                      component={Link}
                      to={`/restaurants/${row.id}`}
                      size="small"
                    >
                      View
                    </Button>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        )}
      </Card>

      {!loading && items.length > 0 && totalPages > 1 ? (
        <Box
          sx={{
            display: 'flex',
            justifyContent: 'center',
          }}
        >
          <Pagination
            count={totalPages}
            page={page}
            onChange={(_, value) => setPage(value)}
          />
        </Box>
      ) : null}
    </Stack>
  );
}