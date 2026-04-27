import { useQuery } from '@tanstack/react-query';
import axiosClient from '../../shared/api/axios-client.js';

/**
 * Hook que consulta el estado de una ejecución con polling cada 3s mientras esté en ejecución.
 * @param {string|null} executionId - UUID de la ejecución a consultar
 * @returns {import('@tanstack/react-query').UseQueryResult} Resultado de la query con datos de ejecución
 */
const useExecutionStatus = (executionId) => {
  return useQuery({
    queryKey: ['executions', executionId],
    queryFn: () => axiosClient.get(`/executions/${executionId}`),
    refetchInterval: (query) => {
      const status = query.state.data?.data?.status;
      return status === 'running' ? 3000 : false;
    },
    enabled: !!executionId,
  });
};

export default useExecutionStatus;
