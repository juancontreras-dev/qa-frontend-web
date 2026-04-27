import { useQuery } from '@tanstack/react-query';
import axiosClient from '../../shared/api/axios-client.js';

/**
 * Hook para obtener las ejecuciones de un dominio con paginación.
 * @param {string} domain - Dominio base a consultar
 * @param {Object} [pagination] - Opciones de paginación
 * @param {number} [pagination.limit=20] - Cantidad de resultados por página
 * @param {number} [pagination.offset=0] - Desplazamiento desde el inicio
 * @returns {import('@tanstack/react-query').UseQueryResult} Lista de ejecuciones paginada
 */
const useDomainExecutions = (domain, { limit = 20, offset = 0 } = {}) => {
  return useQuery({
    queryKey: ['domains', domain, 'executions', { limit, offset }],
    queryFn: () =>
      axiosClient.get(
        `/domains/${encodeURIComponent(domain)}/executions?limit=${limit}&offset=${offset}`
      ),
    enabled: !!domain,
  });
};

export default useDomainExecutions;
