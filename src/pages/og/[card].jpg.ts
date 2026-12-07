/**
 * /og/<key>-<hash>.jpg: the share image for every page, group and featured
 * event, rendered at build time from the registry in utils/shareCards.ts.
 * Base.astro points og:image / twitter:image at these.
 */
import type { APIRoute, GetStaticPaths } from 'astro';
import { allShareCards, type ShareCard } from '../../utils/shareCards';
import { renderShareCard } from '../../utils/shareCardImage';

export const getStaticPaths: GetStaticPaths = () =>
  allShareCards().map(card => ({
    params: { card: card.path.replace(/^\/og\/|\.jpg$/g, '') },
    props: { card },
  }));

export const GET: APIRoute = async ({ props }) => {
  const jpeg = await renderShareCard((props as { card: ShareCard }).card);
  return new Response(new Uint8Array(jpeg), { headers: { 'Content-Type': 'image/jpeg' } });
};
