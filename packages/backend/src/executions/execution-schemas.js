const { z } = require('zod');

/** @constant {string[]} Valid agent names for execution requests */
const VALID_AGENTS = [
  'frontend_findings',
  'accessibility',
  'security',
  'performance',
  'design_system'
];

/**
 * Zod schema for creating a new execution.
 * Validates targetUrl as HTTPS and agents as a non-empty array of valid agent names.
 */
const createExecutionSchema = z.object({
  targetUrl: z
    .string()
    .url('La URL debe tener un formato válido')
    .refine((url) => url.startsWith('https://'), {
      message: 'La URL debe usar el protocolo HTTPS'
    }),
  agents: z
    .array(
      z.enum(/** @type {[string, ...string[]]} */ (VALID_AGENTS), {
        errorMap: () => ({ message: 'Agente no válido' })
      })
    )
    .min(1, 'Debe seleccionar al menos un agente')
});

module.exports = { createExecutionSchema, VALID_AGENTS };
