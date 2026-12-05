import type { APIRoute } from 'astro';
import { supabaseAdmin } from '../../lib/supabase';

export const prerender = false;

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/i;

export const POST: APIRoute = async ({ request }) => {
  try {
    const body = await request.json();
    const email = String(body?.email || '').trim().toLowerCase();
    const sourcePage = String(body?.sourcePage || '/').slice(0, 120);

    if (!EMAIL_RE.test(email) || email.length > 254) {
      return new Response(JSON.stringify({ ok: false, error: 'Please enter a valid email address.' }), {
        status: 400,
        headers: { 'Content-Type': 'application/json' },
      });
    }

    const db = supabaseAdmin();
    if (!db) {
      return new Response(
        JSON.stringify({
          ok: true,
          message: "You're subscribed (local preview mode — configure Supabase keys to persist in production).",
        }),
        { status: 200, headers: { 'Content-Type': 'application/json' } }
      );
    }

    const { error } = await db
      .from('subscribers')
      .upsert(
        { email, source_page: sourcePage, status: 'active', updated_at: new Date().toISOString() },
        { onConflict: 'email' }
      );

    if (error) {
      console.error('[api/subscribe] supabase error:', error.message);
      return new Response(JSON.stringify({ ok: false, error: 'Could not save subscription right now.' }), {
        status: 500,
        headers: { 'Content-Type': 'application/json' },
      });
    }

    return new Response(
      JSON.stringify({ ok: true, message: "You're subscribed to the free Sunday digest." }),
      { status: 200, headers: { 'Content-Type': 'application/json' } }
    );
  } catch {
    return new Response(JSON.stringify({ ok: false, error: 'Invalid request body.' }), {
      status: 400,
      headers: { 'Content-Type': 'application/json' },
    });
  }
};
