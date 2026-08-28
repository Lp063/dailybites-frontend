import axios from 'axios';

export const api = axios.create({
  baseURL: import.meta.env.VITE_API_URL || 'http://localhost:3000/api/v1',
});

const ACCESS_TOKEN_KEY = 'admin_token';
const REFRESH_TOKEN_KEY = 'admin_refresh_token';

export function getRefreshToken(): string | null {
  return sessionStorage.getItem(REFRESH_TOKEN_KEY);
}

export function setTokens(accessToken: string, refreshToken?: string) {
  sessionStorage.setItem(ACCESS_TOKEN_KEY, accessToken);

  if (refreshToken) {
    sessionStorage.setItem(REFRESH_TOKEN_KEY, refreshToken);
  }
}

export function clearTokens() {
  sessionStorage.removeItem(ACCESS_TOKEN_KEY);
  sessionStorage.removeItem(REFRESH_TOKEN_KEY);
}

api.interceptors.request.use((config) => {
  const token = sessionStorage.getItem(ACCESS_TOKEN_KEY);

  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }

  return config;
});

let isRefreshing = false;
let pendingQueue: Array<() => void> = [];

api.interceptors.response.use(
  (response) => response,
  async (error) => {
    const originalRequest = error.config;
    const message = error?.response?.data?.message;
    const isAccessTokenExpired =
      error?.response?.status === 401 && message === 'Access token expired';

    if (!isAccessTokenExpired || originalRequest._retried) {
      return Promise.reject(error);
    }

    const refreshToken = getRefreshToken();

    if (!refreshToken) {
      clearTokens();
      window.location.assign('/login');
      return Promise.reject(error);
    }

    originalRequest._retried = true;

    if (isRefreshing) {
      return new Promise((resolve, reject) => {
        pendingQueue.push(() => {
          api(originalRequest).then(resolve).catch(reject);
        });
      });
    }

    isRefreshing = true;

    try {
      const response = await axios.post(`${api.defaults.baseURL}/auth/refresh`, {
        refreshToken,
      });

      const payload = response.data?.data;

      if (!payload?.accessToken) {
        throw new Error('Refresh response missing accessToken');
      }

      setTokens(payload.accessToken, payload.refreshToken);

      pendingQueue.forEach((run) => run());
      pendingQueue = [];

      return api(originalRequest);
    } catch (refreshError) {
      clearTokens();
      pendingQueue = [];
      window.location.assign('/login');

      return Promise.reject(refreshError);
    } finally {
      isRefreshing = false;
    }
  }
);

export type AdminStats = {
  restaurants: number;
  activeUsers: number;
  pendingApprovals: number;
  revenueToday: number;
  ordersToday: number;
  avgOrderValue: number;
  statusBreakdown: { status: string; count: number }[];
  dailyRevenue: { date: string; revenue: number }[];
};

export type RestaurantListItem = {
  id: string;
  name: string;
  status: string;
  category: string;
  addressCity: string | null;
  email: string | null;
  ownerEmail: string;
  createdAt: string;
  bagCount: number;
  orderCount: number;
};

export type Paginated<T> = {
  items: T[];
  pagination: {
    page: number;
    limit: number;
    total: number;
    totalPages: number;
  };
};

// Shape returned by GET /restaurants/:id/bags — the bag listing endpoint
// returns { bags, total, page, limit, totalPages } from bag.service.ts,
// NOT the generic { items, pagination } shape used by Paginated<T> above.
// Do not reuse Paginated<T> here; that mismatch caused a runtime crash
// (bags.length on undefined) when Bags.tsx read response.data.items.
export type PaginatedBags<T> = {
  bags: T[];
  total: number;
  page: number;
  limit: number;
  totalPages: number;
};

export const BAG_CATEGORIES = [
  'MEALS',
  'BREAD_PASTRIES',
  'GROCERIES',
  'FLOWER_PLANTS',
  'PET_FOOD',
  'OTHER',
] as const;

export type BagCategory = (typeof BAG_CATEGORIES)[number];

export const BAG_SIZES = ['SMALL', 'MEDIUM', 'LARGE'] as const;

export type BagSize = (typeof BAG_SIZES)[number];

export type UpdateRestaurantPayload = {
  name?: string;
  description?: string;
  category?: string;
  contactNumber?: string;
  email?: string;
  addressStreet?: string;
  addressCity?: string;
  addressPostcode?: string;
  businessLegalName?: string;
  nzbn?: string;
  gstNumber?: string;
  isSoleProprietor?: boolean;
};

// Shape returned by GET /restaurants/me — mirrors the RestaurantDetailData
// shape used in the admin RestaurantDetail.tsx page, since both endpoints
// are backed by the same restaurantService query shape on the backend.
export type RestaurantMeResponse = {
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
  _count: {
    orders: number;
  };
};

export const authApi = {
  async login(payload: { email: string; password: string }) {
    const { data } = await api.post('/auth/login', payload);
    return data;
  },
};

export const adminApi = {
  async stats() {
    const { data } = await api.get<{ success: boolean; data: AdminStats }>(
      '/admin/stats'
    );

    return data;
  },

  async listRestaurants(params?: {
    status?: string;
    page?: number;
    search?: string;
  }) {
    const { data } = await api.get<{
      success: boolean;
      data: Paginated<RestaurantListItem>;
    }>('/admin/restaurants', { params });

    return data;
  },

  async getRestaurant(id: string) {
    const { data } = await api.get(`/admin/restaurants/${id}`);
    return data;
  },

  async updateRestaurant(id: string, payload: UpdateRestaurantPayload) {
    const { data } = await api.put(`/restaurants/${id}`, payload);
    return data;
  },

  async updateRestaurantStatus(id: string, status: string) {
    const { data } = await api.patch(`/admin/restaurants/${id}/status`, {
      status,
    });

    return data;
  },
};

