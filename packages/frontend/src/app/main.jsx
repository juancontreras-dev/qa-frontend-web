import React from 'react';
import ReactDOM from 'react-dom/client';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import '@seguros-bolivar/ui-bundle/dist/sb-ui-seguros-bolivar.min.css';
import '@seguros-bolivar/ui-bundle/dist/sb-ui-seguros-bolivar.min.js';
import App from './App.jsx';

/**
 * Cliente de React Query configurado para la aplicación.
 * @type {QueryClient}
 */
const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      retry: 1,
      refetchOnWindowFocus: false,
    },
  },
});

ReactDOM.createRoot(document.getElementById('root')).render(
  <React.StrictMode>
    <QueryClientProvider client={queryClient}>
      <App />
    </QueryClientProvider>
  </React.StrictMode>
);
