import { createClient, type SupabaseClient } from '@supabase/supabase-js';

function resolveEnv(name: string): string {
  const astroEnv: Record<string, string | undefined> = {
    SUPABASE_URL: import.meta.env.SUPABASE_URL,
    PUBLIC_SUPABASE_URL: import.meta.env.PUBLIC_SUPABASE_URL,
    SUPABASE_PUBLISHABLE_KEY: import.meta.env.SUPABASE_PUBLISHABLE_KEY,
    PUBLIC_SUPABASE_PUBLISHABLE_KEY: import.meta.env.PUBLIC_SUPABASE_PUBLISHABLE_KEY,
    SUPABASE_ANON_KEY: import.meta.env.SUPABASE_ANON_KEY,
    SUPABASE_SECRET_KEY: import.meta.env.SUPABASE_SECRET_KEY,
    SUPABASE_SERVICE_ROLE_KEY: import.meta.env.SUPABASE_SERVICE_ROLE_KEY,
  };
  return astroEnv[name] || (globalThis as any)?.process?.env?.[name] || '';
}

export function getSupabaseUrl(): string {
  return (resolveEnv('SUPABASE_URL') || resolveEnv('PUBLIC_SUPABASE_URL')).trim().replace(/\/+$/, '');
}

export function getServiceRoleKey(): string {
  return (resolveEnv('SUPABASE_SECRET_KEY') || resolveEnv('SUPABASE_SERVICE_ROLE_KEY')).trim();
}

export function isSupabaseAdminConfigured(): boolean {
  return Boolean(getSupabaseUrl() && getServiceRoleKey());
}

let adminClient: SupabaseClient | null = null;

export function supabaseAdmin(): SupabaseClient | null {
  if (!isSupabaseAdminConfigured()) return null;
  if (adminClient) return adminClient;
  adminClient = createClient(getSupabaseUrl(), getServiceRoleKey(), {
    auth: { persistSession: false, autoRefreshToken: false },
    global: { headers: { 'X-Client-Info': 'aiandbusiness/v3' } },
  });
  return adminClient;
}
