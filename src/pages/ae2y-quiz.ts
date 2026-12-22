import type { APIRoute } from 'astro';

export const prerender = false;

const forms = [
  'https://docs.google.com/forms/d/e/1FAIpQLSe_OJUTJCajiptN6k-N7lv_YOf3Z_u7to0ojkogZ9EuIs-cuQ/viewform',
  'https://docs.google.com/forms/d/e/1FAIpQLSf2TK_XAKGaKpPTsMo9u7AhOUQiF0je-YKPIGTkfiTdx46cUQ/viewform',
] as const;

export const GET: APIRoute = () => new Response(null, {
  status: 302,
  headers: {
    Location: forms[Math.random() < 0.5 ? 0 : 1],
    'Cache-Control': 'no-store',
    'X-Robots-Tag': 'noindex, nofollow',
  },
});
