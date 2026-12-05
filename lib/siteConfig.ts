// Single source of truth for URLs and shared metadata.
export const SITE_URL = (process.env.NEXT_PUBLIC_SITE_URL || 'https://www.tkdloverspak.com').replace(/\/$/, '');

export const API_URL = (
  process.env.NEXT_PUBLIC_API_URL || 'https://team-kabirians-backend-9d66333bf7f0.herokuapp.com/api/v1'
).replace(/\/$/, '');

export const SITE_NAME = 'Team Kabirians Taekwondo';
export const OG_IMAGE = {
  url: '/assets/team-kabirians-full.png',
  width: 1200,
  height: 630,
  alt: 'Team Kabirians Taekwondo & Pakistan Taekwondo Lovers',
};

export const WHATSAPP_NUMBER = '923017937965';
