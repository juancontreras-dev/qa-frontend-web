import { useMutation, useQueryClient } from '@tanstack/react-query';
import axiosClient from '../../shared/api/axios-client.js';

/**
 * Hook de mutación para iniciar una nueva ejecución de auditoría.
 * Realiza POST /executions e invalida queries relacionadas al completar.
 * @returns {import('@tanstack/react-query').UseMutationResult} Resultado de la mutación
 */
const useStartExecution = () => {
  const queryClient = useQueryClient();

  return useMutation({
    /**
     * @param {{targetUrl: string, agents: string[]}} payload - Datos de la ejecución
     * @returns {Promise<Object>} Respuesta de la API
     */
    mutationFn: (payload) => axiosClient.post('/executions', payload),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['executions'] });
    },
  });
};

export default useStartExecution;
