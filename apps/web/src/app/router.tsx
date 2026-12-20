import { createBrowserRouter } from 'react-router';

import { Layout } from './layout';
import { RouteError } from './route-error';

export const router = createBrowserRouter([
  {
    element: <Layout />,
    errorElement: <RouteError />,
    children: [
      { index: true, lazy: () => import('@/pages/home/home-page') },
      { path: 'restaurants/:restaurantId/book', lazy: () => import('@/pages/book-table/book-table-page') },
      { path: 'my-reservations', lazy: () => import('@/pages/my-reservations/my-reservations-page') },
      { path: 'staff/reservations', lazy: () => import('@/pages/day-reservations/day-reservations-page') },
      { path: 'staff/setup', lazy: () => import('@/pages/shifts-and-tables/shifts-and-tables-page') },
      { path: '*', lazy: () => import('@/pages/not-found/not-found-page') },
    ],
  },
]);
