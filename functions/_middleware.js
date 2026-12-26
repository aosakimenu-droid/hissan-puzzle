// Count only public sitemap reads. These categories describe the advertised client,
// not a verified identity. Neither raw user agents nor request URLs go into D1.
const files = new Set(['/sitemap-index.xml', '/sitemap.xml', '/worksheets.xml', '/sitemap.txt']);

function category(agent) {
  if (/Google-InspectionTool/i.test(agent)) return 'inspection';
  if (/Googlebot/i.test(agent)) return 'googlebot';
  if (/GoogleOther|Google-Site-Verification|GoogleProducer|Google-Read-Aloud/i.test(agent)) return 'other-google';
  if (/bingbot/i.test(agent)) return 'bingbot';
  return 'other';
}

async function count(db, file, agent, status) {
  await db.batch([
    db.prepare(`INSERT INTO sitemap_fetches(day,file,agent,status) VALUES (date('now','+9 hours'),?,?,?)
      ON CONFLICT(day,file,agent,status) DO UPDATE SET hits = hits + 1`).bind(file, agent, status),
    db.prepare("DELETE FROM sitemap_fetches WHERE day < date('now','+9 hours','-29 days')"),
  ]);
}

export async function onRequest(context) {
  const {request, env} = context;
  const {hostname, pathname} = new URL(request.url);
  if (hostname !== 'hissan-puzzle.pages.dev' || request.method !== 'GET' ||
      !files.has(pathname) || !env.LEARNING_DB) return context.next();
  const agent = category(request.headers.get('user-agent') || '');
  let status = 500;
  try {
    const response = await context.next();
    status = response.status;
    return response;
  } finally {
    // The original static response is returned unchanged, even if logging fails.
    context.waitUntil(count(env.LEARNING_DB, pathname, agent, status).catch(() => {}));
  }
}
