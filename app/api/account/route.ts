// Deleting an account. The one thing the site's server does for accounts:
// only the secret key may remove a user, and the browser must never hold it.

import { createClient } from "@supabase/supabase-js";

export async function DELETE(request: Request) {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const secret = process.env.SUPABASE_SECRET_KEY;
  // A copy of the site without accounts has nothing here.
  if (!url || !secret) return new Response(null, { status: 404 });

  const token = /^Bearer (.+)$/i.exec(request.headers.get("authorization") ?? "")?.[1];
  if (!token) return new Response(null, { status: 401 });

  const admin = createClient(url, secret, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
  // Who the caller is comes from their own session, checked by Supabase, and
  // from nothing they could write into the request themselves.
  const { data, error } = await admin.auth.getUser(token);
  if (error || !data.user) return new Response(null, { status: 401 });

  // The profile and the rounds go with the user: both are tied to it in the database.
  const { error: failed } = await admin.auth.admin.deleteUser(data.user.id);
  if (failed) return new Response(null, { status: 500 });
  return new Response(null, { status: 204 });
}
