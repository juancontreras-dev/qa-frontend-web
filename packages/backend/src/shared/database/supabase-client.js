const { createClient } = require('@supabase/supabase-js');

/**
 * Supabase client configured with service_role key for full DB access.
 * @type {import('@supabase/supabase-js').SupabaseClient}
 */
const supabase = createClient(
  process.env.SUPABASE_URL,
  process.env.SUPABASE_SERVICE_KEY
);

module.exports = { supabase };
