// sptd-notify: emails David when a new spot is waiting for approval.
// Called by the SPTD app straight after a spot is sent. Verify JWT: ON.
// Secrets (already set for Carbonography): RESEND_API_KEY, NOTIFY_EMAIL, optional NOTIFY_FROM.
import { createClient } from 'npm:@supabase/supabase-js@2';

const ORIGINS = (Deno.env.get('SPTD_ORIGINS') || 'https://www.sptd.uk,https://sptd.uk,http://localhost:8001').split(',');

function cors(req: Request) {
  const o = req.headers.get('origin') || '';
  return {
    'Access-Control-Allow-Origin': ORIGINS.includes(o) ? o : ORIGINS[0],
    'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
    'Access-Control-Allow-Methods': 'POST, OPTIONS',
    Vary: 'Origin',
  };
}
const esc = (s: unknown) => String(s ?? '').replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]!));

Deno.serve(async (req) => {
  const headers = { ...cors(req), 'Content-Type': 'application/json' };
  if (req.method === 'OPTIONS') return new Response('ok', { headers });
  const reply = (body: unknown, status = 200) => new Response(JSON.stringify(body), { status, headers });

  try {
    const url = Deno.env.get('SUPABASE_URL')!;
    const admin = createClient(url, Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!);
    const jwt = (req.headers.get('authorization') || '').replace(/^Bearer\s+/i, '');
    const { data: { user } } = await admin.auth.getUser(jwt);
    if (!user) return reply({ error: 'Sign in first' }, 401);

    const { id } = await req.json().catch(() => ({}));
    if (!id) return reply({ error: 'Missing id' }, 400);

    // Only the spotter's own new spot, and only one email per spot.
    const { data: spot } = await admin.from('sptd_spots')
      .update({ notified_at: new Date().toISOString() })
      .eq('id', id).eq('user_id', user.id).eq('status', 'pending').is('notified_at', null)
      .select('*').maybeSingle();
    if (!spot) return reply({ ok: true, skipped: true });

    const key = Deno.env.get('RESEND_API_KEY');
    const to = Deno.env.get('NOTIFY_EMAIL');
    if (!key || !to) return reply({ ok: true, emailed: false });

    const { data: prof } = await admin.from('sptd_profiles').select('username').eq('user_id', user.id).maybeSingle();
    const { data: signed } = await admin.storage.from('sptd-spots').createSignedUrls(spot.photos, 60 * 60 * 24 * 3);
    const pics = (signed || []).map((s) => `<img src="${esc(s.signedUrl)}" width="280" style="border-radius:8px;margin:0 6px 6px 0">`).join('');
    const { count } = await admin.from('sptd_spots').select('id', { count: 'exact', head: true }).eq('status', 'pending');

    const html = `
      <h2 style="margin:0 0 4px">${esc(spot.make)} ${esc(spot.model)}</h2>
      <p style="margin:0 0 12px;color:#555">${esc(spot.area)} · by @${esc(prof?.username || '?')} · ${spot.car_slug ? 'in the Collection' : '<b>not in the list yet</b>'}</p>
      ${spot.caption ? `<p>"${esc(spot.caption)}"</p>` : ''}
      <div>${pics}</div>
      <p><a href="https://www.sptd.uk/#review" style="background:#00F0FF;color:#000;padding:10px 16px;border-radius:8px;text-decoration:none;font-weight:bold">Review it</a></p>
      <p style="color:#888">${count ?? 1} waiting in total.</p>`;

    const r = await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: { Authorization: `Bearer ${key}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({
        from: Deno.env.get('NOTIFY_FROM') || 'SPTD <onboarding@resend.dev>',
        to: [to],
        subject: `New spot: ${spot.make} ${spot.model} in ${spot.area}`,
        html,
      }),
    });
    if (!r.ok) console.log('resend failed', r.status, await r.text());
    return reply({ ok: true, emailed: r.ok });
  } catch (e) {
    console.log('sptd-notify error', e);
    return reply({ error: 'Something went wrong' }, 500);
  }
});
