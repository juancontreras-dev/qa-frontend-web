import { useQuery } from '@tanstack/react-query';
import axiosClient from '../../shared/api/axios-client.js';

/**
 * Hook para obtener la lista de todos los dominios auditados.
 * @returns {import('@tanstack/react-query').UseQueryResult} Lista de dominios
 */
const useDomains = () => {
  return useQuery({
    queryKey: ['domains'],
    queryFn: () => axiosClient.get('/domains'),
  });
};

export default useDomains;
