import type { APIRoute } from 'astro';
import { supabaseAdmin } from '../../lib/supabaseAdmin';

export const prerender = false;

const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), {
    status,
    headers: { 'Content-Type': 'application/json' },
  });

// Newsletter sign-up from the footer. Saves the email in the `subscribers` table.
export const POST: APIRoute = async ({ request }) => {
  let body: any;
  try {
    body = await request.json();
  } catch {
    return json({ error: 'bad request' }, 400);
  }

  // Spam trap: real people leave this empty. Pretend it worked.
  if (typeof body?.website === 'string' && body.website.trim() !== '') return json({ ok: true });

  const email = typeof body?.email === 'string' ? body.email.trim().toLowerCase() : '';
  if (email.length > 254 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    return json({ error: 'invalid email' }, 400);
  }
  const lang = body?.lang === 'he' ? 'he' : 'en';

  const { error } = await supabaseAdmin
    .from('subscribers')
    .insert({ email, lang, source: 'footer' });

  // 23505 = already subscribed. Treat as success (don't reveal who is on the list).
  if (error && error.code !== '23505') return json({ error: 'server error' }, 500);

  return json({ ok: true });
};
