/**
 * The senior pastor, as the prayer button and prayer popup show him: one
 * place for his name, title and photo (the photo from team.json, synced from
 * Planning Center, with a fixed fallback).
 */
import teamData from '../data/team.json';

const SLUG = 'andrew_coffield';

export const PASTOR = {
  name: 'Andrew Coffield',
  title: 'Senior Pastor',
  photo: ((teamData as { team?: { slug: string; image?: string }[] }).team || [])
    .find((m) => m.slug === SLUG)?.image || `/team/${SLUG}.jpg`,
} as const;
