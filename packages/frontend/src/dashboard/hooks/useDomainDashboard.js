import { useQuery } from '@tanstack/react-query';
import axiosClient from '../../shared/api/axios-client.js';

/**
 * Hook para obtener datos agregados del dashboard de un dominio.
 * Usa staleTime de 60s para evitar refetches innecesarios.
 * @param {string} domain - Dominio base a consultar
 * @returns {import('@tanstack/react-query').UseQueryResult} Datos del dashboard
 */
const useDomainDashboard = (domain) => {
  return useQuery({
    queryKey: ['domains', domain, 'dashboard'],
    queryFn: () => axiosClient.get(`/domains/${encodeURIComponent(domain)}/dashboard`),
    enabled: !!domain,
    staleTime: 60_000,
  });
};

export default useDomainDashboard;
