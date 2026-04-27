/**
 * Migration: Create audit platform tables.
 * Tables: domains, executions, agent_results, findings.
 * @type {import('node-pg-migrate').MigrationBuilder}
 */

/**
 * Apply migration — create all audit tables and indices.
 * @param {import('node-pg-migrate').MigrationBuilder} pgm
 */
exports.up = (pgm) => {
  pgm.createTable('domains', {
    base_domain: { type: 'text', primaryKey: true },
    first_seen: {
      type: 'timestamptz',
      notNull: true,
      default: pgm.func('NOW()')
    },
    last_seen: {
      type: 'timestamptz',
      notNull: true,
      default: pgm.func('NOW()')
    },
    execution_count: {
      type: 'integer',
      notNull: true,
      default: 0
    }
  });

  pgm.createTable('executions', {
    id: {
      type: 'uuid',
      primaryKey: true,
      default: pgm.func('gen_random_uuid()')
    },
    base_domain: {
      type: 'text',
      notNull: true,
      references: 'domains(base_domain)'
    },
    target_url: { type: 'text', notNull: true },
    status: {
      type: 'text',
      notNull: true,
      default: 'pending',
      check: "status IN ('pending', 'running', 'completed', 'failed')"
    },
    agents_requested: { type: 'text[]', notNull: true },
    discovered_pages: {
      type: 'jsonb',
      default: "'[]'::jsonb"
    },
    tech_stack: {
      type: 'jsonb',
      default: "'{}'::jsonb"
    },
    screenshots: {
      type: 'jsonb',
      default: "'[]'::jsonb"
    },
    global_score: { type: 'numeric(5,2)' },
    created_at: {
      type: 'timestamptz',
      notNull: true,
      default: pgm.func('NOW()')
    },
    completed_at: { type: 'timestamptz' }
  });

  pgm.createIndex('executions', 'base_domain', { name: 'idx_executions_domain' });
  pgm.createIndex('executions', [{ name: 'created_at', sort: 'DESC' }], {
    name: 'idx_executions_created'
  });

  pgm.createTable('agent_results', {
    id: {
      type: 'uuid',
      primaryKey: true,
      default: pgm.func('gen_random_uuid()')
    },
    execution_id: {
      type: 'uuid',
      notNull: true,
      references: 'executions(id)',
      onDelete: 'CASCADE'
    },
    agent_name: {
      type: 'text',
      notNull: true,
      check: "agent_name IN ('frontend_findings', 'accessibility', 'security', 'performance', 'design_system')"
    },
    status: {
      type: 'text',
      notNull: true,
      default: 'pending',
      check: "status IN ('pending', 'running', 'completed', 'failed')"
    },
    agent_score: { type: 'numeric(5,2)' },
    summary: {
      type: 'jsonb',
      default: "'{}'::jsonb"
    },
    error_message: { type: 'text' },
    started_at: { type: 'timestamptz' },
    completed_at: { type: 'timestamptz' }
  });

  pgm.addConstraint('agent_results', 'agent_results_execution_agent_unique', {
    unique: ['execution_id', 'agent_name']
  });

  pgm.createIndex('agent_results', 'execution_id', {
    name: 'idx_agent_results_execution'
  });

  pgm.createTable('findings', {
    id: {
      type: 'uuid',
      primaryKey: true,
      default: pgm.func('gen_random_uuid()')
    },
    agent_result_id: {
      type: 'uuid',
      notNull: true,
      references: 'agent_results(id)',
      onDelete: 'CASCADE'
    },
    finding_id: { type: 'text', notNull: true },
    severity: {
      type: 'text',
      notNull: true,
      check: "severity IN ('critical', 'high', 'medium', 'low', 'informative')"
    },
    description: { type: 'text', notNull: true },
    page_url: { type: 'text' },
    recommendation: { type: 'text' },
    metadata: {
      type: 'jsonb',
      default: "'{}'::jsonb"
    }
  });

  pgm.createIndex('findings', 'agent_result_id', {
    name: 'idx_findings_agent_result'
  });
  pgm.createIndex('findings', 'severity', {
    name: 'idx_findings_severity'
  });
};

/**
 * Rollback migration — drop all audit tables in reverse order.
 * @param {import('node-pg-migrate').MigrationBuilder} pgm
 */
exports.down = (pgm) => {
  pgm.dropTable('findings', { ifExists: true, cascade: true });
  pgm.dropTable('agent_results', { ifExists: true, cascade: true });
  pgm.dropTable('executions', { ifExists: true, cascade: true });
  pgm.dropTable('domains', { ifExists: true, cascade: true });
};
