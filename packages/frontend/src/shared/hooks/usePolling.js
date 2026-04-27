import { useQuery } from '@tanstack/react-query';

/**
 * Hook genérico de polling basado en React Query refetchInterval.
 * Consulta periódicamente mientras se cumpla la condición shouldPoll.
 * @param {Object} options
 * @param {string[]} options.queryKey - Clave de la query para React Query
 * @param {Function} options.queryFn - Función que ejecuta la petición
 * @param {Function} options.shouldPoll - Función que recibe la query y retorna boolean
 * @param {number} [options.interval=3000] - Intervalo de polling en milisegundos
 * @param {boolean} [options.enabled=true] - Si la query está habilitada
 * @returns {import('@tanstack/react-query').UseQueryResult} Resultado de la query
 */
const usePolling = ({ queryKey, queryFn, shouldPoll, interval = 3000, enabled = true }) => {
  return useQuery({
    queryKey,
    queryFn,
    refetchInterval: (query) => (shouldPoll(query) ? interval : false),
    enabled,
  });
};

export default usePolling;
