import type { APIRoute } from 'astro';
import { supabaseAdmin } from '../../lib/supabaseAdmin';

export const prerender = false;

const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), {
    status,
    headers: { 'Content-Type': 'application/json' },
  });

// Saves the logged-in user's name. The user comes from the session cookie (middleware).
export const POST: APIRoute = async ({ request, locals }) => {
  const user = locals.user;
  if (!user) return json({ error: 'unauthorized' }, 401);

  let body: any;
  try {
    body = await request.json();
  } catch {
    return json({ error: 'bad request' }, 400);
  }

  const fullName = typeof body?.fullName === 'string' ? body.fullName.trim() : '';
  if (!fullName || fullName.length > 80) return json({ error: 'bad request' }, 400);

  const { error } = await supabaseAdmin
    .from('profiles')
    .update({ full_name: fullName })
    .eq('id', user.id);

  if (error) return json({ error: 'server error' }, 500);
  return json({ ok: true });
};
