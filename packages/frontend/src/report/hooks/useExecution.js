import { useQuery } from '@tanstack/react-query';
import axiosClient from '../../shared/api/axios-client.js';

/**
 * Hook para obtener los datos completos de una ejecución por su ID.
 * @param {string} executionId - UUID de la ejecución
 * @returns {import('@tanstack/react-query').UseQueryResult} Resultado con datos de la ejecución
 */
const useExecution = (executionId) => {
  return useQuery({
    queryKey: ['executions', executionId],
    queryFn: () => axiosClient.get(`/executions/${executionId}`),
    enabled: !!executionId,
  });
};

export default useExecution;
