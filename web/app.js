// ============================================================
// SocioPost — premium SPA (Postly design) wired to the live API.
// ============================================================
const I = {
  grid:'<path d="M3 3h7v7H3zM14 3h7v7h-7zM14 14h7v7h-7zM3 14h7v7H3z"/>',
  at:'<circle cx="12" cy="12" r="4"/><path d="M16 8v5a3 3 0 0 0 6 0v-1a10 10 0 1 0-4 8"/>',
  edit:'<path d="M12 20h9"/><path d="M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4z"/>',
  calendar:'<rect x="3" y="4" width="18" height="18" rx="2"/><path d="M16 2v4M8 2v4M3 10h18"/>',
  clock:'<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',
  file:'<path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><path d="M14 2v6h6"/>',
  check:'<path d="M20 6 9 17l-5-5"/>',
  checkCircle:'<circle cx="12" cy="12" r="9"/><path d="m8.5 12.5 2.5 2.5 4.5-5"/>',
  spark:'<path d="M12 3v4M12 17v4M3 12h4M17 12h4M6 6l2.5 2.5M15.5 15.5 18 18M18 6l-2.5 2.5M8.5 15.5 6 18"/><circle cx="12" cy="12" r="2.4"/>',
  image:'<rect x="3" y="3" width="18" height="18" rx="2"/><circle cx="8.5" cy="8.5" r="1.6"/><path d="m21 15-5-5L5 21"/>',
  chart:'<path d="M3 3v18h18"/><path d="M7 15l3-4 3 3 4-6"/>',
  folder:'<path d="M3 7a2 2 0 0 1 2-2h4l2 2h8a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/>',
  settings:'<circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.6 1.6 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.6 1.6 0 0 0-2.7 1.1V21a2 2 0 0 1-4 0v-.1a1.6 1.6 0 0 0-2.7-1.1l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1A1.6 1.6 0 0 0 4.6 15H4.5a2 2 0 0 1 0-4h.1a1.6 1.6 0 0 0 1.1-2.7l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.6 1.6 0 0 0 2.7-1.1V4.5a2 2 0 0 1 4 0v.1a1.6 1.6 0 0 0 2.7 1.1l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.6 1.6 0 0 0 1.1 2.7h.1a2 2 0 0 1 0 4h-.1a1.6 1.6 0 0 0-1.4 1z"/>',
  users:'<path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M23 21v-2a4 4 0 0 0-3-3.9M16 3.1a4 4 0 0 1 0 7.8"/>',
  card:'<rect x="2" y="5" width="20" height="14" rx="2"/><path d="M2 10h20"/>',
  shield:'<path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/>',
  bolt:'<path d="M13 2 4 14h7l-1 8 9-12h-7z"/>',
  plus:'<path d="M12 5v14M5 12h14"/>',
  search:'<circle cx="11" cy="11" r="7"/><path d="m21 21-4.3-4.3"/>',
  bell:'<path d="M18 8a6 6 0 1 0-12 0c0 7-3 9-3 9h18s-3-2-3-9"/><path d="M13.7 21a2 2 0 0 1-3.4 0"/>',
  moon:'<path d="M21 12.8A9 9 0 1 1 11.2 3 7 7 0 0 0 21 12.8z"/>',
  sun:'<circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4"/>',
  dots:'<circle cx="5" cy="12" r="1.4"/><circle cx="12" cy="12" r="1.4"/><circle cx="19" cy="12" r="1.4"/>',
  x:'<path d="M18 6 6 18M6 6l12 12"/>',
  copy:'<rect x="9" y="9" width="12" height="12" rx="2"/><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"/>',
  trash:'<path d="M3 6h18M19 6l-1 14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 6M8 6V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"/>',
  refresh:'<path d="M3 12a9 9 0 0 1 15-6.7L21 8M21 3v5h-5M21 12a9 9 0 0 1-15 6.7L3 16M3 21v-5h5"/>',
  download:'<path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4M7 10l5 5 5-5M12 15V3"/>',
  eye:'<path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7-10-7-10-7z"/><circle cx="12" cy="12" r="3"/>',
  heart:'<path d="M20.8 5.6a5 5 0 0 0-7-.4l-.8.8-.8-.8a5 5 0 1 0-7 7l.8.8L12 21l6.9-7 .8-.8a5 5 0 0 0 .1-6.6z"/>',
  message:'<path d="M21 11.5a8 8 0 0 1-11.6 7.1L3 21l2.4-6.4A8 8 0 1 1 21 11.5z"/>',
  send:'<path d="M22 2 11 13M22 2l-7 20-4-9-9-4z"/>',
  external:'<path d="M15 3h6v6M10 14 21 3M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6"/>',
  key:'<circle cx="7.5" cy="15.5" r="4.5"/><path d="m10.7 12.3 9.3-9.3M17 5l3 3M14 8l3 3"/>',
  arrowR:'<path d="M5 12h14M13 5l7 7-7 7"/>',
  arrowUp:'<path d="M12 19V5M6 11l6-6 6 6"/>',
  arrowDown:'<path d="M12 5v14M18 13l-6 6-6-6"/>',
  layers:'<path d="m12 2 9 5-9 5-9-5z"/><path d="m3 12 9 5 9-5M3 17l9 5 9-5"/>',
  globe:'<circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3a14 14 0 0 1 0 18 14 14 0 0 1 0-18z"/>',
  key:'<circle cx="7.5" cy="15.5" r="4.5"/><path d="m10.5 12.5 8-8M17 7l2 2M15 9l2 2"/>',
  link:'<path d="M9 15l6-6M10.5 5.5 12 4a5 5 0 0 1 7 7l-1.5 1.5M13.5 18.5 12 20a5 5 0 0 1-7-7l1.5-1.5"/>',
  lock:'<rect x="4" y="11" width="16" height="10" rx="2"/><path d="M8 11V7a4 4 0 0 1 8 0v4"/>',
  logout:'<path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4M16 17l5-5-5-5M21 12H9"/>',
  gift:'<path d="M20 12v9H4v-9M2 7h20v5H2zM12 22V7M12 7H7.5a2.5 2.5 0 0 1 0-5C11 2 12 7 12 7zM12 7h4.5a2.5 2.5 0 0 0 0-5C13 2 12 7 12 7z"/>',
  menu:'<path d="M3 12h18M3 6h18M3 18h18"/>',
  target:'<circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="5"/><circle cx="12" cy="12" r="1"/>',
  info:'<circle cx="12" cy="12" r="9"/><path d="M12 16v-4M12 8h.01"/>',
  alert:'<path d="M12 9v4M12 17h.01"/><path d="M10.3 3.9 1.8 18a2 2 0 0 0 1.7 3h17a2 2 0 0 0 1.7-3L13.7 3.9a2 2 0 0 0-3.4 0z"/>',
  hash:'<path d="M4 9h16M4 15h16M10 3 8 21M16 3l-2 18"/>',
  wand:'<path d="m15 4 1 1M20 9l1 1M3 21l9-9M14 7l3 3M12.5 5.5 6 12l-3-3 6.5-6.5a1.4 1.4 0 0 1 2 0l.5.5a1.4 1.4 0 0 1 0 2z"/><path d="M18 2.5 19.5 4M22 6l-1.5 1.5M18 11l1.5 1.5"/>',
};
function ic(n, cls='ico'){ return `<svg class="${cls}" viewBox="0 0 24 24">${I[n]||''}</svg>`; }

const BRAND = {
  ig:{name:'Instagram',bg:'radial-gradient(circle at 30% 107%,#fdf497 0%,#fdf497 5%,#fd5949 45%,#d6249f 60%,#285AEB 90%)',svg:'<path fill="#fff" d="M12 2.2c3.2 0 3.6 0 4.8.07 1.2.05 1.8.25 2.2.42.56.22.96.48 1.38.9.42.42.68.82.9 1.38.17.4.37 1 .42 2.2.06 1.2.07 1.6.07 4.8s0 3.6-.07 4.8c-.05 1.2-.25 1.8-.42 2.2-.22.56-.48.96-.9 1.38-.42.42-.82.68-1.38.9-.4.17-1 .37-2.2.42-1.2.06-1.6.07-4.8.07s-3.6 0-4.8-.07c-1.2-.05-1.8-.25-2.2-.42a3.7 3.7 0 0 1-1.38-.9 3.7 3.7 0 0 1-.9-1.38c-.17-.4-.37-1-.42-2.2C2.2 15.6 2.2 15.2 2.2 12s0-3.6.07-4.8c.05-1.2.25-1.8.42-2.2.22-.56.48-.96.9-1.38.42-.42.82-.68 1.38-.9.4-.17 1-.37 2.2-.42C8.4 2.2 8.8 2.2 12 2.2m0 1.98c-3.14 0-3.5.01-4.74.07-.9.04-1.38.2-1.7.32-.43.17-.74.37-1.06.69-.32.32-.52.63-.69 1.06-.12.32-.28.8-.32 1.7-.06 1.24-.07 1.6-.07 4.74s.01 3.5.07 4.74c.04.9.2 1.38.32 1.7.17.43.37.74.69 1.06.32.32.63.52 1.06.69.32.12.8.28 1.7.32 1.24.06 1.6.07 4.74.07s3.5-.01 4.74-.07c.9-.04 1.38-.2 1.7-.32.43-.17.74-.37 1.06-.69.32-.32.52-.63.69-1.06.12-.32.28-.8.32-1.7.06-1.24.07-1.6.07-4.74s-.01-3.5-.07-4.74c-.04-.9-.2-1.38-.32-1.7a2.85 2.85 0 0 0-.69-1.06 2.85 2.85 0 0 0-1.06-.69c-.32-.12-.8-.28-1.7-.32-1.24-.06-1.6-.07-4.74-.07m0 3.37a4.45 4.45 0 1 1 0 8.9 4.45 4.45 0 0 1 0-8.9m0 7.34a2.89 2.89 0 1 0 0-5.78 2.89 2.89 0 0 0 0 5.78m5.66-7.56a1.04 1.04 0 1 1-2.08 0 1.04 1.04 0 0 1 2.08 0"/>'},
  fb:{name:'Facebook',bg:'#1877F2',svg:'<path fill="#fff" d="M22 12a10 10 0 1 0-11.56 9.88v-6.99H7.9V12h2.54V9.8c0-2.5 1.49-3.89 3.77-3.89 1.1 0 2.24.2 2.24.2v2.46h-1.26c-1.24 0-1.63.77-1.63 1.56V12h2.78l-.44 2.89h-2.34v6.99A10 10 0 0 0 22 12"/>'},
  li:{name:'LinkedIn',bg:'#0A66C2',svg:'<path fill="#fff" d="M20.45 20.45h-3.56v-5.57c0-1.33-.02-3.04-1.85-3.04-1.86 0-2.14 1.45-2.14 2.94v5.67H9.35V9h3.41v1.56h.05c.47-.9 1.64-1.85 3.37-1.85 3.6 0 4.27 2.37 4.27 5.46zM5.34 7.43a2.07 2.07 0 1 1 0-4.14 2.07 2.07 0 0 1 0 4.14M7.12 20.45H3.56V9h3.56zM22.22 0H1.77C.8 0 0 .77 0 1.73v20.54C0 23.22.8 24 1.77 24h20.45c.98 0 1.78-.78 1.78-1.73V1.73C24 .77 23.2 0 22.22 0"/>'},
  tw:{name:'X',bg:'#000',svg:'<path fill="#fff" d="M18.24 2.25h3.3l-7.22 8.26L23 21.75h-6.64l-5.2-6.8-5.96 6.8H1.9l7.73-8.84L1.25 2.25h6.82l4.7 6.22zm-1.16 17.52h1.83L7.01 4.13H5.04z"/>'},
  tk:{name:'TikTok',bg:'#000',svg:'<path fill="#fff" d="M16.6 5.82a4.28 4.28 0 0 1-1.06-2.82h-3.3v12.9a2.6 2.6 0 1 1-2.6-2.6c.27 0 .53.04.78.12v-3.36a6 6 0 0 0-.78-.05 5.95 5.95 0 1 0 5.95 5.95V9.4a7.56 7.56 0 0 0 4.4 1.4V7.5a4.28 4.28 0 0 1-3.4-1.68z"/>'},
  yt:{name:'YouTube',bg:'#FF0000',svg:'<path fill="#fff" d="M23.5 6.5a3 3 0 0 0-2.1-2.12C19.5 3.88 12 3.88 12 3.88s-7.5 0-9.4.5A3 3 0 0 0 .5 6.5 31 31 0 0 0 0 12a31 31 0 0 0 .5 5.5 3 3 0 0 0 2.1 2.12c1.9.5 9.4.5 9.4.5s7.5 0 9.4-.5a3 3 0 0 0 2.1-2.12A31 31 0 0 0 24 12a31 31 0 0 0-.5-5.5M9.6 15.6V8.4l6.2 3.6z"/>'},
  pi:{name:'Pinterest',bg:'#E60023',svg:'<path fill="#fff" d="M12 2a10 10 0 0 0-3.65 19.31c-.08-.78-.15-1.98.03-2.83.17-.77 1.1-4.9 1.1-4.9s-.28-.56-.28-1.4c0-1.3.76-2.28 1.7-2.28.8 0 1.19.6 1.19 1.32 0 .8-.51 2-.78 3.11-.22.93.47 1.69 1.38 1.69 1.66 0 2.94-1.75 2.94-4.28 0-2.24-1.61-3.8-3.9-3.8a4.05 4.05 0 0 0-4.23 4.06c0 .8.31 1.67.7 2.14a.28.28 0 0 1 .06.27l-.26 1.06c-.04.17-.14.21-.32.13-1.2-.56-1.94-2.3-1.94-3.7 0-3.02 2.19-5.79 6.32-5.79 3.32 0 5.9 2.37 5.9 5.53 0 3.3-2.08 5.96-4.97 5.96-.97 0-1.88-.5-2.19-1.1l-.6 2.27c-.21.83-.78 1.87-1.17 2.5A10 10 0 1 0 12 2"/>'},
  th:{name:'Threads',bg:'#000',svg:'<path fill="#fff" d="M16.3 11.2c-.09-.04-.18-.08-.28-.12-.16-3-1.8-4.72-4.57-4.74h-.04c-1.65 0-3.03.7-3.87 1.99l1.52 1.04c.63-.95 1.6-1.15 2.35-1.15h.03c.93 0 1.64.27 2.1.8.33.4.56.94.67 1.63a12 12 0 0 0-2.65-.13c-2.67.15-4.39 1.71-4.27 3.87.06 1.1.6 2.04 1.54 2.65.78.5 1.8.75 2.86.69 1.4-.08 2.5-.61 3.26-1.59.58-.74.95-1.7 1.11-2.9.68.4 1.17.94 1.45 1.58.47 1.09.5 2.87-.96 4.32-1.27 1.27-2.8 1.82-5.11 1.84-2.56-.02-4.5-.84-5.75-2.44C4.27 16.3 3.66 14.2 3.64 12c.02-2.2.63-4.3 1.78-5.8C6.67 4.6 8.6 3.78 11.17 3.76c2.58.02 4.54.84 5.83 2.45.63.79 1.1 1.78 1.42 2.93l1.78-.48c-.38-1.42-.98-2.65-1.8-3.67C17.56 2.88 15.08 1.8 11.9 1.78h-.01C8.73 1.8 6.28 2.88 4.64 5c-1.46 1.9-2.22 4.44-2.24 7v.01c.02 2.56.78 5.1 2.24 7 1.64 2.12 4.1 3.2 7.26 3.22h.01c2.81-.02 4.79-.75 6.42-2.38 2.14-2.13 2.07-4.8 1.37-6.44-.5-1.17-1.47-2.13-2.8-2.76M11.73 15.7c-1.17.07-2.38-.46-2.44-1.6-.05-.84.6-1.78 2.52-1.9l.52-.01c.63 0 1.22.06 1.76.18-.2 2.52-1.38 3.27-2.36 3.33"/>'},
  rd:{name:'Reddit',bg:'#FF4500',svg:'<path fill="#fff" d="M22 11.8c0-1.2-1-2.17-2.17-2.17-.57 0-1.1.23-1.48.6a7.3 7.3 0 0 0-3.9-1.23l.66-3.12 2.17.46a1.55 1.55 0 1 0 .16-1.03l-2.42-.51a.5.5 0 0 0-.6.39l-.74 3.47a7.4 7.4 0 0 0-3.96 1.2 2.17 2.17 0 1 0-2.4 3.55 4.2 4.2 0 0 0-.05.63c0 3.17 3.69 5.74 8.23 5.74s8.23-2.57 8.23-5.74c0-.2-.02-.4-.05-.6.52-.4.86-1.01.86-1.7M7.3 13.35a1.55 1.55 0 1 1 3.1 0 1.55 1.55 0 0 1-3.1 0m8.68 4.1c-1.06 1.06-3.1 1.14-3.7 1.14-.6 0-2.64-.08-3.7-1.14a.4.4 0 0 1 .57-.57c.67.67 2.1.9 3.13.9 1.03 0 2.46-.23 3.13-.9a.4.4 0 1 1 .57.57zm-.3-2.55a1.55 1.55 0 1 1 0-3.1 1.55 1.55 0 0 1 0 3.1"/>'},
  tg:{name:'Telegram',bg:'#26A5E4',svg:'<path fill="#fff" d="M21.9 4.3 18.6 19.9c-.25 1.1-.9 1.37-1.83.85l-5.05-3.72-2.44 2.35c-.27.27-.5.5-1.02.5l.36-5.14 9.36-8.46c.4-.36-.09-.56-.63-.2L5.12 13.2.14 11.64c-1.08-.34-1.1-1.08.23-1.6L20.5 2.72c.9-.34 1.69.2 1.4 1.58"/>'},
  bs:{name:'Bluesky',bg:'#0085FF',svg:'<path fill="#fff" d="M12 10.8C10.9 8.7 7.9 4.7 5.1 2.8 2.4.9 1.4 1.2.7 1.5 0 1.9 0 3 0 3.6c0 .7.4 5.5.6 6.3.8 2.6 3.5 3.5 6 3.2-3.7.5-7 1.9-2.7 6.7 4.8 5 6.5-1 7.4-4.1.9 3.1 1.9 8.9 7.2 4.1 4-4.1 1.1-6.2-2.6-6.7 2.5.3 5.2-.6 6-3.2.2-.8.6-5.6.6-6.3 0-.6 0-1.7-.7-2.1-.7-.3-1.7-.6-4.4 1.3-2.8 1.9-5.8 5.9-6.9 8z"/>'},
  px:{name:'Pixelfed',bg:'#7C3AED',svg:'<text x="12" y="16.6" text-anchor="middle" font-family="system-ui,sans-serif" font-size="13" font-weight="700" fill="#fff">P</text>'},
  lm:{name:'Lemmy',bg:'#14854F',svg:'<text x="12" y="16.6" text-anchor="middle" font-family="system-ui,sans-serif" font-size="13" font-weight="700" fill="#fff">L</text>'},
  ns:{name:'Nostr',bg:'#8E30EB',svg:'<text x="12" y="16.6" text-anchor="middle" font-family="system-ui,sans-serif" font-size="13" font-weight="700" fill="#fff">N</text>'},
  ms:{name:'Mastodon',bg:'#6364FF',svg:'<path fill="#fff" d="M21.3 5.3c-.3-2.4-2.4-4.3-4.9-4.7-.4-.06-2-.3-5.6-.3h-.03c-3.6 0-4.4.24-4.8.3-2.4.38-4.6 2.1-5.1 4.5-.26 1.2-.28 2.5-.24 3.7.07 1.7.08 3.4.24 5.1.1 1.1.3 2.2.57 3.3.5 2 2.5 3.6 4.4 4.3 2.1.73 4.3.85 6.4.35.24-.06.47-.13.7-.2.5-.17 1.1-.35 1.6-.66a.07.07 0 0 0 .03-.05v-1.6a.07.07 0 0 0-.08-.06c-1.3.3-2.7.46-4 .46-2.3 0-2.9-1.1-3.1-1.5-.14-.4-.23-.8-.26-1.2a.07.07 0 0 1 .08-.07c1.3.3 2.6.46 3.9.46.3 0 .6 0 .92-.01 1.3-.04 2.7-.1 4-.35l.1-.02c2-.4 3.9-1.6 4.1-4.6.01-.12.03-1.25.03-1.37 0-.42.14-3-.02-4.54M18 13.6h-2.1v-5c0-1-.45-1.6-1.35-1.6-1 0-1.5.63-1.5 1.9v2.7h-2V8.9c0-1.26-.5-1.9-1.5-1.9-.9 0-1.35.5-1.35 1.6v5H4.7V8.4c0-1 .26-1.84.8-2.44.55-.6 1.26-.9 2.15-.9 1 0 1.8.4 2.3 1.17l.5.86.52-.86c.5-.77 1.3-1.17 2.3-1.17.9 0 1.6.3 2.15.9.54.6.8 1.4.8 2.44z"/>'},
  tu:{name:'Tumblr',bg:'#36465D',svg:'<path fill="#fff" d="M14.6 21.6c-3.3 0-5.8-1.7-5.8-5.8V9.5H6.3V6.7c2.6-.67 3.7-2.9 3.9-4.7h2.7v4.3h3.1v3.2h-3.1v5.6c0 1.3.65 1.8 1.7 1.8h1.5v3.6c-.4.06-1.9.1-1.5.1z"/>'},
  sn:{name:'Snapchat',bg:'#FFFC00',svg:'<path fill="#000" d="M12 2c2.4 0 4.3 1.9 4.4 4.3l.1 2c0 .3.3.5.6.4l.9-.3c.5-.2 1 .5.6.9-.3.3-1.2.7-1.3 1.2-.1.4.5 1.3 1 2 .7 1 1.7 1.6 2.9 1.9.3.1.4.5.1.7-.6.4-1.7.5-2 1-.2.4.1 1 0 1.1-.2.2-1 0-1.7.1-.6.1-1 .9-1.6 1.2-.6.3-1.5-.1-2.4-.1-.9 0-1.4.6-2.3.6s-1.4-.6-2.3-.6c-.9 0-1.8.4-2.4.1-.6-.3-1-1.1-1.6-1.2-.7-.1-1.5.1-1.7-.1-.1-.1.2-.7 0-1.1-.3-.5-1.4-.6-2-1-.3-.2-.2-.6.1-.7a4.9 4.9 0 0 0 2.9-1.9c.5-.7 1.1-1.6 1-2-.1-.5-1-.9-1.3-1.2-.4-.4.1-1.1.6-.9l.9.3c.3.1.6-.1.6-.4l.1-2C7.7 3.9 9.6 2 12 2"/>'},
  dc:{name:'Discord',bg:'#5865F2',svg:'<path fill="#fff" d="M19.3 5.4A17 17 0 0 0 15.1 4l-.2.4a15 15 0 0 1 3.7 1.2 14 14 0 0 0-12.3 0A15 15 0 0 1 10 4.4L9.8 4a17 17 0 0 0-4.2 1.4C2.9 9.4 2.2 13.3 2.5 17.1a17 17 0 0 0 5.2 2.6l.4-.6a11 11 0 0 1-1.9-.9l.46-.36a12 12 0 0 0 10.3 0l.47.36c-.6.36-1.24.66-1.9.9l.4.6a17 17 0 0 0 5.2-2.6c.4-4.4-.67-8.26-2.8-11.7M8.9 14.8c-1 0-1.86-.93-1.86-2.08S7.87 10.64 8.9 10.64s1.88.94 1.86 2.08c0 1.15-.84 2.08-1.86 2.08m6.2 0c-1.02 0-1.86-.93-1.86-2.08s.83-2.08 1.86-2.08 1.88.94 1.86 2.08c0 1.15-.83 2.08-1.86 2.08"/>'},
  vk:{name:'VK',bg:'#0077FF',svg:'<path fill="#fff" d="M13 17c-5.4 0-8.5-3.7-8.6-9.8h2.7c.1 4.5 2 6.4 3.6 6.8V7.2h2.5v3.9c1.5-.16 3.2-1.9 3.7-3.9h2.5a7.4 7.4 0 0 1-3.4 4.9c1.8 1 3 2.6 3.6 4.9h-2.8c-.4-1.4-1.4-2.9-3.2-3.1V17z"/>'},
  ln:{name:'LINE',bg:'#06C755',svg:'<path fill="#fff" d="M22 10.3C22 5.9 17.5 2.3 12 2.3S2 5.9 2 10.3c0 3.95 3.6 7.26 8.46 7.9.33.07.78.22.9.5.1.26.06.66.03.92l-.14.88c-.05.26-.2 1.02.9.55 1.1-.46 5.9-3.48 8.06-5.95 1.48-1.63 2.2-3.28 2.2-5.2zM8.1 12.9h-2a.5.5 0 0 1-.53-.52V8.4a.53.53 0 0 1 1.06 0v3.45h1.47a.53.53 0 0 1 0 1.05m2.07-.52a.53.53 0 0 1-1.05 0V8.4a.53.53 0 0 1 1.05 0zm4.76 0a.53.53 0 0 1-.95.32l-2.04-2.78v2.46a.53.53 0 0 1-1.06 0V8.4a.53.53 0 0 1 .95-.32l2.05 2.78V8.4a.53.53 0 0 1 1.05 0zm3.35-2.5a.53.53 0 0 1 0 1.05h-1.47v.92h1.47a.53.53 0 0 1 0 1.05h-2a.53.53 0 0 1-.52-.52V8.4a.53.53 0 0 1 .53-.53h2a.53.53 0 0 1 0 1.06h-1.48v.92z"/>'},
  md:{name:'Medium',bg:'#000',svg:'<path fill="#fff" d="M4.4 7.5a.9.9 0 0 0-.3-.76L2 4.2v-.3h6.3l4.9 10.7L17.5 3.9H23v.3l-1.8 1.7a.5.5 0 0 0-.2.5v12.9a.5.5 0 0 0 .2.5l1.8 1.7v.3h-8.8v-.3l1.8-1.8c.2-.18.2-.23.2-.5V8.3l-5 12.6h-.68L4.7 8.3v8.44c-.05.36.07.72.33.98l2.4 2.9v.3H.6v-.3l2.4-2.9a1.1 1.1 0 0 0 .3-.98z"/>'},
  wp:{name:'WordPress',bg:'#21759B',svg:'<path fill="#fff" d="M12 2a10 10 0 1 0 0 20 10 10 0 0 0 0-20M3 12c0-1.3.28-2.54.78-3.66l4.3 11.78A9 9 0 0 1 3 12m9 9c-.88 0-1.74-.13-2.55-.37l2.7-7.87 2.77 7.6.06.14A9 9 0 0 1 12 21m1.24-13.23c.54-.03 1.03-.09 1.03-.09.48-.06.43-.77-.06-.74 0 0-1.46.11-2.4.11-.88 0-2.37-.11-2.37-.11-.49-.03-.55.7-.06.74 0 0 .46.06.95.09l1.4 3.85-1.97 5.9L6.9 7.77c.55-.03 1.04-.09 1.04-.09.48-.06.43-.77-.06-.74 0 0-1.46.11-2.4.11l-.42-.01A9 9 0 0 1 12 3a9 9 0 0 1 6.78 3.08l-.17-.01c-.88 0-1.5.77-1.5 1.59 0 .74.42 1.36.88 2.1.35.6.76 1.36.76 2.46 0 .77-.3 1.65-.68 2.9l-.9 2.98zM19.5 8.3A9 9 0 0 1 16.4 20l2.76-7.98c.52-1.3.68-2.33.68-3.26 0-.16 0-.3-.03-.46z"/>'},
};
const PLATS = ['ig','fb','li','tw','pi','tk','yt','th','rd','tg','bs','ms','px','lm','ns','tu','sn','dc','vk','ln','md','wp'];
function plat(id, cls='pl'){ const b=BRAND[id]; if(!b)return ''; return `<span class="${cls}" title="${b.name}" style="background:${b.bg}">${b.svg}</span>`; }
function platName(id){ return BRAND[id]?.name || id; }
const cap = {
  ig:{oauth:1,text:1,image:1,video:1,reels:1,sched:1,analytics:1,approval:'App Review'},
  fb:{oauth:1,text:1,image:1,video:1,reels:1,sched:1,analytics:1,approval:'App Review'},
  li:{oauth:1,text:1,image:1,video:1,reels:0,sched:1,analytics:1,approval:'Marketing API'},
  tw:{oauth:0,text:1,image:1,video:1,reels:0,sched:1,analytics:1,approval:'Your own X keys'},
  pi:{oauth:1,text:1,image:1,video:1,reels:0,sched:1,analytics:1,approval:'Standard review'},
  tk:{oauth:1,text:1,image:0,video:1,reels:1,sched:1,analytics:1,approval:'Content API audit'},
  yt:{oauth:1,text:1,image:1,video:1,reels:1,sched:1,analytics:1,approval:'Google verify'},
  th:{oauth:1,text:1,image:1,video:1,reels:0,sched:0,analytics:0,approval:'Meta Review'},
  rd:{oauth:1,text:1,image:1,video:0,reels:0,sched:1,analytics:0,approval:'API approval'},
  tg:{oauth:0,text:1,image:1,video:1,reels:0,sched:1,analytics:0,approval:'Bot token'},
  bs:{oauth:1,text:1,image:1,video:1,reels:0,sched:1,analytics:0,approval:'App password'},
  ms:{oauth:1,text:1,image:1,video:1,reels:0,sched:1,analytics:0,approval:'Access token'},
  px:{oauth:0,text:1,image:1,video:1,reels:0,sched:1,analytics:0,approval:'Access token'},
  lm:{oauth:0,text:1,image:1,video:0,reels:0,sched:1,analytics:0,approval:'Account login'},
  ns:{oauth:0,text:1,image:0,video:0,reels:0,sched:1,analytics:0,approval:'Your own key'},
  tu:{oauth:1,text:1,image:1,video:1,reels:0,sched:1,analytics:0,approval:'OAuth app'},
  sn:{oauth:0,text:0,image:0,video:0,reels:0,sched:0,analytics:0,approval:'No posting API'},
  dc:{oauth:0,text:1,image:1,video:1,reels:0,sched:0,analytics:0,approval:'Webhook'},
  vk:{oauth:1,text:1,image:1,video:1,reels:0,sched:1,analytics:1,approval:'OAuth app'},
  ln:{oauth:0,text:1,image:0,video:0,reels:0,sched:0,analytics:0,approval:'Channel token'},
  md:{oauth:0,text:1,image:1,video:0,reels:0,sched:0,analytics:0,approval:'Existing token'},
  wp:{oauth:0,text:1,image:1,video:1,reels:0,sched:1,analytics:0,approval:'App Password'},
};
// How each network connects comes from the server (/accounts/platforms):
// manual = the user's own key or token, oauth = sign in with the network
// (works once our developer app keys are set), assisted = no posting API.
const platInfo = k => (state.platforms||[]).find(p=>p.key===k)||{};
const connectKind = k => platInfo(k).connect||'oauth';
const platReady = k => !!platInfo(k).ready;
const LIMITS = {ig:2200,fb:63206,li:3000,tw:280,pi:500,tk:4000,yt:5000,th:500,rd:40000,tg:4096,bs:300,ms:500,px:500,lm:10000,ns:10000,dc:2000,wp:100000,ln:5000,vk:16000,tu:4000,md:100000,sn:250};