export type UpdateSchedulePayload = {
  schedules: Array<{
    dayofweek: number;
    enabled: boolean;
    startTime: string;
    endTime: string;
  }>;
};

export const restaurantApi = {
  async updateSchedule(id: string, payload: UpdateSchedulePayload) {
    const { data } = await api.put(`/restaurants/${id}/schedule`, payload);
    return data;
  },

  // GET /restaurants/me — no ID param; the backend resolves the restaurant
  // from the authenticated RESTAURANT user's JWT (req.user.userId), via
  // restaurantService.getRestaurantByUserId on the backend.
  async getMe() {
    const { data } = await api.get<{ success: boolean; data: RestaurantMeResponse }>(
      '/restaurants/me'
    );

    return data;
  },

  // PUT /restaurants/:id — reuses the same endpoint adminApi.updateRestaurant
  // calls; the backend's authorize() middleware allows both RESTAURANT (own
  // profile, enforced by restaurant.userId === userId in the service layer)
  // and ADMIN (any profile) to call this route.
  async updateProfile(id: string, payload: UpdateRestaurantPayload) {
    const { data } = await api.put<{ success: boolean; data: RestaurantMeResponse }>(
      `/restaurants/${id}`,
      payload
    );

    return data;
  },
};

export type BagListItem = {
  id: string;
  size: string;
  category: string;
  displayValue: string;
  sellingPrice: string | number;
  quantity: number;
  quantityRemaining: number;
  isActive: boolean;
};

export type BagDetail = {
  id: string;
  restaurantId: string;
  size: string;
  category: string;
  description: string | null;
  estimatedValueMin: string | number;
  displayValue: string;
  sellingPrice: string | number;
  quantity: number;
  quantityRemaining: number;
  pickupStart: string;
  pickupEnd: string;
  isActive: boolean;
  soldOrLockedAt: string | null;
  count?: {
    orders: number;
  };
};

export type CreateBagPayload = {
  size: BagSize;
  category: BagCategory;
  description?: string;
  estimatedValueMin: number;
  pickupStart: string;
  pickupDurationMinutes: number;
  quantity: number;
  sellingPrice: number;
};

export type UpdateBagPayload = {
  description?: string;
  quantity?: number;
  sellingPrice?: number;
  pickupStart?: string;
  pickupDurationMinutes?: number;
  isActive?: boolean;
};

export const bagApi = {
  async listBags(
    restaurantId: string,
    params?: { category?: string; isActive?: 'true' | 'false'; page?: number; limit?: number }
  ) {
    const { data } = await api.get<{
      success: boolean;
      data: PaginatedBags<BagListItem>;
    }>(`/restaurants/${restaurantId}/bags`, { params });

    return data;
  },

  async getBag(restaurantId: string, bagId: string) {
    const { data } = await api.get<{ success: boolean; data: BagDetail }>(
      `/restaurants/${restaurantId}/bags/${bagId}`
    );

    return data;
  },

  async createBag(restaurantId: string, payload: CreateBagPayload) {
    const { data } = await api.post<{ success: boolean; data: BagDetail }>(
      `/restaurants/${restaurantId}/bags`,
      payload
    );

    return data;
  },

  async updateBag(restaurantId: string, bagId: string, payload: UpdateBagPayload) {
    const { data } = await api.patch<{ success: boolean; data: BagDetail }>(
      `/restaurants/${restaurantId}/bags/${bagId}`,
      payload
    );

    return data;
  },

  async deactivateBag(restaurantId: string, bagId: string) {
    const { data } = await api.delete<{ success: boolean }>(
      `/restaurants/${restaurantId}/bags/${bagId}`
    );

    return data;
  },
};

export function formatCurrency(value: number | undefined | null) {
  if (value == null || Number.isNaN(value)) {
    return '—';
  }

  return new Intl.NumberFormat('en-NZ', {
    style: 'currency',
    currency: 'NZD',
  }).format(value);
}

export type OrderListItem = {
  id: string;
  status: string;
  quantity: number;
  totalAmount: string | number;
  pickupCode: string;
  createdAt: string;
  bags: { size: string; category: string; pickupStart: string; pickupEnd: string };
  customers: { firstName: string; lastName: string; phoneNumber: string | null };
};

export type PaginatedOrders<T> = {
  orders: T[];
  total: number;
  page: number;
  limit: number;
  totalPages: number;
};

export const orderApi = {
  async listIncoming(params?: {
    status?: string;
    from?: string;
    to?: string;
    sortDir?: 'asc' | 'desc';
    page?: number;
    limit?: number;
  }) {
    const { data } = await api.get<{ success: boolean; data: PaginatedOrders<OrderListItem> }>(
      '/orders/restaurant/incoming',
      { params }
    );
    return data;
  },

  async verifyPickup(orderId: string, pickupCode: string) {
    const { data } = await api.post<{ success: boolean; data: OrderListItem }>(
      `/orders/${orderId}/verify-pickup`,
      { pickupCode }
    );
    return data;
  },
};