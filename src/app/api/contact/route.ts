import { deliverContact } from '@/lib/deliverContact';

/**
 * Where the contact form sends from a browser. A plain address and not a server action,
 * because an action's id changes with every build: a page opened before the site was updated
 * got a 404 for its Send (2026-12-29). This address stays the same.
 */
export async function POST(request: Request) {
  // Only from this site's own pages, as a server action checks by itself.
  const site = request.headers.get('sec-fetch-site');
  if (site && site !== 'same-origin') return new Response(null, { status: 403 });

  let data: FormData;
  try {
    data = await request.formData();
  } catch {
    return new Response(null, { status: 400 });
  }
  return Response.json(await deliverContact(data, request.headers));
}