// ---------- helpers ----------
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
function fmt(n){ n=Number(n)||0; if(n>=1e6)return (n/1e6).toFixed(1).replace('.0','')+'M'; if(n>=1e3)return (n/1e3).toFixed(1).replace('.0','')+'K'; return ''+n; }
function cap1(s){ return s.charAt(0).toUpperCase()+s.slice(1); }
function toast(title,msg='',type='success'){
  const c=document.getElementById('toasts'); if(!c)return;
  const map={success:['check','var(--pos-wash)','var(--pos)'],error:['alert','var(--neg-wash)','var(--neg)'],info:['info','var(--info-wash)','var(--info)'],warning:['alert','var(--warn-wash)','var(--warn)']};
  const [i,bg,fg]=map[type]||map.info;
  const el=document.createElement('div'); el.className='toast';
  el.innerHTML=`<span class="ic" style="background:${bg};color:${fg}">${ic(i)}</span><div><div class="toast-t">${esc(title)}</div>${msg?`<div class="toast-m">${esc(msg)}</div>`:''}</div>`;
  c.appendChild(el); setTimeout(()=>el.remove(),3600);
}
function badge(status){
  const map={published:['b-pos','Published'],scheduled:['b-accent','Scheduled'],draft:['b-gray','Draft'],failed:['b-neg','Failed'],publishing:['b-warn','Publishing'],active:['b-pos','Active'],suspended:['b-neg','Suspended'],available:['b-info','Available'],redeemed:['b-pos','Redeemed'],revoked:['b-warn','Revoked'],expired:['b-warn','Expired'],connected:['b-pos','Connected']};
  const [c,l]=map[status]||['b-gray',status]; return `<span class="badge ${c}"><span class="dot"></span>${esc(l)}</span>`;
}
async function guard(fn){ try{ await fn(); }catch(e){ if(e.status===402) showUpgrade(e.message); else if(e.status===401){ toast('Session expired','Please log in again.','warning'); logout(); } else toast('Something went wrong', e.message||'', 'error'); } }

// ---------- state ----------
const state = {
  page:'dashboard', dark:localStorage.getItem('sp_dark')==='1', user:null, sidebarOpen:false,
  accounts:[], credits:{}, platforms:[], plans:[], addons:[], posts:[],
  calView:'month', scheduledTab:'upcoming', socialTab:'connected', profileTab:'profile', adminTab:'overview',
  modal:null, connectPlat:'bs',
  composeText:'', composeAccounts:[], composeTarget:'all', variants:{}, composeMedia:[], aiText:'', aiBusy:false, aiMode:'topic', aiTopic:'', aiNet:'ig', aiTone:'Professional', aiUrl:'', aiIncludeLink:true, aiSource:null, aiImgBusy:false, genImg:null, imgBusy:false, editingId:null,
  admin:{users:[],codes:[],usage:[],enquiries:[]},
  brand:null, brandDrafts:[], brandBusy:false,
  payCfg:{},
};
if(state.dark) document.documentElement.classList.add('dark');

function mapAccount(a){ return {id:a.id, p:(a.platform&&a.platform.key)||a.platformKey, name:a.handle, status:a.status, raw:a}; }
function fmtDT(d){ const z=n=>String(n).padStart(2,'0'); return `${d.getFullYear()}-${z(d.getMonth()+1)}-${z(d.getDate())} ${z(d.getHours())}:${z(d.getMinutes())}`; }
function mapPost(p){
  const dz=(p.destinations||[]);
  const plats=[...new Set(dz.map(d=>d.socialAccount&&d.socialAccount.platform&&d.socialAccount.platform.key).filter(Boolean))];
  const sm={done:'published',scheduled:'scheduled',draft:'draft',failed:'failed',publishing:'publishing',queued:'scheduled'};
  const sched=dz.map(d=>d.scheduledAt).filter(Boolean).map(s=>new Date(s));
  const when = sched.length? new Date(Math.min(...sched.map(d=>d.getTime()))) : (p.createdAt?new Date(p.createdAt):null);
  const dests=dz.map(d=>({accountId:String(d.socialAccountId||(d.socialAccount&&d.socialAccount.id)||''), text:d.text||'', mediaKeys:Array.isArray(d.mediaKeys)?d.mediaKeys:[]})).filter(x=>x.accountId);
  return {id:p.id, text:p.sharedText||'', plat:plats.length?plats:['ig'], status:sm[p.status]||p.status, at:when?fmtDT(when):null, when, dests, savedAt:p.updatedAt?new Date(p.updatedAt):null};
}
async function loadData(){
  const [me,accounts,credits,platforms,plansResp,posts]=await Promise.all([
    API.me(), API.accounts(), API.aiCredits(), API.platforms(), API.plans(), API.posts(),
  ]);
  state.user=me.user; if(me.workspaces&&me.workspaces[0]&&!API.getWs()) API.setWs(me.workspaces[0].id);
  state.accounts=accounts.map(mapAccount);
  state.credits=credits||{};
  state.platforms=platforms||[];
  state.plans=(plansResp&&plansResp.plans)||[]; state.addons=(plansResp&&plansResp.addons)||[];
  try{ state.payCfg=await (await fetch('/api/public/config')).json(); }catch(_){ state.payCfg={}; }
  state.posts=(posts||[]).map(mapPost);
  const conn=state.accounts.filter(a=>a.status==='connected').map(a=>a.id);
  state.composeAccounts=conn.length?capSel(conn):[];
}
// Site admins use everything free and unlimited (server sends credits.unlimited).
function isUnlimited(){ return !!(state.credits&&state.credits.unlimited); }
function creditVals(){ const c=state.credits||{}; const u=isUnlimited(); return {
  unl: u,
  adaptive: u?'Unlimited':(c.adaptiveRemaining!=null?c.adaptiveRemaining:'–'),
  textK: Math.round(Number(c.textOutRemaining||0)/1000),
  prem: u?1:Number(c.premiumTextOutRemaining||0),
  eco: c.economyImages!=null?c.economyImages:0,
  adv: c.advancedImages!=null?c.advancedImages:0,
};}
// Image model to use: admins pick it on the AI Images page (cheaper one by default);
// everyone else uses the advanced one while they have advanced credits.
function imgTier(){ const cv=creditVals(); if(cv.unl){ const b=document.getElementById('img_adv'); return b&&b.checked?'advanced':'economy'; } return cv.adv>0?'advanced':'economy'; }

// ---------- navigation ----------
function navigate(p){ state.page=p; state.sidebarOpen=false; render(); const c=document.querySelector('.content'); if(c)c.scrollTop=0; try{ if(window.spPageview)window.spPageview('/app#'+p); }catch(_){} }
function toggleDark(){ state.dark=!state.dark; localStorage.setItem('sp_dark',state.dark?'1':'0'); document.documentElement.classList.toggle('dark',state.dark); render(); }
function toggleSidebar(){ state.sidebarOpen=!state.sidebarOpen; render(); }
function logout(){ API.setToken(''); API.setWs(''); state.user=null; renderAuth('login'); }
// Ends every other session on the account; this device gets a new token and stays signed in.
async function logoutOtherDevices(){ if(!confirm('Sign out of SocioPost on every other device and browser?'))return; await guard(async()=>{ const r=await API.logoutAll(); if(r&&r.token)API.setToken(r.token); toast('Signed out elsewhere','Every other device now has to sign in again.','success'); }); }
async function resendVerification(){ await guard(async()=>{ const r=await API.resendVerification(); toast(r&&r.alreadyVerified?'Already confirmed':'Email sent', r&&r.alreadyVerified?'Your email is confirmed.':'Check your inbox for the confirmation link.','success'); }); }
window.logoutOtherDevices=logoutOtherDevices; window.resendVerification=resendVerification;

// ---------- auth ----------
let authMode='login';
const validEmail=v=>/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v);
// Sign in with Google: shown only when the server has a Google client configured.
let googleOn=false;
const G_LOGO='<svg viewBox="0 0 48 48" aria-hidden="true"><path fill="#EA4335" d="M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.38 2.56 13.22l7.98 6.19C12.43 13.72 17.74 9.5 24 9.5z"/><path fill="#4285F4" d="M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.94c-.58 2.96-2.26 5.48-4.78 7.18l7.73 6c4.51-4.18 7.09-10.36 7.09-17.65z"/><path fill="#FBBC05" d="M10.53 28.59c-.48-1.45-.76-2.99-.76-4.59s.27-3.14.76-4.59l-7.98-6.19C.92 16.46 0 20.12 0 24c0 3.88.92 7.54 2.56 10.78l7.97-6.19z"/><path fill="#34A853" d="M24 48c6.48 0 11.93-2.13 15.89-5.81l-7.73-6c-2.15 1.45-4.92 2.3-8.16 2.3-6.26 0-11.57-4.22-13.47-9.91l-7.98 6.19C6.51 42.62 14.62 48 24 48z"/></svg>';
const GOOGLE_ERRORS={off:"Google sign-in isn't switched on yet. Use your email and password.",cancelled:'Google sign-in was cancelled.',expired:'That Google sign-in expired. Try again.',unverified:"Google hasn't confirmed that email address, so it can't be used to sign in.",other_google:'That email is already linked to a different Google account.',failed:"Google sign-in didn't work. Try again, or use your email and password."};
function googleButton(reg){ return googleOn?`<a class="btn btn-google btn-full btn-lg" href="/api/auth/google/start">${G_LOGO}<span>${reg?'Sign up with Google':'Continue with Google'}</span></a><div class="auth-or">or</div>`:''; }
function brandLogo(){ return `<span class="logo-mark">${ic('send')}</span><span class="logo-word">SocioPost</span>`; }
function renderAuth(mode,msg){ authMode=mode||authMode; const root=document.getElementById('root');
  const reg=authMode==='register', red=authMode==='redeem';
  root.innerHTML=`<div class="auth"><div class="auth-box">
    <div class="auth-head"><div class="brand">${brandLogo()}</div>
      <h1>${red?'Redeem your code':reg?'Create your account':'Welcome back'}</h1>
      <p>${red?'Enter your lifetime or AppSumo code to unlock lifetime access.':reg?'Free to start. No card needed.':'Log in to your publishing desk.'}</p></div>
    <div class="card">
      ${red?`
        <div class="fg"><label class="fl">Your code</label><input id="a_code" placeholder="PRE-XXXXXXXXXX or AS-SOCIOPOST-XXXXXX" style="font-family:var(--mono);text-transform:uppercase"></div>
        <div class="fg"><label class="fl">Email</label><input id="a_email" type="email" placeholder="you@email.com"></div>
        <div class="fg"><label class="fl">Password</label><input id="a_pw" type="password" placeholder="At least 8 characters"></div>
        <div id="a_err" class="txs" style="color:var(--neg);min-height:16px;margin-bottom:6px"></div>
        <button class="btn btn-primary btn-full btn-lg" onclick="doRedeem()">Activate lifetime access</button>
      `:`
        ${googleButton(reg)}
        ${reg?`<div class="fg"><label class="fl">Name</label><input id="a_name" placeholder="Your name"></div>`:''}
        <div class="fg"><label class="fl">Email</label><input id="a_email" type="email" placeholder="you@email.com"></div>
        <div class="fg"><label class="fl">Password</label><input id="a_pw" type="password" placeholder="${reg?'At least 8 characters':'Your password'}"></div>
        ${reg?`<div class="fg"><label class="fl">Workspace <span class="muted3">(optional)</span></label><input id="a_ws" placeholder="My workspace"></div>`:''}
        <div id="a_err" class="txs" style="color:var(--neg);min-height:16px;margin-bottom:6px"></div>
        <button class="btn btn-primary btn-full btn-lg" onclick="${reg?'doSignup()':'doLogin()'}">${reg?'Create account':'Log in'}</button>
      `}
    </div>
    <p class="tsm muted" style="text-align:center;margin-top:16px">
      ${red?`<a onclick="renderAuth('login')" style="color:var(--accent-ink);font-weight:600">Back to log in</a>`
        :reg?`Already have an account? <a onclick="renderAuth('login')" style="color:var(--accent-ink);font-weight:600">Log in</a>`
        :`New here? <a onclick="renderAuth('register')" style="color:var(--accent-ink);font-weight:600">Create an account</a>`}
    </p>
    ${!red?`<p class="tsm" style="text-align:center;margin-top:8px"><a class="muted3" onclick="renderAuth('redeem')">${ic('gift','ico-sm')} Redeem a code</a></p>`:''}
    <p class="txs muted3" style="text-align:center;margin-top:14px">${reg||red?'By continuing you agree to our ':''}<a class="muted3" href="/terms" target="_blank" rel="noopener">Terms</a> · <a class="muted3" href="/privacy" target="_blank" rel="noopener">Privacy</a> · <a class="muted3" href="/data-deletion" target="_blank" rel="noopener">Data deletion</a></p>
  </div></div>`;
  if(msg){ const el=document.getElementById('a_err'); if(el) el.textContent=msg; }
}
async function doLogin(){ const email=(document.getElementById('a_email').value||'').trim(),pw=document.getElementById('a_pw').value||''; const err=document.getElementById('a_err');
  if(!validEmail(email)){err.textContent='Enter a valid email address.';return;} if(!pw){err.textContent='Enter your password.';return;} err.textContent='';
  try{ const r=await API.login({email,password:pw}); API.setToken(r.token); if(r.workspaces&&r.workspaces[0])API.setWs(r.workspaces[0].id); await boot(); }
  catch(e){ err.textContent=e.status===401?'Wrong email or password.':(e.message||'Could not sign in.'); }
}
async function doSignup(){ const name=(document.getElementById('a_name').value||'').trim(),email=(document.getElementById('a_email').value||'').trim(),pw=document.getElementById('a_pw').value||'',ws=(document.getElementById('a_ws').value||'').trim(); const err=document.getElementById('a_err');
  if(!name){err.textContent='Please enter your name.';return;} if(!validEmail(email)){err.textContent='Enter a valid email.';return;} if(pw.length<8){err.textContent='Password must be at least 8 characters.';return;} err.textContent='';
  try{ const r=await API.register({name,email,password:pw,workspaceName:ws||'My workspace'}); API.setToken(r.token); if(r.workspaces&&r.workspaces[0])API.setWs(r.workspaces[0].id); await boot(); }
  catch(e){ err.textContent=e.status===409?'That email is already registered.':(e.message||'Could not create account.'); }
}
async function doRedeem(){ const code=(document.getElementById('a_code').value||'').trim().toUpperCase(),email=(document.getElementById('a_email').value||'').trim(),pw=document.getElementById('a_pw').value||''; const err=document.getElementById('a_err');
  if(!code){err.textContent='Enter your code.';return;} if(!validEmail(email)){err.textContent='Enter a valid email.';return;} if(pw.length<8){err.textContent='Password must be at least 8 characters.';return;} err.textContent='';
  try{ // ensure an account first (register if new), then redeem
    try{ const r=await API.register({name:email.split('@')[0],email,password:pw,workspaceName:'My workspace'}); API.setToken(r.token); if(r.workspaces&&r.workspaces[0])API.setWs(r.workspaces[0].id); }
    catch(_){ const r=await API.login({email,password:pw}); API.setToken(r.token); if(r.workspaces&&r.workspaces[0])API.setWs(r.workspaces[0].id); }
    const res=await API.redeem(code); toast('Activated', (res.tier||'Lifetime')+' unlocked.','success'); await boot();
  }catch(e){ err.textContent=e.message||'Could not redeem that code.'; }
}

