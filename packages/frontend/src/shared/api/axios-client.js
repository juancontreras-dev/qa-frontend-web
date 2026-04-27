import axios from 'axios';

/**
 * Instancia de Axios preconfigurada para comunicación con la API.
 * Base URL apunta a /api/v1/ y los interceptores extraen data y manejan errores.
 * @type {import('axios').AxiosInstance}
 */
const axiosClient = axios.create({
  baseURL: '/api/v1/',
  headers: {
    'Content-Type': 'application/json',
  },
});

axiosClient.interceptors.response.use(
  (response) => response.data,
  (error) => {
    const message =
      error.response?.data?.error?.message || error.message || 'Error de conexión';
    return Promise.reject(new Error(message));
  }
);

export default axiosClient;
