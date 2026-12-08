import { createBrowserRouter, RouterProvider } from 'react-router';
import { Layout } from './components/Layout';
import { ImportPage } from './pages/ImportPage';
import { NotFoundPage } from './pages/NotFoundPage';
import { WorkoutDetailPage } from './pages/WorkoutDetailPage';
import { WorkoutListPage } from './pages/WorkoutListPage';

const router = createBrowserRouter([
  {
    element: <Layout />,
    children: [
      { path: '/', element: <WorkoutListPage /> },
      { path: '/import', element: <ImportPage /> },
      { path: '/workouts/:id', element: <WorkoutDetailPage /> },
      { path: '*', element: <NotFoundPage /> },
    ],
  },
]);

export function App() {
  return <RouterProvider router={router} />;
}