// ---------- chrome ----------
const NAV=[
  {s:'Workspace'},
  {ic:'grid',label:'Dashboard',page:'dashboard'},
  {ic:'edit',label:'Compose',page:'compose'},
  {ic:'calendar',label:'Calendar',page:'calendar'},
  {ic:'clock',label:'Queue',page:'scheduled',count:()=>state.posts.filter(p=>p.status==='scheduled').length},
  {ic:'at',label:'Accounts',page:'accounts',count:()=>state.accounts.length},
  {s:'Create'},
  {ic:'target',label:'Brand & Drafts',page:'brand'},
  {ic:'spark',label:'AI Content',page:'ai-text'},
  {ic:'image',label:'AI Images',page:'ai-image'},
  {ic:'folder',label:'Media',page:'media'},
  {ic:'refresh',label:'Automations',page:'automations'},
  {ic:'link',label:'Link in bio',page:'linkbio'},
  {s:'Measure'},
  {ic:'chart',label:'Analytics',page:'analytics'},
  {s:'Manage'},
  {ic:'settings',label:'Settings',page:'profile'},
];
function Sidebar(){
  const admin = state.user && String(state.user.role||'').toLowerCase()==='admin';
  const items = NAV.slice(); if(admin) items.push({ic:'shield',label:'Admin',page:'admin'});
  const cv=creditVals();
  return `<nav class="sidebar ${state.sidebarOpen?'open':''}">
    <div class="sidebar-logo">${brandLogo()}</div>
    <div class="nav">${items.map(n=>{ if(n.s)return `<div class="nav-label">${n.s}</div>`;
      const count=n.count?n.count():null;
      return `<div class="nav-item ${state.page===n.page?'active':''}" onclick="navigate('${n.page}')">${ic(n.ic)}<span>${n.label}</span>${n.soon?`<span class="nav-soon">soon</span>`:count?`<span class="nav-count">${count}</span>`:''}</div>`;
    }).join('')}</div>
    <div class="sidebar-foot">
      <div style="padding:9px 10px 11px;border:1px solid var(--line);border-radius:var(--r-sm);margin-bottom:8px">
        <div class="flex ac" style="justify-content:space-between;margin-bottom:4px"><span class="txs fsb muted" style="display:flex;align-items:center;gap:6px">${ic('bolt','ico-sm')} AI posts left</span><span class="txs mono fb">${cv.adaptive}</span></div>
        <div class="txs muted3">${cv.unl?'Admin: AI text and images are unlimited':`${cv.textK}k text tokens · ${cv.eco+cv.adv} image credits`}</div>
      </div>
      <div class="user-chip" onclick="navigate('profile')">
        <span class="avatar">${esc((state.user&&state.user.name||'U')[0]).toUpperCase()}</span>
        <div style="flex:1;min-width:0"><div class="tsm fsb trunc">${esc(state.user&&state.user.name||'User')}</div><div class="txs muted3 trunc">${esc(state.user&&state.user.email||'')}</div></div>
        ${ic('settings','ico-sm')}
      </div>
    </div>
  </nav>`;
}
function Topbar(title,actions=''){ return `<div class="topbar">
  <button class="hamb ${state.sidebarOpen?'open':''}" onclick="toggleSidebar()" aria-label="Menu"><span class="hb"></span><span class="hb"></span><span class="hb"></span></button>
  <span class="tb-title">${esc(title)}</span>
  <div class="tb-actions">${actions}
    <button class="iconbtn" onclick="toggleDark()">${ic(state.dark?'sun':'moon')}</button>
  </div></div>`; }
function PageHead(h1,p,right=''){ return `<div class="ph"><div><h1>${esc(h1)}</h1>${p?`<p>${esc(p)}</p>`:''}</div>${right?`<div class="flex ac gap2 wrap-f">${right}</div>`:''}</div>`; }
function comingSoon(icon,title,desc){ return `<div class="empty"><div class="ei">${ic(icon)}</div><h3>${esc(title)}</h3><p>${esc(desc)}</p></div>`; }

// ---------- dashboard ----------
const PBADGE={published:'b-pos',scheduled:'b-accent',publishing:'b-warn',failed:'b-neg',draft:'b-gray'};
function Dashboard(){
  const sched=state.posts.filter(p=>p.status==='scheduled'),pub=state.posts.filter(p=>p.status==='published'),fail=state.posts.filter(p=>p.status==='failed');
  const hr=new Date().getHours(),cv=creditVals(),name=(state.user&&state.user.name||'there').split(' ')[0];
  const conn=state.accounts.filter(a=>a.status==='connected');
  return Topbar('Dashboard',`<button class="btn btn-primary btn-sm" onclick="newPost()">${ic('edit','ico-sm')} New post</button>`)+`
  <div class="content"><div class="wrap">
    <div class="note mb3">${ic('globe')}<span><b>Live now:</b> ${(()=>{const n=PLATS.filter(k=>platReady(k)).map(platName);return n.length?n.slice(0,-1).join(', ')+(n.length>1?' & ':'')+n.slice(-1)+' publish for real.':'Connect a network to publish for real.';})()} Connect them under Accounts — more networks activate as approvals land.</span></div>
    ${PageHead(`Good ${hr<12?'morning':hr<18?'afternoon':'evening'}, ${name}`,`${sched.length} scheduled · ${fail.length?fail.length+' need a look':'nothing stuck'}.`)}
    <div class="stat-row">
      ${[['at','Accounts',conn.length,'accounts'],['clock','Scheduled',sched.length,'scheduled'],['checkCircle','Published',pub.length,'scheduled'],['alert','Failed',fail.length,'scheduled'],['bolt','AI posts left',cv.adaptive,'ai-text']].map(([i,l,v,pg])=>`<div class="stat" style="cursor:pointer" onclick="navigate('${pg}')"><div class="stat-top">${ic(i,'ico-sm')}<span class="stat-label">${l}</span></div><div class="stat-val">${v}</div></div>`).join('')}
    </div>
    <div class="g-7-5">
      <div class="card">
        <div class="card-head"><span class="card-title">Up next</span><button class="btn btn-ghost btn-sm" onclick="navigate('calendar')">Calendar ${ic('arrowR','ico-sm')}</button></div>
        ${sched.length?sched.slice(0,5).map(p=>`<div class="q" onclick="navigate('scheduled')"><div class="q-when"><div class="q-date">${p.at?p.at.slice(5,10):'—'}</div><div class="q-time">${p.at?p.at.slice(11):''}</div></div><div class="q-body"><div class="q-text">${esc(p.text||'(no caption)')}</div><div class="q-meta">${p.plat.map(x=>plat(x,'pl-sm')).join('')}</div></div></div>`).join(''):comingSoon('clock','Nothing scheduled','Compose a post and schedule it to see it here.')}
      </div>
      <div style="display:flex;flex-direction:column;gap:18px">
        <div class="card"><div class="card-head"><span class="card-title">Accounts</span><button class="btn btn-ghost btn-sm" onclick="navigate('accounts')">Manage</button></div>
          ${conn.length?conn.map(a=>`<div class="flex ac gap3" style="padding:8px 0;border-top:1px solid var(--line)">${plat(a.p,'pl')}<div style="flex:1;min-width:0"><div class="tsm fsb trunc">${esc(a.name)}</div><div class="txs muted3">${platName(a.p)}</div></div>${badge(a.status)}</div>`).join(''):`<p class="muted tsm" style="padding:6px 0">No accounts yet. <a onclick="navigate('accounts')" style="color:var(--accent-ink)">Connect one →</a></p>`}
        </div>
        <div class="card" style="background:var(--surface-2)"><div class="flex ac gap2 mb2">${ic('spark')}<span class="card-title">Start from AI</span></div>
          <div class="chips">${['Instagram caption','LinkedIn post','X thread','Announcement'].map(l=>`<button class="btn btn-secondary btn-sm" onclick="navigate('ai-text')">${l}</button>`).join('')}</div></div>
      </div>
    </div>
  </div></div>`;
}

