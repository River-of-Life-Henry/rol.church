/** /social/calendar/<yyyy-mm>/<file>.jpg: one Facebook calendar graphic, drawn at build time (docs/social-calendar.md). */
import type { APIRoute, GetStaticPaths } from 'astro';
import { CALENDAR_GRAPHICS, graphicFile } from '../../../../utils/calendarGraphics';
import { calendarGraphicFile } from '../../../../utils/calendarGraphicImage';
import { printMonthKeys } from '../../../../utils/printCalendar';

export const getStaticPaths: GetStaticPaths = () => printMonthKeys().flatMap(month =>
  CALENDAR_GRAPHICS.map(g => ({ params: { month, graphic: graphicFile(month, g.id) }, props: { id: g.id } })));

export const GET: APIRoute = async ({ params, props }) =>
  new Response(new Uint8Array(await calendarGraphicFile(params.month!, props.id as string, 'jpg')), { headers: { 'Content-Type': 'image/jpeg' } });
