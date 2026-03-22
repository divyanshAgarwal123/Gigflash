const { createClient } = require('@supabase/supabase-js');

/**
 * Creates and exports the Supabase admin client.
 * Uses the service role key for server-side operations
 * that bypass Row Level Security.
 * @returns {import('@supabase/supabase-js').SupabaseClient} Supabase client instance
 */
const supabaseAdmin = createClient(
  process.env.SUPABASE_URL,
  process.env.SUPABASE_SERVICE_ROLE_KEY,
  {
    auth: {
      autoRefreshToken: false,
      persistSession: false,
    },
  }
);

/**
 * Creates a Supabase client scoped to a user's JWT.
 * Used for operations that should respect RLS policies.
 * @param {string} accessToken - The user's JWT access token
 * @returns {import('@supabase/supabase-js').SupabaseClient} User-scoped Supabase client
 */
const createUserClient = (accessToken) => {
  return createClient(
    process.env.SUPABASE_URL,
    process.env.SUPABASE_ANON_KEY,
    {
      global: {
        headers: {
          Authorization: `Bearer ${accessToken}`,
        },
      },
    }
  );
};

module.exports = { supabaseAdmin, createUserClient };
