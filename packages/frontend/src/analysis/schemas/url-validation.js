import { z } from 'zod';

/**
 * Esquema Zod para validación de URL objetivo.
 * Requiere protocolo HTTPS y formato de URL válido.
 * @type {import('zod').ZodString}
 */
export const urlSchema = z
  .string()
  .url('La URL debe tener un formato válido')
  .refine((url) => url.startsWith('https://'), {
    message: 'La URL debe usar el protocolo HTTPS',
  });

/**
 * Valida una URL contra el esquema definido.
 * @param {string} url - URL a validar
 * @returns {{success: boolean, data?: string, error?: string}} Resultado de la validación
 */
export const validateUrl = (url) => {
  const result = urlSchema.safeParse(url);
  if (result.success) {
    return { success: true, data: result.data };
  }
  return { success: false, error: result.error.issues[0]?.message || 'URL inválida' };
};
