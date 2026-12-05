import type { APIRoute } from 'astro';
import { supabaseAdmin } from '../../lib/supabase';

export const prerender = false;

export const POST: APIRoute = async ({ request }) => {
  try {
    const body = await request.json();
    const slug = String(body?.slug || '').trim().toLowerCase();
    if (!/^[a-z0-9-]{3,120}$/.test(slug)) {
      return new Response(JSON.stringify({ ok: false, error: 'Invalid slug' }), {
        status: 400,
        headers: { 'Content-Type': 'application/json' },
      });
    }

    const db = supabaseAdmin();
    if (!db) {
      return new Response(JSON.stringify({ ok: true, count: 1 }), {
        status: 200,
        headers: { 'Content-Type': 'application/json' },
      });
    }

    const { data: existing } = await db
      .from('use_case_upvotes')
      .select('count')
      .eq('slug', slug)
      .maybeSingle();

    const nextCount = (existing?.count || 0) + 1;
    const { error } = await db
      .from('use_case_upvotes')
      .upsert({ slug, count: nextCount, updated_at: new Date().toISOString() }, { onConflict: 'slug' });

    if (error) {
      return new Response(JSON.stringify({ ok: false, error: 'Could not record vote' }), {
        status: 500,
        headers: { 'Content-Type': 'application/json' },
      });
    }

    return new Response(JSON.stringify({ ok: true, count: nextCount }), {
      status: 200,
      headers: { 'Content-Type': 'application/json' },
    });
  } catch {
    return new Response(JSON.stringify({ ok: false, error: 'Invalid request' }), {
      status: 400,
      headers: { 'Content-Type': 'application/json' },
    });
  }
};
