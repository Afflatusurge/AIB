import type { APIRoute } from 'astro';
import { supabaseAdmin } from '../../lib/supabase';

export const prerender = false;

export const POST: APIRoute = async ({ request }) => {
  try {
    const body = await request.json();
    const title = String(body?.title || '').trim();
    const department = String(body?.department || '').trim();
    const summary = String(body?.summary || '').trim();
    const tools = Array.isArray(body?.tools)
      ? body.tools.map((t: unknown) => String(t).trim()).filter(Boolean).slice(0, 8)
      : [];
    const sourceUrl = body?.sourceUrl ? String(body.sourceUrl).trim() : null;
    const submitterEmail = body?.submitterEmail ? String(body.submitterEmail).trim().toLowerCase() : null;

    if (title.length < 10 || title.length > 140) {
      return new Response(JSON.stringify({ ok: false, error: 'Title must be between 10 and 140 characters.' }), {
        status: 400,
        headers: { 'Content-Type': 'application/json' },
      });
    }
    if (summary.length < 30 || summary.length > 4000) {
      return new Response(JSON.stringify({ ok: false, error: 'Please provide a brief Before → Now description (at least 30 characters).' }), {
        status: 400,
        headers: { 'Content-Type': 'application/json' },
      });
    }

    const db = supabaseAdmin();
    if (!db) {
      return new Response(
        JSON.stringify({
          ok: true,
          message: 'Submission received (local preview mode — configure Supabase keys to persist in production).',
        }),
        { status: 200, headers: { 'Content-Type': 'application/json' } }
      );
    }

    const { error } = await db.from('submissions').insert({
      title,
      department,
      tools,
      summary,
      source_url: sourceUrl,
      submitter_email: submitterEmail,
      status: 'pending',
    });

    if (error) {
      console.error('[api/submit] supabase error:', error.message);
      return new Response(JSON.stringify({ ok: false, error: 'Could not save submission right now.' }), {
        status: 500,
        headers: { 'Content-Type': 'application/json' },
      });
    }

    return new Response(
      JSON.stringify({ ok: true, message: 'Thank you! Your workflow is queued for editorial verification.' }),
      { status: 200, headers: { 'Content-Type': 'application/json' } }
    );
  } catch {
    return new Response(JSON.stringify({ ok: false, error: 'Invalid request body.' }), {
      status: 400,
      headers: { 'Content-Type': 'application/json' },
    });
  }
};