// ---------- accounts ----------
const CONNECT_SPECS={
  tw:{help:'X needs your own developer app, and X bills you for your posts. At developer.x.com: sign up, create an app, set User authentication settings to Read and write, then on Keys and tokens copy the API Key and Secret and generate an Access Token and Secret.',fields:[{id:'tw_k',label:'API Key',ph:'paste key',type:'password'},{id:'tw_s',label:'API Key Secret',ph:'paste secret',type:'password'},{id:'tw_t',label:'Access Token',ph:'paste token',type:'password'},{id:'tw_ts',label:'Access Token Secret',ph:'paste secret',type:'password'}],submit:()=>API.connectManual({platformKey:'tw',accessToken:JSON.stringify({apiKey:v('tw_k'),apiSecret:v('tw_s'),accessToken:v('tw_t'),accessSecret:v('tw_ts')})}),setup:'https://developer.x.com'},
  bs:{help:'In the Bluesky app: Settings → App Passwords → Add. Use that app password (not your main password).',fields:[{id:'bs_id',label:'Handle',ph:'name.bsky.social'},{id:'bs_pw',label:'App password',ph:'xxxx-xxxx-xxxx-xxxx',type:'password'}],submit:()=>API.blueskyConnect({identifier:v('bs_id'),appPassword:v('bs_pw')}),setup:'https://bsky.app/settings/app-passwords'},
  px:{help:'On your Pixelfed server: Settings → Applications → Personal access tokens → create one with read and write access, then copy it.',fields:[{id:'px_inst',label:'Server',ph:'pixelfed.social'},{id:'px_tok',label:'Access token',ph:'paste token',type:'password'}],submit:()=>API.connectManual({platformKey:'px',externalId:v('px_inst').replace(/^https?:\/\//,'').replace(/\/$/,''),accessToken:v('px_tok')}),setup:()=>{const i=(v('px_inst')||'').replace(/^https?:\/\//,'').replace(/\/$/,'');return i?`https://${i}/settings/applications`:'https://pixelfed.social/settings/applications';}},
  lm:{help:'Your Lemmy username and password are used once to sign in and are not stored. Enter the community to post to, e.g. technology or technology@lemmy.world.',fields:[{id:'lm_inst',label:'Server',ph:'lemmy.world'},{id:'lm_user',label:'Username',ph:'your-username'},{id:'lm_pw',label:'Password',ph:'your Lemmy password',type:'password'},{id:'lm_comm',label:'Community',ph:'technology'}],submit:()=>API.lemmyConnect({instance:v('lm_inst'),username:v('lm_user'),password:v('lm_pw'),community:v('lm_comm')}),setup:()=>{const i=(v('lm_inst')||'').replace(/^https?:\/\//,'').replace(/\/$/,'');return i?`https://${i}/communities`:'https://lemmy.world/communities';}},
  ns:{help:'Paste your Nostr secret key (starts with nsec1). It is stored encrypted and only used to sign your posts. Posts go to popular public relays, text only.',fields:[{id:'ns_key',label:'Secret key',ph:'nsec1…',type:'password'},{id:'ns_h',label:'Display name',ph:'optional',optional:1}],submit:()=>API.connectManual({platformKey:'ns',handle:v('ns_h'),accessToken:v('ns_key')})},
  ms:{help:'In Mastodon (web): Preferences → Development → New application (write scope) → copy the access token.',fields:[{id:'ms_inst',label:'Instance',ph:'mastodon.social'},{id:'ms_tok',label:'Access token',ph:'paste token',type:'password'},{id:'ms_h',label:'Display handle',ph:'@you@mastodon.social'}],submit:()=>API.connectManual({platformKey:'ms',handle:v('ms_h')||v('ms_inst'),externalId:v('ms_inst').replace(/^https?:\/\//,''),accessToken:v('ms_tok')}),setup:()=>{const i=(v('ms_inst')||'').replace(/^https?:\/\//,'').replace(/\/$/,'');return i?`https://${i}/settings/applications`:'https://mastodon.social/settings/applications';}},
  tg:{help:'Create a bot with @BotFather for a bot token. Add it to your channel as admin, then enter the channel @name.',fields:[{id:'tg_tok',label:'Bot token',ph:'123456:ABC-DEF…',type:'password'},{id:'tg_chat',label:'Channel / chat',ph:'@mychannel'}],submit:()=>API.connectManual({platformKey:'tg',handle:v('tg_chat'),externalId:v('tg_chat'),accessToken:v('tg_tok')}),setup:'https://t.me/BotFather'},
  dc:{help:'In Discord: Channel settings → Integrations → Webhooks → New Webhook → Copy URL.',fields:[{id:'dc_hook',label:'Webhook URL',ph:'https://discord.com/api/webhooks/…',type:'password'},{id:'dc_h',label:'Name',ph:'My Discord channel'}],submit:()=>API.connectManual({platformKey:'dc',handle:v('dc_h')||'Discord channel',accessToken:v('dc_hook')}),setup:'https://discord.com/channels/@me'},
  wp:{help:'In WordPress: Users → Profile → Application Passwords → add one (not your login password).',fields:[{id:'wp_site',label:'Site URL',ph:'https://yourblog.com'},{id:'wp_user',label:'Username',ph:'your-wp-username'},{id:'wp_pass',label:'Application password',ph:'xxxx xxxx xxxx xxxx',type:'password'}],submit:()=>{const site=v('wp_site').replace(/\/$/,'');let host=site;try{host=new URL(site).host;}catch(_){}return API.connectManual({platformKey:'wp',handle:host,externalId:site,accessToken:btoa(`${v('wp_user')}:${v('wp_pass').replace(/\s+/g,'')}`)});},setup:()=>{const s=(v('wp_site')||'').replace(/\/$/,'');return s?`${s}/wp-admin/profile.php`:'';}},
  md:{help:'Medium no longer issues new integration tokens. If you already have one (Settings → Security and apps → Integration tokens), paste it here.',fields:[{id:'md_tok',label:'Integration token',ph:'paste token',type:'password'}],submit:()=>API.connectManual({platformKey:'md',accessToken:v('md_tok')}),setup:'https://medium.com/me/settings/security'},
  ln:{help:'In the LINE Developers console: create a Messaging API channel → issue a long-lived channel access token.',fields:[{id:'ln_tok',label:'Channel access token',ph:'paste token',type:'password'},{id:'ln_h',label:'Name',ph:'My LINE channel'}],submit:()=>API.connectManual({platformKey:'ln',handle:v('ln_h')||'LINE channel',accessToken:v('ln_tok')}),setup:'https://developers.line.biz/console/'},
};
const v=id=>{const e=document.getElementById(id);return e?(e.value||'').trim():'';};
function Accounts(){
  const tab=state.socialTab, manual=state.platforms.filter(p=>connectKind(p.key)==='manual'), signin=state.platforms.filter(p=>connectKind(p.key)==='oauth'), noapi=state.platforms.filter(p=>connectKind(p.key)==='assisted');
  const conn=p=>state.accounts.find(a=>a.p===p.key);
  return Topbar('Accounts',`<button class="btn btn-primary btn-sm" onclick="showConnect()">${ic('plus','ico-sm')} Connect</button>`)+`
  <div class="content"><div class="wrap">
    ${PageHead('Accounts','Connect the networks you publish to. Tokens are encrypted — we never store passwords.')}
    <div class="tabs">${[['connected','Connected'],['add','Add a network'],['matrix','Capabilities']].map(([t,l])=>`<div class="tab ${tab===t?'active':''}" onclick="state.socialTab='${t}';render()">${l}</div>`).join('')}</div>
    ${tab==='connected'?`<div class="g-auto">
        ${state.accounts.map(a=>`<div class="conn on">${plat(a.p,'pl-lg')}<div class="conn-main"><div class="conn-name">${esc(a.name)}</div><div class="conn-sub">${platName(a.p)}</div><div class="mt1">${badge(a.status)}</div></div>${a.status==='expired'&&connectKind(a.p)==='oauth'?`<button class="btn btn-primary btn-sm" onclick="oauthConnect('${a.p}')">Reconnect</button>`:''}<button class="btn btn-secondary btn-sm acct-disc" onclick="removeAccount('${a.id}')">${ic('trash','ico-sm')} Disconnect</button></div>`).join('')}
        <div class="conn" style="border-style:dashed;cursor:pointer;justify-content:center;color:var(--ink-3)" onclick="showConnect()">${ic('plus','ico-sm')} Connect a network</div>
      </div>${!state.accounts.length?comingSoon('at','No accounts yet','Connect a network to publish for real.'):''}`
    :tab==='add'?`
      <div class="section-row">${ic('checkCircle','ico-sm')}<span class="card-title">Sign in with the network</span></div>
      <div class="g-auto mb3">${signin.map(p=>{const c=conn(p);const r=platReady(p.key);return `<div class="conn ${c?'on':''}">${plat(p.key,'pl-lg')}<div class="conn-main"><div class="conn-name">${platName(p.key)}</div><div class="conn-sub">${r?'sign in with '+platName(p.key):'not switched on yet'}</div></div>${c?badge(c.status):r?`<button class="btn btn-secondary btn-sm" onclick="oauthConnect('${p.key}')">Connect</button>`:`<button class="btn btn-secondary btn-sm" disabled>Soon</button>`}</div>`;}).join('')}</div>
      <div class="section-row">${ic('shield','ico-sm')}<span class="card-title">Connect with your own key</span></div>
      <div class="g-auto mb3">${manual.map(p=>{const c=conn(p);return `<div class="conn ${c?'on':''}">${plat(p.key,'pl-lg')}<div class="conn-main"><div class="conn-name">${platName(p.key)}</div><div class="conn-sub">your own credential</div></div>${c?badge(c.status):`<button class="btn btn-secondary btn-sm" onclick="showConnect('${p.key}')">Connect</button>`}</div>`;}).join('')}</div>
      ${noapi.length?`<div class="section-row">${ic('info','ico-sm')}<span class="card-title">No posting API</span></div>
      <p class="muted tsm mb2">These networks don't let outside apps publish. Write the post here and share it from their app.</p>
      <div class="g-auto">${noapi.map(p=>`<div class="conn">${plat(p.key,'pl-lg')}<div class="conn-main"><div class="conn-name">${platName(p.key)}</div><div class="conn-sub">post from the ${platName(p.key)} app</div></div></div>`).join('')}</div>`:''}`
    :`<div class="note mb3">${ic('info')}<span>What each network supports and how it's approved. "Live" networks publish today; the rest switch on once their developer app is set up.</span></div>
      <div class="tw"><table><thead><tr><th>Network</th><th style="text-align:center">Post</th><th style="text-align:center">Image</th><th style="text-align:center">Video</th><th style="text-align:center">Schedule</th><th>Access</th><th>Status</th></tr></thead><tbody>
        ${PLATS.map(p=>{const c=cap[p]||{};const y=x=>x?`<span class="mx-y">${ic('check','ico-sm')}</span>`:`<span class="mx-n">${ic('x','ico-sm')}</span>`;const k=connectKind(p);const st=k==='assisted'?'<span class="badge b-gray"><span class="dot"></span>No API</span>':(k==='manual'||platReady(p))?'<span class="badge b-pos"><span class="dot"></span>Live</span>':'<span class="badge b-warn"><span class="dot"></span>Not switched on</span>';
          return `<tr><td><div class="flex ac gap2">${plat(p,'pl-sm')}<span class="fsb">${platName(p)}</span></div></td><td class="mx">${y(c.text)}</td><td class="mx">${y(c.image)}</td><td class="mx">${y(c.video)}</td><td class="mx">${y(c.sched)}</td><td><span class="badge b-gray">${c.approval||''}</span></td><td>${st}</td></tr>`;}).join('')}
      </tbody></table></div>`}
  </div></div>`;
}
function showConnect(p){ state.connectPlat=p||(state.platforms.find(x=>connectKind(x.key)==='manual')||{key:'bs'}).key; state.modal='connect'; renderModal(); }
function renderConnectFields(){ const spec=CONNECT_SPECS[state.connectPlat]; const box=document.getElementById('c_fields'); if(!spec||!box)return;
  box.innerHTML=spec.fields.map(f=>`<div class="fg"><label class="fl">${f.label}</label><input id="${f.id}" type="${f.type||'text'}" placeholder="${esc(f.ph||'')}"></div>`).join('')+`<div class="note">${ic('info')}<span>${esc(spec.help)}</span></div>`+(spec.setup?`<button class="btn btn-secondary btn-full mt2" onclick="openSetup()">${ic('external','ico-sm')} Open ${esc(platName(state.connectPlat))} setup page</button>`:''); }
function openSetup(){ const s=CONNECT_SPECS[state.connectPlat]; if(!s||!s.setup)return; const u=typeof s.setup==='function'?s.setup():s.setup; if(!u){ toast('Add your site first','Enter your WordPress site URL above, then tap this again.','info'); return; } try{ window.open(u,'_blank','noopener'); }catch(e){ window.location.href=u; } }
function setConnectPlat(k){ state.connectPlat=k; renderModal(); }
async function doConnect(){ const spec=CONNECT_SPECS[state.connectPlat]; if(!spec)return; const miss=spec.fields.find(f=>!f.optional&&!v(f.id)); if(miss)return toast('Missing field','Enter '+miss.label,'warning');
  await guard(async()=>{ await spec.submit(); state.accounts=(await API.accounts()).map(mapAccount); closeModal(); toast('Connected','You can now publish to it.','success'); render(); }); }
async function removeAccount(id){ await guard(async()=>{ await API.accountDelete(id); state.accounts=(await API.accounts()).map(mapAccount); toast('Removed',''); render(); }); }
async function oauthConnect(key){ try{ const r=await API.oauthStart(key); if(r&&r.authorizeUrl&&!r.authorizeUrl.startsWith('#')){ toast('Opening '+platName(key),'Redirecting to sign in…','info'); window.location.href=r.authorizeUrl; } else { toast(platName(key)+' not ready','Its developer app needs to be configured first.','info'); } }catch(e){ if(e.status===402)showUpgrade(e.message); else toast(platName(key)+' needs setup', e.message||'This network isn\'t configured yet.','info'); } }

// ---------- compose ----------
function connAccts(){ return state.accounts.filter(a=>a.status==='connected'); }
function accById(id){ return state.accounts.find(a=>String(a.id)===String(id)); }
function variantText(id){ return state.variants[id]!=null?state.variants[id]:(state.composeText||''); }
function setComposeTarget(t){ state.composeTarget=t; render(); }
function Compose(){
  const sel=state.composeAccounts, target=state.composeTarget||'all';
  const t=target==='all'?(state.composeText||''):variantText(target);
  const pvAcc=target==='all'?null:accById(target), pvPlat=pvAcc?pvAcc.p:(connAccts()[0]?connAccts()[0].p:'ig'), pvName=pvAcc?pvAcc.name:(connAccts()[0]?connAccts()[0].name:'yourbrand');
  return Topbar('Compose')+`
  <div class="content"><div class="wrap">
    ${PageHead('Compose','Write once, tailor per network, publish for real to your connected accounts.')}
    ${state.editingId?`<div class="note mb3" style="border-color:var(--accent);background:#eef1ff"><span class="flex ac gap2" style="flex:1">${ic('edit')}<span>Editing a draft — saving updates it; scheduling or publishing converts it.</span></span><button class="btn btn-ghost btn-sm" onclick="cancelEdit()">Cancel</button></div>`:''}
    ${!connAccts().length?`<div class="note mb3">${ic('alert')}<span>No connected accounts yet. <a onclick="navigate('accounts')" style="color:var(--accent-ink);font-weight:600">Connect a network →</a></span></div>`:''}
    <div class="g-7-5">
      <div>
        <div class="card mb3"><div class="card-head"><span class="card-title">Post to accounts</span><button class="btn btn-ghost btn-sm" onclick="toggleAllAccounts()">Select all</button></div>
          ${connAccts().length?acctSelector():`<p class="muted tsm">Connect an account under Accounts first.</p>`}
          <div class="txs muted3 mt2">${sel.length} destination${sel.length!==1?'s':''} · one publishing job per account.</div></div>
        <div class="card mb3"><div class="card-head"><span class="card-title">Content</span><span class="flex gap2"><button class="btn btn-ghost btn-sm" onclick="state.aiMode='link';navigate('ai-text')">${ic('link','ico-sm')} From a link</button><button class="btn btn-ghost btn-sm" onclick="state.aiMode='topic';navigate('ai-text')">${ic('spark','ico-sm')} Write with AI</button></span></div>
          ${sel.length?`<div class="flex ac gap2 mb3 wrap-f"><button class="btn btn-secondary btn-sm" onclick="adaptAll()" ${state.adaptBusy?'disabled':''}>${state.adaptBusy?'<span class="spin"></span> Adapting…':`${ic('wand','ico-sm')} Adapt for each network`}</button><span class="txs muted3">AI rewrites the shared caption to fit each network's length and style. Uses one AI post per network.</span></div>`:''}
          <div class="chips mb3" style="gap:6px">
            <button class="ptoggle ${target==='all'?'on':''}" onclick="setComposeTarget('all')">${ic('layers','ico-sm')} All accounts</button>
            ${sel.map(id=>{const a=accById(id);return a?`<button class="ptoggle ${String(target)===String(id)?'on':''}" onclick="setComposeTarget('${id}')">${plat(a.p,'pl-xs')} <span class="trunc" style="max-width:90px">${esc(a.name)}</span>${state.variants[id]!=null?' <span style="color:var(--accent)">•</span>':''}</button>`:'';}).join('')}
          </div>
          ${target==='all'?`<div class="txs muted3 mb2">Shared caption — used everywhere unless customized per account.</div>`:`<div class="flex ac gap2 mb2 wrap-f"><span class="badge ${state.variants[target]!=null?'b-accent':'b-gray'}"><span class="dot"></span>${state.variants[target]!=null?'Customized':'Using shared caption'}</span>${state.variants[target]!=null?`<button class="btn btn-ghost btn-sm" onclick="resetVariant('${target}')">${ic('refresh','ico-sm')} Reset</button>`:''}</div>`}
          <textarea id="c_text" placeholder="What do you want to say?" style="min-height:140px" oninput="editContent(this)">${esc(t)}</textarea>
          <div class="cc" id="cc">${ccText(target,t)}</div></div>
        <div class="card mb3"><div class="card-head"><span class="card-title">Media</span><span class="txs muted3">optional · image posts with your caption</span></div>
          ${state.composeMedia.length?`<div class="chips mb3" style="gap:8px">${state.composeMedia.map(m=>`<div style="position:relative;line-height:0">${m.url?`<img src="${m.url}" style="width:74px;height:74px;object-fit:cover;border-radius:9px;border:1px solid var(--line)">`:`<div style="width:74px;height:74px;border-radius:9px;border:1px solid var(--line);display:flex;align-items:center;justify-content:center;background:var(--bg2)">${ic('image')}</div>`}<button onclick="removeMedia('${m.key}')" title="Remove" style="position:absolute;top:-7px;right:-7px;background:var(--ink);color:#fff;border:none;border-radius:50%;width:21px;height:21px;cursor:pointer;font-size:13px;line-height:1">×</button></div>`).join('')}</div>`:''}
          <div class="flex gap2 wrap-f ac">
            <label class="btn btn-secondary btn-sm" style="cursor:pointer">${ic('image','ico-sm')} Upload image<input type="file" accept="image/*" style="display:none" onchange="onUploadMedia(this)"></label>
          </div>
          ${freeNoImages()?`<div class="txs muted3 mt2">AI images come with paid plans.</div>`:`<div class="flex gap2 ac mt2"><input id="cm_prompt" placeholder="…or describe an image to generate with AI" style="flex:1" onkeydown="if(event.key==='Enter')composeGenImage()"><button class="btn btn-secondary btn-sm" onclick="composeGenImage()">${ic('wand','ico-sm')} Generate</button></div>`}
        </div>
        <div class="card"><div class="section-row">${ic('clock','ico-sm')}<span class="card-title">When</span></div>
          ${isFree()?`<div class="note mb2">${ic('info')}<span>Free posts go out right away. Scheduling comes with paid plans. <a onclick="showUpgrade('Upgrade to schedule posts')" style="color:var(--accent-ink);font-weight:600">See plans →</a></span></div>`:`<div class="fr"><div class="fg"><label class="fl">Date</label><input type="date" id="c_date"></div><div class="fg"><label class="fl">Time</label><input type="time" id="c_time" value="09:00"></div></div>`}
          <div id="c_vres"></div>
          <div class="flex gap2 wrap-f mt2">
            <button class="btn btn-secondary" onclick="doValidate()">Preflight check</button>
            <button class="btn btn-secondary" onclick="doPost('draft')">Save draft</button>
            ${isFree()?'':`<button class="btn btn-secondary" onclick="doPost('schedule')">${ic('clock','ico-sm')} Schedule</button>`}
            <button class="btn btn-primary" onclick="doPost('publish')">${ic('send','ico-sm')} Publish now</button>
          </div></div>
      </div>
      <div class="card"><div class="card-head"><span class="card-title">Preview</span><span class="txs muted3">${target==='all'?'Shared':platName(pvPlat)}</span></div>
        <div style="border:1px solid var(--line);border-radius:var(--r);overflow:hidden">
          <div class="flex ac gap2" style="padding:11px;border-bottom:1px solid var(--line)">${plat(pvPlat,'pl')}<div><div class="tsm fb">${esc(pvName)}</div><div class="txs muted3">${platName(pvPlat)}</div></div><span class="ml-auto muted3">${ic('dots','ico-sm')}</span></div>
          ${state.composeMedia.length&&state.composeMedia[0].url?`<img src="${state.composeMedia[0].url}" style="width:100%;max-height:260px;object-fit:cover;display:block;border-bottom:1px solid var(--line)">`:''}
          <div style="padding:12px"><div class="flex gap3 mb2">${ic('heart')}${ic('message')}${ic('send')}</div><div class="tsm" style="line-height:1.5"><b>${esc(pvName)}</b> ${esc((t||'Your caption will appear here.').slice(0,200))}${t.length>200?'…':''}</div></div>
        </div></div>
    </div>
  </div></div>`;
}
function planCap(){ const c=state.credits||{}; return isUnlimited()?0:(Number(c.maxPostChars)||0); }
// Social accounts one post can go to at once on this plan.
function perPostCap(){ const c=state.credits||{}; return isUnlimited()?100000:(Number(c.maxAccountsPerPost)||20); }
function capSel(ids){ return ids.slice(0, perPostCap()); }
function ccPlan(n){ const cap=planCap(); if(!cap)return ''; const cls=n>cap?'danger':n>cap*0.9?'warn':''; return `  ·  <span class="${cls}">Plan ${n}/${cap} characters</span>`; }
function ccText(target,t){ const n=(t||'').length; if(target==='all'){ const ps=[...new Set(state.composeAccounts.map(id=>{const a=accById(id);return a&&a.p;}).filter(Boolean))]; return ps.map(p=>{const L=LIMITS[p]||3000,cls=n>L?'danger':n>L*0.9?'warn':'';return `<span class="${cls}">${platName(p)} ${n}/${L}</span>`;}).join('  ·  ')+ccPlan(n); } const a=accById(target); const L=LIMITS[a?a.p:'ig']||3000,cls=n>L?'danger':n>L*0.9?'warn':''; return `<span class="${cls}">${a?esc(a.name):''} ${n}/${L}</span>`+ccPlan(n); }
function editContent(el){ const tg=state.composeTarget||'all'; if(tg==='all')state.composeText=el.value; else state.variants[tg]=el.value; const c=document.getElementById('cc'); if(c)c.innerHTML=ccText(tg,el.value); }
// Adaptive posts: AI rewrites the shared caption for each selected network and puts
// the result in that account's own caption, where it can still be edited or reset.
async function adaptAll(){ if(state.adaptBusy)return; const el=document.getElementById('c_text'); if(el&&(state.composeTarget||'all')==='all')state.composeText=el.value;
  const text=(state.composeText||'').trim(); if(!text)return toast('Write the shared caption first','Adapting starts from the caption under "All accounts".','warning');
  const plats=[...new Set(state.composeAccounts.map(id=>{const a=accById(id);return a&&a.p;}).filter(Boolean))]; if(!plats.length)return;
  state.adaptBusy=true; render();
  await guard(async()=>{ const r=await API.aiAdapt({text, platforms:plats}); const by={}; (r.variants||[]).forEach(v=>{by[v.platform]=v.text;});
    let n=0; state.composeAccounts.forEach(id=>{const a=accById(id); if(a&&by[a.p]){ state.variants[id]=by[a.p]; n++; }});
    const done=Object.keys(by).map(platName).join(', ');
    if(r.stopped) toast('Adapted some networks', `Done for ${done}. ${r.stopped}`,'warning'); else toast('Adapted', `Tailored for ${done}. Pick an account above to see or edit its version.`,'success');
    try{ state.credits=await API.aiCredits(); }catch(_){} });
  state.adaptBusy=false; render(); }
function resetVariant(id){ delete state.variants[id]; toast('Reset','Back to shared caption.','info'); render(); }
function acctSelector(){ const sel=state.composeAccounts; return connAccts().map(a=>`<label class="flex ac gap3" style="padding:9px 2px;border-top:1px solid var(--line);cursor:pointer"><input type="checkbox" ${sel.includes(a.id)?'checked':''} onchange="toggleComposeAccount('${a.id}')" style="width:auto;margin:0">${plat(a.p,'pl')}<div style="flex:1;min-width:0"><div class="tsm fsb trunc">${esc(a.name)}</div><div class="txs muted3">${platName(a.p)}</div></div>${sel.includes(a.id)?`<span class="badge b-accent"><span class="dot"></span>Selected</span>`:''}</label>`).join(''); }
function toggleComposeAccount(id){ id=idOf(id); const i=state.composeAccounts.findIndex(x=>String(x)===String(id)); if(i>=0){ if(state.composeAccounts.length>1){state.composeAccounts.splice(i,1); delete state.variants[id]; if(String(state.composeTarget)===String(id))state.composeTarget='all';} } else { const cap=perPostCap(); if(state.composeAccounts.length>=cap){ showUpgrade(`Your plan posts to up to ${cap} account${cap===1?'':'s'} at a time. Upgrade to post to more at once.`); return render(); } state.composeAccounts.push(id); } render(); }
function idOf(id){ const a=accById(id); return a?a.id:id; }
function toggleAllAccounts(){ const all=connAccts().map(a=>a.id); const full=capSel(all); state.composeAccounts=state.composeAccounts.length===full.length?(all.length?[all[0]]:[]):full; if(all.length>full.length)toast('Plan limit',`Your plan posts to up to ${full.length} account${full.length===1?'':'s'} at a time, so I picked the first ${full.length}.`,''); render(); }
function destList(){ const mk=state.composeMedia.map(m=>m.key).filter(Boolean); return state.composeAccounts.map(id=>{ const vt=state.variants[id]; const d={accountId:String(id)}; if(vt!=null&&vt!==state.composeText)d.text=vt; if(mk.length)d.mediaKeys=mk; return d; }); }
async function doValidate(){ if(!state.composeAccounts.length)return toast('Pick an account','',''); await guard(async()=>{ const r=await API.validatePost({sharedText:state.composeText||'', destinations:state.composeAccounts.map(id=>({accountId:String(id),text:state.variants[id]!=null?state.variants[id]:undefined,mediaCount:state.composeMedia.length}))});
  const box=document.getElementById('c_vres'); box.innerHTML=`<div style="margin:10px 0">${r.results.map(x=>`<div class="flex ac gap2" style="padding:6px 0;border-top:1px solid var(--line)"><span class="badge ${x.ok?'b-pos':'b-neg'}"><span class="dot"></span>${x.ok?'OK':'Blocked'}</span><span class="tsm">${esc(x.platform||'')} ${esc(x.handle||'')}</span></div>${(x.errors||[]).map(e=>`<div class="txs" style="color:var(--neg);padding-left:2px">✕ ${esc(e)}</div>`).join('')}${(x.warnings||[]).map(w=>`<div class="txs" style="color:var(--warn);padding-left:2px">⚠ ${esc(w)}</div>`).join('')}`).join('')}</div>`; }); }
function newPost(){ state.editingId=null; state.composeText=''; state.variants={}; state.composeMedia=[]; state.composeTarget='all'; navigate('compose'); }
// Upload a File/Blob to object storage via a presigned URL, return the attachable media ref.
// Shrink a raster image before upload: cap the longest side and re-encode as WebP
// (far smaller than PNG/JPEG). Falls back to the original if WebP isn't supported.
async function compressImage(src, maxDim, quality){ maxDim=maxDim||1600; quality=quality||0.82;
  try{
    const url=typeof src==='string'?src:URL.createObjectURL(src);
    const img=await new Promise((res,rej)=>{const i=new Image(); i.onload=()=>res(i); i.onerror=rej; i.src=url;});
    let w=img.naturalWidth||img.width, h=img.naturalHeight||img.height; const sc=Math.min(1, maxDim/Math.max(w,h));
    w=Math.max(1,Math.round(w*sc)); h=Math.max(1,Math.round(h*sc));
    const c=document.createElement('canvas'); c.width=w; c.height=h; c.getContext('2d').drawImage(img,0,0,w,h);
    const out=await new Promise(res=>c.toBlob(res,'image/webp',quality));
    if(typeof src!=='string')URL.revokeObjectURL(url);
    return (out&&out.size)? out : (typeof src==='string'? await (await fetch(src)).blob() : src);
  }catch(e){ return typeof src==='string'? await (await fetch(src)).blob() : src; }
}
async function uploadBlob(blob, filename, kind, transient=true){
  const ct=blob.type||'image/png';
  const sign=await API.mediaSign({filename, contentType:ct, kind});
  if(!sign||!sign.uploadUrl)throw new Error('Image storage isn\'t set up yet.');
  const put=await fetch(sign.uploadUrl,{method:'PUT',headers:{'Content-Type':ct},body:blob});
  if(!put.ok)throw new Error('Upload failed ('+put.status+')');
  const asset=await API.mediaRegister({key:sign.key, kind, bytes:blob.size, transient});
  return {key:sign.key, url:URL.createObjectURL(blob), kind, id:asset&&asset.id};
}
async function onUploadMedia(input){ const f=input.files&&input.files[0]; if(!f)return; if(!/^image\//.test(f.type)){input.value='';return toast('Images only','Pick an image file.','warning');}
  await guard(async()=>{ const webp=await compressImage(f); const name=(f.name||'upload').replace(/\.[^.]+$/,'')+'.webp'; const m=await uploadBlob(webp, name, 'image'); state.composeMedia.push(m); toast('Added','Image attached (optimized).','success'); render(); }); input.value=''; }
async function composeGenImage(){ const el=document.getElementById('cm_prompt'); const p=(el&&el.value||'').trim(); if(!p)return toast('Describe it','Type what the image should show.','warning');
  await guard(async()=>{ const tier=imgTier(); toast('Generating',tier==='advanced'?'Creating with Nano Banana 2…':'Creating your image…','info');
    const r=await API.aiImage({prompt:p, tier}); const webp=await compressImage(r.url,1600,0.85); const m=await uploadBlob(webp,'ai-image.webp','image'); state.composeMedia.push(m); state.credits=await API.aiCredits(); toast('Added','AI image attached (optimized).','success'); render(); }); }
function removeMedia(key){ state.composeMedia=state.composeMedia.filter(m=>m.key!==key); render(); }
function editDraft(id){ const p=(state.posts||[]).find(x=>String(x.id)===String(id)); if(!p)return;
  state.editingId=id; state.composeText=p.text||''; state.composeTarget='all'; state.variants={};
  const allKeys=[...new Set((p.dests||[]).flatMap(d=>d.mediaKeys||[]))]; state.composeMedia=allKeys.map(k=>({key:k, url:'', kind:'image'}));
  const conn=connAccts().map(a=>String(a.id));
  state.composeAccounts=capSel((p.dests||[]).map(d=>d.accountId).filter(a=>conn.includes(String(a))));
  if(!state.composeAccounts.length&&conn.length)state.composeAccounts=[conn[0]];
  (p.dests||[]).forEach(d=>{ if(d.text&&d.text!==p.text&&state.composeAccounts.includes(d.accountId))state.variants[d.accountId]=d.text; });
  navigate('compose'); toast('Editing draft','Make your changes and save.','info'); }
function cancelEdit(){ state.editingId=null; state.composeText=''; state.variants={}; state.composeMedia=[]; state.composeTarget='all'; navigate('scheduled'); state.scheduledTab='drafts'; render(); }
async function deleteDraft(id){ if(!confirm('Delete this draft? This cannot be undone.'))return; await guard(async()=>{ await API.deletePost(id); state.posts=(await API.posts()).map(mapPost); toast('Deleted','Draft removed.','success'); render(); }); }
async function doPost(action){ if(!state.composeAccounts.length)return toast('Pick an account','','');
  if(action!=='draft'){ const cap=planCap(); if(cap>0){ const outs=[state.composeText||'',...state.composeAccounts.map(id=>state.variants[id]!=null?state.variants[id]:(state.composeText||''))]; const longest=outs.reduce((m,x)=>Math.max(m,(x||'').length),0); if(longest>cap)return toast('Over plan limit',`This post is ${longest} characters — your plan allows ${cap} characters per post. Shorten it or upgrade.`,'warning'); } }
  let iso=null;
  if(action==='schedule'){ const d=document.getElementById('c_date').value,ti=document.getElementById('c_time').value||'09:00'; if(!d)return toast('Pick a date','Choose a date to schedule.','warning'); iso=new Date(`${d}T${ti}`).toISOString(); }
  if(action==='draft'){ return executePost('draft', null); }
  // Publish / schedule: show a final review the user confirms before anything goes out.
  state.reviewAction=action; state.reviewSched=iso; state.modal='review'; renderModal();
}
function confirmPost(){ const a=state.reviewAction, iso=state.reviewSched; closeModal(); executePost(a, iso); }
async function executePost(action, iso){
  const dests=destList();
  if(action==='schedule' && iso) dests.forEach(x=>x.scheduledAt=iso);
  const editId=state.editingId;
  await guard(async()=>{
    if(editId && action==='draft'){
      await API.updatePost(editId, {sharedText:state.composeText||'', destinations:dests});
      toast('Draft updated','Your changes are saved.','success');
    } else {
      await API.createPost({sharedText:state.composeText||'', action, destinations:dests});
      // Editing a draft then scheduling/publishing: remove the original draft.
      if(editId) try{ await API.deletePost(editId); }catch(e){}
      toast(action==='publish'?'Publishing':action==='schedule'?'Scheduled':'Draft saved', action==='publish'?'Sent to your networks.':action==='draft'&&draftDays()?`Kept for ${draftDays()} days on your plan.`:'', 'success');
    }
    state.editingId=null; state.composeText=''; state.variants={}; state.composeMedia=[]; state.composeTarget='all';
    state.posts=(await API.posts()).map(mapPost); state.credits=await API.aiCredits();
    if(editId&&action==='draft')state.scheduledTab='drafts';
    navigate('scheduled'); pollPosts(); }); }
function ReviewModal(){ const action=state.reviewAction; const accs=state.composeAccounts.map(id=>accById(id)).filter(Boolean);
  const custom=state.composeAccounts.filter(id=>state.variants[id]!=null).length;
  const whenLabel = action==='schedule' && state.reviewSched ? new Date(state.reviewSched).toLocaleString() : 'Immediately';
  const cap=(state.composeText||'');
  return `<div class="overlay" onclick="if(event.target===this)closeModal()"><div class="modal" style="max-width:520px">
    <div class="card-head"><span class="card-title">Review before ${action==='schedule'?'scheduling':'publishing'}</span><button class="btn btn-ghost btn-sm" onclick="closeModal()">✕</button></div>
    <div class="txs muted3 mb2">Check everything looks right. Nothing is sent until you confirm.</div>
    <div class="card mb3"><div class="flex ac" style="justify-content:space-between"><span class="tsm muted">Posting to</span><span class="tsm fb">${accs.length} account${accs.length===1?'':'s'}</span></div>
      <div class="chips mt2" style="gap:6px">${accs.map(a=>`<span class="ptoggle">${plat(a.p,'pl-xs')} <span class="trunc" style="max-width:110px">${esc(a.name)}</span></span>`).join('')}</div>
      ${custom?`<div class="txs muted3 mt2">${custom} account${custom===1?' has a':'s have'} customized caption.</div>`:''}
    </div>
    ${state.composeMedia.length?`<div class="chips mb3" style="gap:8px">${state.composeMedia.map(m=>m.url?`<img src="${m.url}" style="width:60px;height:60px;object-fit:cover;border-radius:8px;border:1px solid var(--line)">`:`<div style="width:60px;height:60px;border-radius:8px;border:1px solid var(--line);display:flex;align-items:center;justify-content:center;background:var(--bg2)">${ic('image')}</div>`).join('')}</div>`:''}
    <div class="card mb3"><div class="txs muted3 mb1">Caption</div><div class="tsm" style="line-height:1.55;white-space:pre-wrap;max-height:180px;overflow:auto">${esc(cap)||'<span style="color:var(--mute)">(no caption)</span>'}</div></div>
    <div class="flex ac mb3" style="justify-content:space-between;padding:9px 0;border-top:1px solid var(--line);border-bottom:1px solid var(--line)"><span class="tsm muted">${action==='schedule'?'Scheduled for':'Goes out'}</span><span class="tsm fb">${esc(whenLabel)}</span></div>
    <div class="note mb3">${ic('info')}<span>Captions are checked by content review before going live. You can still edit after scheduling.</span></div>
    <div class="flex gap2" style="justify-content:flex-end"><button class="btn btn-secondary" onclick="closeModal()">Back to edit</button><button class="btn btn-primary" onclick="confirmPost()">${ic(action==='schedule'?'clock':'send','ico-sm')} ${action==='schedule'?'Confirm & schedule':'Confirm & publish'}</button></div>
  </div></div>`; }

// ---------- AI ----------
function AIText(){ const cv=creditVals(); const link=state.aiMode==='link'; return Topbar('AI Content')+`
  <div class="content"><div class="wrap">
    ${PageHead('AI Content','Draft with Claude, ChatGPT or Gemini for a network and tone, then send it to the composer.',`<span class="badge ${byokStatus().byokText?'b-pos':'b-accent'}"><span class="dot"></span>${cv.unl?'Unlimited':byokBadgeText('text')||cv.textK+'k tokens left'}</span>`)}
    ${freeNoText()?`<div class="note mb3">${ic('info')}<span>AI writing comes with paid plans. You can still write and publish your own posts. <a onclick="showUpgrade('Upgrade to write posts with AI')" style="color:var(--accent-ink);font-weight:600">See plans →</a> Or connect your own Claude, ChatGPT or Gemini key below.</span></div>`:''}
    ${byokGroup('text')}
    <div class="g-5-7">
      <div class="card"><div class="section-row">${ic('wand','ico-sm')}<span class="card-title">Brief</span></div>
        <div class="chips mb3" style="gap:6px"><button class="ptoggle ${link?'':'on'}" onclick="setAiMode('topic')">${ic('edit','ico-sm')} From a topic</button><button class="ptoggle ${link?'on':''}" onclick="setAiMode('link')">${ic('link','ico-sm')} From a website link</button></div>
        ${link?`<div class="fg"><label class="fl">Web page link</label><input id="ai_url" type="url" inputmode="url" placeholder="https://yoursite.com/blog/new-feature" value="${esc(state.aiUrl)}" oninput="state.aiUrl=this.value" onkeydown="if(event.key==='Enter')genAI()"><div class="txs muted3 mt1">We read the page and write a post from it. Uses about one AI post. Pages that need a login can't be read.</div></div>`
        :`<div class="fg"><label class="fl">What's it about?</label><textarea id="ai_topic" placeholder="e.g. New scheduling feature that saves 10 hours a week" oninput="state.aiTopic=this.value">${esc(state.aiTopic||'New scheduling feature that suggests the best time to post from your own audience data.')}</textarea></div>`}
        <div class="fr"><div class="fg"><label class="fl">Network</label><select id="ai_net" onchange="state.aiNet=this.value">${PLATS.map(p=>`<option value="${p}" ${p===state.aiNet?'selected':''}>${platName(p)}</option>`).join('')}</select></div>
          <div class="fg"><label class="fl">Tone</label><select id="ai_tone" onchange="state.aiTone=this.value">${['Professional','Friendly','Bold','Educational','Playful'].map(t=>`<option ${t===state.aiTone?'selected':''}>${t}</option>`).join('')}</select></div></div>
        ${link?`<label class="flex ac gap2 tsm muted" style="margin-bottom:14px;cursor:pointer"><input type="checkbox" id="ai_inclink" ${state.aiIncludeLink?'checked':''} onchange="state.aiIncludeLink=this.checked" style="width:auto;margin:0"> Put the link at the end of the post</label>`:''}
        ${cv.prem>0?`<label class="flex ac gap2 tsm muted" style="margin-bottom:14px;cursor:pointer"><input type="checkbox" id="ai_prem" style="width:auto;margin:0"> Use premium model (Claude Sonnet)</label>`:''}
        <button class="btn btn-primary btn-full btn-lg" id="ai_btn" onclick="genAI()">${state.aiBusy?`<span class="spin"></span> ${link?'Reading the page…':'Writing…'}`:`${ic('spark','ico-sm')} ${link?'Write from link':'Generate'}`}</button>
      </div>
      <div class="card"><div class="card-head"><span class="card-title">Draft</span>${state.aiText?`<span class="badge b-pos"><span class="dot"></span>Ready</span>`:''}</div>
        ${state.aiText?`${aiSourceLine()}<div class="ai-out">${esc(state.aiText)}</div>
          <div class="chips mt3">${[['refresh','Regenerate','genAI()'],['arrowDown','Shorten',"rewriteAI('short')"],['arrowUp','Expand',"rewriteAI('long')"],['wand','Improve',"rewriteAI('improve')"],['hash','Hashtags',"rewriteAI('tags')"]].map(([i,l,f])=>`<button class="btn btn-secondary btn-sm" onclick="${f}">${ic(i,'ico-sm')} ${l}</button>`).join('')}</div>
          <div class="flex gap2 mt3 wrap-f" style="padding-top:15px;border-top:1px solid var(--line)"><button class="btn btn-primary" onclick="sendToCompose()">${ic('send','ico-sm')} Use in composer</button>${state.aiSource&&state.aiSource.image?`<button class="btn btn-secondary" onclick="linkImageToCompose()">${state.aiImgBusy?'<span class="spin"></span> Adding…':`${ic('image','ico-sm')} Add the page's image`}</button>`:''}<button class="btn btn-ghost" onclick="copyText()">${ic('copy','ico-sm')} Copy</button></div>`
        :comingSoon(link?'link':'spark','No draft yet',link?'Paste a link to an article, product or blog post, then write from it. You can edit before posting.':'Fill in the brief and generate. You can edit before posting.')}
      </div>
    </div>
  </div></div>`; }
function aiSourceLine(){ const s=state.aiSource; if(!s)return ''; const name=s.title||s.siteName||s.url; return `<div class="txs muted3 mb2 trunc">${ic('link','ico-sm')} From: ${esc(name)}${s.truncated?' (long page, first part used)':''}</div>`; }
function setAiMode(m){ state.aiMode=m; render(); }
// Longest post to ask the AI for: the network's limit, the plan's limit, and a sensible cap.
function aiMaxChars(net){ const caps=[LIMITS[net]||3000, 3000]; const pc=planCap(); if(pc>0)caps.push(pc); return Math.max(50, Math.min(...caps)); }
async function genAI(){ if(state.aiBusy)return;
  // Read the brief before re-rendering, so what was typed is what gets used.
  const tEl=document.getElementById('ai_topic'), uEl=document.getElementById('ai_url'), nEl=document.getElementById('ai_net'), toEl=document.getElementById('ai_tone'), pEl=document.getElementById('ai_prem'), lEl=document.getElementById('ai_inclink');
  if(tEl)state.aiTopic=tEl.value; if(uEl)state.aiUrl=uEl.value; if(nEl)state.aiNet=nEl.value; if(toEl)state.aiTone=toEl.value; if(lEl)state.aiIncludeLink=lEl.checked;
  const prem=!!(pEl&&pEl.checked), net=state.aiNet, tone=state.aiTone, link=state.aiMode==='link';
  if(link&&!(state.aiUrl||'').trim())return toast('Paste a link','Add the address of the page to write from.','warning');
  state.aiBusy=true; render();
  await guard(async()=>{
    if(link){ const r=await API.aiFromUrl({url:state.aiUrl.trim(), network:platName(net), tone, tier:prem?'premium':'economy', maxChars:aiMaxChars(net), includeLink:state.aiIncludeLink}); state.aiText=r.text||''; state.aiSource=r.source||null; }
    else { const prompt=(state.aiTopic||'').trim(); const r=await API.aiText({prompt:`Write a ${tone.toLowerCase()} ${platName(net)} post. ${prompt}`, network:net, tier:prem?'premium':'economy'}); state.aiText=r.text||''; state.aiSource=null; }
    state.credits=await API.aiCredits(); });
  state.aiBusy=false; render(); }
async function linkImageToCompose(){ const s=state.aiSource; if(!s||!s.image||state.aiImgBusy)return; state.aiImgBusy=true; render();
  await guard(async()=>{ const r=await API.aiLinkImage({url:s.image}); const webp=await compressImage(r.dataUrl,1600,0.85); const m=await uploadBlob(webp,'link-image.webp','image'); state.composeMedia.push(m); toast('Added',"The page's image is attached to your post.",'success'); });
  state.aiImgBusy=false; render(); }
async function rewriteAI(action){ if(!state.aiText)return; await guard(async()=>{ const map={short:'Rewrite this social post shorter while keeping the key message. Return only the post:',long:'Expand this social post with a bit more detail and a stronger hook. Return only the post:',improve:'Improve the clarity and impact of this social post. Return only the post:',tags:'Add 4-6 relevant hashtags to the end of this social post, keeping the rest unchanged. Return only the post:'}; const r=await API.aiText({prompt:`${map[action]||map.improve}\n\n${state.aiText}`,tier:'economy'}); state.aiText=r.text||state.aiText; state.credits=await API.aiCredits(); render(); }); }
// Keeps any image already attached (e.g. from the image page), so AI text and an AI image can go out in one post.
function sendToCompose(){ state.composeText=state.aiText; state.composeTarget='all'; navigate('compose'); toast('Added','Dropped into the composer.','success'); }
function copyText(){ try{navigator.clipboard&&navigator.clipboard.writeText(state.aiText);}catch(e){} toast('Copied',''); }
// ---------- bring-your-own AI key ----------
const BYOK_META = {
  anthropic: { label:'Anthropic (Claude)', short:'Claude', ph:'sk-ant-...', where:'console.anthropic.com', caps:['text'] },
  openai:    { label:'OpenAI (ChatGPT)',   short:'ChatGPT', ph:'sk-...',    where:'platform.openai.com', caps:['text','image'] },
  google:    { label:'Google (Gemini)',    short:'Gemini',  ph:'AIza...',   where:'aistudio.google.com/apikey', caps:['text','image'] },
};
// Providers offered per capability, in the same priority order the backend uses.
const BYOK_FOR = { text:['anthropic','openai','google'], image:['openai','google'] };
function byokStatus(){ const c=state.credits||{}; return { anthropic:false, openai:false, google:false, ...(c.byok||{}), byokText:!!c.byokText, byokImage:!!c.byokImage, activeText:c.byokActiveText||null, activeImage:c.byokActiveImage||null }; }
// Badge text naming the provider actually powering this capability.
function byokBadgeText(cap){ const s=byokStatus(); const active=cap==='text'?s.activeText:s.activeImage; if(!active)return ''; return `Included first, then your ${BYOK_META[active].short} key`; }
function byokGroup(cap){ return BYOK_FOR[cap].map(p=>byokCard(p,cap)).join(''); }
function byokCard(provider,cap){
  const m=BYOK_META[provider]; const powers = cap==='image'?'images':'text';
  const s=byokStatus(); const connected=!!s[provider];
  const active=(cap==='text'?s.activeText:s.activeImage)===provider;
  const activeNote = connected && !active ? ` <span class="badge b-gray">standby</span>` : '';
  return `<div class="card mb3"><div class="section-row">${ic('key','ico-sm')}<span class="card-title">Use your own ${m.label} key</span>${connected?`  <span class="badge b-pos"><span class="dot"></span>Connected</span>${activeNote}`:`  <span class="badge b-gray">Optional</span>`}</div>
    ${connected
      ? `<p class="txs muted mb2">${active?`Your plan's included ${powers} is used first. After that your ${m.short} key takes over with no limit, billed to your own ${m.short} account. It works for every brand in this workspace.`:`Connected, on standby — another key is powering ${powers} right now. Disconnect that one to use ${m.short}.`}</p>
         <button class="btn btn-secondary btn-sm" onclick="byokRemove('${provider}')">${ic('trash','ico-sm')} Disconnect</button>`
      : `<p class="txs muted mb2">Paste your own ${m.label} API key (from ${m.where}) to keep generating ${powers} with no limit once your plan's included ${powers} runs out. One key covers every brand in this workspace. It's encrypted at rest and never shared.${cap==='image'?' A Claude key can only write text, so images need an OpenAI or Gemini key.':''}</p>
         <div class="flex gap2 ac"><input id="byok_${provider}_${cap}" type="password" placeholder="${m.ph}" style="flex:1" autocomplete="off"><button class="btn btn-primary btn-sm" onclick="byokSave('${provider}','${cap}')">Connect</button></div>`}
  </div>`;
}
async function byokSave(provider,cap){ const el=document.getElementById('byok_'+provider+'_'+cap); const apiKey=(el&&el.value||'').trim(); if(!apiKey)return toast('Enter a key','Paste your API key first.','warning'); await guard(async()=>{ await API.aiKeySet({provider,apiKey}); state.credits=await API.aiCredits(); toast('Connected',`Your ${BYOK_META[provider].short} key is connected.`,'success'); render(); }); }
async function byokRemove(provider){ await guard(async()=>{ await API.aiKeyRemove(provider); state.credits=await API.aiCredits(); toast('Disconnected','Your key was removed.','info'); render(); }); }

// Free has no included AI images; uploads still work. True when on Free with none left and no own image key.
function isFree(){ const c=state.credits||{}; if(isUnlimited())return false; return typeof c.isFree==='boolean'?c.isFree:(!c.planKey||c.planKey==='free'); }
function freeNoText(){ const c=state.credits||{}; return isFree() && Number(c.textInRemaining||0)===0 && Number(c.textOutRemaining||0)===0 && !byokStatus().byokText; }
function freeNoImages(){ const c=state.credits||{}, cv=creditVals(); return isFree() && (cv.eco+cv.adv)===0 && !byokStatus().byokImage; }
function AIImage(){ const cv=creditVals(); return Topbar('AI Images')+`
  <div class="content"><div class="wrap">
    ${PageHead('AI Images','Generate on-brand visuals for your posts.',`<span class="badge ${byokStatus().byokImage?'b-pos':'b-accent'}"><span class="dot"></span>${cv.unl?'Unlimited':byokBadgeText('image')||(cv.eco+cv.adv)+' image credits'}</span>`)}
    ${freeNoImages()?`<div class="note mb3">${ic('info')}<span>AI images come with paid plans. You can still upload your own images to any post. <a onclick="showUpgrade('Upgrade to make AI images')" style="color:var(--accent-ink);font-weight:600">See plans →</a> Or connect your own ChatGPT or Gemini key below.</span></div>`:''}
    ${byokGroup('image')}
    <div class="g-5-7">
      <div class="card"><div class="section-row">${ic('image','ico-sm')}<span class="card-title">Describe it</span></div>
        <div class="fg"><label class="fl">Prompt</label><textarea id="img_prompt" style="min-height:92px" placeholder="A minimal editorial flat-lay on a warm desk in morning light">A minimal editorial flat-lay: laptop and notebook on a warm desk in soft morning light.</textarea></div>
        ${cv.unl?`<label class="flex ac gap2 tsm muted" style="margin-bottom:14px;cursor:pointer"><input type="checkbox" id="img_adv" style="width:auto;margin:0"> Use the advanced model (Nano Banana 2)</label>`:''}
        <button class="btn btn-primary btn-full btn-lg" onclick="genImage()">${ic('wand','ico-sm')} Generate</button></div>
      <div class="card">${state.genImg?`<img src="${state.genImg}" style="width:100%;border-radius:var(--r-sm);border:1px solid var(--line)"><div class="chips mt3"><button class="btn btn-secondary btn-sm" onclick="genImage()">${ic('refresh','ico-sm')} Regenerate</button></div><div class="flex gap2 mt3" style="padding-top:15px;border-top:1px solid var(--line)"><button class="btn btn-primary" onclick="imageToCompose()" ${state.imgBusy?'disabled':''}>${state.imgBusy?'<span class="spin"></span> Adding…':`${ic('send','ico-sm')} Use in post`}</button></div>`:comingSoon('image','Your image appears here','Describe what you want and generate.')}</div>
    </div>
  </div></div>`; }
// Attach the image-page result to the composer, keeping whatever caption and media are already there.
async function imageToCompose(){ if(!state.genImg||state.imgBusy)return; state.imgBusy=true; render();
  await guard(async()=>{ const webp=await compressImage(state.genImg,1600,0.85); const m=await uploadBlob(webp,'ai-image.webp','image'); state.composeMedia.push(m); navigate('compose'); toast('Added','AI image attached to your post.','success'); });
  state.imgBusy=false; render(); }
async function genImage(){ await guard(async()=>{ const tier=imgTier(); toast('Generating',tier==='advanced'?'Creating with Nano Banana 2…':'Creating your image…','info'); const r=await API.aiImage({prompt:(document.getElementById('img_prompt').value||'').trim(), tier}); state.genImg=r.url; state.credits=await API.aiCredits(); render(); }); }

// ---------- calendar / queue ----------
function Calendar(){
  const days=['Mon','Tue','Wed','Thu','Fri','Sat','Sun'],today=new Date(),y=today.getFullYear(),m=today.getMonth();
  let first=new Date(y,m,1).getDay(); first=(first+6)%7; const dim=new Date(y,m+1,0).getDate();
  const byDay={}; state.posts.forEach(p=>{ if(p.when&&p.when.getFullYear()===y&&p.when.getMonth()===m){ const d=p.when.getDate(); (byDay[d]=byDay[d]||[]).push(p);} });
  const evCls={scheduled:'ev-sched',published:'ev-pub',draft:'ev-draft',failed:'ev-fail',publishing:'ev-sched'};
  return Topbar('Calendar',`<button class="btn btn-primary btn-sm" onclick="newPost()">${ic('plus','ico-sm')} New post</button>`)+`
  <div class="content"><div class="wrap">
    ${PageHead(`${today.toLocaleString('default',{month:'long'})} ${y}`,'Your posts by scheduled or created date.')}
    <div class="flex ac gap2 mb3 wrap-f">${[['ev-sched','b-accent','Scheduled'],['ev-pub','b-pos','Published'],['ev-draft','b-gray','Draft'],['ev-fail','b-neg','Failed']].map(([c,b,l])=>`<span class="badge ${b}"><span class="dot"></span>${l}</span>`).join('')}</div>
    <div class="cal"><div class="cal-grid">${days.map(d=>`<div class="cal-hc">${d}</div>`).join('')}</div>
      <div class="cal-grid">${Array(first).fill(0).map(()=>`<div class="cal-c" style="background:var(--surface-2)"></div>`).join('')}
        ${Array(dim).fill(0).map((_,i)=>{const d=i+1,isT=d===today.getDate(),ev=byDay[d]||[];return `<div class="cal-c"><div class="cal-dn ${isT?'today':''}">${d}</div>${ev.slice(0,3).map(p=>`<div class="cal-ev ${evCls[p.status]||'ev-draft'}" title="${esc(p.text)}" onclick="navigate('scheduled')">${p.plat.slice(0,2).map(x=>plat(x,'pl-xs')).join('')}<span class="trunc">${esc((p.text||'post').slice(0,18))}</span></div>`).join('')}${ev.length>3?`<div class="txs muted3" style="padding-left:5px">+${ev.length-3}</div>`:''}</div>`;}).join('')}
      </div></div>
  </div></div>`;
}
// Draft retention comes from the plan (server: src/lib/draftRetention.ts). null = kept until deleted.
function draftDays(){ if(isUnlimited())return null; const d=(state.credits||{}).draftRetentionDays; return (typeof d==='number'&&d>0)?d:null; }
function draftExpiry(p){ const d=draftDays(); return d&&p.savedAt?new Date(p.savedAt.getTime()+d*864e5):null; }
function draftRetentionNote(){ const d=draftDays(); return `<div class="note mb3">${ic('info')}<span>${d?`On your plan, drafts and their images are kept for ${d} days after you last save them. Upgrade your plan to keep drafts until you delete them.`:'Your drafts stay until you delete them.'}</span></div>`; }
function Scheduled(){
  const tab=state.scheduledTab, fmap={upcoming:'scheduled',past:'published',failed:'failed',drafts:'draft'};
  const list=state.posts.filter(p=>p.status===fmap[tab]||(tab==='upcoming'&&p.status==='publishing'));
  return Topbar('Queue',`<button class="btn btn-primary btn-sm" onclick="newPost()">${ic('plus','ico-sm')} New post</button>`)+`
  <div class="content"><div class="wrap">
    ${PageHead('Queue','Everything scheduled, published, stuck, or still a draft.')}
    <div class="tabs">${[['upcoming','clock','Upcoming'],['past','checkCircle','Published'],['failed','alert','Failed'],['drafts','file','Drafts']].map(([t,i,l])=>`<div class="tab ${tab===t?'active':''}" onclick="state.scheduledTab='${t}';render()">${ic(i)} ${l}</div>`).join('')}</div>
    ${tab==='drafts'?draftRetentionNote():''}
    ${list.length?list.map(p=>`<div class="q"><div class="q-when">${p.at?`<div class="q-date">${p.at.slice(5,10)}</div><div class="q-time">${p.at.slice(11)}</div>`:`<div class="q-time">No date</div>`}</div>
      <div class="q-body"><div class="q-text" style="-webkit-line-clamp:3">${esc(p.text||'(no caption)')}</div><div class="q-meta">${p.plat.map(x=>plat(x,'pl-sm')).join('')}</div>
        ${p.status==='draft'&&draftExpiry(p)?`<div class="txs muted3 mt1">Deleted automatically on ${esc(fmtDT(draftExpiry(p)))} unless you ${isFree()?'publish':'schedule or publish'} it</div>`:''}
        ${(p.status==='draft'||p.status==='failed')?`<div class="flex gap2 mt2">${p.status==='draft'?`<button class="btn btn-ghost btn-sm" onclick="editDraft('${p.id}')">${ic('edit','ico-sm')} Edit</button>`:''}<button class="btn btn-ghost btn-sm" onclick="deleteDraft('${p.id}')">${ic('trash','ico-sm')} Delete</button></div>`:''}
      </div>
      <div style="display:flex;flex-direction:column;gap:8px;align-items:flex-end">${badge(p.status)}</div></div>`).join('')
    :comingSoon(tab==='upcoming'?'clock':tab==='past'?'checkCircle':tab==='failed'?'alert':'file','Nothing here yet',tab==='upcoming'?'Schedule a post to see it here.':'This list is empty.')}
  </div></div>`;
}

// ---------- analytics ----------
async function Analytics(){ return Topbar('Analytics')+`<div class="content"><div class="wrap">${PageHead('Analytics','Audience metrics from your connected networks.')}<div id="an_body">${comingSoon('chart','Loading…','')}</div></div></div>`; }
async function loadAnalytics(){ const box=document.getElementById('an_body'); if(!box)return; try{ const a=await API.analytics(); const r=(a&&a.rollup)||{}; const has=state.accounts.length>0;
  box.innerHTML=`<div class="stat-row">${[['eye','Followers',r.followers],['layers','Reach',r.reach],['message','Engagements',r.engagements],['target','Clicks',r.clicks]].map(([i,l,n])=>`<div class="stat"><div class="stat-top">${ic(i,'ico-sm')}<span class="stat-label">${l}</span></div><div class="stat-val">${fmt(n||0)}</div></div>`).join('')}</div>
    <div class="note">${ic('info')}<span>${has?'Figures roll up across your connected accounts. Per-post and per-network breakdowns arrive as each network\'s insights API syncs.':'Connect an account to start collecting analytics.'}</span></div>`;
  }catch(e){ box.innerHTML=comingSoon('chart','No analytics yet','Connect an account and publish to start collecting metrics.'); } }

// ---------- settings ----------
function Profile(){ const tab=state.profileTab, cv=creditVals(); return Topbar('Settings')+`
  <div class="content"><div class="wrap">
    ${PageHead('Settings','Your account and plan.')}
    <div class="tabs">${[['profile','Profile'],['billing','Plan & billing']].map(([t,l])=>`<div class="tab ${tab===t?'active':''}" onclick="state.profileTab='${t}';render()">${l}</div>`).join('')}</div>
    ${tab==='profile'?`<div class="card" style="max-width:560px"><div class="section-row">${ic('users','ico-sm')}<span class="card-title">Profile</span></div>
      <div class="flex ac gap3 mb3"><span class="avatar avatar-lg">${esc((state.user&&state.user.name||'U')[0]).toUpperCase()}</span><div><div class="fb">${esc(state.user&&state.user.name||'')}</div><div class="muted tsm">${esc(state.user&&state.user.email||'')}</div></div></div>
      ${state.user&&state.user.emailVerified===false?`<div class="txs muted3 mb3">Your email isn't confirmed yet. <a onclick="resendVerification()" style="color:var(--accent-ink);font-weight:600;cursor:pointer">Send the confirmation email again</a></div>`:''}
      <div class="flex gap2 wrap-f">
        <button class="btn btn-secondary" onclick="logout()">${ic('logout','ico-sm')} Log out</button>
        <button class="btn btn-ghost" onclick="logoutOtherDevices()">Sign out of all other devices</button>
      </div>
      <div class="txs muted3 mt2">Signed in somewhere you don't recognise? Sign out everywhere else, then change your password with "Forgot password".</div>
    </div>`
    :`${isUnlimited()?'':`<div class="card mb3" style="max-width:560px"><div class="section-row">${ic('bolt','ico-sm')}<span class="card-title">Your plan</span></div><div id="billing_plan_body"><div class="tsm muted">Loading…</div></div></div>`}
    <div class="card mb3" style="max-width:560px"><div class="section-row">${ic('card','ico-sm')}<span class="card-title">Your allowances</span>${isUnlimited()?`<span class="badge b-pos" style="margin-left:auto"><span class="dot"></span>Admin · unlimited</span>`:''}</div>
      <div class="flex ac" style="justify-content:space-between;padding:7px 0;border-top:1px solid var(--line)"><span class="tsm muted">AI posts left</span><span class="tsm mono fb">${cv.adaptive}</span></div>
      <div class="flex ac" style="justify-content:space-between;padding:7px 0;border-top:1px solid var(--line)"><span class="tsm muted">AI text tokens</span><span class="tsm mono fb">${cv.unl?'Unlimited':cv.textK+'k'}</span></div>
      <div class="flex ac" style="justify-content:space-between;padding:7px 0;border-top:1px solid var(--line)"><span class="tsm muted">Image credits</span><span class="tsm mono fb">${cv.unl?'Unlimited':`${cv.eco} eco · ${cv.adv} adv`}</span></div>
    </div>
    <div class="card" style="max-width:560px"><div class="section-row">${ic('layers','ico-sm')}<span class="card-title">Plans</span></div>
      ${state.plans.map(p=>{const custom=p.features&&p.features.custom;return `<div class="flex ac" style="justify-content:space-between;padding:9px 0;border-top:1px solid var(--line)"><div><div class="tsm fsb">${esc(p.name)}</div><div class="txs muted3">${custom||p.adaptivePosts>=100000?'unlimited posting':(p.adaptivePosts+' posts')} · ${p.maxAccounts} account${p.maxAccounts===1?'':'s'}${p.maxAccountsPerPost&&p.maxAccountsPerPost<p.maxAccounts?', '+p.maxAccountsPerPost+' per post':''}${p.maxPostChars?' · '+p.maxPostChars+' characters per post':''}</div></div><span class="mono fb">${custom?'Custom':p.monthlyPrice?'$'+(p.monthlyPrice/100).toFixed(0)+'/mo':'Free'}</span></div>`;}).join('')}
      <div class="flex ac" style="justify-content:space-between;padding:11px 0 0;border-top:1px solid var(--line);margin-top:4px"><span class="tsm muted">Not sure which plan to get?</span><button class="btn btn-secondary btn-sm" onclick="contactUs()">${ic('message','ico-sm')} Contact us</button></div>
      ${isUnlimited()?`<div class="note mt3">${ic('info')}<span>You're an admin, so everything in SocioPost is free and unlimited for you. Nothing to buy.</span></div>`:state.payCfg&&state.payCfg.paymentsEnabled?`<div class="flex ac gap2 mt3"><button class="btn btn-primary btn-sm" onclick="showUpgrade('Choose a plan')">${ic('bolt','ico-sm')} Upgrade</button><button class="btn btn-secondary btn-sm" onclick="redeemInApp()">${ic('gift','ico-sm')} Redeem a code</button></div>${refundNote()}`:`<div class="note mt3">${ic('info')}<span>Billing opens at launch. Redeem an AppSumo code any time from the login screen.</span></div>`}
    </div>`}
  </div></div>`;
}

// 7-day refund on every paid plan, done in the Help chat (web/support.js). The
// server checks every rule; this only tells people where to go.
// ---------- Plan & billing: when the plan renews or ends ----------
function fmtDay(iso){ try{ return new Date(iso).toLocaleDateString(undefined,{day:'numeric',month:'long',year:'numeric'}); }catch(_){ return ''; } }
function money(cents){ return '$'+((cents||0)/100).toFixed((cents||0)%100?2:0); }
function perLabel(b){ return b.interval==='annual'?'a year':'a month'; }
async function loadBilling(){ const box=document.getElementById('billing_plan_body'); if(!box)return;
  let b; try{ b=await API.billingStatus(); state.billing=b; }catch(e){ box.innerHTML=`<div class="tsm muted">Couldn't load your plan just now.</div>`; return; }
  const live=!!(state.payCfg&&state.payCfg.paymentsEnabled);
  const name=esc(b.planName||'');
  const row=(t)=>`<div class="tsm" style="padding:2px 0 10px">${t}</div>`;
  let html='';
  if(b.state==='lifetime') html=row(`<b>${name}</b> lifetime deal. It never expires and never renews.`);
  else if(b.state==='free') html=row(`You're on the <b>Free</b> plan.`)+(live?`<button class="btn btn-primary btn-sm" onclick="showUpgrade('Choose a plan')">${ic('bolt','ico-sm')} Choose a plan</button>`:'');
  else if(b.state==='managed') html=row(`<b>${name}</b>. This plan is set up by the SocioPost team, so it doesn't renew through PayPal. <a class="link" onclick="contactUs()" style="cursor:pointer;text-decoration:underline">Contact us</a> to change it.`);
  else if(b.state==='renews') html=row(`<b>${name}</b> · ${money(b.amount)} ${perLabel(b)}, paid with PayPal.<br>Renews automatically on <b>${fmtDay(b.renewsOn)}</b>.`)
    +`<div class="flex ac gap2 wrap-f">${live?`<button class="btn btn-secondary btn-sm" onclick="showUpgrade('Change your plan')">Change plan</button>`:''}<button class="btn btn-ghost btn-sm" onclick="cancelAutoRenew()">Cancel auto-renew</button></div>`;
  else if(b.state==='payment_failed') html=`<div class="note mb2" style="border-color:var(--neg,#bd352a)">${ic('info')}<span>PayPal couldn't take the payment to renew your <b>${name}</b> plan and will try again over the next few days. Check the card or balance on your PayPal account. If it isn't paid by <b>${fmtDay(b.endsOn)}</b>, this workspace moves to the Free plan; your posts and accounts are kept.</span></div><button class="btn btn-ghost btn-sm" onclick="cancelAutoRenew()">Cancel auto-renew</button>`;
  else if(b.state==='ends') html=row(`<b>${name}</b>. Auto-renew is off.<br>Your plan works until <b>${fmtDay(b.paidThrough)}</b>, then this workspace moves to the Free plan. Your posts and accounts are kept.`)
    +(live?`<button class="btn btn-primary btn-sm" onclick="resumePlan()">${ic('bolt','ico-sm')} Turn auto-renew back on</button>`:'');
  else if(b.state==='prepaid') html=row(`<b>${name}</b>, paid until <b>${fmtDay(b.paidThrough)}</b>. After that this workspace moves to the Free plan unless you renew.`)
    +(live?`<button class="btn btn-primary btn-sm" onclick="resumePlan()">${ic('bolt','ico-sm')} Turn on auto-renew</button>`:'');
  box.innerHTML=html;
}
async function cancelAutoRenew(){ const b=state.billing||{};
  if(!confirm(`Cancel auto-renew?\n\nPayPal won't charge you again. Your ${b.planName||''} plan keeps working until ${fmtDay(b.paidThrough||b.renewsOn)}, then this workspace moves to the Free plan. Your posts and accounts are kept.`))return;
  await guard(async()=>{ const r=await API.cancelAutoRenew(); toast('Auto-renew is off', r.endsOn?`Your plan works until ${fmtDay(state.billing&&state.billing.paidThrough||r.endsOn)}.`:'','success'); await loadBilling(); });
}
// Auto-renew for the plan this workspace already has paid time on: first charge when that time runs out.
function resumePlan(){ const b=state.billing||{}; const p=(state.plans||[]).find(x=>x.key===b.planKey); if(!p){ showUpgrade('Choose a plan'); return; }
  const iv=b.interval==='annual'?'annual':'monthly'; payPlan(p.key,String(p.name||''),planPrice(p,iv),iv); }
function refundNote(){ return `<div class="note mt3">${ic('info')}<span>Every paid plan and lifetime deal comes with a 7-day refund, no questions asked. Within 7 days of paying, <a class="link" onclick="openRefundChat()" style="cursor:pointer;text-decoration:underline">ask for a refund in Help</a>. Each account can get one refund, of exactly what was paid.</span></div>`; }
function openRefundChat(){ if(window.SocioPostSupport&&window.SocioPostSupport.openRefund) window.SocioPostSupport.openRefund(); else toast('Help is still loading','Please try again in a moment.','warning'); }
window.openRefundChat=openRefundChat;
// After a refund in the chat moves the workspace to Free, show the new plan straight away.
window.addEventListener('sociopost:plan-changed',async()=>{ try{ state.credits=await API.aiCredits(); const me=await API.me(); state.user=me.user; render(); }catch(_){} });

// ---------- in-development pages ----------
function Media(){ return Topbar('Media')+`<div class="content"><div class="wrap">${PageHead('Media library','Images you keep to reuse in posts.')}<div id="media_body">${comingSoon('folder','Loading…','')}</div></div></div>`; }
async function loadMedia(){ const box=document.getElementById('media_body'); if(!box)return;
  let d; try{ d=await API.library(); }catch(e){ box.innerHTML=comingSoon('folder','Couldn\'t load your library',e.message||''); return; }
  const q=(d&&d.quota)||{}; const items=(d&&d.items)||[]; state.library=items;
  if(!q.limit&&!q.unlimited){ box.innerHTML=comingSoon('folder','No media library on this plan','You can still upload images straight into a post on the Compose screen. Upgrade to keep images for reuse.'); return; }
  const space=q.mbLimit?` · ${q.mbUsed||0} of ${q.mbLimit} MB`:'';
  const usage=q.unlimited?`${q.used||0} images saved · ${q.mbUsed||0} MB · unlimited space`:`${q.used||0} of ${q.limit} images saved${space}`;
  box.innerHTML=`<div class="flex ac mb3" style="justify-content:space-between;gap:12px;flex-wrap:wrap"><span class="tsm muted">${usage}</span>
    <label class="btn btn-primary btn-sm" style="cursor:pointer">${ic('image','ico-sm')} Upload to library<input type="file" accept="image/*" style="display:none" onchange="onLibraryUpload(this)"></label></div>
    ${items.length?`<div style="display:grid;grid-template-columns:repeat(auto-fill,minmax(140px,1fr));gap:12px">${items.map(m=>`<div class="card" style="padding:8px">${m.kind==='video'?`<video src="${m.url}" style="width:100%;height:120px;object-fit:cover;border-radius:8px"></video>`:`<img src="${m.url}" style="width:100%;height:120px;object-fit:cover;border-radius:8px;border:1px solid var(--line)">`}
      <div class="chips mt3" style="gap:6px"><button class="btn btn-secondary btn-sm" onclick="useLibraryItem('${m.id}')">Use in post</button><button class="btn btn-secondary btn-sm" onclick="deleteLibraryItem('${m.id}')">Delete</button></div></div>`).join('')}</div>`
    :comingSoon('folder','No saved images yet','Upload an image here to keep it for your next posts.')}`; }
async function onLibraryUpload(input){ const f=input.files&&input.files[0]; if(!f)return; if(!/^image\//.test(f.type)){input.value='';return toast('Images only','Pick an image file.','warning');}
  await guard(async()=>{ const webp=await compressImage(f); const name=(f.name||'upload').replace(/\.[^.]+$/,'')+'.webp'; await uploadBlob(webp, name, 'image', false); toast('Saved','Image added to your library.','success'); await loadMedia(); }); input.value=''; }
function useLibraryItem(id){ const m=(state.library||[]).find(x=>x.id===id); if(!m)return; if(!state.composeMedia.some(x=>x.key===m.storageKey))state.composeMedia.push({key:m.storageKey,url:m.url,kind:m.kind,id:m.id}); navigate('compose'); toast('Added','Image attached to your post.','success'); }
async function deleteLibraryItem(id){ if(!confirm('Delete this image from your library?'))return; await guard(async()=>{ await API.mediaDelete(id); toast('Deleted','Image removed from your library.','success'); await loadMedia(); }); }
function Automations(){ return Topbar('Automations')+`<div class="content"><div class="wrap">${PageHead('Automations','Set a rule once and let SocioPost post for you.')}${comingSoon('refresh','In active development','RSS-to-social, recurring posts, evergreen recycling and approval workflows are being built.')}</div></div>`; }
function LinkBio(){ return Topbar('Link in bio')+`<div class="content"><div class="wrap">${PageHead('Link in bio','One page for every link.')}${comingSoon('link','In active development','A hosted bio page with click tracking and themes is being built.')}</div></div>`; }

// ---------- brand & autonomous drafts ----------
async function Brand(){ return Topbar('Brand & Drafts')+`<div class="content"><div class="wrap">
  ${PageHead('Brand & Drafts','Set your brand voice once, then generate a week of on-brand drafts you can edit and schedule.')}
  <div id="brand_body">${comingSoon('target','Loading…','')}</div></div></div>`; }
async function loadBrand(){ const box=document.getElementById('brand_body'); if(!box)return;
  const b=await API.brandGet().catch(()=>null); state.brand=b||{};
  const p=state.brand; const topics=(p.topics||[]).join(', '); const networks=(p.networks||[]).join(', ');
  box.innerHTML=`
    <div class="card mb3"><div class="section-row">${ic('target','ico-sm')}<span class="card-title">Brand profile</span></div>
      <div class="g-5-7">
        <div><label class="fl">Brand name</label><input id="br_name" value="${esc(p.brandName||'')}" placeholder="SocioPost"></div>
        <div><label class="fl">Audience</label><input id="br_aud" value="${esc(p.audience||'')}" placeholder="Solo founders & small marketing teams"></div>
      </div>
      <div class="fg mt2"><label class="fl">What the brand does</label><textarea id="br_desc" placeholder="One-line description of your product or service and the value it gives.">${esc(p.description||'')}</textarea></div>
      <div class="fg"><label class="fl">Tone / voice</label><input id="br_tone" value="${esc(p.tone||'')}" placeholder="Confident, warm, no jargon"></div>
      <div class="g-5-7">
        <div><label class="fl">Content topics (comma-separated)</label><input id="br_topics" value="${esc(topics)}" placeholder="scheduling tips, creator stories, product updates"></div>
        <div><label class="fl">Networks (comma-separated)</label><input id="br_nets" value="${esc(networks)}" placeholder="Instagram, LinkedIn, X"></div>
      </div>
      <div class="fg mt2"><label class="fl">Example posts / notes (optional)</label><textarea id="br_samples" placeholder="Paste a few posts that sound like you, or notes on your style.">${esc(p.samples||'')}</textarea></div>
      <div class="g-5-7">
        <div><label class="fl">Drafts per week</label><input id="br_cadence" type="number" min="1" max="14" value="${p.cadencePerWeek||5}"></div>
        <div style="display:flex;align-items:flex-end"><label class="flex ac gap2" style="cursor:pointer"><input id="br_auto" type="checkbox" ${p.autoWeekly?'checked':''} style="width:auto;margin:0"> Generate a fresh week automatically</label></div>
      </div>
      <div class="flex gap2 mt3"><button class="btn btn-primary" onclick="brandSave()">${ic('checkCircle','ico-sm')} Save profile</button><button class="btn btn-secondary" onclick="brandAnalyze()" ${state.brandBusy?'disabled':''}>${ic('spark','ico-sm')} Analyze voice</button></div>
    </div>
    ${p.voiceSummary?`<div class="card mb3"><div class="section-row">${ic('spark','ico-sm')}<span class="card-title">Your brand voice</span><span class="badge b-pos" style="margin-left:auto"><span class="dot"></span>AI summary</span></div><p class="tsm" style="line-height:1.6">${esc(p.voiceSummary)}</p></div>`:''}
    <div class="card mb3"><div class="section-row">${ic('layers','ico-sm')}<span class="card-title">This week's drafts</span></div>
      <p class="txs muted mb2">Generate ${p.cadencePerWeek||5} on-brand drafts from your profile. They're saved as drafts — review, edit and schedule any of them from Queue → Drafts.</p>
      <button class="btn btn-primary" onclick="brandGenerate()" ${state.brandBusy?'disabled':''}>${state.brandBusy?'Generating…':`${ic('spark','ico-sm')} Generate this week's drafts`}</button>
      ${state.brandDrafts.length?`<div class="mt3">${state.brandDrafts.map(d=>`<div style="padding:11px 0;border-top:1px solid var(--line)"><div class="txs muted3 mb1">${esc(d.angle||'')}</div><div class="tsm" style="line-height:1.55;white-space:pre-wrap">${esc(d.text)}</div><div class="mt1"><button class="btn btn-ghost btn-sm" onclick="brandToCompose(${brandDraftIdx(d)})">${ic('edit','ico-sm')} Edit in composer</button></div></div>`).join('')}<div class="mt2"><button class="btn btn-secondary btn-sm" onclick="navigate('scheduled');state.scheduledTab='drafts';render()">View all drafts in Queue</button></div></div>`:''}
    </div>`;
}
function brandDraftIdx(d){ return state.brandDrafts.indexOf(d); }
function brandForm(){ const g=id=>{const el=document.getElementById(id);return el?el.value:'';}; const list=s=>s.split(',').map(x=>x.trim()).filter(Boolean);
  return { brandName:g('br_name'), audience:g('br_aud'), description:g('br_desc'), tone:g('br_tone'), topics:list(g('br_topics')), networks:list(g('br_nets')), samples:g('br_samples'), cadencePerWeek:Number(g('br_cadence'))||5, autoWeekly:!!(document.getElementById('br_auto')&&document.getElementById('br_auto').checked) }; }
async function brandSave(){ await guard(async()=>{ state.brand=await API.brandSave(brandForm()); toast('Saved','Brand profile updated.','success'); render(); }); }
async function brandAnalyze(){ if(state.brandBusy)return; await guard(async()=>{ await API.brandSave(brandForm()); state.brandBusy=true; render(); const r=await API.brandAnalyze(); state.brand=await API.brandGet(); toast('Voice ready','Your brand voice summary is updated.','success'); }); state.brandBusy=false; render(); }
async function brandGenerate(){ if(state.brandBusy)return; await guard(async()=>{ await API.brandSave(brandForm()); state.brandBusy=true; render(); const r=await API.brandGenerate({}); state.brandDrafts=r.drafts||[]; state.posts=(await API.posts()).map(mapPost); state.credits=await API.aiCredits(); toast('Drafts ready',`Generated ${r.count} draft${r.count===1?'':'s'}.`,'success'); }); state.brandBusy=false; render(); }
function brandToCompose(i){ const d=state.brandDrafts[i]; if(!d)return; state.composeText=d.text; state.composeTarget='all'; navigate('compose'); toast('Added','Dropped into the composer.','success'); }

// ---------- admin ----------
async function Admin(){ return Topbar('Admin')+`<div class="content"><div class="wrap">${PageHead('Admin','Platform users, licenses and configuration.')}
  <div class="anav">${[['overview','grid','Overview'],['traffic','chart','Analytics'],['users','users','Users'],['codes','key','Codes'],['enquiries','message','Enquiries'],['support','info','Support'],['refunds','card','Refunds']].map(([t,i,l])=>`<button class="${state.adminTab===t?'on':''}" onclick="state.adminTab='${t}';render()">${ic(i)} ${l}</button>`).join('')}</div>
  <div id="adm_body">${comingSoon('shield','Loading admin…','')}</div></div></div>`; }
async function loadAdmin(){ const box=document.getElementById('adm_body'); if(!box)return;
  if(state.adminTab==='traffic'){ return renderAdminTraffic(box); }
  const [usage,users,codes,enquiries]=await Promise.all([API.adminUsage().catch(()=>[]),API.adminUsers().catch(()=>[]),API.adminCodes().catch(()=>[]),API.adminEnquiries().catch(()=>[])]);
  state.admin={usage,users,codes,enquiries};
  const tab=state.adminTab;
  if(tab==='support'){ return renderAdminSupport(box); }
  if(tab==='refunds'){ return renderAdminRefunds(box); }
  if(tab==='overview'){ const aiCost=usage.reduce((s,u)=>s+Number(u._sum&&u._sum.providerCostUsd||0),0),redeemed=codes.filter(c=>c.status==='redeemed').length,avail=codes.filter(c=>c.status==='available').length;
    box.innerHTML=`<div class="stat-row">${[['users','Users',users.length],['key','Codes',codes.length],['checkCircle','Redeemed',redeemed],['layers','Available',avail],['bolt','AI cost','$'+aiCost.toFixed(2)]].map(([i,l,n])=>`<div class="stat"><div class="stat-top">${ic(i,'ico-sm')}<span class="stat-label">${l}</span></div><div class="stat-val">${n}</div></div>`).join('')}</div>`;
  } else if(tab==='users'){ box.innerHTML=`<div class="tw"><table><thead><tr><th>User</th><th>Role</th><th>Joined</th></tr></thead><tbody>${users.length?users.map(u=>`<tr><td><div class="flex ac gap3"><span class="avatar avatar-sm">${esc((u.email||'?')[0]).toUpperCase()}</span><div><div class="tsm fsb">${esc(u.email)}</div></div></div></td><td>${String(u.role||'').toLowerCase()==='admin'?`<span class="badge b-accent"><span class="dot"></span>admin</span>`:'<span class="badge b-gray"><span class="dot"></span>user</span>'}</td><td class="txs muted mono">${new Date(u.createdAt).toLocaleDateString()}</td></tr>`).join(''):`<tr><td colspan="3" class="muted">No users.</td></tr>`}</tbody></table></div>`;
  } else if(tab==='codes'){ box.innerHTML=`<div class="card mb3"><div class="section-row">${ic('key','ico-sm')}<span class="card-title">Generate codes</span></div><div class="flex ac gap2 wrap-f" style="align-items:flex-end"><div style="flex:1;min-width:150px"><label class="fl">Tier</label><select id="adm_tier"><option value="ltd_starter">LTD Starter</option><option value="ltd_pro">LTD Professional</option><option value="ltd_agency">LTD Agency</option></select></div><div style="width:110px"><label class="fl">Count</label><input id="adm_count" type="number" value="10" min="1" max="500"></div><button class="btn btn-primary" onclick="doGenCodes()">Generate</button></div><div id="adm_gen" class="txs muted3 mt2"></div></div>
      <div class="tw"><table><thead><tr><th>Code</th><th>Tier</th><th>Status</th><th></th></tr></thead><tbody>${codes.length?codes.slice(0,60).map(c=>`<tr><td><code class="tsm" style="background:var(--surface-2);padding:3px 7px;border-radius:5px">${esc(c.code)}</code></td><td>${esc(c.ltdTier&&c.ltdTier.name||'')}</td><td>${badge(c.status)}</td><td>${c.status==='available'?`<button class="btn btn-danger btn-sm" onclick="doRevokeCode('${c.id}')">Revoke</button>`:''}</td></tr>`).join(''):`<tr><td colspan="4" class="muted">No codes yet.</td></tr>`}</tbody></table></div>`;
  } else { box.innerHTML=`<div class="card">${enquiries.length?enquiries.slice(0,50).map(e=>`<div style="padding:10px 0;border-top:1px solid var(--line)"><div class="flex ac" style="justify-content:space-between"><span class="tsm fsb">${esc(e.name||e.email||'Enquiry')}</span>${e.handled?'<span class="badge b-pos"><span class="dot"></span>handled</span>':'<span class="badge b-warn"><span class="dot"></span>new</span>'}</div><div class="txs muted3">${esc(e.email||'')} · ${new Date(e.createdAt).toLocaleDateString()}</div>${e.message?`<div class="txs mt1">${esc(String(e.message).slice(0,160))}</div>`:''}</div>`).join(''):comingSoon('message','No enquiries yet','Business enquiries from your landing page will appear here.')}</div>`; }
}
// 7-day refunds customers asked for in the Help chat. Failed ones also arrive as a
// support request, so the team can refund them by hand in PayPal.
async function renderAdminRefunds(box){ if(!box)return;
  let rows; try{ rows=await API.adminRefunds(); }catch(e){ box.innerHTML=comingSoon('card','Couldn\'t load refunds',e.message||''); return; }
  const money=(m,c)=>((m||0)/100).toLocaleString('en-US',{style:'currency',currency:c||'USD'});
  const st=(r)=>r.status==='completed'?'<span class="badge b-pos"><span class="dot"></span>refunded</span>':r.status==='pending'?'<span class="badge b-warn"><span class="dot"></span>PayPal processing</span>':'<span class="badge b-neg"><span class="dot"></span>failed</span>';
  const done=rows.filter(r=>r.status==='completed').reduce((s,r)=>s+(r.amount||0),0);
  box.innerHTML=`<div class="txs muted3 mb2">${rows.length?`${rows.length} refund${rows.length===1?'':'s'} · ${money(done,(rows[0]&&rows[0].currency)||'USD')} refunded.`:''} Customers refund a plan payment or a lifetime deal bought here themselves in the Help chat within 7 days: once per payment, once per account, never more than they paid.</div>
  <div class="tw"><table><thead><tr><th>Customer</th><th>Plan or deal</th><th>Paid</th><th>Refunded</th><th>Status</th><th>When</th></tr></thead><tbody>${rows.length?rows.map(r=>`<tr>
    <td><div class="tsm fsb">${esc(r.email)}</div><div class="txs muted3">${esc(r.workspace||'')}</div></td>
    <td class="tsm">${esc(r.planKey||'—')}${r.kind==='lifetime'?' · lifetime':r.interval?` · ${esc(r.interval)}`:''}${r.lifetimeCode?`<div class="txs muted3 mono">${esc(r.lifetimeCode)} revoked</div>`:''}${r.movedToFree?'<div class="txs muted3">moved to Free</div>':''}</td>
    <td class="tsm mono">${r.paid!=null?money(r.paid,r.currency):'—'}<div class="txs muted3">${r.paidAt?new Date(r.paidAt).toLocaleDateString():''}</div></td>
    <td class="tsm mono">${r.status==='failed'?'—':money(r.amount,r.currency)}</td>
    <td>${st(r)}${r.error?`<div class="txs muted3" style="max-width:220px;white-space:normal">${esc(r.error)}</div>`:''}${r.paypalRefund?`<div class="txs muted3 mono">${esc(r.paypalRefund)}</div>`:''}</td>
    <td class="txs muted mono">${new Date(r.createdAt).toLocaleString()}</td></tr>`).join(''):`<tr><td colspan="6" class="muted">No refunds yet.</td></tr>`}</tbody></table></div>`; }

// Questions the support assistant handed to a person. Reply by email; mark handled here.
async function renderAdminSupport(box){ if(!box)return;
  let items; try{ items=await API.adminSupport(); }catch(e){ box.innerHTML=comingSoon('message','Couldn\'t load support requests',e.message||''); return; }
  const open=items.filter(t=>!t.handled).length;
  box.innerHTML=`<div class="txs muted3 mb2">${open?`${open} waiting for a reply.`:'Nothing waiting.'} Each request is also emailed to the admins; replying to that email goes to the customer.</div><div class="card">${items.length?items.slice(0,100).map(t=>{
    const convo=Array.isArray(t.transcript)?t.transcript:[];
    const mail=`mailto:${encodeURIComponent(t.email)}?subject=${encodeURIComponent('Re: your SocioPost question')}`;
    return `<div style="padding:12px 0;border-top:1px solid var(--line)">
      <div class="flex ac" style="justify-content:space-between;gap:8px"><span class="tsm fsb">${esc(t.name||t.email)}</span>${t.handled?'<span class="badge b-pos"><span class="dot"></span>handled</span>':'<span class="badge b-warn"><span class="dot"></span>new</span>'}</div>
      <div class="txs muted3">${esc(t.email)} · ${new Date(t.createdAt).toLocaleString()}${t.reason==='asked'?' · asked for a person':t.reason==='unanswered'?' · assistant couldn\'t answer':''}${t.page?' · '+esc(t.page):''}</div>
      <div class="tsm mt1" style="white-space:pre-wrap">${esc(String(t.question||'').slice(0,1200))}</div>
      ${convo.length?`<details class="mt1"><summary class="txs muted3" style="cursor:pointer">Chat before the handoff (${convo.length} messages)</summary><div class="txs mt1" style="white-space:pre-wrap">${convo.map(m=>`<div style="margin:4px 0"><b>${m.role==='user'?'Customer':'Assistant'}:</b> ${esc(String(m.content||''))}</div>`).join('')}</div></details>`:''}
      <div class="flex gap2 mt2"><a class="btn btn-secondary btn-sm" href="${mail}">${ic('send','ico-sm')} Reply by email</a><button class="btn btn-ghost btn-sm" onclick="admSupportHandled('${t.id}',${t.handled?'false':'true'})">${t.handled?'Reopen':'Mark handled'}</button></div>
    </div>`; }).join(''):comingSoon('message','No support requests yet','When the chat assistant can\'t answer, or someone asks for a person, the request shows here.')}</div>`; }
async function admSupportHandled(id,handled){ await guard(async()=>{ await API.adminSupportHandled(id,handled); }); renderAdminSupport(document.getElementById('adm_body')); }
window.admSupportHandled=admSupportHandled;
state.admTrafficDays = state.admTrafficDays || 14;
async function admSetDays(d){ state.admTrafficDays=Number(d)||14; renderAdminTraffic(document.getElementById('adm_body')); }
async function renderAdminTraffic(box){ if(!box)return; box.innerHTML=comingSoon('chart','Loading analytics…','');
  const a=await API.adminAnalytics(state.admTrafficDays).catch(()=>null);
  if(!a){ box.innerHTML=comingSoon('chart','No analytics yet','Visitor and click data will appear here once there is traffic.'); return; }
  const t=a.totals||{}; const series=a.series||[];
  const maxPv=Math.max(1,...series.map(s=>s.pageviews));
  const bars=series.map(s=>{const h=Math.round((s.pageviews/maxPv)*100);const day=new Date(s.date).toLocaleDateString(undefined,{month:'short',day:'numeric'});return `<div class="abar" title="${day}: ${s.pageviews} views · ${s.visitors} visitors · ${s.signups} signups"><div class="abar-fill" style="height:${h}%"></div></div>`;}).join('');
  const tiles=[['eye','Visitors',t.visitors],['chart','Pageviews',t.pageviews],['cursor','Clicks',t.clicks],['users','Signups',t.signups],['layers','Total users',t.totalUsers]];
  const list=(title,icon,rows,keyName)=>`<div class="card"><div class="section-row">${ic(icon,'ico-sm')}<span class="card-title">${title}</span></div>${rows&&rows.length?`<div class="tw"><table><tbody>${rows.map(r=>`<tr><td class="tsm" style="max-width:230px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap">${esc(String(r[keyName]||'—'))}</td><td class="txs muted mono" style="text-align:right">${r.count}</td></tr>`).join('')}</tbody></table></div>`:`<div class="txs muted3" style="padding:6px 0">No data yet.</div>`}</div>`;
  const signups=a.recentSignups||[];
  box.innerHTML=`
    <div class="flex ac gap2 mb3" style="justify-content:flex-end">${[7,14,30,90].map(d=>`<button class="btn btn-sm ${state.admTrafficDays===d?'btn-primary':'btn-secondary'}" onclick="admSetDays(${d})">${d}d</button>`).join('')}</div>
    <div class="stat-row">${tiles.map(([i,l,n])=>`<div class="stat"><div class="stat-top">${ic(i,'ico-sm')}<span class="stat-label">${l}</span></div><div class="stat-val">${fmt(n||0)}</div></div>`).join('')}</div>
    <div class="card mb3"><div class="section-row">${ic('chart','ico-sm')}<span class="card-title">Pageviews · last ${a.days} days</span></div><div class="achart">${bars}</div></div>
    <div class="g-auto mb3" style="align-items:start">${list('Top pages','eye',a.topPages,'path')}${list('Most clicked','cursor',a.topClicks,'label')}${list('Referrers','target',a.referrers,'ref')}</div>
    <div class="card"><div class="section-row">${ic('users','ico-sm')}<span class="card-title">Recent signups</span><span class="badge b-gray" style="margin-left:auto">${signups.length}</span></div>
      <div class="tw"><table><thead><tr><th>Email</th><th>Name</th><th>Role</th><th>Joined</th></tr></thead><tbody>${signups.length?signups.map(u=>`<tr><td><div class="flex ac gap3"><span class="avatar avatar-sm">${esc((u.email||'?')[0]).toUpperCase()}</span><span class="tsm fsb">${esc(u.email)}</span></div></td><td class="tsm">${esc(u.name||'—')}</td><td>${String(u.role||'').toLowerCase()==='admin'?'<span class="badge b-accent"><span class="dot"></span>admin</span>':'<span class="badge b-gray"><span class="dot"></span>user</span>'}</td><td class="txs muted mono">${new Date(u.createdAt).toLocaleDateString()}</td></tr>`).join(''):`<tr><td colspan="4" class="muted">No signups in this period.</td></tr>`}</tbody></table></div>
    </div>`;
}
async function doGenCodes(){ await guard(async()=>{ const r=await API.adminGenCodes({tierKey:document.getElementById('adm_tier').value,count:Number(document.getElementById('adm_count').value)||1}); const g=document.getElementById('adm_gen'); if(g)g.textContent=`Generated ${r.created}. Sample: ${(r.sample||[]).join(', ')}`; loadAdmin(); }); }
async function doRevokeCode(id){ await guard(async()=>{ await API.adminRevokeCode(id); toast('Revoked',''); loadAdmin(); }); }

// ---------- modals ----------
function closeModal(){ state.modal=null; const m=document.getElementById('modal-root'); if(m)m.remove(); }
function renderModal(){ const ex=document.getElementById('modal-root'); if(ex)ex.remove(); if(!state.modal)return; const d=document.createElement('div'); d.id='modal-root'; d.innerHTML=state.modal==='connect'?ConnectModal():state.modal==='pick'?PickModal():state.modal==='upgrade'?UpgradeModal():state.modal==='review'?ReviewModal():''; document.body.appendChild(d); if(state.modal==='connect')renderConnectFields(); }
function ConnectModal(){ const ready=state.platforms.filter(p=>connectKind(p.key)==='manual'&&CONNECT_SPECS[p.key]); return `<div class="overlay" onclick="if(event.target===this)closeModal()"><div class="modal">
  <div class="mh"><span class="mt">Connect a network</span><button class="iconbtn" onclick="closeModal()">${ic('x')}</button></div>
  <div class="mb">
    <div class="chips mb3">${ready.map(p=>`<button class="ptoggle ${state.connectPlat===p.key?'on':''}" onclick="setConnectPlat('${p.key}')">${plat(p.key,'pl-xs')} ${platName(p.key)}</button>`).join('')}</div>
    <div id="c_fields"></div>
    <button class="btn btn-primary btn-full" onclick="doConnect()">${ic('check','ico-sm')} Connect</button>
  </div></div></div>`; }
// Back from a network's sign-in: ?connected=, ?oauth_error=&reason=, or ?pick=<id>
// when the sign-in can post to several places (Pages, boards, blogs, subreddits).
function handleOAuthReturn(){
  let q; try{ q=new URLSearchParams(location.search); }catch(_){ return false; }
  const ok=q.get('connected'), err=q.get('oauth_error'), pick=q.get('pick');
  if(!ok&&!err&&!pick) return false;
  try{ history.replaceState(null,'',location.pathname+location.hash); }catch(_){}
  state.page='accounts'; state.socialTab='connected'; render();
  if(ok) toast(platName(ok)+' connected','You can now publish to it.','success');
  else if(err){ const reason=q.get('reason')||''; if(reason==='limit') showUpgrade('Account limit reached — upgrade to connect more'); else toast('Couldn\'t connect '+platName(err), reason||'Try again.','warning'); }
  else openPick(pick);
  return true;
}
let pickData=null;
async function openPick(id){ try{ const r=await API.oauthPending(id); pickData={id, ...r, sel:new Set()}; state.modal='pick'; renderModal(); }catch(e){ toast('Choice expired', e.message||'Connect again.','warning'); } }
function togglePick(i){ if(!pickData)return; const o=pickData.options[i]; if(!o)return; pickData.sel.has(o.id)?pickData.sel.delete(o.id):pickData.sel.add(o.id); renderModal(); }
function PickModal(){ const d=pickData||{options:[]}; const left=d.remaining; return `<div class="overlay" onclick="if(event.target===this)closeModal()"><div class="modal">
  <div class="mh"><span class="mt">Choose where to post on ${esc(platName(d.platformKey))}</span><button class="iconbtn" onclick="closeModal()">${ic('x')}</button></div>
  <div class="mb">
    <p class="muted tsm mb2">Your sign-in can post to these. Each one you pick uses one account slot${left!=null?` (${left} left on your plan)`:''}.</p>
    ${d.options.map((o,i)=>`<label class="flex ac gap2" style="padding:8px 0;border-top:1px solid var(--line);cursor:pointer"><input type="checkbox" ${d.sel.has(o.id)?'checked':''} onchange="togglePick(${i})"><span style="flex:1;min-width:0"><span class="tsm fsb trunc">${esc(o.name||o.handle)}</span>${o.handle&&o.handle!==o.name?`<span class="txs muted3"> ${esc(o.handle)}</span>`:''}</span>${o.connected?'<span class="badge b-pos">connected</span>':''}</label>`).join('')}
    <button class="btn btn-primary btn-full mt2" onclick="doPick()" ${d.sel.size?'':'disabled'}>${ic('check','ico-sm')} Connect ${d.sel.size||''}</button>
  </div></div></div>`; }
async function doPick(){ if(!pickData||!pickData.sel.size)return; await guard(async()=>{ const r=await API.oauthChoose(pickData.id,[...pickData.sel]); state.accounts=(await API.accounts()).map(mapAccount); const pk=pickData.platformKey; pickData=null; closeModal(); render();
  toast(platName(pk)+' connected', (r.connected||[]).join(', '),'success'); if(r.limitHit) showUpgrade('Account limit reached — upgrade to connect more'); }); }
function contactUs(){ try{ window.open('/#contact','_blank'); }catch(e){ window.location.href='/#contact'; } }
let upgradeMsg='';
let upgradeInterval='monthly';
function showUpgrade(msg){ if(isUnlimited()){ toast('Not available right now', msg||'Please try again.','warning'); return; } upgradeMsg=msg||'Upgrade to continue'; state.modal='upgrade'; renderModal(); }
function setUpgradeInterval(i){ upgradeInterval=i; renderModal(); }
function planPrice(p,interval){ return interval==='annual'&&p.annualPrice>0?p.annualPrice:p.monthlyPrice; }
function UpgradeModal(){ const paid=state.plans.filter(p=>p.monthlyPrice>0); const live=!!state.payCfg.paymentsEnabled; const hasAnnual=paid.some(p=>p.annualPrice>0); const iv=hasAnnual?upgradeInterval:'monthly'; return `<div class="overlay" onclick="if(event.target===this)closeModal()"><div class="modal">
  <div class="mh"><span class="mt">${esc(upgradeMsg)}</span><button class="iconbtn" onclick="closeModal()">${ic('x')}</button></div>
  <div class="mb"><div class="note mb3">${ic('bolt')}<span>${live?'Pick a plan. It turns on as soon as your PayPal payment goes through, then renews automatically every month or year until you cancel in Settings → Plan & billing. Changed your mind? You get a full refund within 7 days, no questions asked.':"You've used this allowance. Billing opens at launch — for now, redeem an AppSumo code or contact us for early access."}</span></div>
    ${live&&hasAnnual?`<div class="flex ac gap2 mb3"><button class="btn btn-sm ${iv==='monthly'?'btn-primary':'btn-secondary'}" onclick="setUpgradeInterval('monthly')">Monthly</button><button class="btn btn-sm ${iv==='annual'?'btn-primary':'btn-secondary'}" onclick="setUpgradeInterval('annual')">Yearly · 2 months free</button></div>`:''}
    ${paid.map(p=>{ const annual=iv==='annual'&&p.annualPrice>0; const price=planPrice(p,iv); return `<div class="flex ac" style="justify-content:space-between;padding:9px 0;border-top:1px solid var(--line);gap:10px"><div><div class="tsm fsb">${esc(p.name)}</div><div class="txs muted3">${p.adaptivePosts>=100000?'unlimited posting':p.adaptivePosts+' posts'} · ${p.maxAccounts} account${p.maxAccounts===1?'':'s'}${p.maxAccountsPerPost&&p.maxAccountsPerPost<p.maxAccounts?', '+p.maxAccountsPerPost+' per post':''}${p.maxPostChars?' · '+p.maxPostChars+' characters per post':''}</div></div><div class="flex ac gap2"><span style="text-align:right"><span class="mono fb">${annual?'$'+(price/100).toFixed(0)+'/yr':'$'+(price/100).toFixed(0)+'/mo'}</span>${live?'<span class="txs muted3" style="display:block">renews automatically, cancel anytime</span>':''}</span>${live?`<button class="btn btn-primary btn-sm" onclick="payPlan('${p.key}','${esc(String(p.name||'').replace(/['\\]/g,''))}',${price},'${annual?'annual':'monthly'}')">Choose</button>`:''}</div></div>`; }).join('')}
    <div class="flex ac" style="justify-content:space-between;padding:11px 0 0;border-top:1px solid var(--line);margin-top:4px"><span class="tsm muted">Not sure which plan?</span><button class="btn btn-secondary btn-sm" onclick="contactUs()">${ic('message','ico-sm')} Contact us</button></div>
  </div></div></div>`; }

// ---------- In-app subscription checkout (Razorpay India / PayPal + Google Pay global) ----------
let PAY_PLAN=null;
function inAppPayModal(){
  let m=document.getElementById('appPay'); if(m) return m;
  m=document.createElement('div'); m.id='appPay';
  m.innerHTML=`<div class="overlay" onclick="if(event.target===this)closeAppPay()"><div class="modal" style="max-width:380px">
    <div class="mh"><span class="mt" id="apTitle">Checkout</span><button class="iconbtn" onclick="closeAppPay()">${ic('x')}</button></div>
    <div class="mb">
      <div class="fb" id="apAmt" style="color:var(--accent,#1f45ff);margin-bottom:12px"></div>
      <button id="apRzp" class="btn btn-primary btn-full">Pay with card / UPI / Google Pay</button>
      <div id="apOr" class="flex ac" style="gap:10px;margin:14px 0 10px;color:var(--muted3,#8a8d96);font-size:12px"><span style="flex:1;height:1px;background:var(--line)"></span>or pay internationally<span style="flex:1;height:1px;background:var(--line)"></span></div>
      <div id="apPaypal"></div><div id="apGpay" style="margin-top:8px"></div>
      <div id="apRenew" style="font-size:12px;color:var(--muted3,#8a8d96);text-align:center;margin-top:8px"></div>
      <div id="apMsg" style="min-height:18px;font-size:13px;text-align:center;margin-top:10px"></div>
      <div style="font-size:11.5px;color:var(--muted3,#8a8d96);text-align:center;margin-top:12px">🔒 Processed securely. We never see your card details.</div>
      <div id="apRefund" style="font-size:11.5px;color:var(--muted3,#8a8d96);text-align:center;margin-top:6px">7-day refund, no questions asked: ask in Help within 7 days of paying.</div>
    </div></div></div>`;
  document.body.appendChild(m); return m;
}
function closeAppPay(){ const m=document.getElementById('appPay'); if(m) m.remove(); }
function apMsg(t,err){ const el=document.getElementById('apMsg'); if(el){ el.textContent=t||''; el.style.color=err?'var(--neg,#bd352a)':'var(--muted3,#8a8d96)'; } }

async function payPlan(planKey,name,priceCents,interval){
  interval=interval==='annual'?'annual':'monthly';
  PAY_PLAN={planKey,name,priceCents,interval};
  try{ state.billing=await API.billingStatus(); }catch(_){}
  inAppPayModal();
  document.getElementById('apTitle').textContent=`${name} plan`;
  const b=state.billing||{};
  // Turning auto-renew on for the plan already paid for: first charge when that time runs out.
  const later=b.planKey===planKey&&b.state!=='renews'&&b.paidThrough&&new Date(b.paidThrough).getTime()>Date.now()+864e5;
  const switching=(b.state==='renews'||b.state==='payment_failed')&&b.planKey&&b.planKey!==planKey;
  document.getElementById('apAmt').textContent='$'+(priceCents/100).toFixed(0)+(interval==='annual'?' a year':' a month')+' · renews automatically, cancel anytime';
  document.getElementById('apRenew').textContent=later?`Your first payment is on ${fmtDay(b.paidThrough)}, when your paid time runs out. Cancel any time in Settings → Plan & billing.`
    :switching?`Your new plan starts today and your ${b.planName||'current'} plan stops renewing. Cancel any time in Settings → Plan & billing.`
    :`PayPal charges you every ${interval==='annual'?'year':'month'} until you cancel in Settings → Plan & billing.`;
  apMsg('');
  const rzp=document.getElementById('apRzp');
  const rzpOn=!!(state.payCfg.razorpayEnabled && window.Razorpay);
  rzp.style.display=rzpOn?'block':'none';
  rzp.onclick=payPlanRazorpay;
  const avail = window.SocioPay ? await window.SocioPay.available() : {paypal:false};
  document.getElementById('apOr').style.display=(avail.paypal && rzpOn)?'flex':'none';
  const pp=document.getElementById('apPaypal'), gp=document.getElementById('apGpay'); pp.innerHTML=''; gp.innerHTML='';
  if(!avail.paypal){ if(!rzpOn) apMsg("Checkout isn't available right now. Please contact us and we'll sort it out.",true); return; }
  // Monthly and yearly plans renew through PayPal Subscriptions. (Google Pay
  // can't set up a renewing payment, so only the PayPal button shows here.)
  const subOpts={
    createSubscription: async()=>{ apMsg(''); try{ const r=await API.paypalSubscribe({planKey,interval}); if(!r.subscriptionId) throw new Error(r.error||"Couldn't start PayPal."); return r.subscriptionId; }catch(e){ apMsg(e.message||"Couldn't start PayPal.",true); throw new Error('no order'); } },
    onApprove: async(subId)=>{ await confirmPlanSub(subId); },
    onCancel: ()=>apMsg("Cancelled. You haven't been charged."),
    onError: (e)=>{ if(e&&e.message!=='no order') apMsg("PayPal didn't go through. Please try again.",true); },
  };
  const subShown=await window.SocioPay.renderPayPalSubscription(pp,subOpts);
  if(!subShown && !rzpOn) apMsg("PayPal couldn't load in this browser. An ad blocker or privacy setting may be blocking it. Turn it off for this site, or try another browser.",true);
}
// After the buyer approves the subscription in PayPal: the server checks it with
// PayPal and turns the plan on once the first payment has gone through.
async function confirmPlanSub(subId){
  apMsg('Confirming your subscription with PayPal…');
  for(let i=0;i<6;i++){
    let r; try{ r=await API.paypalConfirmSubscription(subId); }catch(e){ apMsg((e.data&&e.data.error)||e.message||"We couldn't confirm the subscription. If PayPal charged you, contact us.",true); return; }
    if(r&&r.active){ await payPlanDone(r.renewsOn); return; }
    if(!r||!r.ok){ apMsg("PayPal didn't finish setting up the subscription, so you haven't been charged. Please try again.",true); return; }
    await new Promise(res=>setTimeout(res,4000));
  }
  apMsg("PayPal is still clearing your first payment. Your plan turns on as soon as it clears, and your receipt is emailed then. You can close this window.",false);
}
async function payPlanRazorpay(){
  apMsg('Starting checkout…');
  try{
    const r=await API.checkout({kind:'subscription',planKey:PAY_PLAN.planKey,interval:PAY_PLAN.interval||'monthly'});
    if(r.disabled){ apMsg(r.error||'Payments are disabled.',true); return; }
    if(r.simulated){ apMsg('Test mode — no live Razorpay keys yet.',true); return; }
    if(r.provider==='razorpay' && r.orderId && window.Razorpay){
      apMsg('');
      new window.Razorpay({ key:r.keyId, order_id:r.orderId, amount:r.amount, currency:r.currency, name:'SocioPost', description:r.name, prefill:{email:state.user&&state.user.email||''}, handler:()=>payPlanDone() }).open();
    } else apMsg("Couldn't start checkout. Try PayPal instead.",true);
  }catch(e){ apMsg(e.message||'Something went wrong.',true); }
}
async function payPlanDone(renewsOn){
  // Entitlement is granted server-side; refresh credits/plan and confirm.
  try{ state.credits=await API.aiCredits(); const me=await API.me(); state.user=me.user; }catch(_){}
  closeAppPay(); closeModal();
  toast('You’re upgraded!',`Your ${PAY_PLAN?PAY_PLAN.name:''} plan is now active.${renewsOn?` It renews automatically on ${fmtDay(renewsOn)}.`:''}`,'success');
  render();
}

// ---------- render ----------
const PAGES={dashboard:Dashboard,accounts:Accounts,compose:Compose,calendar:Calendar,scheduled:Scheduled,'ai-text':AIText,'ai-image':AIImage,media:Media,automations:Automations,linkbio:LinkBio,profile:Profile};
const ASYNC_PAGES={analytics:Analytics,admin:Admin,brand:Brand};
function render(){ const root=document.getElementById('root'); if(!root||!state.user)return;
  let fn=PAGES[state.page]||ASYNC_PAGES[state.page]||Dashboard;
  const result=fn();
  const draw=(body)=>{ root.innerHTML=`<div class="app">${Sidebar()}${state.sidebarOpen?`<div class="nav-scrim" onclick="toggleSidebar()"></div>`:''}<div class="main">${body}</div></div>`; if(state.page==='analytics')loadAnalytics(); if(state.page==='admin')loadAdmin(); if(state.page==='brand')loadBrand(); if(state.page==='media')loadMedia(); if(state.page==='profile'&&state.profileTab==='billing'&&!isUnlimited())loadBilling(); };
  if(result&&typeof result.then==='function') result.then(draw); else draw(result);
}

// Live status refresh: while any post is still publishing, re-fetch and re-render the
// status pages so badges flip to Published/Failed on their own (no manual reload).
// Never re-renders the Compose page, so typing is never interrupted.
let _pollTimer=null;
async function refreshPosts(){
  try{
    const fresh=(await API.posts()).map(mapPost);
    const sig=a=>a.map(p=>p.id+':'+p.status).join('|');
    const changed=sig(fresh)!==sig(state.posts);
    state.posts=fresh;
    if(changed && ['dashboard','scheduled','calendar'].includes(state.page)) render();
  }catch(e){}
}
function pollPosts(){
  if(_pollTimer)return;
  let ticks=0;
  _pollTimer=setInterval(async()=>{
    ticks++;
    await refreshPosts();
    if(!state.posts.some(p=>p.status==='publishing')||ticks>=20){ clearInterval(_pollTimer); _pollTimer=null; }
  },4000);
}

// ---------- boot ----------
// Homepage "Choose <plan>" links to /app?buy=<plan>&interval=<monthly|annual>.
// After sign-in (or sign-up), open that plan's checkout once.
// Lifetime checkout links to /app?redeem=<code>: signed in, offer to redeem it here.
async function redeemInApp(prefill){
  const c=window.prompt('Enter your lifetime or AppSumo code',prefill||''); if(!c||!c.trim()) return;
  try{ const res=await API.redeem(c.trim().toUpperCase()); toast('Activated',(res.tier||'Lifetime')+' unlocked.','success'); await boot(); }
  catch(e){ toast('Could not redeem that code', e.message||'', 'error'); }
}
function openBuyFromLink(){
  let q; try{ q=new URLSearchParams(location.search); }catch(_){ return; }
  const code=q.get('redeem');
  if(code){ try{ history.replaceState(null,'',location.pathname+location.hash); }catch(_){} redeemInApp(code); return; }
  const key=q.get('buy'); if(!key) return;
  try{ history.replaceState(null,'',location.pathname+location.hash); }catch(_){}
  // Hidden $1-a-month plan for testing auto-renew; not in the plan list, only this link.
  if(key==='test_dollar'&&state.payCfg&&state.payCfg.paymentsEnabled){ payPlan('test_dollar','Test ($1)',100,'monthly'); return; }
  const p=(state.plans||[]).find(x=>x.key===key&&x.monthlyPrice>0);
  if(!p||!(state.payCfg&&state.payCfg.paymentsEnabled)){ showUpgrade('Choose a plan'); return; }
  const interval=q.get('interval')==='annual'&&p.annualPrice>0?'annual':'monthly';
  payPlan(p.key,p.name,planPrice(p,interval),interval);
}
async function boot(){ try{ await loadData(); render(); pollPosts(); if(!handleOAuthReturn()) openBuyFromLink(); }catch(e){ if(e.status===401){ API.setToken(''); renderAuth('login'); } else { renderAuth('login'); } } }
window.renderAuth=renderAuth; window.doLogin=doLogin; window.doSignup=doSignup; window.doRedeem=doRedeem;
window.navigate=navigate; window.toggleDark=toggleDark; window.toggleSidebar=toggleSidebar; window.logout=logout;
window.showConnect=showConnect; window.setConnectPlat=setConnectPlat; window.doConnect=doConnect; window.openSetup=openSetup; window.removeAccount=removeAccount; window.oauthConnect=oauthConnect; window.closeModal=closeModal; window.adaptAll=adaptAll; window.togglePick=togglePick; window.doPick=doPick;
window.byokSave=byokSave; window.byokRemove=byokRemove;
window.setComposeTarget=setComposeTarget; window.editContent=editContent; window.resetVariant=resetVariant; window.toggleComposeAccount=toggleComposeAccount; window.toggleAllAccounts=toggleAllAccounts; window.doValidate=doValidate; window.doPost=doPost; window.confirmPost=confirmPost;
window.newPost=newPost; window.editDraft=editDraft; window.deleteDraft=deleteDraft; window.cancelEdit=cancelEdit;
window.onUploadMedia=onUploadMedia; window.onLibraryUpload=onLibraryUpload; window.useLibraryItem=useLibraryItem; window.deleteLibraryItem=deleteLibraryItem; window.composeGenImage=composeGenImage; window.removeMedia=removeMedia;
window.genAI=genAI; window.setAiMode=setAiMode; window.linkImageToCompose=linkImageToCompose; window.rewriteAI=rewriteAI; window.sendToCompose=sendToCompose; window.copyText=copyText; window.genImage=genImage; window.imageToCompose=imageToCompose;
window.doGenCodes=doGenCodes; window.doRevokeCode=doRevokeCode; window.showUpgrade=showUpgrade; window.cancelAutoRenew=cancelAutoRenew; window.resumePlan=resumePlan; window.setUpgradeInterval=setUpgradeInterval; window.redeemInApp=redeemInApp; window.contactUs=contactUs; window.admSetDays=admSetDays;
window.payPlan=payPlan; window.closeAppPay=closeAppPay;
window.brandSave=brandSave; window.brandAnalyze=brandAnalyze; window.brandGenerate=brandGenerate; window.brandToCompose=brandToCompose;

async function start(){
  let q; try{ q=new URLSearchParams(location.search); }catch(_){ q=new URLSearchParams(); }
  // Back from Google: ?google_login=<one-time code> or ?google_error=<reason>.
  const gCode=q.get('google_login'), gErr=q.get('google_error');
  if(gCode||gErr){ try{ history.replaceState(null,'',location.pathname+location.hash); }catch(_){} }
  if(gCode){
    try{ const r=await API.googleExchange(gCode); API.setToken(r.token); API.setWs(r.workspaces&&r.workspaces[0]?r.workspaces[0].id:''); await boot(); return; }
    catch(e){ if(API.isAuthed()){ loadGoogleStatus(); boot(); return; } await loadGoogleStatus(); renderAuth('login', e.message||GOOGLE_ERRORS.failed); return; }
  }
  // Signing out shows the sign-in screen without a reload, so learn the setting now too.
  if(API.isAuthed()){ loadGoogleStatus(); boot(); return; }
  await loadGoogleStatus();
  if(gErr){ renderAuth('login', GOOGLE_ERRORS[gErr]||GOOGLE_ERRORS.failed); return; }
  const code=q.get('redeem')||'';
  if(code){ renderAuth('redeem'); const el=document.getElementById('a_code'); if(el) el.value=code; try{ history.replaceState(null,'',location.pathname+location.hash); }catch(_){} }
  else renderAuth('login');
}
async function loadGoogleStatus(){ try{ googleOn=!!(await API.googleStatus()).enabled; }catch(_){ googleOn=false; } }
start();
