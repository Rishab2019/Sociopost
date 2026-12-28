// ============================================================
// SocioPost — premium SPA (Postly design) wired to the live API.
// ============================================================
// Interface icons: Lucide (https://lucide.dev), ISC licence. See THIRD_PARTY_NOTICES.md.
const I = {
  grid:'<rect width="7" height="7" x="3" y="3" rx="1"/><rect width="7" height="7" x="14" y="3" rx="1"/><rect width="7" height="7" x="14" y="14" rx="1"/><rect width="7" height="7" x="3" y="14" rx="1"/>',
  at:'<circle cx="12" cy="12" r="4"/><path d="M16 8v5a3 3 0 0 0 6 0v-1a10 10 0 1 0-4 8"/>',
  edit:'<path d="M13 21h8"/><path d="M21.174 6.812a1 1 0 0 0-3.986-3.987L3.842 16.174a2 2 0 0 0-.5.83l-1.321 4.352a.5.5 0 0 0 .623.622l4.353-1.32a2 2 0 0 0 .83-.497z"/>',
  calendar:'<path d="M8 2v3"/><path d="M16 2v3"/><rect x="3" y="3" width="18" height="18" rx="2"/><path d="M3 9h18"/>',
  clock:'<circle cx="12" cy="12" r="10"/><path d="M12 6v6l4 2"/>',
  file:'<path d="M6 22a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h8a2.4 2.4 0 0 1 1.704.706l3.588 3.588A2.4 2.4 0 0 1 20 8v12a2 2 0 0 1-2 2z"/><path d="M14 2v5a1 1 0 0 0 1 1h5"/><path d="M10 9H8"/><path d="M16 13H8"/><path d="M16 17H8"/>',
  check:'<path d="M20 6 9 17l-5-5"/>',
  checkCircle:'<circle cx="12" cy="12" r="10"/><path d="m16 9-5.5 5.5L8 12"/>',
  spark:'<path d="M11.017 2.814a1 1 0 0 1 1.966 0l1.051 5.558a2 2 0 0 0 1.594 1.594l5.558 1.051a1 1 0 0 1 0 1.966l-5.558 1.051a2 2 0 0 0-1.594 1.594l-1.051 5.558a1 1 0 0 1-1.966 0l-1.051-5.558a2 2 0 0 0-1.594-1.594l-5.558-1.051a1 1 0 0 1 0-1.966l5.558-1.051a2 2 0 0 0 1.594-1.594z"/><path d="M20 2v4"/><path d="M22 4h-4"/><circle cx="4" cy="20" r="2"/>',
  image:'<rect width="18" height="18" x="3" y="3" rx="2" ry="2"/><circle cx="9" cy="9" r="2"/><path d="m21 15-3.086-3.086a2 2 0 0 0-2.828 0L6 21"/>',
  chart:'<path d="M3 3v16a2 2 0 0 0 2 2h16"/><path d="m19 9-5 5-4-4-3 3"/>',
  folder:'<path d="M20 20a2 2 0 0 0 2-2V8a2 2 0 0 0-2-2h-7.9a2 2 0 0 1-1.69-.9L9.6 3.9A2 2 0 0 0 7.93 3H4a2 2 0 0 0-2 2v13a2 2 0 0 0 2 2Z"/>',
  settings:'<path d="M9.671 4.136a2.34 2.34 0 0 1 4.659 0 2.34 2.34 0 0 0 3.319 1.915 2.34 2.34 0 0 1 2.33 4.033 2.34 2.34 0 0 0 0 3.831 2.34 2.34 0 0 1-2.33 4.033 2.34 2.34 0 0 0-3.319 1.915 2.34 2.34 0 0 1-4.659 0 2.34 2.34 0 0 0-3.32-1.915 2.34 2.34 0 0 1-2.33-4.033 2.34 2.34 0 0 0 0-3.831A2.34 2.34 0 0 1 6.35 6.051a2.34 2.34 0 0 0 3.319-1.915"/><circle cx="12" cy="12" r="3"/>',
  users:'<path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"/><path d="M16 3.128a4 4 0 0 1 0 7.744"/><path d="M22 21v-2a4 4 0 0 0-3-3.87"/><circle cx="9" cy="7" r="4"/>',
  card:'<rect width="20" height="14" x="2" y="5" rx="2"/><line x1="2" x2="22" y1="10" y2="10"/><path d="M6 14h2"/>',
  shield:'<path d="M20 13c0 5-3.5 7.5-7.66 8.95a1 1 0 0 1-.67-.01C7.5 20.5 4 18 4 13V6a1 1 0 0 1 1-1c2 0 4.5-1.2 6.24-2.72a1.17 1.17 0 0 1 1.52 0C14.51 3.81 17 5 19 5a1 1 0 0 1 1 1z"/>',
  bolt:'<path d="M15.914 4a1.5 1.5 0 0 0-2.474-1.561l-9 9A1.5 1.5 0 0 0 5.5 14h4.002a.5.5 0 0 1 .471.666L8.086 20a1.5 1.5 0 0 0 2.475 1.56l9-9A1.5 1.5 0 0 0 18.5 10h-3.997a.5.5 0 0 1-.472-.667z"/>',
  plus:'<path d="M5 12h14"/><path d="M12 5v14"/>',
  search:'<path d="m21 21-4.34-4.34"/><circle cx="11" cy="11" r="8"/>',
  bell:'<path d="M10.268 21a2 2 0 0 0 3.464 0"/><path d="M3.262 15.326A1 1 0 0 0 4 17h16a1 1 0 0 0 .74-1.673C19.41 13.956 18 12.499 18 8A6 6 0 0 0 6 8c0 4.499-1.411 5.956-2.738 7.326"/>',
  moon:'<path d="M20.985 12.486a9 9 0 1 1-9.473-9.472c.405-.022.617.46.402.803a6 6 0 0 0 8.268 8.268c.344-.215.825-.004.803.401"/>',
  sun:'<circle cx="12" cy="12" r="4"/><path d="M12 2v2"/><path d="M12 20v2"/><path d="m4.93 4.93 1.41 1.41"/><path d="m17.66 17.66 1.41 1.41"/><path d="M2 12h2"/><path d="M20 12h2"/><path d="m6.34 17.66-1.41 1.41"/><path d="m19.07 4.93-1.41 1.41"/>',
  dots:'<circle cx="12" cy="12" r="1"/><circle cx="19" cy="12" r="1"/><circle cx="5" cy="12" r="1"/>',
  x:'<path d="M18 6 6 18"/><path d="m6 6 12 12"/>',
  copy:'<rect width="14" height="14" x="8" y="8" rx="2" ry="2"/><path d="M4 16c-1.1 0-2-.9-2-2V4c0-1.1.9-2 2-2h10c1.1 0 2 .9 2 2"/>',
  trash:'<path d="M10 11v6"/><path d="M14 11v6"/><path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6"/><path d="M3 6h18"/><path d="M8 6V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"/>',
  refresh:'<path d="M3 12a9 9 0 0 1 9-9 9.75 9.75 0 0 1 6.74 2.74L21 8"/><path d="M21 3v5h-5"/><path d="M21 12a9 9 0 0 1-9 9 9.75 9.75 0 0 1-6.74-2.74L3 16"/><path d="M8 16H3v5"/>',
  download:'<path d="M12 15V3"/><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><path d="m7 10 5 5 5-5"/>',
  eye:'<path d="M2.062 12.348a1 1 0 0 1 0-.696 10.75 10.75 0 0 1 19.876 0 1 1 0 0 1 0 .696 10.75 10.75 0 0 1-19.876 0"/><circle cx="12" cy="12" r="3"/>',
  heart:'<path d="M2 9.5a5.5 5.5 0 0 1 9.591-3.676.56.56 0 0 0 .818 0A5.49 5.49 0 0 1 22 9.5c0 2.29-1.5 4-3 5.5l-5.492 5.313a2 2 0 0 1-3 .019L5 15c-1.5-1.5-3-3.2-3-5.5"/>',
  message:'<path d="M2.992 16.342a2 2 0 0 1 .094 1.167l-1.065 3.29a1 1 0 0 0 1.236 1.168l3.413-.998a2 2 0 0 1 1.099.092 10 10 0 1 0-4.777-4.719"/>',
  send:'<path d="M10.03 15.76a3 3 0 0 0-1.8-1.8l-5.71-2.08a1 1 0 0 1 .1-1.8l17-7a1 1 0 0 1 1.3 1.3l-7 17a1 1 0 0 1-1.86-.04z"/><path d="M20.7 3.3 9.34 14.66"/>',
  external:'<path d="M15 3h6v6"/><path d="M10 14 21 3"/><path d="M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6"/>',
  key:'<path d="M2.586 17.414A2 2 0 0 0 2 18.828V21a1 1 0 0 0 1 1h3a1 1 0 0 0 1-1v-1a1 1 0 0 1 1-1h1a1 1 0 0 0 1-1v-1a1 1 0 0 1 1-1h.172a2 2 0 0 0 1.414-.586l.814-.814a6.5 6.5 0 1 0-4-4z"/><circle cx="16.5" cy="7.5" r=".5" fill="currentColor"/>',
  arrowR:'<path d="M5 12h14"/><path d="m12 5 7 7-7 7"/>',
  arrowUp:'<path d="m5 12 7-7 7 7"/><path d="M12 19V5"/>',
  arrowDown:'<path d="M12 5v14"/><path d="m19 12-7 7-7-7"/>',
  layers:'<path d="M12.83 2.18a2 2 0 0 0-1.66 0L2.6 6.08a1 1 0 0 0 0 1.83l8.58 3.91a2 2 0 0 0 1.66 0l8.58-3.9a1 1 0 0 0 0-1.83z"/><path d="M2 12a1 1 0 0 0 .58.91l8.6 3.91a2 2 0 0 0 1.65 0l8.58-3.9A1 1 0 0 0 22 12"/><path d="M2 17a1 1 0 0 0 .58.91l8.6 3.91a2 2 0 0 0 1.65 0l8.58-3.9A1 1 0 0 0 22 17"/>',
  globe:'<circle cx="12" cy="12" r="10"/><path d="M12 2a14.5 14.5 0 0 0 0 20 14.5 14.5 0 0 0 0-20"/><path d="M2 12h20"/>',
  link:'<path d="m11 6 1.5-1.5a5 5 0 0 1 8.415 3.51A5 5 0 0 1 19.5 11.5L18 13"/><path d="m13 18-1.5 1.5a5 5 0 0 1-8.415-3.51A5 5 0 0 1 4.5 12.5L6 11"/><path d="m9 15 6-6"/>',
  lock:'<rect width="18" height="11" x="3" y="11" rx="2" ry="2"/><path d="M7 11V7a5 5 0 0 1 10 0v4"/>',
  logout:'<path d="m16 17 5-5-5-5"/><path d="M21 12H9"/><path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4"/>',
  gift:'<path d="M12 7v14"/><path d="M20 11v8a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2v-8"/><path d="M7.5 7a1 1 0 0 1 0-5A4.8 8 0 0 1 12 7a4.8 8 0 0 1 4.5-5 1 1 0 0 1 0 5"/><rect x="3" y="7" width="18" height="4" rx="1"/>',
  menu:'<path d="M4 5h16"/><path d="M4 12h16"/><path d="M4 19h16"/>',
  target:'<circle cx="12" cy="12" r="10"/><circle cx="12" cy="12" r="6"/><circle cx="12" cy="12" r="2"/>',
  info:'<circle cx="12" cy="12" r="10"/><path d="M12 16v-4"/><path d="M12 8h.01"/>',
  alert:'<path d="m21.73 18-8-14a2 2 0 0 0-3.48 0l-8 14A2 2 0 0 0 4 21h16a2 2 0 0 0 1.73-3"/><path d="M12 9v4"/><path d="M12 17h.01"/>',
  hash:'<line x1="4" x2="20" y1="9" y2="9"/><line x1="4" x2="20" y1="15" y2="15"/><line x1="10" x2="8" y1="3" y2="21"/><line x1="16" x2="14" y1="3" y2="21"/>',
  cursor:'<path d="M13.97 15.76a3 3 0 0 1 1.8-1.8l5.71-2.08a1 1 0 0 0-.1-1.8l-17-7a1 1 0 0 0-1.3 1.3l7 17a1 1 0 0 0 1.86-.04z"/>',
  wand:'<path d="m21.64 3.64-1.28-1.28a1.21 1.21 0 0 0-1.72 0L2.36 18.64a1.21 1.21 0 0 0 0 1.72l1.28 1.28a1.2 1.2 0 0 0 1.72 0L21.64 5.36a1.2 1.2 0 0 0 0-1.72"/><path d="m14 7 3 3"/><path d="M5 6v4"/><path d="M19 14v4"/><path d="M10 2v2"/><path d="M7 8H3"/><path d="M21 16h-4"/><path d="M11 3H9"/>',
};
// Lucide's own drawing attributes on every icon, so any size class renders as an outline.
function ic(n, cls='ico'){ return `<svg class="${cls}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${I[n]||''}</svg>`; }

// Network logos: each network's own mark (trademarks of their owners), used only to
// show which network a post goes to, as their brand guidelines allow. Drawings from
// Simple Icons (CC0). LinkedIn asks that its logo is never redrawn, so it gets a
// neutral icon; Pixelfed, Lemmy and Nostr get a plain letter. See THIRD_PARTY_NOTICES.md.
const BRAND = {
  ig:{name:'Instagram',bg:'radial-gradient(circle at 30% 107%,#fdf497 0%,#fdf497 5%,#fd5949 45%,#d6249f 60%,#285AEB 90%)',svg:'<path fill="#fff" d="M7.0301.084c-1.2768.0602-2.1487.264-2.911.5634-.7888.3075-1.4575.72-2.1228 1.3877-.6652.6677-1.075 1.3368-1.3802 2.127-.2954.7638-.4956 1.6365-.552 2.914-.0564 1.2775-.0689 1.6882-.0626 4.947.0062 3.2586.0206 3.6671.0825 4.9473.061 1.2765.264 2.1482.5635 2.9107.308.7889.72 1.4573 1.388 2.1228.6679.6655 1.3365 1.0743 2.1285 1.38.7632.295 1.6361.4961 2.9134.552 1.2773.056 1.6884.069 4.9462.0627 3.2578-.0062 3.668-.0207 4.9478-.0814 1.28-.0607 2.147-.2652 2.9098-.5633.7889-.3086 1.4578-.72 2.1228-1.3881.665-.6682 1.0745-1.3378 1.3795-2.1284.2957-.7632.4966-1.636.552-2.9124.056-1.2809.0692-1.6898.063-4.948-.0063-3.2583-.021-3.6668-.0817-4.9465-.0607-1.2797-.264-2.1487-.5633-2.9117-.3084-.7889-.72-1.4568-1.3876-2.1228C21.2982 1.33 20.628.9208 19.8378.6165 19.074.321 18.2017.1197 16.9244.0645 15.6471.0093 15.236-.005 11.977.0014 8.718.0076 8.31.0215 7.0301.0839m.1402 21.6932c-1.17-.0509-1.8053-.2453-2.2287-.408-.5606-.216-.96-.4771-1.3819-.895-.422-.4178-.6811-.8186-.9-1.378-.1644-.4234-.3624-1.058-.4171-2.228-.0595-1.2645-.072-1.6442-.079-4.848-.007-3.2037.0053-3.583.0607-4.848.05-1.169.2456-1.805.408-2.2282.216-.5613.4762-.96.895-1.3816.4188-.4217.8184-.6814 1.3783-.9003.423-.1651 1.0575-.3614 2.227-.4171 1.2655-.06 1.6447-.072 4.848-.079 3.2033-.007 3.5835.005 4.8495.0608 1.169.0508 1.8053.2445 2.228.408.5608.216.96.4754 1.3816.895.4217.4194.6816.8176.9005 1.3787.1653.4217.3617 1.056.4169 2.2263.0602 1.2655.0739 1.645.0796 4.848.0058 3.203-.0055 3.5834-.061 4.848-.051 1.17-.245 1.8055-.408 2.2294-.216.5604-.4763.96-.8954 1.3814-.419.4215-.8181.6811-1.3783.9-.4224.1649-1.0577.3617-2.2262.4174-1.2656.0595-1.6448.072-4.8493.079-3.2045.007-3.5825-.006-4.848-.0608M16.953 5.5864A1.44 1.44 0 1 0 18.39 4.144a1.44 1.44 0 0 0-1.437 1.4424M5.8385 12.012c.0067 3.4032 2.7706 6.1557 6.173 6.1493 3.4026-.0065 6.157-2.7701 6.1506-6.1733-.0065-3.4032-2.771-6.1565-6.174-6.1498-3.403.0067-6.156 2.771-6.1496 6.1738M8 12.0077a4 4 0 1 1 4.008 3.9921A3.9996 3.9996 0 0 1 8 12.0077"/>'},
  fb:{name:'Facebook',bg:'#0866FF',svg:'<path fill="#fff" d="M9.101 23.691v-7.98H6.627v-3.667h2.474v-1.58c0-4.085 1.848-5.978 5.858-5.978.401 0 .955.042 1.468.103a8.68 8.68 0 0 1 1.141.195v3.325a8.623 8.623 0 0 0-.653-.036 26.805 26.805 0 0 0-.733-.009c-.707 0-1.259.096-1.675.309a1.686 1.686 0 0 0-.679.622c-.258.42-.374.995-.374 1.752v1.297h3.919l-.386 2.103-.287 1.564h-3.246v8.245C19.396 23.238 24 18.179 24 12.044c0-6.627-5.373-12-12-12s-12 5.373-12 12c0 5.628 3.874 10.35 9.101 11.647Z"/>'},
  li:{name:'LinkedIn',bg:'#0A66C2',svg:'<path fill="none" stroke="#fff" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" d="M16 20V4a2 2 0 0 0-2-2h-4a2 2 0 0 0-2 2v16" /><rect fill="none" stroke="#fff" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" width="20" height="14" x="2" y="6" rx="2" />'},
  tw:{name:'X',bg:'#000',svg:'<path fill="#fff" d="M14.234 10.162 22.977 0h-2.072l-7.591 8.824L7.251 0H.258l9.168 13.343L.258 24H2.33l8.016-9.318L16.749 24h6.993zm-2.837 3.299-.929-1.329L3.076 1.56h3.182l5.965 8.532.929 1.329 7.754 11.09h-3.182z"/>'},
  tk:{name:'TikTok',bg:'#000',svg:'<path fill="#fff" d="M12.525.02c1.31-.02 2.61-.01 3.91-.02.08 1.53.63 3.09 1.75 4.17 1.12 1.11 2.7 1.62 4.24 1.79v4.03c-1.44-.05-2.89-.35-4.2-.97-.57-.26-1.1-.59-1.62-.93-.01 2.92.01 5.84-.02 8.75-.08 1.4-.54 2.79-1.35 3.94-1.31 1.92-3.58 3.17-5.91 3.21-1.43.08-2.86-.31-4.08-1.03-2.02-1.19-3.44-3.37-3.65-5.71-.02-.5-.03-1-.01-1.49.18-1.9 1.12-3.72 2.58-4.96 1.66-1.44 3.98-2.13 6.15-1.72.02 1.48-.04 2.96-.04 4.44-.99-.32-2.15-.23-3.02.37-.63.41-1.11 1.04-1.36 1.75-.21.51-.15 1.07-.14 1.61.24 1.64 1.82 3.02 3.5 2.87 1.12-.01 2.19-.66 2.77-1.61.19-.33.4-.67.41-1.06.1-1.79.06-3.57.07-5.36.01-4.03-.01-8.05.02-12.07z"/>'},
  yt:{name:'YouTube',bg:'#FF0000',svg:'<path fill="#fff" d="M23.498 6.186a3.016 3.016 0 0 0-2.122-2.136C19.505 3.545 12 3.545 12 3.545s-7.505 0-9.377.505A3.017 3.017 0 0 0 .502 6.186C0 8.07 0 12 0 12s0 3.93.502 5.814a3.016 3.016 0 0 0 2.122 2.136c1.871.505 9.376.505 9.376.505s7.505 0 9.377-.505a3.015 3.015 0 0 0 2.122-2.136C24 15.93 24 12 24 12s0-3.93-.502-5.814zM9.545 15.568V8.432L15.818 12l-6.273 3.568z"/>'},
  pi:{name:'Pinterest',bg:'#E60023',svg:'<path fill="#fff" d="M12.017 0C5.396 0 .029 5.367.029 11.987c0 5.079 3.158 9.417 7.618 11.162-.105-.949-.199-2.403.041-3.439.219-.937 1.406-5.957 1.406-5.957s-.359-.72-.359-1.781c0-1.663.967-2.911 2.168-2.911 1.024 0 1.518.769 1.518 1.688 0 1.029-.653 2.567-.992 3.992-.285 1.193.6 2.165 1.775 2.165 2.128 0 3.768-2.245 3.768-5.487 0-2.861-2.063-4.869-5.008-4.869-3.41 0-5.409 2.562-5.409 5.199 0 1.033.394 2.143.889 2.741.099.12.112.225.085.345-.09.375-.293 1.199-.334 1.363-.053.225-.172.271-.401.165-1.495-.69-2.433-2.878-2.433-4.646 0-3.776 2.748-7.252 7.92-7.252 4.158 0 7.392 2.967 7.392 6.923 0 4.135-2.607 7.462-6.233 7.462-1.214 0-2.354-.629-2.758-1.379l-.749 2.848c-.269 1.045-1.004 2.352-1.498 3.146 1.123.345 2.306.535 3.55.535 6.607 0 11.985-5.365 11.985-11.987C23.97 5.39 18.592.026 11.985.026L12.017 0z"/>'},
  th:{name:'Threads',bg:'#000',svg:'<path fill="#fff" d="M18.263 11.097c-.03-3.486-1.92-5.586-5.111-5.586-2.13 0-3.922.963-4.863 2.499l2.062 1.438c.535-.843 1.272-1.543 2.628-1.543 1.528 0 2.318.85 2.544 2.431a15 15 0 0 0-2.236-.173c-4.125 0-6.068 1.867-6.068 4.336s1.943 3.99 4.804 3.99c3.139 0 5.013-2.115 5.781-4.735.798.361 1.348 1.204 1.348 2.47 0 3.387-3.907 5.232-7.22 5.232-4.885 0-8.077-3.207-8.077-8.424 0-6.392 4.223-10.487 9.9-10.487 3.808 0 5.69 1.671 6.97 3.914l2.108-1.475C21.44 2.078 18.331 0 13.663 0 6.227 0 1.168 5.277 1.168 12.934c0 7 4.953 11.066 10.856 11.066 4.878 0 9.809-2.846 9.809-7.716 0-2.545-1.46-4.231-3.569-5.187m-6.33 4.855c-1.077 0-2.026-.512-2.026-1.453 0-1.483 1.822-1.934 3.606-1.934.678 0 1.34.045 1.927.173-.422 1.927-1.671 3.215-3.508 3.214Z"/>'},
  rd:{name:'Reddit',bg:'#FF4500',svg:'<path fill="#fff" d="M12 0C5.373 0 0 5.373 0 12c0 3.314 1.343 6.314 3.515 8.485l-2.286 2.286C.775 23.225 1.097 24 1.738 24H12c6.627 0 12-5.373 12-12S18.627 0 12 0Zm4.388 3.199c1.104 0 1.999.895 1.999 1.999 0 1.105-.895 2-1.999 2-.946 0-1.739-.657-1.947-1.539v.002c-1.147.162-2.032 1.15-2.032 2.341v.007c1.776.067 3.4.567 4.686 1.363.473-.363 1.064-.58 1.707-.58 1.547 0 2.802 1.254 2.802 2.802 0 1.117-.655 2.081-1.601 2.531-.088 3.256-3.637 5.876-7.997 5.876-4.361 0-7.905-2.617-7.998-5.87-.954-.447-1.614-1.415-1.614-2.538 0-1.548 1.255-2.802 2.803-2.802.645 0 1.239.218 1.712.585 1.275-.79 2.881-1.291 4.64-1.365v-.01c0-1.663 1.263-3.034 2.88-3.207.188-.911.993-1.595 1.959-1.595Zm-8.085 8.376c-.784 0-1.459.78-1.506 1.797-.047 1.016.64 1.429 1.426 1.429.786 0 1.371-.369 1.418-1.385.047-1.017-.553-1.841-1.338-1.841Zm7.406 0c-.786 0-1.385.824-1.338 1.841.047 1.017.634 1.385 1.418 1.385.785 0 1.473-.413 1.426-1.429-.046-1.017-.721-1.797-1.506-1.797Zm-3.703 4.013c-.974 0-1.907.048-2.77.135-.147.015-.241.168-.183.305.483 1.154 1.622 1.964 2.953 1.964 1.33 0 2.47-.81 2.953-1.964.057-.137-.037-.29-.184-.305-.863-.087-1.795-.135-2.769-.135Z"/>'},
  tg:{name:'Telegram',bg:'#26A5E4',svg:'<path fill="#fff" d="M11.944 0A12 12 0 0 0 0 12a12 12 0 0 0 12 12 12 12 0 0 0 12-12A12 12 0 0 0 12 0a12 12 0 0 0-.056 0zm4.962 7.224c.1-.002.321.023.465.14a.506.506 0 0 1 .171.325c.016.093.036.306.02.472-.18 1.898-.962 6.502-1.36 8.627-.168.9-.499 1.201-.82 1.23-.696.065-1.225-.46-1.9-.902-1.056-.693-1.653-1.124-2.678-1.8-1.185-.78-.417-1.21.258-1.91.177-.184 3.247-2.977 3.307-3.23.007-.032.014-.15-.056-.212s-.174-.041-.249-.024c-.106.024-1.793 1.14-5.061 3.345-.48.33-.913.49-1.302.48-.428-.008-1.252-.241-1.865-.44-.752-.245-1.349-.374-1.297-.789.027-.216.325-.437.893-.663 3.498-1.524 5.83-2.529 6.998-3.014 3.332-1.386 4.025-1.627 4.476-1.635z"/>'},
  bs:{name:'Bluesky',bg:'#1185FE',svg:'<path fill="#fff" d="M5.202 2.857C7.954 4.922 10.913 9.11 12 11.358c1.087-2.247 4.046-6.436 6.798-8.501C20.783 1.366 24 .213 24 3.883c0 .732-.42 6.156-.667 7.037-.856 3.061-3.978 3.842-6.755 3.37 4.854.826 6.089 3.562 3.422 6.299-5.065 5.196-7.28-1.304-7.847-2.97-.104-.305-.152-.448-.153-.327 0-.121-.05.022-.153.327-.568 1.666-2.782 8.166-7.847 2.97-2.667-2.737-1.432-5.473 3.422-6.3-2.777.473-5.899-.308-6.755-3.369C.42 10.04 0 4.615 0 3.883c0-3.67 3.217-2.517 5.202-1.026"/>'},
  px:{name:'Pixelfed',bg:'#7C3AED',svg:'<text x="12" y="16.6" text-anchor="middle" font-family="system-ui,sans-serif" font-size="13" font-weight="700" fill="#fff">P</text>'},
  lm:{name:'Lemmy',bg:'#14854F',svg:'<text x="12" y="16.6" text-anchor="middle" font-family="system-ui,sans-serif" font-size="13" font-weight="700" fill="#fff">L</text>'},
  ns:{name:'Nostr',bg:'#8E30EB',svg:'<text x="12" y="16.6" text-anchor="middle" font-family="system-ui,sans-serif" font-size="13" font-weight="700" fill="#fff">N</text>'},
  ms:{name:'Mastodon',bg:'#6364FF',svg:'<path fill="#fff" d="M23.268 5.313c-.35-2.578-2.617-4.61-5.304-5.004C17.51.242 15.792 0 11.813 0h-.03c-3.98 0-4.835.242-5.288.309C3.882.692 1.496 2.518.917 5.127.64 6.412.61 7.837.661 9.143c.074 1.874.088 3.745.26 5.611.118 1.24.325 2.47.62 3.68.55 2.237 2.777 4.098 4.96 4.857 2.336.792 4.849.923 7.256.38.265-.061.527-.132.786-.213.585-.184 1.27-.39 1.774-.753a.057.057 0 0 0 .023-.043v-1.809a.052.052 0 0 0-.02-.041.053.053 0 0 0-.046-.01 20.282 20.282 0 0 1-4.709.545c-2.73 0-3.463-1.284-3.674-1.818a5.593 5.593 0 0 1-.319-1.433.053.053 0 0 1 .066-.054c1.517.363 3.072.546 4.632.546.376 0 .75 0 1.125-.01 1.57-.044 3.224-.124 4.768-.422.038-.008.077-.015.11-.024 2.435-.464 4.753-1.92 4.989-5.604.008-.145.03-1.52.03-1.67.002-.512.167-3.63-.024-5.545zm-3.748 9.195h-2.561V8.29c0-1.309-.55-1.976-1.67-1.976-1.23 0-1.846.79-1.846 2.35v3.403h-2.546V8.663c0-1.56-.617-2.35-1.848-2.35-1.112 0-1.668.668-1.67 1.977v6.218H4.822V8.102c0-1.31.337-2.35 1.011-3.12.696-.77 1.608-1.164 2.74-1.164 1.311 0 2.302.5 2.962 1.498l.638 1.06.638-1.06c.66-.999 1.65-1.498 2.96-1.498 1.13 0 2.043.395 2.74 1.164.675.77 1.012 1.81 1.012 3.12z"/>'},
  tu:{name:'Tumblr',bg:'#36465D',svg:'<path fill="#fff" d="M14.563 24c-5.093 0-7.031-3.756-7.031-6.411V9.747H5.116V6.648c3.63-1.313 4.512-4.596 4.71-6.469C9.84.051 9.941 0 9.999 0h3.517v6.114h4.801v3.633h-4.82v7.47c.016 1.001.375 2.371 2.207 2.371h.09c.631-.02 1.486-.205 1.936-.419l1.156 3.425c-.436.636-2.4 1.374-4.156 1.404h-.178l.011.002z"/>'},
  sn:{name:'Snapchat',bg:'#FFFC00',svg:'<path fill="#000" d="M12.206.793c.99 0 4.347.276 5.93 3.821.529 1.193.403 3.219.299 4.847l-.003.06c-.012.18-.022.345-.03.51.075.045.203.09.401.09.3-.016.659-.12 1.033-.301.165-.088.344-.104.464-.104.182 0 .359.029.509.09.45.149.734.479.734.838.015.449-.39.839-1.213 1.168-.089.029-.209.075-.344.119-.45.135-1.139.36-1.333.81-.09.224-.061.524.12.868l.015.015c.06.136 1.526 3.475 4.791 4.014.255.044.435.27.42.509 0 .075-.015.149-.045.225-.24.569-1.273.988-3.146 1.271-.059.091-.12.375-.164.57-.029.179-.074.36-.134.553-.076.271-.27.405-.555.405h-.03c-.135 0-.313-.031-.538-.074-.36-.075-.765-.135-1.273-.135-.3 0-.599.015-.913.074-.6.104-1.123.464-1.723.884-.853.599-1.826 1.288-3.294 1.288-.06 0-.119-.015-.18-.015h-.149c-1.468 0-2.427-.675-3.279-1.288-.599-.42-1.107-.779-1.707-.884-.314-.045-.629-.074-.928-.074-.54 0-.958.089-1.272.149-.211.043-.391.074-.54.074-.374 0-.523-.224-.583-.42-.061-.192-.09-.389-.135-.567-.046-.181-.105-.494-.166-.57-1.918-.222-2.95-.642-3.189-1.226-.031-.063-.052-.15-.055-.225-.015-.243.165-.465.42-.509 3.264-.54 4.73-3.879 4.791-4.02l.016-.029c.18-.345.224-.645.119-.869-.195-.434-.884-.658-1.332-.809-.121-.029-.24-.074-.346-.119-1.107-.435-1.257-.93-1.197-1.273.09-.479.674-.793 1.168-.793.146 0 .27.029.383.074.42.194.789.3 1.104.3.234 0 .384-.06.465-.105l-.046-.569c-.098-1.626-.225-3.651.307-4.837C7.392 1.077 10.739.807 11.727.807l.419-.015h.06z"/>'},
  dc:{name:'Discord',bg:'#5865F2',svg:'<path fill="#fff" d="M20.317 4.3698a19.7913 19.7913 0 00-4.8851-1.5152.0741.0741 0 00-.0785.0371c-.211.3753-.4447.8648-.6083 1.2495-1.8447-.2762-3.68-.2762-5.4868 0-.1636-.3933-.4058-.8742-.6177-1.2495a.077.077 0 00-.0785-.037 19.7363 19.7363 0 00-4.8852 1.515.0699.0699 0 00-.0321.0277C.5334 9.0458-.319 13.5799.0992 18.0578a.0824.0824 0 00.0312.0561c2.0528 1.5076 4.0413 2.4228 5.9929 3.0294a.0777.0777 0 00.0842-.0276c.4616-.6304.8731-1.2952 1.226-1.9942a.076.076 0 00-.0416-.1057c-.6528-.2476-1.2743-.5495-1.8722-.8923a.077.077 0 01-.0076-.1277c.1258-.0943.2517-.1923.3718-.2914a.0743.0743 0 01.0776-.0105c3.9278 1.7933 8.18 1.7933 12.0614 0a.0739.0739 0 01.0785.0095c.1202.099.246.1981.3728.2924a.077.077 0 01-.0066.1276 12.2986 12.2986 0 01-1.873.8914.0766.0766 0 00-.0407.1067c.3604.698.7719 1.3628 1.225 1.9932a.076.076 0 00.0842.0286c1.961-.6067 3.9495-1.5219 6.0023-3.0294a.077.077 0 00.0313-.0552c.5004-5.177-.8382-9.6739-3.5485-13.6604a.061.061 0 00-.0312-.0286zM8.02 15.3312c-1.1825 0-2.1569-1.0857-2.1569-2.419 0-1.3332.9555-2.4189 2.157-2.4189 1.2108 0 2.1757 1.0952 2.1568 2.419 0 1.3332-.9555 2.4189-2.1569 2.4189zm7.9748 0c-1.1825 0-2.1569-1.0857-2.1569-2.419 0-1.3332.9554-2.4189 2.1569-2.4189 1.2108 0 2.1757 1.0952 2.1568 2.419 0 1.3332-.946 2.4189-2.1568 2.4189Z"/>'},
  vk:{name:'VK',bg:'#0077FF',svg:'<path fill="#fff" d="m9.489.004.729-.003h3.564l.73.003.914.01.433.007.418.011.403.014.388.016.374.021.36.025.345.03.333.033c1.74.196 2.933.616 3.833 1.516.9.9 1.32 2.092 1.516 3.833l.034.333.029.346.025.36.02.373.025.588.012.41.013.644.009.915.004.98-.001 3.313-.003.73-.01.914-.007.433-.011.418-.014.403-.016.388-.021.374-.025.36-.03.345-.033.333c-.196 1.74-.616 2.933-1.516 3.833-.9.9-2.092 1.32-3.833 1.516l-.333.034-.346.029-.36.025-.373.02-.588.025-.41.012-.644.013-.915.009-.98.004-3.313-.001-.73-.003-.914-.01-.433-.007-.418-.011-.403-.014-.388-.016-.374-.021-.36-.025-.345-.03-.333-.033c-1.74-.196-2.933-.616-3.833-1.516-.9-.9-1.32-2.092-1.516-3.833l-.034-.333-.029-.346-.025-.36-.02-.373-.025-.588-.012-.41-.013-.644-.009-.915-.004-.98.001-3.313.003-.73.01-.914.007-.433.011-.418.014-.403.016-.388.021-.374.025-.36.03-.345.033-.333c.196-1.74.616-2.933 1.516-3.833.9-.9 2.092-1.32 3.833-1.516l.333-.034.346-.029.36-.025.373-.02.588-.025.41-.012.644-.013.915-.009ZM6.79 7.3H4.05c.13 6.24 3.25 9.99 8.72 9.99h.31v-3.57c2.01.2 3.53 1.67 4.14 3.57h2.84c-.78-2.84-2.83-4.41-4.11-5.01 1.28-.74 3.08-2.54 3.51-4.98h-2.58c-.56 1.98-2.22 3.78-3.8 3.95V7.3H10.5v6.92c-1.6-.4-3.62-2.34-3.71-6.92Z"/>'},
  ln:{name:'LINE',bg:'#06C755',svg:'<path fill="#fff" d="M19.365 9.863c.349 0 .63.285.63.631 0 .345-.281.63-.63.63H17.61v1.125h1.755c.349 0 .63.283.63.63 0 .344-.281.629-.63.629h-2.386c-.345 0-.627-.285-.627-.629V8.108c0-.345.282-.63.63-.63h2.386c.346 0 .627.285.627.63 0 .349-.281.63-.63.63H17.61v1.125h1.755zm-3.855 3.016c0 .27-.174.51-.432.596-.064.021-.133.031-.199.031-.211 0-.391-.09-.51-.25l-2.443-3.317v2.94c0 .344-.279.629-.631.629-.346 0-.626-.285-.626-.629V8.108c0-.27.173-.51.43-.595.06-.023.136-.033.194-.033.195 0 .375.104.495.254l2.462 3.33V8.108c0-.345.282-.63.63-.63.345 0 .63.285.63.63v4.771zm-5.741 0c0 .344-.282.629-.631.629-.345 0-.627-.285-.627-.629V8.108c0-.345.282-.63.63-.63.346 0 .628.285.628.63v4.771zm-2.466.629H4.917c-.345 0-.63-.285-.63-.629V8.108c0-.345.285-.63.63-.63.348 0 .63.285.63.63v4.141h1.756c.348 0 .629.283.629.63 0 .344-.282.629-.629.629M24 10.314C24 4.943 18.615.572 12 .572S0 4.943 0 10.314c0 4.811 4.27 8.842 10.035 9.608.391.082.923.258 1.058.59.12.301.079.766.038 1.08l-.164 1.02c-.045.301-.24 1.186 1.049.645 1.291-.539 6.916-4.078 9.436-6.975C23.176 14.393 24 12.458 24 10.314"/>'},
  md:{name:'Medium',bg:'#000',svg:'<path fill="#fff" d="M4.21 0A4.201 4.201 0 0 0 0 4.21v15.58A4.201 4.201 0 0 0 4.21 24h15.58A4.201 4.201 0 0 0 24 19.79v-1.093c-.137.013-.278.02-.422.02-2.577 0-4.027-2.146-4.09-4.832a7.592 7.592 0 0 1 .022-.708c.093-1.186.475-2.241 1.105-3.022a3.885 3.885 0 0 1 1.395-1.1c.468-.237 1.127-.367 1.664-.367h.023c.101 0 .202.004.303.01V4.211A4.201 4.201 0 0 0 19.79 0Zm.198 5.583h4.165l3.588 8.435 3.59-8.435h3.864v.146l-.019.004c-.705.16-1.063.397-1.063 1.254h-.003l.003 10.274c.06.676.424.885 1.063 1.03l.02.004v.145h-4.923v-.145l.019-.005c.639-.144.994-.353 1.054-1.03V7.267l-4.745 11.15h-.261L6.15 7.569v9.445c0 .857.358 1.094 1.063 1.253l.02.004v.147H4.405v-.147l.019-.004c.705-.16 1.065-.397 1.065-1.253V6.987c0-.857-.358-1.094-1.064-1.254l-.018-.004zm19.25 3.668c-1.086.023-1.733 1.323-1.813 3.124H24V9.298a1.378 1.378 0 0 0-.342-.047Zm-1.862 3.632c-.1 1.756.86 3.239 2.204 3.634v-3.634z"/>'},
  wp:{name:'WordPress',bg:'#21759B',svg:'<path fill="#fff" d="M21.469 6.825c.84 1.537 1.318 3.3 1.318 5.175 0 3.979-2.156 7.456-5.363 9.325l3.295-9.527c.615-1.54.82-2.771.82-3.864 0-.405-.026-.78-.07-1.11m-7.981.105c.647-.03 1.232-.105 1.232-.105.582-.075.514-.93-.067-.899 0 0-1.755.135-2.88.135-1.064 0-2.85-.15-2.85-.15-.585-.03-.661.855-.075.885 0 0 .54.061 1.125.09l1.68 4.605-2.37 7.08L5.354 6.9c.649-.03 1.234-.1 1.234-.1.585-.075.516-.93-.065-.896 0 0-1.746.138-2.874.138-.2 0-.438-.008-.69-.015C4.911 3.15 8.235 1.215 12 1.215c2.809 0 5.365 1.072 7.286 2.833-.046-.003-.091-.009-.141-.009-1.06 0-1.812.923-1.812 1.914 0 .89.513 1.643 1.06 2.531.411.72.89 1.643.89 2.977 0 .915-.354 1.994-.821 3.479l-1.075 3.585-3.9-11.61.001.014zM12 22.784c-1.059 0-2.081-.153-3.048-.437l3.237-9.406 3.315 9.087c.024.053.05.101.078.149-1.12.393-2.325.609-3.582.609M1.211 12c0-1.564.336-3.05.935-4.39L7.29 21.709C3.694 19.96 1.212 16.271 1.211 12M12 0C5.385 0 0 5.385 0 12s5.385 12 12 12 12-5.385 12-12S18.615 0 12 0"/>'},
  mk:{name:'Misskey',bg:'#86B300',svg:'<text x="12" y="16.6" text-anchor="middle" font-family="system-ui,sans-serif" font-size="13" font-weight="700" fill="#fff">M</text>'},
  sl:{name:'Slack',bg:'#4A154B',svg:'<text x="12" y="16.6" text-anchor="middle" font-family="system-ui,sans-serif" font-size="13" font-weight="700" fill="#fff">S</text>'},
  mx:{name:'Matrix',bg:'#000',svg:'<text x="12" y="16.6" text-anchor="middle" font-family="system-ui,sans-serif" font-size="10" font-weight="700" fill="#fff">[m]</text>'},
  mm:{name:'Mattermost',bg:'#1E325C',svg:'<text x="12" y="16.6" text-anchor="middle" font-family="system-ui,sans-serif" font-size="13" font-weight="700" fill="#fff">M</text>'},
  mt:{name:'Microsoft Teams',bg:'#5059C9',svg:'<text x="12" y="16.6" text-anchor="middle" font-family="system-ui,sans-serif" font-size="13" font-weight="700" fill="#fff">T</text>'},
  gh:{name:'Ghost',bg:'#15171A',svg:'<text x="12" y="16.6" text-anchor="middle" font-family="system-ui,sans-serif" font-size="13" font-weight="700" fill="#fff">G</text>'},
  dv:{name:'DEV',bg:'#0A0A0A',svg:'<text x="12" y="16.6" text-anchor="middle" font-family="system-ui,sans-serif" font-size="8" font-weight="700" fill="#fff">DEV</text>'},
  hn:{name:'Hashnode',bg:'#2962FF',svg:'<text x="12" y="16.6" text-anchor="middle" font-family="system-ui,sans-serif" font-size="13" font-weight="700" fill="#fff">H</text>'},
  wf:{name:'Write.as',bg:'#5BC4EE',svg:'<text x="12" y="16.6" text-anchor="middle" font-family="system-ui,sans-serif" font-size="13" font-weight="700" fill="#fff">W</text>'},
  bg:{name:'Blogger',bg:'#FF5722',svg:'<text x="12" y="16.6" text-anchor="middle" font-family="system-ui,sans-serif" font-size="13" font-weight="700" fill="#fff">B</text>'},
};
const PLATS = ['ig','fb','li','tw','pi','tk','yt','th','rd','tg','bs','ms','px','lm','ns','mk','tu','sn','dc','vk','ln','md','wp','gh','bg','dv','hn','wf','sl','mx','mm','mt'];
function plat(id, cls='pl'){ const b=BRAND[id]; if(!b)return ''; return `<span class="${cls}" title="${b.name}" style="background:${b.bg}"><svg viewBox="0 0 24 24" role="img" aria-label="${b.name}">${b.svg}</svg></span>`; }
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
  sn:{oauth:1,text:1,image:1,video:1,reels:1,sched:1,analytics:0,approval:'Snap allow-list'},
  mk:{oauth:0,text:1,image:1,video:1,reels:0,sched:1,analytics:0,approval:'Access token'},
  sl:{oauth:0,text:1,image:0,video:0,reels:0,sched:1,analytics:0,approval:'Webhook'},
  mx:{oauth:0,text:1,image:1,video:1,reels:0,sched:1,analytics:0,approval:'Access token'},
  mm:{oauth:0,text:1,image:0,video:0,reels:0,sched:1,analytics:0,approval:'Webhook'},
  mt:{oauth:0,text:1,image:0,video:0,reels:0,sched:1,analytics:0,approval:'Teams workflow'},
  gh:{oauth:0,text:1,image:1,video:0,reels:0,sched:1,analytics:0,approval:'Admin API key'},
  dv:{oauth:0,text:1,image:0,video:0,reels:0,sched:1,analytics:0,approval:'API key'},
  hn:{oauth:0,text:1,image:0,video:0,reels:0,sched:1,analytics:0,approval:'Access token'},
  wf:{oauth:0,text:1,image:0,video:0,reels:0,sched:1,analytics:0,approval:'Account login'},
  bg:{oauth:1,text:1,image:0,video:0,reels:0,sched:1,analytics:0,approval:'Google verify'},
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
// Coming soon: a sign-in network that can't be connected yet. soonReason says why:
// meta_review (Facebook, Instagram, Threads wait for Meta's approval) or keys.
const platSoon = k => !!platInfo(k).comingSoon;
const soonLine = k => platInfo(k).soonReason==='meta_review'?'coming soon · waiting on Meta approval':'coming soon';
const soonBtn = () => `<button class="btn btn-secondary btn-sm" disabled>Coming soon</button>`;
const LIMITS = {ig:2200,fb:63206,li:3000,tw:280,pi:500,tk:4000,yt:5000,th:500,rd:40000,tg:4096,bs:300,ms:500,px:500,lm:10000,ns:10000,dc:2000,wp:100000,ln:5000,vk:16000,tu:4000,md:100000,sn:160,mk:3000,sl:4000,mx:30000,mm:16383,mt:20000,gh:100000,dv:100000,hn:100000,wf:100000,bg:100000};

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
  // Account first, so the workspace is known (and fixed if the saved one is gone)
  // before the workspace calls go out.
  const me=await API.me();
  // Site admins are never tracked: tell this browser to stop sending visits and clicks.
  try{ if(me&&me.user&&String(me.user.role||'').toUpperCase()==='ADMIN') localStorage.setItem('sp_notrack','1'); }catch(_){}
  const wsIds=(me.workspaces||[]).map(w=>w.id); if(!wsIds.includes(API.getWs())) API.setWs(wsIds[0]||'');
  const [accounts,credits,platforms,plansResp,posts]=await Promise.all([
    API.accounts(), API.aiCredits(), API.platforms(), API.plans(), API.posts(),
  ]);
  state.user=me.user;
  state.accounts=accounts.map(mapAccount);
  state.credits=credits||{};
  state.platforms=platforms||[];
  state.plans=(plansResp&&plansResp.plans)||[]; state.addons=(plansResp&&plansResp.addons)||[];
  try{ state.payCfg=await (await fetch('/api/public/config')).json(); }catch(_){ state.payCfg={}; }
  // Razorpay test mode: while test keys are in, only admins and the reviewer test login get the rupee checkout.
  try{ const ra=await API.razorpayAccess(); if(ra){ state.payCfg.razorpayMode=ra.mode; state.payCfg.razorpayTestMode=!!ra.testMode; if(ra.enabled){ state.payCfg.razorpayEnabled=true; state.payCfg.razorpayCurrency=ra.currency||state.payCfg.razorpayCurrency; } } }catch(_){}
  // Plan status for the renewal banner (not for admins, who never pay).
  state.billing=null; if(!(credits&&credits.unlimited)){ try{ state.billing=await API.billingStatus(); }catch(_){ state.billing=null; } }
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
function logout(){ API.setToken(''); API.setWs(''); state.user=null; state.page='dashboard'; closeModal(); if(_pollTimer){ clearInterval(_pollTimer); _pollTimer=null; } AUTH.email=''; renderAuth('login',"You're logged out.",'info'); }
// Ends every other session on the account; this device gets a new token and stays signed in.
async function logoutOtherDevices(){ if(!confirm('Sign out of SocioPost on every other device and browser?'))return; await guard(async()=>{ const r=await API.logoutAll(); if(r&&r.token)API.setToken(r.token); toast('Signed out elsewhere','Every other device now has to sign in again.','success'); }); }
async function resendVerification(){ await guard(async()=>{ const r=await API.resendVerification(); toast(r&&r.alreadyVerified?'Already confirmed':'Email sent', r&&r.alreadyVerified?'Your email is confirmed.':'Check your inbox for the confirmation link.','success'); }); }
window.logoutOtherDevices=logoutOtherDevices; window.resendVerification=resendVerification;

// ---------- auth ----------
// Screens: login, register, verify (6-digit email code), forgot, forgot_sent,
// reset, reset_bad, redeem, load_error. Every form submits with Enter, shows a
// spinner while it works, puts errors next to the field they're about, and never
// signs anyone in without a password check or an emailed code.
let authMode='login';
const AUTH={email:'', resendAt:0, timer:null, pendingRedeem:'', resetToken:''};
const validEmail=v=>/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v);
const normEmail=v=>String(v||'').trim().toLowerCase();
// Sign in with Google: shown only when the server has a Google client configured.
let googleOn=false;
// Google's own "G" mark, as Google's sign-in branding guidelines require for this button.
const G_LOGO='<svg viewBox="0 0 48 48" aria-hidden="true"><path fill="#EA4335" d="M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.38 2.56 13.22l7.98 6.19C12.43 13.72 17.74 9.5 24 9.5z"/><path fill="#4285F4" d="M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.94c-.58 2.96-2.26 5.48-4.78 7.18l7.73 6c4.51-4.18 7.09-10.36 7.09-17.65z"/><path fill="#FBBC05" d="M10.53 28.59c-.48-1.45-.76-2.99-.76-4.59s.27-3.14.76-4.59l-7.98-6.19C.92 16.46 0 20.12 0 24c0 3.88.92 7.54 2.56 10.78l7.97-6.19z"/><path fill="#34A853" d="M24 48c6.48 0 11.93-2.13 15.89-5.81l-7.73-6c-2.15 1.45-4.92 2.3-8.16 2.3-6.26 0-11.57-4.22-13.47-9.91l-7.98 6.19C6.51 42.62 14.62 48 24 48z"/></svg>';
const GOOGLE_ERRORS={off:"Google sign-in isn't switched on yet. Use your email and password.",cancelled:'Google sign-in was cancelled.',expired:'That Google sign-in expired. Try again.',unverified:"Google hasn't confirmed that email address, so it can't be used to sign in.",other_google:'That email is already linked to a different Google account.',failed:"Google sign-in didn't work. Try again, or use your email and password."};
function googleButton(reg){ return googleOn?`<a class="btn btn-google btn-full btn-lg" href="/api/auth/google/start" onclick="try{sessionStorage.setItem('sp_google_intent','${reg?'signup':'login'}')}catch(_){}">${G_LOGO}<span>${reg?'Sign up with Google':'Continue with Google'}</span></a><div class="auth-or">or with email</div>`:''; }
function brandLogo(){ return `<span class="logo-mark">${ic('send')}</span><span class="logo-word">SocioPost</span>`; }

// The screen shows in the address bar, so refresh and the back button keep it.
const URL_MODE={register:'signup',forgot:'forgot',redeem:'redeem'};
function setAuthUrl(mode){ try{ const u=new URL(location.href); if(URL_MODE[mode]) u.searchParams.set('mode',URL_MODE[mode]); else u.searchParams.delete('mode'); history.replaceState(null,'',u.pathname+u.search+u.hash); }catch(_){} }
function clearAuthUrl(){ try{ const u=new URL(location.href); ['mode','reset','verified','verify_error'].forEach(k=>u.searchParams.delete(k)); history.replaceState(null,'',u.pathname+u.search+u.hash); }catch(_){} }

// ---- small form helpers ----
const authLink=(label,fn)=>`<a class="auth-link" href="#" onclick="event.preventDefault();${fn}">${label}</a>`;
function fEmail(value,autofocus){ return `<div class="fg"><label class="fl" for="a_email">Email</label><input id="a_email" name="email" type="email" autocomplete="email" autocapitalize="off" autocorrect="off" spellcheck="false" inputmode="email" placeholder="you@email.com" value="${esc(value||'')}" ${autofocus?'autofocus':''} aria-describedby="e_a_email"><div class="ferr" id="e_a_email" role="alert"></div></div>`; }
function fPw(id,label,auto,ph,hint){ return `<div class="fg"><div class="fl-row"><label class="fl" for="${id}">${label}</label>${hint||''}</div><div class="pw-wrap"><input id="${id}" name="${id}" type="password" autocomplete="${auto}" placeholder="${ph}" aria-describedby="e_${id}"><button type="button" class="pw-eye" aria-label="Show password" aria-pressed="false" onclick="togglePw('${id}',this)">Show</button></div><div class="ferr" id="e_${id}" role="alert"></div></div>`; }
function togglePw(id,btn){ const i=document.getElementById(id); if(!i)return; const show=i.type==='password'; i.type=show?'text':'password'; btn.textContent=show?'Hide':'Show'; btn.setAttribute('aria-pressed',show?'true':'false'); btn.setAttribute('aria-label',show?'Hide password':'Show password'); i.focus(); }
function fieldErr(id,msg){ const el=document.getElementById('e_'+id), inp=document.getElementById(id); if(el) el.textContent=msg||''; if(inp){ if(msg){ inp.setAttribute('aria-invalid','true'); inp.focus(); } else inp.removeAttribute('aria-invalid'); } }
function clearErrs(){ document.querySelectorAll('.auth .ferr').forEach(e=>e.textContent=''); document.querySelectorAll('.auth [aria-invalid]').forEach(e=>e.removeAttribute('aria-invalid')); formMsg(''); }
function formMsg(msg,kind='error'){ const el=document.getElementById('a_msg'); if(!el)return; el.className='auth-msg'+(msg?' show '+kind:''); el.innerHTML=msg?`${ic(kind==='error'?'alert':kind==='success'?'checkCircle':'info','ico-sm')}<span>${msg}</span>`:''; }
function busy(on,label){ const b=document.getElementById('a_submit'); if(!b)return; if(on){ b.dataset.label=b.innerHTML; b.disabled=true; b.setAttribute('aria-busy','true'); b.innerHTML=`<span class="spin"></span>${label||'Please wait…'}`; } else { b.disabled=false; b.removeAttribute('aria-busy'); if(b.dataset.label) b.innerHTML=b.dataset.label; } }
// A message for an API error that isn't about one field.
function apiErrText(e,fallback){ if(!e||!e.status) return "Couldn't reach SocioPost. Check your internet connection and try again."; if(e.status>=500) return 'Something went wrong on our side. Please try again in a moment.'; return esc(e.message||fallback); }

function authShell(title,sub,body,foot){ return `<div class="auth"><div class="auth-box">
  <div class="auth-head"><a class="brand" href="/" aria-label="SocioPost home">${brandLogo()}</a><h1>${title}</h1>${sub?`<p>${sub}</p>`:''}</div>
  <div class="card"><div id="a_msg" class="auth-msg" role="status" aria-live="polite"></div>${body}</div>
  ${foot||''}
  <p class="txs muted3 auth-legal"><a class="muted3" href="/terms" target="_blank" rel="noopener">Terms</a> · <a class="muted3" href="/privacy" target="_blank" rel="noopener">Privacy</a> · <a class="muted3" href="/data-deletion" target="_blank" rel="noopener">Data deletion</a> · <a class="muted3" href="#" onclick="event.preventDefault();contactUs&&contactUs()">Help</a></p>
</div></div>`; }

function renderAuth(mode,msg,kind){ authMode=mode||authMode; stopResendTimer(); setAuthUrl(authMode); const root=document.getElementById('root'); const m=authMode; let html='';
  const email=esc(AUTH.email||'');
  if(m==='register'){
    html=authShell('Create your account','Free to start. No card needed.',`
      ${googleButton(true)}
      <form onsubmit="event.preventDefault();doSignup()" novalidate>
        <div class="fg"><label class="fl" for="a_name">Name</label><input id="a_name" name="name" autocomplete="name" placeholder="Your name" autofocus aria-describedby="e_a_name"><div class="ferr" id="e_a_name" role="alert"></div></div>
        ${fEmail(AUTH.email)}
        ${fPw('a_pw','Password','new-password','At least 8 characters')}
        <div class="txs muted3" style="margin:-8px 0 14px">Use 8 or more characters. A short phrase is easy to remember and hard to guess.</div>
        <div class="fg"><label class="fl" for="a_ws">Workspace name <span class="muted3">(optional)</span></label><input id="a_ws" name="workspace" autocomplete="organization" placeholder="My workspace"></div>
        <button id="a_submit" type="submit" class="btn btn-primary btn-full btn-lg">Create account</button>
        <p class="txs muted3" style="text-align:center;margin-top:12px">We'll email you a 6-digit code to confirm your address. By creating an account you agree to our <a class="muted3" href="/terms" target="_blank" rel="noopener">Terms</a> and <a class="muted3" href="/privacy" target="_blank" rel="noopener">Privacy Policy</a>.</p>
      </form>`,
      `<p class="tsm muted auth-foot">Already have an account? ${authLink('Log in',"renderAuth('login')")}</p>`);
  } else if(m==='verify'){
    html=authShell('Check your email',`We sent a 6-digit code to <b>${email}</b>. It expires in 10 minutes.`,`
      <form onsubmit="event.preventDefault();doVerify()" novalidate>
        <div class="fg"><label class="fl" for="a_code">Confirmation code</label><input id="a_code" class="otp" name="code" type="text" inputmode="numeric" autocomplete="one-time-code" pattern="[0-9]*" maxlength="7" placeholder="123456" autofocus aria-describedby="e_a_code" oninput="onCodeInput(this)"><div class="ferr" id="e_a_code" role="alert"></div></div>
        <button id="a_submit" type="submit" class="btn btn-primary btn-full btn-lg">Confirm email</button>
      </form>
      <div class="auth-resend"><span class="txs muted3">Didn't get it? Check spam or promotions.</span> <button type="button" id="a_resend" class="linkbtn" onclick="resendCode()">Send a new code</button></div>`,
      `<p class="tsm muted auth-foot">Wrong email? ${authLink('Start again',"renderAuth('register')")} · ${authLink('Back to log in',"renderAuth('login')")}</p>`);
  } else if(m==='forgot'){
    html=authShell('Reset your password',"Enter your account's email and we'll send you a link to choose a new password.",`
      <form onsubmit="event.preventDefault();doForgot()" novalidate>
        ${fEmail(AUTH.email,true)}
        <button id="a_submit" type="submit" class="btn btn-primary btn-full btn-lg">Send reset link</button>
      </form>`,
      `<p class="tsm muted auth-foot">Remembered it? ${authLink('Back to log in',"renderAuth('login')")}</p>`);
  } else if(m==='forgot_sent'){
    html=authShell('Check your email',`If there's a SocioPost account for <b>${email}</b>, we've sent a link to reset its password. The link works for 1 hour.`,`
      <p class="tsm muted" style="margin-bottom:14px">It can take a minute to arrive. Check spam or promotions too. If you signed up with Google, you can also just use "Continue with Google".</p>
      <button id="a_submit" type="button" class="btn btn-secondary btn-full" onclick="doForgot(true)">Send the link again</button>`,
      `<p class="tsm muted auth-foot">${authLink('Back to log in',"renderAuth('login')")}</p>`);
  } else if(m==='reset'){
    html=authShell('Choose a new password','Pick a password you don\'t use anywhere else. You\'ll be signed out on every other device.',`
      <form onsubmit="event.preventDefault();doReset()" novalidate>
        ${fPw('a_pw','New password','new-password','At least 8 characters')}
        <button id="a_submit" type="submit" class="btn btn-primary btn-full btn-lg">Save new password</button>
      </form>`,
      `<p class="tsm muted auth-foot">${authLink('Back to log in',"renderAuth('login')")}</p>`);
  } else if(m==='reset_bad'){
    html=authShell('This link has expired','Password reset links work once, for 1 hour. Ask for a new one and use the newest email.',`
      <button id="a_submit" type="button" class="btn btn-primary btn-full btn-lg" onclick="renderAuth('forgot')">Send a new link</button>`,
      `<p class="tsm muted auth-foot">${authLink('Back to log in',"renderAuth('login')")}</p>`);
  } else if(m==='load_error'){
    html=authShell("Couldn't load SocioPost",'Your account is fine. We just couldn\'t reach the server.',`
      <button id="a_submit" type="button" class="btn btn-primary btn-full btn-lg" onclick="retryBoot()">Try again</button>
      <button type="button" class="btn btn-ghost btn-full mt2" onclick="logout()">Log out</button>`);
  } else if(m==='redeem'){
    html=authShell('Redeem your code','Enter your lifetime or AppSumo code. Use your SocioPost login, or a new email and password to create an account.',`
      <form onsubmit="event.preventDefault();doRedeem()" novalidate>
        <div class="fg"><label class="fl" for="a_code">Your code</label><input id="a_code" name="code" autocomplete="off" autocapitalize="characters" spellcheck="false" placeholder="PRE-XXXXXXXXXX or AS-SOCIOPOST-XXXXXX" style="font-family:var(--mono);text-transform:uppercase" aria-describedby="e_a_code" value="${esc(AUTH.pendingRedeem||'')}"><div class="ferr" id="e_a_code" role="alert"></div></div>
        ${fEmail(AUTH.email)}
        ${fPw('a_pw','Password','current-password','At least 8 characters')}
        <button id="a_submit" type="submit" class="btn btn-primary btn-full btn-lg">Activate lifetime access</button>
      </form>`,
      `<p class="tsm muted auth-foot">${authLink('Back to log in',"renderAuth('login')")}</p>`);
  } else {
    authMode='login';
    html=authShell('Welcome back','Log in to your publishing desk.',`
      ${googleButton(false)}
      <form onsubmit="event.preventDefault();doLogin()" novalidate>
        ${fEmail(AUTH.email,!AUTH.email)}
        ${fPw('a_pw','Password','current-password','Your password',authLink('Forgot password?',"goForgot()"))}
        <button id="a_submit" type="submit" class="btn btn-primary btn-full btn-lg">Log in</button>
      </form>`,
      `<p class="tsm muted auth-foot">New here? ${authLink('Create an account',"renderAuth('register')")}</p>
       <p class="tsm auth-foot" style="margin-top:8px">${authLink(`${ic('gift','ico-sm')} Redeem a code`,"renderAuth('redeem')")}</p>`);
  }
  root.innerHTML=html;
  const af=root.querySelector('[autofocus]'); if(af) af.focus();
  if(msg) formMsg(msg,kind||'error');
  if(m==='login'&&AUTH.email){ const p=document.getElementById('a_pw'); if(p) p.focus(); }
  if(m==='verify') startResendTimer();
}
function goForgot(){ const e=document.getElementById('a_email'); if(e&&e.value) AUTH.email=normEmail(e.value); renderAuth('forgot'); }

// ---- resend countdown on the code screen ----
function stopResendTimer(){ if(AUTH.timer){ clearInterval(AUTH.timer); AUTH.timer=null; } }
function startResendTimer(){ stopResendTimer(); const tick=()=>{ const b=document.getElementById('a_resend'); if(!b){ stopResendTimer(); return; } const left=Math.ceil((AUTH.resendAt-Date.now())/1000); if(left>0){ b.disabled=true; b.textContent=`Send a new code in ${left}s`; } else { b.disabled=false; b.textContent='Send a new code'; stopResendTimer(); } }; tick(); AUTH.timer=setInterval(tick,1000); }
function onCodeInput(el){ const d=el.value.replace(/\D/g,'').slice(0,6); if(el.value!==d) el.value=d; fieldErr('a_code',''); if(d.length===6) doVerify(); }

// Every route to the code screen goes through here.
function toVerify(r,note){ AUTH.email=normEmail(r.email||AUTH.email); AUTH.resendAt=Date.now()+((r.resendIn||0)*1000);
  let msg=note||'', kind='info';
  if(!note){ if(r.emailSent===false&&!(r.resendIn>0)){ msg="We couldn't send the email just now. Press \"Send a new code\" to try again."; kind='error'; } else if(r.emailSent===false){ msg='Use the code we emailed you a moment ago.'; } }
  renderAuth('verify',msg,kind);
}

async function finishSignIn(r,opts={}){ API.setToken(r.token); API.setWs(r.workspaces&&r.workspaces[0]?r.workspaces[0].id:''); stopResendTimer(); clearAuthUrl();
  const redeem=AUTH.pendingRedeem; AUTH.pendingRedeem=''; AUTH.email='';
  if(redeem){ try{ const res=await API.redeem(redeem); toast('Activated',(res.tier||'Lifetime')+' unlocked.','success'); }catch(e){ toast("Your code wasn't redeemed",(e.message||'')+' You can try again from Settings.','error'); } }
  await boot();
  if(opts.welcome) toast('Email confirmed','Welcome to SocioPost. Your workspace is ready.','success');
}

async function doLogin(){ clearErrs(); const email=normEmail(document.getElementById('a_email').value),pw=document.getElementById('a_pw').value||'';
  if(!validEmail(email)) return fieldErr('a_email','Enter a valid email address, like name@example.com.');
  if(!pw) return fieldErr('a_pw','Enter your password.');
  AUTH.email=email; busy(true,'Logging in…');
  try{ const r=await API.login({email,password:pw}); await finishSignIn(r); }
  catch(e){ busy(false);
    if(e.status===403&&e.data&&e.data.code==='EMAIL_NOT_VERIFIED') return toVerify(e.data, e.data.emailSent?`Your email isn't confirmed yet. We've sent a code to ${esc(e.data.email)}.`:'');
    if(e.status===401){ formMsg(`Wrong email or password. ${authLink('Reset your password',"goForgot()")} if you've forgotten it.`); const p=document.getElementById('a_pw'); if(p){ p.value=''; p.focus(); } return; }
    if(e.status===422) return fieldErr('a_email','Enter a valid email address.');
    formMsg(apiErrText(e,'Could not log in.'));
  }
}

async function doSignup(){ clearErrs(); const name=(document.getElementById('a_name').value||'').trim(),email=normEmail(document.getElementById('a_email').value),pw=document.getElementById('a_pw').value||'',ws=(document.getElementById('a_ws').value||'').trim();
  if(!name) return fieldErr('a_name','Please enter your name.');
  if(!validEmail(email)) return fieldErr('a_email','Enter a valid email address, like name@example.com.');
  if(pw.length<8) return fieldErr('a_pw','Use at least 8 characters.');
  AUTH.email=email; busy(true,'Creating your account…');
  try{ const r=await API.register({name,email,password:pw,workspaceName:ws||undefined}); toVerify(r); }
  catch(e){ busy(false);
    const d=e.data||{};
    if(e.status===409&&d.code==='EMAIL_TAKEN') return renderAuth('login',`An account with <b>${esc(email)}</b> already exists. Log in below, or ${authLink('reset your password',"goForgot()")}.`,'info');
    if(e.status===422&&d.code==='WEAK_PASSWORD') return fieldErr('a_pw',d.error);
    if(e.status===422){ const f=(d.details&&d.details.fieldErrors)||{}; if(f.name) return fieldErr('a_name',f.name[0]); if(f.email) return fieldErr('a_email','Enter a valid email address.'); return formMsg(esc(d.error||'Check the form and try again.')); }
    formMsg(apiErrText(e,'Could not create your account.'));
  }
}

let _verifying=false;
async function doVerify(){ if(_verifying)return; clearErrs(); const code=(document.getElementById('a_code').value||'').replace(/\D/g,'');
  if(code.length!==6) return fieldErr('a_code','Enter the 6-digit code from the email.');
  _verifying=true; busy(true,'Checking…');
  try{ const r=await API.verifyCode({email:AUTH.email,code}); await finishSignIn(r,{welcome:true}); }
  catch(e){ busy(false); const d=e.data||{}; const inp=document.getElementById('a_code');
    if(d.code==='ALREADY_VERIFIED') return renderAuth('login','This email is already confirmed. Log in with your password.','info');
    if(d.code==='CODE_WRONG'){ if(inp) inp.value=''; return fieldErr('a_code',d.error); }
    if(d.code==='CODE_EXPIRED'||d.code==='CODE_NONE'||d.code==='CODE_LOCKED'){ if(inp) inp.value=''; AUTH.resendAt=0; startResendTimer(); return formMsg(esc(d.error)); }
    formMsg(apiErrText(e,'Could not check that code.'));
  } finally { _verifying=false; }
}

async function resendCode(){ const b=document.getElementById('a_resend'); if(b){ b.disabled=true; b.textContent='Sending…'; } clearErrs();
  try{ const r=await API.resendCode({email:AUTH.email}); AUTH.resendAt=Date.now()+((r.resendIn||60)*1000); startResendTimer();
    if(r.emailSent===false) formMsg("We couldn't send the email just now. Try again in a moment."); else formMsg(`New code sent to ${esc(AUTH.email)}. Only the newest code works.`,'success');
    const i=document.getElementById('a_code'); if(i){ i.value=''; i.focus(); }
  }catch(e){ const d=e.data||{}; if(d.code==='RESEND_WAIT'){ AUTH.resendAt=Date.now()+(d.resendIn||60)*1000; startResendTimer(); return formMsg(esc(d.error),'info'); } AUTH.resendAt=0; startResendTimer(); formMsg(apiErrText(e,'Could not send a new code.')); }
}

async function doForgot(again){ clearErrs(); const el=document.getElementById('a_email'); const email=el?normEmail(el.value):AUTH.email;
  if(!validEmail(email)) return fieldErr('a_email','Enter a valid email address.');
  AUTH.email=email; busy(true,'Sending…');
  try{ await API.forgotPassword({email}); if(again){ busy(false); formMsg('Sent again. Use the newest email.','success'); } else renderAuth('forgot_sent'); }
  catch(e){ busy(false); formMsg(apiErrText(e,'Could not send the link.')); }
}

async function doReset(){ clearErrs(); const pw=document.getElementById('a_pw').value||'';
  if(pw.length<8) return fieldErr('a_pw','Use at least 8 characters.');
  busy(true,'Saving…');
  try{ const r=await API.resetPassword({token:AUTH.resetToken,password:pw}); AUTH.resetToken=''; API.setToken(''); API.setWs(''); AUTH.email=normEmail(r.email||''); renderAuth('login','Your password is changed. Log in with your new password.','success'); }
  catch(e){ busy(false); const d=e.data||{};
    if(d.code==='RESET_EXPIRED') return renderAuth('reset_bad');
    if(d.code==='WEAK_PASSWORD') return fieldErr('a_pw',d.error);
    formMsg(apiErrText(e,'Could not change your password.'));
  }
}

// Redeem from the log-in screen: log in if the account exists; otherwise make it,
// confirm the email with a code, then redeem.
async function doRedeem(){ clearErrs(); const code=(document.getElementById('a_code').value||'').trim().toUpperCase(),email=normEmail(document.getElementById('a_email').value),pw=document.getElementById('a_pw').value||'';
  if(!code) return fieldErr('a_code','Enter your code.');
  if(!validEmail(email)) return fieldErr('a_email','Enter a valid email address.');
  if(pw.length<8) return fieldErr('a_pw','Use at least 8 characters.');
  AUTH.email=email; AUTH.pendingRedeem=code; busy(true,'Checking…');
  try{ const r=await API.login({email,password:pw}); await finishSignIn(r); return; }
  catch(e){
    if(e.status===403&&e.data&&e.data.code==='EMAIL_NOT_VERIFIED') return toVerify(e.data);
    if(e.status!==401){ busy(false); AUTH.pendingRedeem=''; return formMsg(apiErrText(e,'Could not check your account.')); }
  }
  try{ const r=await API.register({name:email.split('@')[0],email,password:pw}); toVerify(r,`Almost there. Confirm your email and we'll activate your code.`); }
  catch(e){ busy(false); const d=e.data||{};
    if(d.code==='EMAIL_TAKEN'){ AUTH.pendingRedeem=''; fieldErr('a_pw','Wrong password for this email.'); return formMsg(`That email already has an account, and the password didn't match. ${authLink('Reset your password',"goForgot()")} if you've forgotten it.`); }
    AUTH.pendingRedeem=''; if(d.code==='WEAK_PASSWORD') return fieldErr('a_pw',d.error); formMsg(apiErrText(e,'Could not redeem that code.'));
  }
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
// First-run checklist: the three steps to a first published post. Hides once all
// are done, or when the person dismisses it.
function GetStarted(conn){ const key='sp_getstarted_'+((state.user&&state.user.id)||''); if(localStorage.getItem(key)==='hidden') return '';
  const posts=state.posts||[]; const steps=[
    ['at','Connect a social account','Link the first network you want to post to.',conn.length>0,"navigate('accounts')",'Connect'],
    ['edit','Write your first post','Write it yourself, or let AI draft it for each network.',posts.length>0,'newPost()','Write'],
    ['send','Publish or schedule it','Send it now, or pick a time on the calendar.',posts.some(p=>p.status==='published'||p.status==='scheduled'),"navigate('compose')",'Open'],
  ]; const done=steps.filter(x=>x[3]).length; if(done===steps.length) return '';
  return `<div class="card mb3"><div class="card-head"><span class="card-title">Get started</span><span class="txs muted3">${done} of ${steps.length} done</span><button class="iconbtn" style="margin-left:8px" aria-label="Hide get started" title="Hide" onclick="localStorage.setItem('${key}','hidden');render()">${ic('x','ico-sm')}</button></div>
    <div class="progress mb2" style="height:6px;background:var(--surface-2);border-radius:6px;overflow:hidden"><div style="width:${Math.round(done/steps.length*100)}%;height:100%;background:var(--accent)"></div></div>
    ${steps.map(([i,t,d,ok,fn,btn])=>`<div class="flex ac gap3" style="padding:10px 0;border-top:1px solid var(--line)"><span class="ic-circle" style="width:28px;height:28px;border-radius:50%;display:inline-flex;align-items:center;justify-content:center;flex-shrink:0;background:${ok?'var(--pos-wash)':'var(--surface-2)'};color:${ok?'var(--pos)':'var(--ink-3)'}">${ic(ok?'check':i,'ico-sm')}</span><div style="flex:1;min-width:0"><div class="tsm fsb" style="${ok?'text-decoration:line-through;color:var(--ink-3)':''}">${t}</div><div class="txs muted3">${d}</div></div>${ok?'':`<button class="btn btn-secondary btn-sm" onclick="${fn}">${btn}</button>`}</div>`).join('')}
  </div>`;
}
function Dashboard(){
  const sched=state.posts.filter(p=>p.status==='scheduled'),pub=state.posts.filter(p=>p.status==='published'),fail=state.posts.filter(p=>p.status==='failed');
  const hr=new Date().getHours(),cv=creditVals(),name=(state.user&&state.user.name||'there').split(' ')[0];
  const conn=state.accounts.filter(a=>a.status==='connected');
  return Topbar('Dashboard',`<button class="btn btn-primary btn-sm" onclick="newPost()">${ic('edit','ico-sm')} New post</button>`)+`
  <div class="content"><div class="wrap">
    <div class="note mb3">${ic('globe')}<span><b>Live now:</b> ${(()=>{const n=PLATS.filter(k=>platReady(k)).map(platName);return n.length?n.slice(0,-1).join(', ')+(n.length>1?' & ':'')+n.slice(-1)+' publish for real.':'Connect a network to publish for real.';})()} Connect them under Accounts.${(()=>{const s=PLATS.filter(platSoon).map(platName);return s.length?' Coming soon: '+s.slice(0,-1).join(', ')+(s.length>1?' & ':'')+s.slice(-1)+'.':'';})()}</span></div>
    ${PageHead(`Good ${hr<12?'morning':hr<18?'afternoon':'evening'}, ${name}`,`${sched.length} scheduled · ${fail.length?fail.length+' need a look':'nothing stuck'}.`)}
    ${GetStarted(conn)}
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
  mk:{help:'On your Misskey server (or Sharkey, Firefish and other forks): Settings → API → Generate access token, with permission to compose notes and upload to Drive.',fields:[{id:'mk_srv',label:'Server',ph:'misskey.io'},{id:'mk_tok',label:'Access token',ph:'paste token',type:'password'}],submit:()=>API.connectManual({platformKey:'mk',externalId:v('mk_srv').replace(/^https?:\/\//,'').replace(/\/.*$/,''),accessToken:v('mk_tok')}),setup:()=>{const i=(v('mk_srv')||'misskey.io').replace(/^https?:\/\//,'').replace(/\/.*$/,'');return `https://${i}/settings/api`;}},
  sl:{help:'In Slack: create an app at api.slack.com/apps, turn on Incoming Webhooks, add one for your channel and copy its URL. Posts are text.',fields:[{id:'sl_hook',label:'Webhook URL',ph:'https://hooks.slack.com/services/…',type:'password'},{id:'sl_h',label:'Channel name',ph:'#announcements'}],submit:()=>API.connectManual({platformKey:'sl',handle:v('sl_h')||'Slack channel',accessToken:v('sl_hook')}),setup:'https://api.slack.com/apps'},
  mx:{help:'In Element: Settings → Help & About → Access token (copy it). The account must already be in the room.',fields:[{id:'mx_hs',label:'Server',ph:'matrix.org'},{id:'mx_tok',label:'Access token',ph:'paste token',type:'password'},{id:'mx_room',label:'Room',ph:'#news:matrix.org'}],submit:()=>API.connectManual({platformKey:'mx',server:v('mx_hs')||'matrix.org',externalId:v('mx_room'),accessToken:v('mx_tok')}),setup:'https://app.element.io/#/settings'},
  mm:{help:'In Mattermost: Integrations → Incoming Webhooks → Add, pick the channel, then copy the URL. Posts are text.',fields:[{id:'mm_srv',label:'Server',ph:'your-mattermost.com',optional:1},{id:'mm_hook',label:'Webhook URL',ph:'https://your-server/hooks/…',type:'password'}],submit:()=>API.connectManual({platformKey:'mm',accessToken:v('mm_hook')}),setup:()=>{const s=(v('mm_srv')||'').replace(/^https?:\/\//,'').replace(/\/.*$/,'');return s?`https://${s}/_redirect/integrations/incoming_webhooks`:'https://docs.mattermost.com/developer/webhooks-incoming.html';}},
  mt:{help:'In Teams: open the channel, choose Workflows, add "Post to a channel when a webhook request is received", then copy the URL it gives you. Posts are text.',fields:[{id:'mt_hook',label:'Workflow URL',ph:'https://…logic.azure.com/…',type:'password'},{id:'mt_h',label:'Channel name',ph:'Marketing · General'}],submit:()=>API.connectManual({platformKey:'mt',handle:v('mt_h')||'Teams channel',accessToken:v('mt_hook')}),setup:'https://teams.microsoft.com'},
  gh:{help:'In Ghost Admin: Settings → Integrations → Add custom integration, then copy the Admin API key. The first line of a post is its title.',fields:[{id:'gh_site',label:'Site address',ph:'https://yourblog.com'},{id:'gh_key',label:'Admin API key',ph:'id:secret',type:'password'}],submit:()=>API.connectManual({platformKey:'gh',externalId:v('gh_site'),accessToken:v('gh_key')}),setup:()=>{const s=(v('gh_site')||'').replace(/\/$/,'');return s?`${/^https?:/.test(s)?s:'https://'+s}/ghost/#/settings/integrations`:'';}},
  dv:{help:'On DEV: Settings → Extensions → DEV Community API Keys → Generate API key. The first line of a post is its title.',fields:[{id:'dv_key',label:'API key',ph:'paste key',type:'password'}],submit:()=>API.connectManual({platformKey:'dv',accessToken:v('dv_key')}),setup:'https://dev.to/settings/extensions'},
  hn:{help:'On Hashnode: Account settings → Developer → Generate new token. The first line of a post is its title.',fields:[{id:'hn_tok',label:'Access token',ph:'paste token',type:'password'},{id:'hn_blog',label:'Blog address',ph:'optional, e.g. you.hashnode.dev',optional:1}],submit:()=>API.connectManual({platformKey:'hn',externalId:v('hn_blog'),accessToken:v('hn_tok')}),setup:'https://hashnode.com/settings/developer'},
  wf:{help:'Your Write.as (or WriteFreely) username and password are used once to sign in and are not stored. The first line of a post is its title.',fields:[{id:'wf_srv',label:'Server',ph:'write.as'},{id:'wf_user',label:'Username',ph:'your-username'},{id:'wf_pw',label:'Password',ph:'your password',type:'password'}],submit:()=>API.connectManual({platformKey:'wf',server:v('wf_srv')||'write.as',username:v('wf_user'),accessToken:v('wf_pw')})},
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
        ${state.accounts.map(a=>`<div class="conn on">${plat(a.p,'pl-lg')}<div class="conn-main"><div class="conn-name">${esc(a.name)}</div><div class="conn-sub">${platName(a.p)}</div><div class="mt1">${badge(a.status)}</div></div>${a.status!=='connected'&&connectKind(a.p)==='oauth'&&!platReady(a.p)?soonBtn():a.status!=='connected'&&connectKind(a.p)==='oauth'?`<button class="btn btn-primary btn-sm" onclick="oauthConnect('${a.p}')">Reconnect</button>`:a.status!=='connected'&&connectKind(a.p)==='manual'?`<button class="btn btn-primary btn-sm" onclick="showConnect('${a.p}')">Reconnect</button>`:''}<button class="btn btn-secondary btn-sm acct-disc" onclick="removeAccount('${a.id}')">${ic('trash','ico-sm')} Disconnect</button></div>`).join('')}
        <div class="conn" style="border-style:dashed;cursor:pointer;justify-content:center;color:var(--ink-3)" onclick="showConnect()">${ic('plus','ico-sm')} Connect a network</div>
      </div>${!state.accounts.length?comingSoon('at','No accounts yet','Connect a network to publish for real.'):''}`
    :tab==='add'?`
      <div class="section-row">${ic('checkCircle','ico-sm')}<span class="card-title">Sign in with the network</span></div>
      <div class="g-auto mb3">${signin.map(p=>{const c=conn(p);const r=platReady(p.key);return `<div class="conn ${c?'on':''}">${plat(p.key,'pl-lg')}<div class="conn-main"><div class="conn-name">${platName(p.key)}</div><div class="conn-sub">${r?'sign in with '+platName(p.key):soonLine(p.key)}</div></div>${c?badge(c.status):r?`<button class="btn btn-secondary btn-sm" onclick="oauthConnect('${p.key}')">Connect</button>`:soonBtn()}</div>`;}).join('')}</div>
      <div class="section-row">${ic('shield','ico-sm')}<span class="card-title">Connect with your own key</span></div>
      <div class="g-auto mb3">${manual.map(p=>{const c=conn(p);return `<div class="conn ${c?'on':''}">${plat(p.key,'pl-lg')}<div class="conn-main"><div class="conn-name">${platName(p.key)}</div><div class="conn-sub">your own credential</div></div>${c?badge(c.status):`<button class="btn btn-secondary btn-sm" onclick="showConnect('${p.key}')">Connect</button>`}</div>`;}).join('')}</div>
      ${noapi.length?`<div class="section-row">${ic('info','ico-sm')}<span class="card-title">No posting API</span></div>
      <p class="muted tsm mb2">These networks don't let outside apps publish. Write the post here and share it from their app.</p>
      <div class="g-auto">${noapi.map(p=>`<div class="conn">${plat(p.key,'pl-lg')}<div class="conn-main"><div class="conn-name">${platName(p.key)}</div><div class="conn-sub">post from the ${platName(p.key)} app</div></div></div>`).join('')}</div>`:''}`
    :`<div class="note mb3">${ic('info')}<span>What each network supports and how it's approved. "Live" networks publish today. "Coming soon" networks switch on once they're approved: Facebook, Instagram and Threads are waiting on Meta's approval.</span></div>
      <div class="tw"><table><thead><tr><th>Network</th><th style="text-align:center">Post</th><th style="text-align:center">Image</th><th style="text-align:center">Video</th><th style="text-align:center">Schedule</th><th>Access</th><th>Status</th></tr></thead><tbody>
        ${PLATS.map(p=>{const c=cap[p]||{};const y=x=>x?`<span class="mx-y">${ic('check','ico-sm')}</span>`:`<span class="mx-n">${ic('x','ico-sm')}</span>`;const k=connectKind(p);const st=k==='assisted'?'<span class="badge b-gray"><span class="dot"></span>No API</span>':(k==='manual'||platReady(p))?'<span class="badge b-pos"><span class="dot"></span>Live</span>':'<span class="badge b-warn"><span class="dot"></span>Coming soon</span>';
          return `<tr><td><div class="flex ac gap2">${plat(p,'pl-sm')}<span class="fsb">${platName(p)}</span></div></td><td class="mx">${y(c.text)}</td><td class="mx">${y(c.image)}</td><td class="mx">${y(c.video)}</td><td class="mx">${y(c.sched)}</td><td><span class="badge b-gray">${c.approval||''}</span></td><td>${st}</td></tr>`;}).join('')}
      </tbody></table></div>`}
  </div></div>`;
}
function showConnect(p){ state.connectPlat=p||(state.platforms.find(x=>connectKind(x.key)==='manual')||{key:'bs'}).key; state.modal='connect'; renderModal(); }
function renderConnectFields(){ const spec=CONNECT_SPECS[state.connectPlat]; const box=document.getElementById('c_fields'); if(!spec||!box)return;
  box.innerHTML=spec.fields.map(f=>`<div class="fg"><label class="fl">${f.label}</label><div class="inp-row"><input id="${f.id}" type="${f.type||'text'}" placeholder="${esc(f.ph||'')}">${f.type==='password'?`<button type="button" class="paste-btn" onclick="pasteInto('${f.id}')">Paste</button>`:''}</div></div>`).join('')+`<div class="note">${ic('info')}<span>${esc(spec.help)}</span></div>`+(spec.setup?`<button class="btn btn-secondary btn-full mt2" onclick="openSetup()">${ic('external','ico-sm')} Open ${esc(platName(state.connectPlat))} setup page</button>`:''); }
async function pasteInto(id){ const el=document.getElementById(id); if(!el)return;
  try{ const t=await navigator.clipboard.readText(); if(t&&t.trim()){ el.value=t.trim(); el.focus(); } else { el.focus(); toast('Clipboard empty','Copy your key first, then tap Paste.','info'); } }
  catch(e){ el.focus(); toast("Couldn't read the clipboard",'Tap the field and use Ctrl/Cmd+V (or long-press → Paste).','info'); } }
function openSetup(){ const s=CONNECT_SPECS[state.connectPlat]; if(!s||!s.setup)return; const u=typeof s.setup==='function'?s.setup():s.setup; if(!u){ toast('Add your site first','Enter your site address above, then tap this again.','info'); return; } try{ window.open(u,'_blank','noopener'); }catch(e){ window.location.href=u; } }
function setConnectPlat(k){ state.connectPlat=k; renderModal(); }
async function doConnect(){ const spec=CONNECT_SPECS[state.connectPlat]; if(!spec)return; const miss=spec.fields.find(f=>!f.optional&&!v(f.id)); if(miss)return toast('Missing field','Enter '+miss.label,'warning');
  const btn=document.querySelector('#modal-root .btn-primary'); if(btn){ if(btn.disabled)return; btn.disabled=true; btn.dataset.label=btn.innerHTML; btn.innerHTML='<span class="spin"></span>Connecting…'; }
  // Handle connect errors locally — a 401 here means the PLATFORM rejected the
  // key/token, NOT that the SocioPost session expired, so never log the user out.
  try{
    await spec.submit();
    state.accounts=(await API.accounts()).map(mapAccount);
    closeModal(); toast('Connected','You can now publish to it.','success'); render();
  }catch(e){
    if(e.status===402) showUpgrade(e.message);
    else toast("Couldn't connect", e.message || 'Check your details and try again.', 'error');
  }
  if(btn&&document.body.contains(btn)){ btn.disabled=false; btn.innerHTML=btn.dataset.label; } }
async function removeAccount(id){ const a=accById(id); if(!confirm(`Disconnect ${a?a.name+' ('+platName(a.p)+')':'this account'}? Its scheduled posts and their history are removed too.`))return; await guard(async()=>{ await API.accountDelete(id); state.accounts=(await API.accounts()).map(mapAccount); toast('Disconnected','The account is no longer connected.','success'); render(); }); }
async function oauthConnect(key){ try{ const r=await API.oauthStart(key); if(r&&r.authorizeUrl&&!r.authorizeUrl.startsWith('#')){ toast('Opening '+platName(key),'Redirecting to sign in…','info'); window.location.href=r.authorizeUrl; } else { toast(platName(key)+' is coming soon',platInfo(key).soonReason==='meta_review'?'It switches on once Meta approves SocioPost.':'It isn\'t switched on yet.','info'); } }catch(e){ if(e.status===402)showUpgrade(e.message); else toast(platName(key)+' is coming soon', e.message||'It isn\'t switched on yet.','info'); } }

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
          ${isFree()?`<div class="note mb2">${ic('info')}<span>Free posts go out right away. Scheduling comes with paid plans. <a onclick="showUpgrade('Upgrade to schedule posts')" style="color:var(--accent-ink);font-weight:600">See plans →</a></span></div>`:`<div class="fr"><div class="fg"><label class="fl" for="c_date">Date</label><input type="date" id="c_date" min="${todayISO()}" max="${todayISO(365)}"></div><div class="fg"><label class="fl" for="c_time">Time</label><input type="time" id="c_time" value="09:00"></div></div><div class="txs muted3" style="margin:-8px 0 10px">Your time zone: ${esc(localTZ())}</div>`}
          <div id="c_vres"></div>
          <div class="flex gap2 wrap-f mt2">
            <button class="btn btn-secondary" onclick="doValidate()">Preflight check</button>
            <button class="btn btn-secondary" data-post-btn onclick="doPost('draft')">Save draft</button>
            ${isFree()?'':`<button class="btn btn-secondary" data-post-btn onclick="doPost('schedule')">${ic('clock','ico-sm')} Schedule</button>`}
            <button class="btn btn-primary" data-post-btn onclick="doPost('publish')">${ic('send','ico-sm')} Publish now</button>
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
function todayISO(addDays=0){ const d=new Date(Date.now()+addDays*864e5); const z=n=>String(n).padStart(2,'0'); return `${d.getFullYear()}-${z(d.getMonth()+1)}-${z(d.getDate())}`; }
function localTZ(){ try{ return Intl.DateTimeFormat().resolvedOptions().timeZone||'your device time'; }catch(_){ return 'your device time'; } }
async function doValidate(){ if(!state.composeAccounts.length)return toast('Pick an account','Choose at least one connected account to check.','warning'); await guard(async()=>{ const r=await API.validatePost({sharedText:state.composeText||'', destinations:state.composeAccounts.map(id=>({accountId:String(id),text:state.variants[id]!=null?state.variants[id]:undefined,mediaCount:state.composeMedia.length}))});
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
  if(f.size>25*1024*1024){ input.value=''; return toast('That image is too large','Pick an image under 25 MB.','warning'); }
  if(state.uploading){ input.value=''; return toast('Still uploading','Wait for the current image to finish.','info'); } state.uploading=true; toast('Uploading','Optimising and uploading your image…','info');
  await guard(async()=>{ const webp=await compressImage(f); const name=(f.name||'upload').replace(/\.[^.]+$/,'')+'.webp'; const m=await uploadBlob(webp, name, 'image'); state.composeMedia.push(m); toast('Added','Image attached (optimized).','success'); render(); }); state.uploading=false; input.value=''; }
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
async function doPost(action){ if(state.posting)return; if(!state.composeAccounts.length)return toast('Pick an account','Choose at least one connected account to post to.','warning');
  if(action!=='draft'){ const empty=!(state.composeText||'').trim()&&!state.composeAccounts.some(id=>(state.variants[id]||'').trim())&&!state.composeMedia.length; if(empty) return toast('Nothing to post yet','Write some text or add an image first.','warning'); }
  if(action!=='draft'){ const cap=planCap(); if(cap>0){ const outs=[state.composeText||'',...state.composeAccounts.map(id=>state.variants[id]!=null?state.variants[id]:(state.composeText||''))]; const longest=outs.reduce((m,x)=>Math.max(m,(x||'').length),0); if(longest>cap)return toast('Over plan limit',`This post is ${longest} characters — your plan allows ${cap} characters per post. Shorten it or upgrade.`,'warning'); } }
  let iso=null;
  if(action==='schedule'){ const d=document.getElementById('c_date').value,ti=document.getElementById('c_time').value||'09:00'; if(!d)return toast('Pick a date','Choose a date to schedule.','warning'); const at=new Date(`${d}T${ti}`); if(isNaN(at.getTime()))return toast('Pick a date','That date and time couldn\'t be read.','warning'); if(at.getTime()<Date.now()+60000)return toast('That time has passed','Pick a time at least a minute from now, or publish now.','warning'); iso=at.toISOString(); }
  if(action==='draft'){ return executePost('draft', null); }
  // Publish / schedule: show a final review the user confirms before anything goes out.
  state.reviewAction=action; state.reviewSched=iso; state.modal='review'; renderModal();
}
function confirmPost(){ const a=state.reviewAction, iso=state.reviewSched; closeModal(); executePost(a, iso); }
async function executePost(action, iso){ if(state.posting)return; state.posting=true; document.querySelectorAll('[data-post-btn]').forEach(b=>{ b.disabled=true; });
  try{ await executePostInner(action, iso); } finally { state.posting=false; document.querySelectorAll('[data-post-btn]').forEach(b=>{ b.disabled=false; }); } }
async function executePostInner(action, iso){
  const dests=destList();
  if(action==='schedule' && iso) dests.forEach(x=>x.scheduledAt=iso);
  const editId=state.editingId;
  await guard(async()=>{
    if(editId && action==='draft'){
      await API.updatePost(editId, {sharedText:state.composeText||'', destinations:dests});
      toast('Draft updated','Your changes are saved.','success');
    } else {
      const nAcc=state.composeAccounts.length;
      await API.createPost({sharedText:state.composeText||'', action, destinations:dests});
      // Editing a draft then scheduling/publishing: remove the original draft.
      if(editId) try{ await API.deletePost(editId); }catch(e){}
      if(action==='publish'||action==='schedule'){
        // Success popup shown after navigate (below). Status still polls to published/failed.
        state.successKind=action; state.successCount=nAcc;
        state.successWhen=(action==='schedule'&&iso)?new Date(iso).toLocaleString():'';
      } else {
        toast('Draft saved', draftDays()?`Kept for ${draftDays()} days on your plan.`:'', 'success');
      }
    }
    state.editingId=null; state.composeText=''; state.variants={}; state.composeMedia=[]; state.composeTarget='all';
    state.posts=(await API.posts()).map(mapPost); state.credits=await API.aiCredits();
    if(editId&&action==='draft')state.scheduledTab='drafts';
    navigate('scheduled'); pollPosts();
    if(action==='publish'||action==='schedule'){ state.modal='success'; renderModal(); } }); }
function SuccessModal(){
  const sched=state.successKind==='schedule';
  const n=state.successCount||0;
  const icon = sched
    ? '<svg width="34" height="34" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="9"/><path d="M12 7.5V12l3 2"/></svg>'
    : '<svg width="34" height="34" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M20 6 9 17l-5-5"/></svg>';
  const title = sched ? 'Scheduled successfully' : 'Post sent';
  const sub = sched
    ? `Your post will go out on <b>${esc(state.successWhen||'the time you picked')}</b>.`
    : `Publishing to your ${n} account${n===1?'':'s'} now — we’ll show each one’s status in your queue.`;
  return `<div class="overlay" onclick="if(event.target===this)closeModal()"><div class="modal" style="max-width:420px;text-align:center">
    <div style="width:74px;height:74px;border-radius:50%;background:var(--pos-wash);color:var(--pos);display:flex;align-items:center;justify-content:center;margin:8px auto 16px">${icon}</div>
    <div class="card-title" style="font-size:22px">${title} ${sched?'✅':'🎉'}</div>
    <div class="txs muted3" style="margin:9px 0 22px;line-height:1.55">${sub}</div>
    <div class="flex gap2" style="justify-content:center"><button class="btn btn-secondary" onclick="closeModal();navigate('compose')">New post</button><button class="btn btn-primary" onclick="closeModal();navigate('scheduled')">View queue</button></div>
  </div></div>`;
}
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
        <div class="fr"><div class="fg"><label class="fl">Network</label><select id="ai_net" onchange="state.aiNet=this.value">${PLATS.map(p=>`<option value="${p}" ${p===state.aiNet?'selected':''}>${platName(p)}${platSoon(p)?' (coming soon)':''}</option>`).join('')}</select></div>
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
async function copyText(){ try{ await navigator.clipboard.writeText(state.aiText||''); toast('Copied','The text is on your clipboard.','success'); }catch(e){ toast("Couldn't copy",'Select the text and copy it yourself.','warning'); } }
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
// Only real numbers: SocioPost reads follower counts from the networks that share
// them, every few hours. Other networks say so instead of showing a zero.
async function loadAnalytics(){ const box=document.getElementById('an_body'); if(!box)return;
  if(!state.accounts.length){ box.innerHTML=comingSoon('chart','No accounts connected','Connect an account and its follower count shows here after the next update.')+`<div style="text-align:center;margin-top:-10px"><button class="btn btn-primary" onclick="navigate('accounts')">${ic('plus','ico-sm')} Connect an account</button></div>`; return; }
  let a; try{ a=await API.analytics(); }catch(e){ if(e.status===401) return guard(()=>{throw e;}); box.innerHTML=comingSoon('chart',"Couldn't load analytics",e.message||'Try again in a moment.')+`<div style="text-align:center;margin-top:-10px"><button class="btn btn-secondary" onclick="loadAnalytics()">${ic('refresh','ico-sm')} Try again</button></div>`; return; }
  const rows=(a&&a.perAccount)||[], rep=rows.filter(r=>r.reports), got=rep.filter(r=>r.latest);
  const followers=got.reduce((n,r)=>n+(Number(r.latest.followers)||0),0);
  const last=got.map(r=>new Date(r.latest.capturedAt)).sort((x,y)=>y-x)[0];
  box.innerHTML=`<div class="stat-row">${[['users','Followers',got.length?fmt(followers):'—'],['at','Accounts reporting',`${got.length} of ${rows.length}`]].map(([i,l,n])=>`<div class="stat"><div class="stat-top">${ic(i,'ico-sm')}<span class="stat-label">${l}</span></div><div class="stat-val">${n}</div></div>`).join('')}</div>
    <div class="tw mb3"><table><thead><tr><th>Account</th><th style="text-align:right">Followers</th><th>Updated</th></tr></thead><tbody>${rows.map(r=>`<tr><td><div class="flex ac gap2">${plat(r.platform,'pl-sm')}<div style="min-width:0"><div class="tsm fsb trunc">${esc(r.name||r.handle||'')}</div><div class="txs muted3">${esc(platName(r.platform))}</div></div></div></td>
      <td style="text-align:right" class="tsm fsb">${r.latest&&r.reports?fmt(Number(r.latest.followers)||0):'—'}</td>
      <td class="txs muted">${!r.reports?`${esc(platName(r.platform))} doesn't share this with SocioPost yet`:r.status!=='connected'?'Reconnect to update':r.latest?new Date(r.latest.capturedAt).toLocaleString():'Waiting for the first update'}</td></tr>`).join('')}</tbody></table></div>
    <div class="note">${ic('info')}<span>Follower counts come straight from Facebook, Instagram, X, YouTube and Pinterest, and update every few hours${last?`. Last update ${last.toLocaleString()}`:''}. SocioPost never estimates numbers.</span></div>`; }

// ---------- settings ----------
// Settings → Profile: name, email, password, sessions. Each form saves on its own,
// with a spinner while it works and the answer next to the field.
function ProfileTab(){ const u=state.user||{}; const card=(icon,title,body)=>`<div class="card mb3" style="max-width:560px"><div class="section-row">${ic(icon,'ico-sm')}<span class="card-title">${title}</span></div>${body}</div>`;
  return card('users','Profile',`
      <div class="flex ac gap3 mb3"><span class="avatar avatar-lg">${esc((u.name||u.email||'U')[0]).toUpperCase()}</span><div style="min-width:0"><div class="fb trunc">${esc(u.name||'')}</div><div class="muted tsm trunc">${esc(u.email||'')}${u.emailVerified?` <span class="badge b-pos" style="margin-left:4px"><span class="dot"></span>Confirmed</span>`:''}</div></div></div>
      ${u.emailVerified===false?`<div class="note mb3">${ic('info')}<span>Your email isn't confirmed yet. <a onclick="resendVerification()" style="color:var(--accent-ink);font-weight:600;cursor:pointer">Send the confirmation email</a></span></div>`:''}
      <form onsubmit="event.preventDefault();saveName()" novalidate>
        <div class="fg"><label class="fl" for="p_name">Name</label><input id="p_name" autocomplete="name" value="${esc(u.name||'')}" maxlength="120"><div class="ferr" id="e_p_name" role="alert"></div></div>
        <button id="p_name_btn" type="submit" class="btn btn-secondary btn-sm">Save name</button>
      </form>`)
   + card('lock','Password',u.google?`<p class="tsm muted mb2">You sign in with Google. To also sign in with a password, log out and use <b>Forgot password</b> on the log-in screen to set one.</p>`:`
      <form onsubmit="event.preventDefault();changePassword()" novalidate>
        ${fPw('p_cur','Current password','current-password','Your current password')}
        ${fPw('p_new','New password','new-password','At least 8 characters')}
        <button id="p_pw_btn" type="submit" class="btn btn-secondary btn-sm">Change password</button>
        <div class="txs muted3 mt2">Changing your password signs you out on every other device.</div>
      </form>`)
   + card('shield','Sessions',`
      <div class="flex gap2 wrap-f">
        <button class="btn btn-secondary" onclick="logout()">${ic('logout','ico-sm')} Log out</button>
        <button class="btn btn-ghost" onclick="logoutOtherDevices()">Sign out of all other devices</button>
      </div>
      <div class="txs muted3 mt2">Signed in somewhere you don't recognise? Sign out everywhere else, then change your password.</div>`);
}
function btnBusy(id,on,label){ const b=document.getElementById(id); if(!b)return; if(on){ b.dataset.label=b.innerHTML; b.disabled=true; b.innerHTML=`<span class="spin"></span>${label||'Saving…'}`; } else { b.disabled=false; if(b.dataset.label) b.innerHTML=b.dataset.label; } }
function pErr(id,msg){ const el=document.getElementById('e_'+id), i=document.getElementById(id); if(el) el.textContent=msg||''; if(i){ if(msg){ i.setAttribute('aria-invalid','true'); i.focus(); } else i.removeAttribute('aria-invalid'); } }
async function saveName(){ const name=(document.getElementById('p_name').value||'').trim(); pErr('p_name',''); if(!name) return pErr('p_name','Please enter your name.');
  btnBusy('p_name_btn',true);
  try{ const r=await API.updateMe({name}); state.user.name=r.name; toast('Saved','Your name is updated.','success'); render(); }
  catch(e){ btnBusy('p_name_btn',false); if(e.status===401) return guard(()=>{throw e;}); pErr('p_name',e.message||'Could not save.'); } }
async function changePassword(){ const cur=document.getElementById('p_cur').value||'', nw=document.getElementById('p_new').value||''; pErr('p_cur',''); pErr('p_new','');
  if(!cur) return pErr('p_cur','Enter your current password.'); if(nw.length<8) return pErr('p_new','Use at least 8 characters.');
  btnBusy('p_pw_btn',true,'Changing…');
  try{ const r=await API.changePassword({currentPassword:cur,newPassword:nw}); if(r.token) API.setToken(r.token); toast('Password changed','Other devices have been signed out.','success'); render(); }
  catch(e){ btnBusy('p_pw_btn',false); const d=e.data||{}; if(d.field==='currentPassword') return pErr('p_cur',d.error); if(d.field==='newPassword') return pErr('p_new',d.error); if(e.status===401) return guard(()=>{throw e;}); toast("Couldn't change your password",e.message||'','error'); } }
window.saveName=saveName; window.changePassword=changePassword;
function Profile(){ const tab=state.profileTab, cv=creditVals(); return Topbar('Settings')+`
  <div class="content"><div class="wrap">
    ${PageHead('Settings','Your account and plan.')}
    <div class="tabs">${[['profile','Profile'],['billing','Plan & billing']].map(([t,l])=>`<div class="tab ${tab===t?'active':''}" onclick="state.profileTab='${t}';render()">${l}</div>`).join('')}</div>
    ${tab==='profile'?ProfileTab()
    :`${isUnlimited()?'':`<div class="card mb3" style="max-width:560px"><div class="section-row">${ic('bolt','ico-sm')}<span class="card-title">Your plan</span></div><div id="billing_plan_body"><div class="tsm muted">Loading…</div></div></div><div class="card mb3" style="max-width:560px"><div class="section-row">${ic('card','ico-sm')}<span class="card-title">Payments</span></div><div id="billing_payments_body"><div class="tsm muted">Loading…</div></div></div>`}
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
function money(cents,cur){ if(cur==='INR') return inr(cents); return '$'+((cents||0)/100).toFixed((cents||0)%100?2:0); }
// ---- Paying from India: rupee prices and Razorpay (UPI, Indian cards, netbanking) ----
// Shown only once Razorpay is fully set up on the server. India is guessed from
// the browser's time zone; buyers can switch between rupees and US dollars.
function rzpReady(){ const c=state.payCfg||{}; return !!(c.paymentsEnabled&&c.razorpayEnabled&&c.razorpayCurrency==='INR'); }
function inINR(){ if(!rzpReady()) return false; let v=null; try{ v=localStorage.getItem('sp_pay_region'); }catch(_){}
  if(v) return v==='in'; try{ const tz=Intl.DateTimeFormat().resolvedOptions().timeZone||''; return tz==='Asia/Kolkata'||tz==='Asia/Calcutta'; }catch(_){ return false; } }
function setPayRegion(r){ try{ localStorage.setItem('sp_pay_region',r); }catch(_){} }
function inr(paise){ return '₹'+Math.round((paise||0)/100).toLocaleString('en-IN'); }
function planPriceInr(p,interval){ return interval==='annual'&&p.annualPrice>0?p.annualPriceInr:p.monthlyPriceInr; }
function switchUpgradeRegion(r){ setPayRegion(r); renderModal(); }
function perLabel(b){ return b.interval==='annual'?'a year':'a month'; }
async function loadBilling(){ const box=document.getElementById('billing_plan_body'); if(!box)return;
  let b; try{ b=await API.billingStatus(); state.billing=b; }catch(e){ box.innerHTML=`<div class="tsm muted">Couldn't load your plan just now.</div>`; return; }
  loadPayments();
  const live=!!(state.payCfg&&state.payCfg.paymentsEnabled);
  const name=esc(b.planName||'');
  const row=(t)=>`<div class="tsm" style="padding:2px 0 10px">${t}</div>`;
  let html='';
  if(b.state==='lifetime') html=row(`<b>${name}</b> lifetime deal. It never expires and never renews.`);
  else if(b.state==='free') html=row(`You're on the <b>Free</b> plan.`)+(live?`<button class="btn btn-primary btn-sm" onclick="showUpgrade('Choose a plan')">${ic('bolt','ico-sm')} Choose a plan</button>`:'');
  else if(b.state==='managed') html=row(`<b>${name}</b>. This plan is set up by the SocioPost team, so it doesn't renew through PayPal. <a class="link" onclick="contactUs()" style="cursor:pointer;text-decoration:underline">Contact us</a> to change it.`);
  else if(b.state==='renews') html=row(`<b>${name}</b> · ${money(b.amount,b.currency)} ${perLabel(b)}, paid with PayPal.<br>Renews automatically on <b>${fmtDay(b.renewsOn)}</b>.`)
    +`<div class="flex ac gap2 wrap-f">${live?`<button class="btn btn-secondary btn-sm" onclick="showUpgrade('Change your plan')">Change plan</button>`:''}<button class="btn btn-ghost btn-sm" onclick="cancelAutoRenew()">Cancel auto-renew</button></div>`;
  else if(b.state==='payment_failed') html=`<div class="note mb2" style="border-color:var(--neg,#bd352a)">${ic('info')}<span>We couldn't charge your PayPal payment method for your <b>${name}</b> plan. PayPal tries again over the next few days. To keep your plan, update the card in your PayPal account, or pay with another card or PayPal account here. If nothing is paid by <b>${fmtDay(b.endsOn)}</b>, this workspace moves to the Free plan; your posts and accounts are kept.</span></div>`
    +`<div class="flex ac gap2 wrap-f"><a class="btn btn-primary btn-sm" href="https://www.paypal.com/myaccount/autopay/" target="_blank" rel="noopener">Update card in PayPal</a>${live?`<button class="btn btn-secondary btn-sm" onclick="resumePlan()">Pay with another method</button><button class="btn btn-secondary btn-sm" onclick="showUpgrade('Change your plan')">Change plan</button>`:''}<button class="btn btn-ghost btn-sm" onclick="cancelAutoRenew()">Cancel auto-renew</button></div>`;
  else if(b.state==='ends') html=row(`<b>${name}</b>. Auto-renew is off.<br>Your plan works until <b>${fmtDay(b.paidThrough)}</b>, then this workspace moves to the Free plan. Your posts and accounts are kept.`)
    +(live?`<button class="btn btn-primary btn-sm" onclick="resumePlan()">${ic('bolt','ico-sm')} Turn auto-renew back on</button>`:'');
  else if(b.state==='prepaid'&&b.paidWith==='razorpay') html=row(`<b>${name}</b>${b.amount?` · ${money(b.amount,b.currency)} ${perLabel(b)}`:''}, paid with Razorpay until <b>${fmtDay(b.paidThrough)}</b>.<br>It doesn't renew by itself, so nothing is charged. Pay for the next ${b.interval==='annual'?'year':'month'} to keep it; paying early adds the time on. Otherwise this workspace moves to the Free plan after that date, and your posts and accounts are kept.`)
    +(live?`<div class="flex ac gap2 wrap-f"><button class="btn btn-primary btn-sm" onclick="resumePlan()">${ic('bolt','ico-sm')} Pay for the next ${b.interval==='annual'?'year':'month'}</button><button class="btn btn-secondary btn-sm" onclick="showUpgrade('Change your plan')">Change plan</button></div>`:'');
  else if(b.state==='prepaid') html=row(`<b>${name}</b>, paid until <b>${fmtDay(b.paidThrough)}</b>. After that this workspace moves to the Free plan unless you renew.`)
    +(live?`<button class="btn btn-primary btn-sm" onclick="resumePlan()">${ic('bolt','ico-sm')} Turn on auto-renew</button>`:'');
  box.innerHTML=html;
}
// Banner above every page while a plan's renewal date is near (3 days) and no
// payment for the next period is saved yet. Dismissed until the next date.
function renewBannerKey(n){ return 'sp_renew_banner:'+n.kind+':'+String(n.on).slice(0,10); }
function RenewalBanner(){ const b=state.billing; const n=b&&b.notice; if(!n||isUnlimited())return '';
  // Renewal date passed and PayPal couldn't charge the saved method: a strip that
  // stays (no dismiss) until a payment is saved.
  if(n.kind==='charge_failed') return `<div role="alert" style="display:flex;align-items:center;gap:10px;flex-wrap:wrap;padding:10px 16px;background:var(--neg,#bd352a);color:#fff;font-size:13px;font-weight:600">${ic('info','ico-sm')}<span style="flex:1;min-width:200px">We couldn't charge you this time. <a onclick="goBilling()" style="color:#fff;text-decoration:underline;cursor:pointer">Update your payment method</a> to continue.</span></div>`;
  try{ if(sessionStorage.getItem(renewBannerKey(n)))return ''; }catch(_){}
  const name=esc(b.planName||'Your');
  const text=n.kind==='renews'?`Your ${name} plan renews on <b>${fmtDay(n.on)}</b>. PayPal takes ${money(b.amount,b.currency)} then; nothing to do if your PayPal card is up to date.`
    :n.kind==='payment_failed'?`PayPal couldn't take the payment to renew your ${name} plan. Check your PayPal card or balance before <b>${fmtDay(n.on)}</b> to keep it.`
    :n.kind==='ends'?`Your ${name} plan ends on <b>${fmtDay(n.on)}</b> because auto-renew is off.`
    :b.paidWith==='razorpay'?`Your ${name} plan is paid until <b>${fmtDay(n.on)}</b> and doesn't renew by itself. <a class="link" onclick="resumePlan()" style="cursor:pointer;text-decoration:underline;font-weight:600">Pay for the next ${b.interval==='annual'?'year':'month'}</a> to keep it.`
    :`Your ${name} plan is paid until <b>${fmtDay(n.on)}</b>.`;
  const warn=n.kind==='payment_failed';
  return `<div class="note" style="margin:10px 16px 0;align-items:center;${warn?'border-color:var(--neg,#bd352a)':''}">${ic('info')}<span style="flex:1">${text} <a class="link" onclick="goBilling()" style="cursor:pointer;text-decoration:underline;font-weight:600">Plan &amp; billing</a></span><button class="iconbtn" title="Dismiss" onclick="dismissRenewBanner()">${ic('x')}</button></div>`; }
function dismissRenewBanner(){ const n=state.billing&&state.billing.notice; if(n){ try{ sessionStorage.setItem(renewBannerKey(n),'1'); }catch(_){} } render(); }
function goBilling(){ state.page='profile'; state.profileTab='billing'; render(); }
async function loadPayments(){ const box=document.getElementById('billing_payments_body'); if(!box)return;
  let r; try{ r=await API.billingPayments(); }catch(_){ box.innerHTML=`<div class="tsm muted">Couldn't load your payments just now.</div>`; return; }
  const list=(r&&r.payments)||[];
  if(!list.length){ box.innerHTML=`<div class="tsm muted">No plan payments yet.</div>`; return; }
  box.innerHTML=list.map(p=>`<div class="flex ac" style="justify-content:space-between;padding:8px 0;border-top:1px solid var(--line);gap:10px"><div><div class="tsm fsb">${esc(p.item)}${p.renewal?' · renewal':''}${p.refunded?' · refunded':''}</div><div class="txs muted3">Paid ${fmtDay(p.paidAt)}${p.coversUntil?` · covers until ${fmtDay(p.coversUntil)}`:''}</div></div><span class="mono fb">${money(p.amount,p.currency)}</span></div>`).join(''); }
async function cancelAutoRenew(){ const b=state.billing||{};
  if(!confirm(`Cancel auto-renew?\n\nPayPal won't charge you again. Your ${b.planName||''} plan keeps working until ${fmtDay(b.paidThrough||b.renewsOn)}, then this workspace moves to the Free plan. Your posts and accounts are kept.`))return;
  await guard(async()=>{ const r=await API.cancelAutoRenew(); toast('Auto-renew is off', r.endsOn?`Your plan works until ${fmtDay(state.billing&&state.billing.paidThrough||r.endsOn)}.`:'','success'); await loadBilling(); });
}
// Auto-renew for the plan this workspace already has paid time on: first charge when that time runs out.
function resumePlan(){ const b=state.billing||{}; const p=(state.plans||[]).find(x=>x.key===b.planKey); if(!p){ showUpgrade('Choose a plan'); return; }
  // Paid with Razorpay last time: pay the next period the same way.
  if(b.paidWith==='razorpay'&&b.state==='prepaid'&&rzpReady()) setPayRegion('in');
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
  if(f.size>25*1024*1024){ input.value=''; return toast('That image is too large','Pick an image under 25 MB.','warning'); }
  if(state.uploading){ input.value=''; return toast('Still uploading','Wait for the current image to finish.','info'); } state.uploading=true; toast('Uploading','Optimising and uploading your image…','info');
  await guard(async()=>{ const webp=await compressImage(f); const name=(f.name||'upload').replace(/\.[^.]+$/,'')+'.webp'; await uploadBlob(webp, name, 'image', false); toast('Saved','Image added to your library.','success'); await loadMedia(); }); state.uploading=false; input.value=''; }
function useLibraryItem(id){ const m=(state.library||[]).find(x=>x.id===id); if(!m)return; if(!state.composeMedia.some(x=>x.key===m.storageKey))state.composeMedia.push({key:m.storageKey,url:m.url,kind:m.kind,id:m.id}); navigate('compose'); toast('Added','Image attached to your post.','success'); }
async function deleteLibraryItem(id){ if(!confirm('Delete this image from your library?'))return; await guard(async()=>{ await API.mediaDelete(id); toast('Deleted','Image removed from your library.','success'); await loadMedia(); }); }
// ---------- automations ----------
// Blog feed to posts, and evergreen re-sharing. Both post on a schedule, so they
// come with paid plans; the server enforces that and every other rule.
function Automations(){ return Topbar('Automations',isFree()?'':`<button class="btn btn-primary btn-sm" onclick="openAutoForm()">${ic('plus','ico-sm')} New automation</button>`)+`<div class="content"><div class="wrap">${PageHead('Automations','Set a rule once and let SocioPost post for you.')}
  ${isFree()?`<div class="note mb3">${ic('info')}<span>Automations post on a schedule, which comes with paid plans. <a onclick="showUpgrade('Upgrade to use automations')" style="color:var(--accent-ink);font-weight:600;cursor:pointer">See plans →</a></span></div>`:''}
  <div id="auto_body">${comingSoon('refresh','Loading automations…','')}</div></div></div>`; }
const AUTO_KINDS={rss:['Blog to posts','Posts each new article from your blog\'s RSS or Atom feed, with its title and link. Articles already on your blog when you start are not posted.'],blog:['Blog to posts',''],evergreen:['Re-share evergreen posts','Every few days, re-shares the text of one of your published posts, going through them all before repeating.']};
function autoAccountNames(ids){ return (ids||[]).map(id=>{ const a=accById(id); return a?`${esc(a.name)} (${platName(a.p)})`:null; }).filter(Boolean).join(', ')||'no accounts'; }
async function loadAutomations(){ const box=document.getElementById('auto_body'); if(!box)return;
  let list; try{ list=await API.automations(); state.automations=list; }catch(e){ box.innerHTML=comingSoon('refresh',"Couldn't load automations",esc(e.message||'Try again in a moment.')); return; }
  if(!list.length){ box.innerHTML=comingSoon('refresh','No automations yet',isFree()?'Automations come with paid plans.':'Turn new blog articles into posts, or keep your best posts going out on a rotation.')+(isFree()?'':`<div style="text-align:center;margin-top:-10px"><button class="btn btn-primary" onclick="openAutoForm()">${ic('plus','ico-sm')} New automation</button></div>`); return; }
  box.innerHTML=`<div class="g-auto">${list.map(a=>{ const c=a.config||{}; const k=AUTO_KINDS[a.kind]||['Older automation type',''], ok=!!AUTO_KINDS[a.kind];
    return `<div class="card"><div class="flex ac gap2 mb2"><span class="tsm fsb trunc" style="flex:1">${esc(a.name)}</span>${a.enabled?'<span class="badge b-pos"><span class="dot"></span>On</span>':'<span class="badge b-gray"><span class="dot"></span>Paused</span>'}</div>
      <div class="txs muted3 mb2">${esc(k[0])}${a.kind==='evergreen'?` · every ${Number(c.intervalDays)||7} day${(Number(c.intervalDays)||7)===1?'':'s'}`:''}</div>
      ${c.feedUrl?`<div class="txs mono trunc mb1" title="${esc(c.feedUrl)}">${esc(c.feedUrl)}</div>`:''}
      <div class="txs muted mb1">Posts to ${autoAccountNames(c.accountIds)}</div>
      <div class="txs muted3">${c.lastPostAt?`Last posted ${new Date(c.lastPostAt).toLocaleString()}`:a.lastRunAt?`Last checked ${new Date(a.lastRunAt).toLocaleString()}`:'Not run yet'}</div>
      ${c.lastError?`<div class="txs mt1" style="color:var(--neg)">${esc(c.lastError)}</div>`:''}
      <div class="flex gap2 mt2 wrap-f"><button class="btn btn-secondary btn-sm" onclick="toggleAuto('${a.id}',${!a.enabled})">${a.enabled?'Pause':'Turn on'}</button>${ok?`<button class="btn btn-ghost btn-sm" onclick="openAutoForm('${a.id}')">Edit</button>`:''}<button class="btn btn-ghost btn-sm" onclick="deleteAuto('${a.id}')">${ic('trash','ico-sm')} Delete</button></div></div>`; }).join('')}</div>`; }
let autoEdit=null;
function openAutoForm(id){ autoEdit=id?(state.automations||[]).find(a=>a.id===id)||null:null; if(!connAccts().length&&!autoEdit){ toast('Connect an account first','Automations post to your connected accounts.','warning'); return navigate('accounts'); } state.modal='auto'; renderModal(); }
function AutoModal(){ const a=autoEdit, c=(a&&a.config)||{}; const kind=a?(a.kind==='blog'?'rss':a.kind):(state.autoKind||'rss'); const sel=new Set(c.accountIds||[]);
  return `<div class="overlay" onclick="if(event.target===this)closeModal()"><div class="modal" role="dialog" aria-modal="true" aria-labelledby="au_title" style="max-width:520px">
  <div class="mh"><span class="mt" id="au_title">${a?'Edit automation':'New automation'}</span><button class="iconbtn" aria-label="Close" onclick="closeModal()">${ic('x')}</button></div>
  <div class="mb"><form onsubmit="event.preventDefault();saveAuto()" novalidate>
    ${a?'':`<div class="chips mb3">${['rss','evergreen'].map(k=>`<button type="button" class="ptoggle ${kind===k?'on':''}" onclick="state.autoKind='${k}';renderModal()">${esc(AUTO_KINDS[k][0])}</button>`).join('')}</div>`}
    <div class="txs muted3 mb3">${esc(AUTO_KINDS[kind][1])}</div>
    <div class="fg"><label class="fl" for="au_name">Name</label><input id="au_name" maxlength="120" value="${esc(a?a.name:(kind==='rss'?'My blog':'Evergreen posts'))}"><div class="ferr" id="e_au_name" role="alert"></div></div>
    ${kind==='rss'?`<div class="fg"><label class="fl" for="au_feed">Feed address</label><input id="au_feed" type="url" inputmode="url" placeholder="https://yourblog.com/feed" value="${esc(c.feedUrl||'')}"><div class="txs muted3 mt1">Most blogs have one at /feed or /rss.xml.</div><div class="ferr" id="e_au_feed" role="alert"></div></div>`
      :`<div class="fg"><label class="fl" for="au_days">Re-share every</label><select id="au_days">${[1,2,3,5,7,14,30].map(d=>`<option value="${d}" ${(Number(c.intervalDays)||7)===d?'selected':''}>${d} day${d===1?'':'s'}</option>`).join('')}</select></div>`}
    <div class="fg"><label class="fl">Post to</label><div style="max-height:180px;overflow:auto">${connAccts().map(x=>`<label class="flex ac gap2" style="padding:5px 0;cursor:pointer"><input type="checkbox" name="au_acc" value="${esc(x.id)}" ${sel.has(x.id)?'checked':''} style="width:auto">${plat(x.p,'pl-sm')}<span class="tsm">${esc(x.name)}</span></label>`).join('')}</div><div class="ferr" id="e_au_acc" role="alert"></div></div>
    <div class="txs muted3 mb3">Each post uses one AI post from your plan, like a post you make yourself.</div>
    <button id="au_btn" type="submit" class="btn btn-primary btn-full">${a?'Save changes':'Create and turn on'}</button>
  </form></div></div></div>`; }
async function saveAuto(){ const a=autoEdit; const kind=a?(a.kind==='blog'?'rss':a.kind):(state.autoKind||'rss');
  ['au_name','au_feed','au_acc'].forEach(id=>pErr(id,''));
  const name=(document.getElementById('au_name').value||'').trim(); if(!name) return pErr('au_name','Give it a name.');
  const accountIds=[...document.querySelectorAll('input[name=au_acc]:checked')].map(i=>i.value); if(!accountIds.length) return pErr('au_acc','Pick at least one account.');
  const config={accountIds};
  if(kind==='rss'){ const f=(document.getElementById('au_feed').value||'').trim(); if(!/^https?:\/\/\S+\.\S+/.test(f)) return pErr('au_feed','Enter the full feed address, starting with https://'); config.feedUrl=f; }
  else config.intervalDays=Number(document.getElementById('au_days').value)||7;
  btnBusy('au_btn',true);
  try{ if(a) await API.automationUpdate(a.id,{name,config}); else await API.automationCreate({kind,name,config,enabled:true});
    closeModal(); toast(a?'Saved':'Automation on',a?'Your changes are saved.':kind==='rss'?'New articles will be posted as they appear.':'The first re-share goes out within a few minutes.','success'); loadAutomations(); }
  catch(e){ btnBusy('au_btn',false); if(e.status===402) return showUpgrade(e.message); if(e.status===401) return guard(()=>{throw e;});
    const msg=(e.data&&e.data.details&&Object.values(e.data.details.fieldErrors||{})[0]||[])[0]||e.message||"Couldn't save.";
    if(/account/i.test(msg)) return pErr('au_acc',msg); if(document.getElementById('au_feed')&&!/name/i.test(msg)) return pErr('au_feed',msg); pErr('au_name',msg); } }
async function toggleAuto(id,on){ await guard(async()=>{ await API.automationUpdate(id,{enabled:on}); toast(on?'Turned on':'Paused',on?'It will run within a few minutes.':'Nothing more will be posted until you turn it on.','success'); }); loadAutomations(); }
async function deleteAuto(id){ const a=(state.automations||[]).find(x=>x.id===id); if(!confirm(`Delete "${a?a.name:'this automation'}"? Posts it already made stay.`))return; await guard(async()=>{ await API.automationDelete(id); toast('Deleted','The automation is gone.','success'); }); loadAutomations(); }
window.openAutoForm=openAutoForm; window.saveAuto=saveAuto; window.toggleAuto=toggleAuto; window.deleteAuto=deleteAuto;

// ---------- brand & autonomous drafts ----------
async function Brand(){ return Topbar('Brand & Drafts')+`<div class="content"><div class="wrap">
  ${PageHead('Brand & Drafts','Set your brand voice once, then generate a week of on-brand drafts you can edit and schedule.')}
  <div id="brand_body">${comingSoon('target','Loading…','')}</div></div></div>`; }
async function loadBrand(){ const box=document.getElementById('brand_body'); if(!box)return;
  // A failed load must not show an empty form: saving it would wipe the profile.
  let b; try{ b=await API.brandGet(); }catch(e){ if(e.status===401) return guard(()=>{throw e;}); box.innerHTML=comingSoon('target',"Couldn't load your brand profile",e.message||'Try again in a moment.')+`<div style="text-align:center;margin-top:-10px"><button class="btn btn-secondary" onclick="loadBrand()">${ic('refresh','ico-sm')} Try again</button></div>`; return; }
  state.brand=b||{};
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
      <div class="flex gap2 mt3"><button id="br_save" class="btn btn-primary" onclick="brandSave()" ${state.brandBusy?'disabled':''}>${ic('checkCircle','ico-sm')} Save profile</button><button class="btn btn-secondary" onclick="brandAnalyze()" ${state.brandBusy?'disabled':''}>${state.brandBusy==='voice'?'<span class="spin"></span>Analyzing…':`${ic('spark','ico-sm')} Analyze voice`}</button></div>
    </div>
    ${p.voiceSummary?`<div class="card mb3"><div class="section-row">${ic('spark','ico-sm')}<span class="card-title">Your brand voice</span><span class="badge b-pos" style="margin-left:auto"><span class="dot"></span>AI summary</span></div><p class="tsm" style="line-height:1.6">${esc(p.voiceSummary)}</p></div>`:''}
    <div class="card mb3"><div class="section-row">${ic('layers','ico-sm')}<span class="card-title">This week's drafts</span></div>
      <p class="txs muted mb2">Generate ${p.cadencePerWeek||5} on-brand drafts from your profile. They're saved as drafts — review, edit and schedule any of them from Queue → Drafts.</p>
      <button class="btn btn-primary" onclick="brandGenerate()" ${state.brandBusy?'disabled':''}>${state.brandBusy==='drafts'?'<span class="spin"></span>Generating…':`${ic('spark','ico-sm')} Generate this week's drafts`}</button>
      ${state.brandDrafts.length?`<div class="mt3">${state.brandDrafts.map(d=>`<div style="padding:11px 0;border-top:1px solid var(--line)"><div class="txs muted3 mb1">${esc(d.angle||'')}</div><div class="tsm" style="line-height:1.55;white-space:pre-wrap">${esc(d.text)}</div><div class="mt1"><button class="btn btn-ghost btn-sm" onclick="brandToCompose(${brandDraftIdx(d)})">${ic('edit','ico-sm')} Edit in composer</button></div></div>`).join('')}<div class="mt2"><button class="btn btn-secondary btn-sm" onclick="navigate('scheduled');state.scheduledTab='drafts';render()">View all drafts in Queue</button></div></div>`:''}
    </div>`;
}
function brandDraftIdx(d){ return state.brandDrafts.indexOf(d); }
function brandForm(){ const g=id=>{const el=document.getElementById(id);return el?el.value:'';}; const list=s=>s.split(',').map(x=>x.trim()).filter(Boolean);
  return { brandName:g('br_name'), audience:g('br_aud'), description:g('br_desc'), tone:g('br_tone'), topics:list(g('br_topics')), networks:list(g('br_nets')), samples:g('br_samples'), cadencePerWeek:Number(g('br_cadence'))||5, autoWeekly:!!(document.getElementById('br_auto')&&document.getElementById('br_auto').checked) }; }
async function brandSave(){ if(state.brandBusy)return; btnBusy('br_save',true); let ok=false; await guard(async()=>{ state.brand=await API.brandSave(brandForm()); ok=true; toast('Saved','Brand profile updated.','success'); }); if(ok) render(); else btnBusy('br_save',false); }
async function brandAnalyze(){ if(state.brandBusy)return; await guard(async()=>{ await API.brandSave(brandForm()); state.brandBusy='voice'; render(); const r=await API.brandAnalyze(); state.brand=await API.brandGet(); toast('Voice ready','Your brand voice summary is updated.','success'); }); state.brandBusy=false; render(); }
async function brandGenerate(){ if(state.brandBusy)return; await guard(async()=>{ await API.brandSave(brandForm()); state.brandBusy='drafts'; render(); const r=await API.brandGenerate({}); state.brandDrafts=r.drafts||[]; state.posts=(await API.posts()).map(mapPost); state.credits=await API.aiCredits(); toast('Drafts ready',`Generated ${r.count} draft${r.count===1?'':'s'}.`,'success'); }); state.brandBusy=false; render(); }
function brandToCompose(i){ const d=state.brandDrafts[i]; if(!d)return; state.composeText=d.text; state.composeTarget='all'; navigate('compose'); toast('Added','Dropped into the composer.','success'); }

// ---------- admin ----------
async function Admin(){ return Topbar('Admin')+`<div class="content"><div class="wrap">${PageHead('Admin','Platform users, licenses and configuration.')}
  <div class="anav">${[['overview','grid','Overview'],['traffic','chart','Analytics'],['users','users','Users'],['codes','key','Codes'],['enquiries','message','Enquiries'],['support','info','Support'],['payments','card','Payments'],['refunds','card','Refunds'],['articles','edit','News & Blog']].map(([t,i,l])=>`<button class="${state.adminTab===t?'on':''}" onclick="state.adminTab='${t}';render()">${ic(i)} ${l}</button>`).join('')}</div>
  <div id="adm_body">${comingSoon('shield','Loading admin…','')}</div></div></div>`; }
async function loadAdmin(){ const box=document.getElementById('adm_body'); if(!box)return;
  if(state.adminTab==='traffic'){ return renderAdminTraffic(box); }
  if(state.adminTab==='articles'){ return renderAdminArticles(box); }
  const [usage,users,codes,enquiries]=await Promise.all([API.adminUsage().catch(()=>[]),API.adminUsers().catch(()=>[]),API.adminCodes().catch(()=>[]),API.adminEnquiries().catch(()=>[])]);
  state.admin={usage,users,codes,enquiries};
  const tab=state.adminTab;
  if(tab==='support'){ return renderAdminSupport(box); }
  if(tab==='refunds'){ return renderAdminRefunds(box); }
  if(tab==='payments'){ return renderAdminPayments(box); }
  if(tab==='overview'){ const aiCost=usage.reduce((s,u)=>s+Number(u._sum&&u._sum.providerCostUsd||0),0),redeemed=codes.filter(c=>c.status==='redeemed').length,avail=codes.filter(c=>c.status==='available').length;
    box.innerHTML=`<div class="stat-row">${[['users','Users',users.length],['key','Codes',codes.length],['checkCircle','Redeemed',redeemed],['layers','Available',avail],['bolt','AI cost','$'+aiCost.toFixed(2)]].map(([i,l,n])=>`<div class="stat"><div class="stat-top">${ic(i,'ico-sm')}<span class="stat-label">${l}</span></div><div class="stat-val">${n}</div></div>`).join('')}</div>`;
  } else if(tab==='users'){ box.innerHTML=`${testLoginCard()}<div id="adm_dupes"></div><div class="tw"><table><thead><tr><th>User</th><th>Role</th><th>Joined</th></tr></thead><tbody>${users.length?users.map(u=>`<tr${String(u.role||'').toLowerCase()==='admin'?'':` style="cursor:pointer" onclick="admOpenPerson('${esc(u.id)}')" title="See what this person did"`}><td><div class="flex ac gap3"><span class="avatar avatar-sm">${esc((u.email||'?')[0]).toUpperCase()}</span><div><div class="tsm fsb">${esc(u.email)}</div><div class="txs muted3">${u.emailVerified||u.googleId?'email confirmed':'email not confirmed yet'}</div></div></div></td><td>${String(u.role||'').toLowerCase()==='admin'?`<span class="badge b-accent"><span class="dot"></span>admin</span>`:'<span class="badge b-gray"><span class="dot"></span>user</span>'}</td><td class="txs muted mono">${new Date(u.createdAt).toLocaleDateString()}</td></tr>`).join(''):`<tr><td colspan="3" class="muted">No users.</td></tr>`}</tbody></table></div>`; renderAdminDupes();
  } else if(tab==='codes'){ box.innerHTML=`<div class="card mb3"><div class="section-row">${ic('key','ico-sm')}<span class="card-title">Generate codes</span></div><div class="flex ac gap2 wrap-f" style="align-items:flex-end"><div style="flex:1;min-width:150px"><label class="fl">Tier</label><select id="adm_tier"><option value="ltd_starter">LTD Starter</option><option value="ltd_pro">LTD Professional</option><option value="ltd_agency">LTD Agency</option></select></div><div style="width:110px"><label class="fl">Count</label><input id="adm_count" type="number" value="10" min="1" max="500"></div><button class="btn btn-primary" onclick="doGenCodes()">Generate</button></div><div id="adm_gen" class="txs muted3 mt2"></div></div>
      <div class="tw"><table><thead><tr><th>Code</th><th>Tier</th><th>Status</th><th></th></tr></thead><tbody>${codes.length?codes.slice(0,60).map(c=>`<tr><td><code class="tsm" style="background:var(--surface-2);padding:3px 7px;border-radius:5px">${esc(c.code)}</code></td><td>${esc(c.ltdTier&&c.ltdTier.name||'')}</td><td>${badge(c.status)}</td><td>${c.status==='available'?`<button class="btn btn-danger btn-sm" onclick="doRevokeCode('${c.id}')">Revoke</button>`:''}</td></tr>`).join(''):`<tr><td colspan="4" class="muted">No codes yet.</td></tr>`}</tbody></table></div>`;
  } else { box.innerHTML=`<div class="card">${enquiries.length?enquiries.slice(0,50).map(e=>`<div style="padding:10px 0;border-top:1px solid var(--line)"><div class="flex ac" style="justify-content:space-between"><span class="tsm fsb">${esc(e.name||e.email||'Enquiry')}</span>${e.handled?'<span class="badge b-pos"><span class="dot"></span>handled</span>':'<span class="badge b-warn"><span class="dot"></span>new</span>'}</div><div class="txs muted3">${esc(e.email||'')} · ${new Date(e.createdAt).toLocaleDateString()}</div>${e.message?`<div class="txs mt1">${esc(String(e.message).slice(0,160))}</div>`:''}</div>`).join(''):comingSoon('message','No enquiries yet','Business enquiries from your landing page will appear here.')}</div>`; }
}
// 7-day refunds customers asked for in the Help chat. Failed ones also arrive as a
// support request, so the team can refund them by hand in PayPal.
async function renderAdminRefunds(box){ if(!box)return;
  let rows; try{ rows=await API.adminRefunds(); }catch(e){ box.innerHTML=comingSoon('card','Couldn\'t load refunds',e.message||''); return; }
  const money=(m,c)=>((m||0)/100).toLocaleString('en-US',{style:'currency',currency:c||'USD'});
  const st=(r)=>r.status==='completed'?'<span class="badge b-pos"><span class="dot"></span>refunded</span>':r.status==='pending'?`<span class="badge b-warn"><span class="dot"></span>${r.provider==='razorpay'?'Razorpay':'PayPal'} processing</span>`:'<span class="badge b-neg"><span class="dot"></span>failed</span>';
  const done=rows.filter(r=>r.status==='completed').reduce((s,r)=>s+(r.amount||0),0);
  box.innerHTML=`<div class="txs muted3 mb2">${rows.length?`${rows.length} refund${rows.length===1?'':'s'} · ${money(done,(rows[0]&&rows[0].currency)||'USD')} refunded.`:''} Customers refund a plan payment or a lifetime deal bought here themselves in the Help chat within 7 days: once per payment, once per account, never more than they paid.</div>
  <div class="tw"><table><thead><tr><th>Customer</th><th>Plan or deal</th><th>Paid</th><th>Refunded</th><th>Status</th><th>When</th></tr></thead><tbody>${rows.length?rows.map(r=>`<tr>
    <td><div class="tsm fsb">${esc(r.email)}</div><div class="txs muted3">${esc(r.workspace||'')}</div></td>
    <td class="tsm">${esc(r.planKey||'—')}${r.kind==='lifetime'?' · lifetime':r.interval?` · ${esc(r.interval)}`:''}${r.lifetimeCode?`<div class="txs muted3 mono">${esc(r.lifetimeCode)} revoked</div>`:''}${r.movedToFree?'<div class="txs muted3">moved to Free</div>':''}</td>
    <td class="tsm mono">${r.paid!=null?money(r.paid,r.currency):'—'}<div class="txs muted3">${r.paidAt?new Date(r.paidAt).toLocaleDateString():''}${r.provider?' · '+(r.provider==='razorpay'?'Razorpay':'PayPal'):''}</div></td>
    <td class="tsm mono">${r.status==='failed'?'—':money(r.amount,r.currency)}</td>
    <td>${st(r)}${r.error?`<div class="txs muted3" style="max-width:220px;white-space:normal">${esc(r.error)}</div>`:''}${r.paypalRefund?`<div class="txs muted3 mono">${esc(r.paypalRefund)}</div>`:''}</td>
    <td class="txs muted mono">${new Date(r.createdAt).toLocaleString()}</td></tr>`).join(''):`<tr><td colspan="6" class="muted">No refunds yet.</td></tr>`}</tbody></table></div>`; }

// Every plan, add-on and lifetime payment taken on the site, with who took it
// (PayPal worldwide, Razorpay in India) and the currency it was charged in.
// Admin: try the Razorpay window with test keys. A ₹1 order that grants nothing.
async function adminRazorpayTest(){
  const btn=document.getElementById('rzTestBtn'), msg=(t,err)=>{ const el=document.getElementById('rzTestMsg'); if(el){ el.textContent=t; el.style.color=err?'var(--neg,#bd352a)':''; } };
  if(!window.Razorpay){ msg("Razorpay's window couldn't load in this browser. An ad blocker may be blocking it.",true); return; }
  if(btn) btn.disabled=true; msg('Creating a ₹1 test order…');
  let o; try{ o=await API.adminRzpTestOrder(); }catch(e){ if(btn) btn.disabled=false; msg((e.data&&e.data.error)||e.message||'Could not create the test order.',true); return; }
  msg(`Test order ${o.orderId} created. Razorpay's window is open.`);
  new window.Razorpay({ key:o.keyId, order_id:o.orderId, amount:o.amount, currency:o.currency, name:'SocioPost', description:'Test payment (grants nothing)', theme:{color:'#1f45ff'},
    handler: async(resp)=>{ msg('Checking the test payment with Razorpay…');
      try{ const r=await API.adminRzpTestConfirm({orderId:resp.razorpay_order_id,paymentId:resp.razorpay_payment_id,signature:resp.razorpay_signature});
        msg(r.ok?`Test payment ${r.paymentId} verified: signature matched and Razorpay shows it captured${r.method?` (${r.method})`:''}. Nothing was granted.`:(r.error||'Not confirmed yet.'),!r.ok);
      }catch(e){ msg((e.data&&e.data.error)||e.message||'Could not check the test payment.',true); }
      if(btn) btn.disabled=false; },
    modal:{ ondismiss:()=>{ if(btn) btn.disabled=false; msg(`Closed without paying. Test order ${o.orderId} was created, so the keys work.`); } },
  }).open();
}
async function renderAdminPayments(box){ if(!box)return;
  let rows; try{ rows=await API.adminPayments(); }catch(e){ box.innerHTML=comingSoon('card','Couldn\'t load payments',e.message||''); return; }
  const fmt=(m,c)=>c==='INR'?inr(m):((m||0)/100).toLocaleString('en-US',{style:'currency',currency:c||'USD'});
  const sum=(prov,cur)=>rows.filter(r=>r.provider===prov&&r.currency===cur&&r.status!=='refunded').reduce((s,r)=>s+(r.amount||0),0);
  const inrTotal=sum('razorpay','INR'), usdTotal=rows.filter(r=>r.currency!=='INR'&&r.status!=='refunded').reduce((s,r)=>s+(r.amount||0),0);
  const pv=(p)=>p==='razorpay'?'<span class="badge b-accent"><span class="dot"></span>Razorpay</span>':p==='paypal'?'<span class="badge b-gray"><span class="dot"></span>PayPal</span>':esc(p||'—');
  const rm=(state.payCfg||{}).razorpayMode;
  const rzNote=rm==='test'?`<div class="note mb2">${ic('info')}<span><b>Razorpay is in test mode.</b> Test keys are in, so only admins and the test logins (razorpay-review@sociopostai.com and test@sociopostai.com) see the rupee checkout, and Razorpay's test card and test UPI work there. Customers keep PayPal until your live keys and webhook secret are in Render. Test payments show in this list too.</span></div><div class="flex ac gap2 mb3"><button class="btn btn-primary btn-sm" id="rzTestBtn" onclick="adminRazorpayTest()">${ic('card','ico-sm')} Try the Razorpay checkout (₹1 test)</button><span id="rzTestMsg" class="txs muted3">Opens the real Razorpay window with test keys. Pay with Razorpay's test card or test UPI; it grants nothing.</span></div>`
    :rm==='live'?`<div class="note mb2">${ic('check')}<span>Razorpay is live for buyers in India.</span></div>`
    :`<div class="note mb2">${ic('info')}<span>Razorpay is off. Buyers in India see it once the Razorpay keys are in Render.</span></div>`;
  box.innerHTML=rzNote+`<div class="stat-row">${[['card','Payments',rows.length],['bolt','Razorpay (India)',inr(inrTotal)],['bolt','PayPal and other',fmt(usdTotal,'USD')]].map(([i,l,n])=>`<div class="stat"><div class="stat-top">${ic(i,'ico-sm')}<span class="stat-label">${l}</span></div><div class="stat-val">${n}</div></div>`).join('')}</div>
  <div class="txs muted3 mb2">Totals leave out refunded payments. Razorpay payments are in rupees and cover one month or year at a time; PayPal plans renew automatically.</div>
  <div class="tw"><table><thead><tr><th>When</th><th>Customer</th><th>What</th><th>Paid with</th><th>Amount</th><th>Status</th></tr></thead><tbody>${rows.length?rows.map(r=>`<tr>
    <td class="txs muted mono">${new Date(r.when).toLocaleString()}</td>
    <td class="tsm">${esc(r.who||'')}</td>
    <td class="tsm">${esc(r.item)}<div class="txs muted3 mono">${esc(r.reference||'')}</div></td>
    <td>${pv(r.provider)}</td>
    <td class="tsm mono">${fmt(r.amount,r.currency)}</td>
    <td>${r.status==='refunded'?'<span class="badge b-warn"><span class="dot"></span>refunded</span>':badge(r.status)}</td></tr>`).join(''):`<tr><td colspan="6" class="muted">No payments yet.</td></tr>`}</tbody></table></div>`; }

// News and Blog (sociopostai.com/news and /blog). Posts are written by AI from
// SocioPost's own product facts on a weekly schedule; here admins read, edit,
// take down or write posts, and can ask for one now.
async function renderAdminArticles(box){ if(!box)return;
  let d; try{ d=await API.adminArticles(); }catch(e){ box.innerHTML=comingSoon('edit','Couldn\'t load News & Blog',e.message||''); return; }
  state.art=Object.assign(state.art||{},{data:d});
  const A=state.art, rows=d.articles||[], ed=A.edit;
  const stBadge=(s)=>s==='published'?'<span class="badge b-pos"><span class="dot"></span>live</span>':s==='draft'?'<span class="badge b-warn"><span class="dot"></span>draft</span>':'<span class="badge b-gray"><span class="dot"></span>taken down</span>';
  const src=(r)=>r.source==='seed'?'first posts':r.source==='admin'?'by an admin':'automatic';
  const when=(r)=>new Date(r.publishedAt||r.createdAt).toLocaleDateString();
  const next=d.next;
  const status=!d.aiReady?`<div class="note mb2">${ic('info')}<span><b>Automatic writing is waiting for an AI key.</b> Add ANTHROPIC_API_KEY in Render to let SocioPost write posts by itself. You can still write posts by hand here.</span></div>`
    :!d.autowrite?`<div class="note mb2">${ic('info')}<span>Automatic writing is off on this server (it runs only on sociopostai.com, or when CONTENT_AUTOWRITE is true). You can still ask for a post below.</span></div>`
    :`<div class="note mb2">${ic('check')}<span>SocioPost writes a <b>Blog</b> post every week and a <b>News</b> post when a new feature or network goes live (one a day at most). Each one is written only from SocioPost's own product facts, checked, published, and emailed to the admins so a person reads it.</span></div>`;
  const nextLine=next?`<div class="txs muted3 mb3">Next Blog post: <b>${esc(next.blog.name)}</b> (${esc(next.blog.angle.replace(/-/g,' '))}). ${next.news.length?`News waiting: ${next.news.map(n=>esc(n.name)).join(', ')}.`:'No news waiting.'}</div>`:'';
  const topicOpts=(kind)=>`<option value="">Next in line</option>`+((d.topics&&d.topics[kind])||[]).map(t=>`<option value="${esc(t.key)}">${esc(t.name)}</option>`).join('')+(kind==='news'&&next?next.news.filter(n=>/^network:/.test(n.key)).map(n=>`<option value="${esc(n.key)}">${esc(n.name)}</option>`).join(''):'');
  const genKind=A.genKind||'blog';
  const gen=`<div class="card mb3"><div class="section-row">${ic('wand','ico-sm')}<span class="card-title">Write a post now</span></div>
    <div class="flex ac gap2 wrap-f" style="align-items:flex-end">
      <div style="width:130px"><label class="fl" for="ag_kind">Section</label><select id="ag_kind" onchange="state.art.genKind=this.value;renderAdminArticles(document.getElementById('adm_body'))"><option value="blog" ${genKind==='blog'?'selected':''}>Blog</option><option value="news" ${genKind==='news'?'selected':''}>News</option></select></div>
      <div style="flex:1;min-width:200px"><label class="fl" for="ag_topic">Topic</label><select id="ag_topic">${topicOpts(genKind)}</select></div>
    </div>
    <div class="fg mt2"><label class="fl" for="ag_notes">Notes for the writer (optional)</label><textarea id="ag_notes" rows="2" placeholder="For example: mention that the composer now checks posts before they go out."></textarea></div>
    <div class="flex ac gap2 wrap-f"><label class="flex ac gap2 tsm muted" style="cursor:pointer"><input type="checkbox" id="ag_pub" style="width:auto;margin:0"> Publish straight away</label>
      <button id="ag_btn" class="btn btn-primary btn-sm" onclick="admArticleGenerate()">${ic('spark','ico-sm')} Write it</button>
      <button class="btn btn-ghost btn-sm" onclick="admArticleNew()">${ic('edit','ico-sm')} Write one by hand</button></div>
    <div id="ag_msg" class="txs muted3 mt2" role="status">Writing takes a minute or two. Without "Publish straight away" it's saved as a draft for you to read first.</div></div>`;
  const editor=ed?(()=>{ const r=ed==='new'?{kind:A.newKind||'blog',title:'',description:'',slug:'',body:'',status:'draft'}:rows.find(x=>x.id===ed)||{}; return `<div class="card mb3"><div class="section-row">${ic('edit','ico-sm')}<span class="card-title">${ed==='new'?'New post':'Edit post'}</span>${r.path&&r.status==='published'?`<a class="btn btn-ghost btn-sm" style="margin-left:auto" href="${esc(r.path)}" target="_blank" rel="noopener">View on the site</a>`:''}</div>
    ${ed==='new'?`<div class="fg"><label class="fl" for="ae_kind">Section</label><select id="ae_kind"><option value="blog">Blog</option><option value="news">News</option></select></div>`:''}
    <div class="fg"><label class="fl" for="ae_title">Title <span class="muted3">(up to about 65 characters shows fully in search results)</span></label><input id="ae_title" value="${esc(r.title||'')}" maxlength="160"></div>
    <div class="fg"><label class="fl" for="ae_desc">Description <span class="muted3">(shown in search results and link previews, about 110 to 155 characters)</span></label><textarea id="ae_desc" rows="2" maxlength="300">${esc(r.description||'')}</textarea></div>
    <div class="fg"><label class="fl" for="ae_slug">Address</label><input id="ae_slug" value="${esc(r.slug||'')}" placeholder="made from the title if empty"></div>
    <div class="fg"><label class="fl" for="ae_body">Article <span class="muted3">(## for a section heading, ### for a smaller one, - or 1. for lists, **bold**, [text](/app) for a link to a SocioPost page)</span></label><textarea id="ae_body" rows="22" style="font-family:var(--mono,monospace);font-size:13px">${esc(r.body||'')}</textarea></div>
    <div class="flex ac gap2 wrap-f"><select id="ae_status" style="width:auto">${[['published','Live on the site'],['draft','Draft (not public)'],['unpublished','Taken down']].filter(([v])=>ed!=='new'||v!=='unpublished').map(([v,l])=>`<option value="${v}" ${r.status===v?'selected':''}>${l}</option>`).join('')}</select>
      <button id="ae_btn" class="btn btn-primary btn-sm" onclick="admArticleSave()">Save</button><button class="btn btn-ghost btn-sm" onclick="state.art.edit=null;renderAdminArticles(document.getElementById('adm_body'))">Cancel</button></div>
    <div id="ae_msg" class="txs mt2" role="status"></div></div>`; })():'';
  const ix=d.indexNow||{}, ixLast=ix.last;
  const ixCard=`<div class="card mb3"><div class="section-row">${ic('search','ico-sm')}<span class="card-title">Search engines</span></div>
    <div class="txs muted mb2">Google reads <a href="/sitemap.xml" target="_blank" rel="noopener">sociopostai.com/sitemap.xml</a>, which lists every live page and post. ${ix.ready?'Bing, and the other engines that use IndexNow, are told straight away when a post goes live, changes or comes down, and about every page after each update of the site.':'To tell Bing straight away about new posts, add an <b>INDEXNOW_KEY</b> in Render (8 to 128 letters, digits or dashes).'}</div>
    ${ix.ready?`<div class="flex ac gap2 wrap-f"><button id="ix_btn" class="btn btn-secondary btn-sm" onclick="admIndexNowSendAll()">${ic('send','ico-sm')} Send all pages to Bing now</button>
      <span id="ix_msg" class="txs muted3" role="status">${ixLast?(ixLast.ok?`Last sent ${new Date(ixLast.at).toLocaleString()}: ${ixLast.sent} page${ixLast.sent===1?'':'s'} accepted.`:`Last try ${new Date(ixLast.at).toLocaleString()} didn't go through: ${esc(ixLast.error||'')}`):'Nothing sent since the server last started.'}</span></div>`:''}</div>`;
  box.innerHTML=status+nextLine+editor+(ed?'':gen+ixCard)+`<div class="tw"><table><thead><tr><th>Post</th><th>Section</th><th>Status</th><th>Date</th><th></th></tr></thead><tbody>${rows.length?rows.map(r=>`<tr>
    <td><div class="tsm fsb">${r.status==='published'?`<a href="${esc(r.path)}" target="_blank" rel="noopener">${esc(r.title)}</a>`:esc(r.title)}</div><div class="txs muted3">${esc(r.path)} · ${src(r)}</div></td>
    <td class="tsm">${r.kind==='news'?'News':'Blog'}</td><td>${stBadge(r.status)}</td><td class="txs muted mono">${when(r)}</td>
    <td><div class="flex gap2"><button class="btn btn-ghost btn-sm" onclick="state.art.edit='${r.id}';renderAdminArticles(document.getElementById('adm_body'))">Edit</button>${r.status==='published'?`<button class="btn btn-ghost btn-sm" onclick="admArticleStatus('${r.id}','unpublished')">Take down</button>`:`<button class="btn btn-ghost btn-sm" onclick="admArticleStatus('${r.id}','published')">Publish</button>`}</div></td></tr>`).join(''):`<tr><td colspan="5" class="muted">No posts yet.</td></tr>`}</tbody></table></div>`;
  if(ed) window.scrollTo({top:0,behavior:'smooth'});
}
function admArticleNew(){ state.art=state.art||{}; state.art.edit='new'; renderAdminArticles(document.getElementById('adm_body')); }
async function admArticleStatus(id,status){ await guard(async()=>{ await API.adminArticleUpdate(id,{status}); toast(status==='published'?'Published':'Taken down',status==='published'?'The post is live on the site.':'The post is no longer on the site.','success'); }); renderAdminArticles(document.getElementById('adm_body')); }
async function admArticleSave(){ const A=state.art||{}, v=id=>((document.getElementById(id)||{}).value||'').trim(), msg=document.getElementById('ae_msg');
  const data={title:v('ae_title'),description:v('ae_desc'),body:v('ae_body'),status:v('ae_status')}; if(v('ae_slug')) data.slug=v('ae_slug');
  if(data.title.length<5||data.description.length<20||data.body.length<50){ msg.style.color='var(--neg,#bd352a)'; msg.textContent='Add a title, a description of at least 20 characters and the article.'; return; }
  btnBusy('ae_btn',true,'Saving…');
  try{ if(A.edit==='new'){ data.kind=v('ae_kind')||'blog'; if(data.status==='unpublished') data.status='draft'; await API.adminArticleCreate(data); } else await API.adminArticleUpdate(A.edit,data);
    A.edit=null; toast('Saved',data.status==='published'?'The post is live on the site.':'Saved, not public.','success'); renderAdminArticles(document.getElementById('adm_body')); }
  catch(e){ btnBusy('ae_btn',false); msg.style.color='var(--neg,#bd352a)'; msg.textContent=(e.data&&e.data.error)||e.message||'Couldn\'t save.'; } }
async function admArticleGenerate(){ const v=id=>((document.getElementById(id)||{}).value||'').trim(), msg=document.getElementById('ag_msg');
  const data={kind:v('ag_kind')||'blog',publish:!!(document.getElementById('ag_pub')||{}).checked}; if(v('ag_topic')) data.topicKey=v('ag_topic'); if(v('ag_notes')) data.notes=v('ag_notes');
  btnBusy('ag_btn',true,'Writing…'); msg.style.color=''; msg.textContent='Writing and checking the post. This takes a minute or two.';
  try{ const r=await API.adminArticleGenerate(data); toast(r.status==='published'?'Published':'Draft ready',r.title,'success'); state.art.edit=r.status==='published'?null:r.id; renderAdminArticles(document.getElementById('adm_body')); }
  catch(e){ btnBusy('ag_btn',false); msg.style.color='var(--neg,#bd352a)'; msg.textContent=(e.data&&e.data.error)||e.message||'Couldn\'t write the post.'; } }
async function admIndexNowSendAll(){ const msg=document.getElementById('ix_msg'); btnBusy('ix_btn',true,'Sending…');
  try{ const r=await API.adminIndexNowSendAll(); btnBusy('ix_btn',false); if(msg){ msg.style.color=''; msg.textContent=`Sent ${r.sent} page${r.sent===1?'':'s'} to Bing just now. Bing usually picks them up within a day or two.`; } toast('Sent to Bing',`${r.sent} pages`,'success'); }
  catch(e){ btnBusy('ix_btn',false); if(msg){ msg.style.color='var(--neg,#bd352a)'; msg.textContent=(e.data&&e.data.error)||e.message||'Couldn\'t send the pages.'; } } }
window.admIndexNowSendAll=admIndexNowSendAll; window.renderAdminArticles=renderAdminArticles; window.admArticleNew=admArticleNew; window.admArticleStatus=admArticleStatus; window.admArticleSave=admArticleSave; window.admArticleGenerate=admArticleGenerate;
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
// Accounts made twice with the same email in different capitals (before sign-up
// matched emails ignoring case). Read-only, so the team can decide what to keep.
// A test login for reviewers (for example Razorpay's website check): a normal
// Free account whose email counts as confirmed, so it signs in with no code.
function testLoginCard(){ return `<div class="card mb3"><div class="section-row">${ic('key','ico-sm')}<span class="card-title">Test login for reviewers</span></div>
  <div class="txs muted3 mb2">Makes a normal Free account that signs in straight away, with no email code. Give its email and password to a reviewer, such as Razorpay. It is never an admin. If the test login already exists, this sets the password you type here and confirms its email.</div>
  <form onsubmit="event.preventDefault();doTestLogin()" novalidate><div class="flex ac gap2 wrap-f" style="align-items:flex-end">
    <div style="flex:1;min-width:200px"><label class="fl" for="tl_email">Email</label><input id="tl_email" type="email" autocomplete="off" value="razorpay-review@sociopostai.com"></div>
    <div style="width:160px"><label class="fl" for="tl_name">Name</label><input id="tl_name" autocomplete="off" value="Razorpay review"></div>
    <div style="flex:1;min-width:180px"><label class="fl" for="tl_pw">Password</label><input id="tl_pw" type="password" autocomplete="new-password" placeholder="At least 8 characters"></div>
    <button id="tl_btn" type="submit" class="btn btn-primary">Create or update test login</button></div>
  <div id="tl_msg" class="txs mt2" role="status"></div></form></div>`; }
async function doTestLogin(){ const v=id=>(document.getElementById(id)||{}).value||''; const msg=document.getElementById('tl_msg');
  const email=v('tl_email').trim(), name=v('tl_name').trim()||'Reviewer', password=v('tl_pw');
  if(!email||!password){ msg.style.color='var(--neg,#bd352a)'; msg.textContent='Enter an email and a password.'; return; }
  btnBusy('tl_btn',true,'Creating…');
  try{ const r=await API.adminTestLogin({email,name,password}); document.getElementById('tl_pw').value='';
    msg.style.color='var(--pos,#1c7c4a)'; msg.textContent=`${r.updated?'Test login updated':'Test login ready'}: ${r.email}. It signs in at sociopostai.com/app with the password you just typed, no code needed.`;
    try{ state.admin.users=await API.adminUsers(); }catch(_){} }
  catch(e){ msg.style.color='var(--neg,#bd352a)'; msg.textContent=(e.data&&e.data.error)||e.message||"Couldn't create the test login."; }
  btnBusy('tl_btn',false); }
window.doTestLogin=doTestLogin;
async function renderAdminDupes(){ const box=document.getElementById('adm_dupes'); if(!box)return;
  let groups; try{ groups=await API.adminDuplicates(); }catch(e){ box.innerHTML=''; return; }
  if(!groups.length){ box.innerHTML=`<div class="note mb3">${ic('checkCircle')}<span>No accounts share an email in different capitals.</span></div>`; return; }
  const ws=w=>`${esc(w.name)}: ${esc(w.lifetime||w.plan||'Free')}, ${w.posts} post${w.posts===1?'':'s'}, ${w.socialAccounts} connected`;
  box.innerHTML=`<div class="card mb3"><div class="section-row">${ic('alert','ico-sm')}<span class="card-title">${groups.length} email${groups.length===1?'':'s'} with more than one account</span></div>
    <div class="txs muted3 mb2">These were made before sign-up matched emails ignoring capitals. Log-in now uses the account whose email matches exactly, or else the oldest. Nothing here is changed automatically.</div>
    ${groups.map(g=>`<div style="padding:10px 0;border-top:1px solid var(--line)"><div class="tsm fsb mb2">${esc(g.email)}</div>${g.accounts.map((a,i)=>`<div class="txs" style="padding:3px 0"><span class="mono">${esc(a.email)}</span> · ${esc(a.name||'no name')} · joined ${new Date(a.createdAt).toLocaleDateString()}${a.emailVerified?' · confirmed':' · not confirmed'}${a.google?' · Google':''}${a.role==='ADMIN'?' · admin':''}${i===0?' · oldest':''}<div class="muted3">${a.workspaces.map(ws).join(' · ')||'no workspace'}</div></div>`).join('')}</div>`).join('')}
  </div>`; }
async function admSupportHandled(id,handled){ await guard(async()=>{ await API.adminSupportHandled(id,handled); }); renderAdminSupport(document.getElementById('adm_body')); }
window.admSupportHandled=admSupportHandled;
state.admTrafficDays = state.admTrafficDays || 14;
async function admSetDays(d){ state.admTrafficDays=d==='24h'?'24h':(Number(d)||14); state.admTrafficDay=null; renderAdminTraffic(document.getElementById('adm_body')); }
// One calendar day in the admin's own time zone (YYYY-MM-DD), shown hour by hour.
function admDayRange(day){ const [y,m,d]=String(day).split('-').map(Number); const from=new Date(y,m-1,d); const to=new Date(y,m-1,d+1); return {from:from.toISOString(),to:to.toISOString()}; }
function admLocalDay(dt){ const x=dt||new Date(); return `${x.getFullYear()}-${String(x.getMonth()+1).padStart(2,'0')}-${String(x.getDate()).padStart(2,'0')}`; }
function admSetDay(v){ if(!v)return; if(v>admLocalDay())v=admLocalDay(); state.admTrafficDay=v; renderAdminTraffic(document.getElementById('adm_body')); }
function admShiftDay(n){ const [y,m,d]=String(state.admTrafficDay||admLocalDay()).split('-').map(Number); admSetDay(admLocalDay(new Date(y,m-1,d+n))); }
window.admSetDay=admSetDay; window.admShiftDay=admShiftDay; window.admSetDays=admSetDays;
state.admAn = state.admAn || 'overview';
function admAnNav(){ return `<div class="flex ac gap2 mb3 wrap-f">${[['overview','chart','Traffic'],['people','users','People'],['funnel','target','Funnel'],['returning','refresh','Active & returning']].map(([k,i,l])=>`<button class="btn btn-sm ${state.admAn===k?'btn-primary':'btn-secondary'}" onclick="admAnGo('${k}')">${ic(i,'ico-sm')} ${l}</button>`).join('')}<span class="txs muted3" style="margin-left:auto">Admins are never tracked or counted.</span></div>`; }
function admAnGo(k){ state.admAn=k; state.admPerson=null; renderAdminTraffic(document.getElementById('adm_body')); }
window.admAnGo=admAnGo;
async function renderAdminTraffic(box){ if(!box)return;
  if(state.admAn==='people') return renderAdminPeople(box);
  if(state.admAn==='funnel') return renderAdminFunnel(box);
  if(state.admAn==='returning') return renderAdminReturning(box);
  box.innerHTML=admAnNav()+comingSoon('chart','Loading analytics…','');
  const range=state.admTrafficDay?admDayRange(state.admTrafficDay):state.admTrafficDays==='24h'?{hours:24}:{days:state.admTrafficDays};
  const a=await API.adminAnalytics(range).catch(()=>null);
  if(!a){ box.innerHTML=admAnNav()+comingSoon('chart','No analytics yet','Visitor and click data will appear here once there is traffic.'); return; }
  const t=a.totals||{}; const series=a.series||[];
  const maxPv=Math.max(1,...series.map(s=>s.pageviews));
  const hourly=!!a.hourly;
  const when=d=>hourly?new Date(d).toLocaleString(undefined,state.admTrafficDay?{hour:'numeric',minute:'2-digit'}:{weekday:'short',hour:'numeric',minute:'2-digit'}):new Date(d).toLocaleDateString(undefined,{month:'short',day:'numeric'});
  const bars=series.map(s=>{const h=Math.round((s.pageviews/maxPv)*100);return `<div class="abar" title="${when(s.date)}: ${s.pageviews} views · ${s.visitors} visitors · ${s.signups} signups"><div class="abar-fill" style="height:${h}%"></div></div>`;}).join('');
  const axis=hourly?`<div style="display:flex;gap:3px;margin-top:4px">${series.map((s,i)=>`<div class="txs muted3" style="flex:1;text-align:center;white-space:nowrap;overflow:visible">${i%3===0?new Date(s.date).toLocaleTimeString(undefined,{hour:'numeric'}):''}</div>`).join('')}</div>`:'';
  const dayName=state.admTrafficDay?new Date(admDayRange(state.admTrafficDay).from).toLocaleDateString(undefined,{weekday:'short',month:'short',day:'numeric',year:'numeric'}):'';
  const chartTitle=state.admTrafficDay?`Pageviews by hour · ${dayName}`:hourly?'Pageviews by hour · last 24 hours':`Pageviews · last ${a.days} days`;
  const tiles=[['eye','Visitors',t.visitors],['chart','Pageviews',t.pageviews],['cursor','Clicks',t.clicks],['users','Signups',t.signups],['layers','Total users',t.totalUsers]];
  const list=(title,icon,rows,keyName)=>`<div class="card"><div class="section-row">${ic(icon,'ico-sm')}<span class="card-title">${title}</span></div>${rows&&rows.length?`<div class="tw"><table><tbody>${rows.map(r=>`<tr><td class="tsm" style="max-width:230px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap">${esc(String(r[keyName]||'—'))}</td><td class="txs muted mono" style="text-align:right">${r.count}</td></tr>`).join('')}</tbody></table></div>`:`<div class="txs muted3" style="padding:6px 0">No data yet.</div>`}</div>`;
  let regionNames; try{regionNames=new Intl.DisplayNames(['en'],{type:'region'});}catch(e){}
  const cflag=cc=>cc&&cc.length===2?String.fromCodePoint(...[...cc.toUpperCase()].map(c=>0x1f1e6+c.charCodeAt(0)-65)):'🌐';
  const cname=cc=>!cc?'Unknown':((regionNames&&regionNames.of(cc))||cc);
  const countryRows=(a.countries||[]).map(c=>({name:(cflag(c.country)+' '+cname(c.country)).trim(),count:c.count}));
  const signups=a.recentSignups||[];
  box.innerHTML=admAnNav()+`
    <div class="flex ac gap2 mb3 wrap-f" style="justify-content:flex-end">${[['24h','24 hours'],[7,'7d'],[14,'14d'],[30,'30d'],[90,'90d']].map(([d,l])=>`<button class="btn btn-sm ${!state.admTrafficDay&&state.admTrafficDays===d?'btn-primary':'btn-secondary'}" onclick="admSetDays('${d}')">${l}</button>`).join('')}
      <span class="flex ac gap2" style="margin-left:6px">${state.admTrafficDay?`<button class="btn btn-sm btn-secondary" aria-label="Day before" onclick="admShiftDay(-1)">‹</button>`:''}<label class="txs muted" for="adm_day">One day</label><input id="adm_day" type="date" style="width:auto" max="${admLocalDay()}" value="${state.admTrafficDay||''}" onchange="admSetDay(this.value)">${state.admTrafficDay&&state.admTrafficDay<admLocalDay()?`<button class="btn btn-sm btn-secondary" aria-label="Day after" onclick="admShiftDay(1)">›</button>`:''}</span></div>
    <div class="stat-row">${tiles.map(([i,l,n])=>`<div class="stat"><div class="stat-top">${ic(i,'ico-sm')}<span class="stat-label">${l}</span></div><div class="stat-val">${fmt(n||0)}</div></div>`).join('')}</div>
    <div class="card mb3"><div class="section-row">${ic('chart','ico-sm')}<span class="card-title">${chartTitle}</span></div><div class="achart">${bars}</div>${axis}</div>
    <div class="g-auto mb3" style="align-items:start">${list('Top pages','eye',a.topPages,'path')}${list('Most clicked','cursor',a.topClicks,'label')}${list('Referrers','target',a.referrers,'ref')}${list('Top countries','globe',countryRows,'name')}</div>
    <div class="card"><div class="section-row">${ic('users','ico-sm')}<span class="card-title">Recent signups</span><span class="badge b-gray" style="margin-left:auto">${signups.length}</span></div>
      <div class="tw"><table><thead><tr><th>Email</th><th>Name</th><th>Role</th><th>Joined</th></tr></thead><tbody>${signups.length?signups.map(u=>`<tr style="cursor:pointer" onclick="admOpenPerson('${esc(u.id)}')" title="See what this person did"><td><div class="flex ac gap3"><span class="avatar avatar-sm">${esc((u.email||'?')[0]).toUpperCase()}</span><span class="tsm fsb">${esc(u.email)}</span></div></td><td class="tsm">${esc(u.name||'—')}</td><td>${String(u.role||'').toLowerCase()==='admin'?'<span class="badge b-accent"><span class="dot"></span>admin</span>':'<span class="badge b-gray"><span class="dot"></span>user</span>'}</td><td class="txs muted mono">${new Date(u.createdAt).toLocaleDateString()}</td></tr>`).join(''):`<tr><td colspan="4" class="muted">No signups in this period.</td></tr>`}</tbody></table></div>
    </div>`;
}
// ---------- admin: what each person does (admins are never tracked) ----------
function admAgo(d){ if(!d)return 'never'; const ms=Date.now()-new Date(d).getTime(); const m=Math.round(ms/60000); if(m<1)return 'just now'; if(m<60)return m+' min ago'; const h=Math.round(m/60); if(h<24)return h+' h ago'; const dd=Math.round(h/24); if(dd<31)return dd+' day'+(dd===1?'':'s')+' ago'; return new Date(d).toLocaleDateString(); }
function admPage(path){ const p=String(path||''); const i=p.indexOf('#'); if(p.indexOf('/app')===0){ const r=i>=0?p.slice(i+1):'dashboard'; return 'App · '+(r?r.charAt(0).toUpperCase()+r.slice(1):'Dashboard'); } if(p===''||p==='/')return 'Home page'; return p; }
function admEventText(e){ if(e.type==='pageview')return 'Viewed '+esc(admPage(e.path)); if(e.type==='click')return 'Clicked “'+esc(e.label||'')+'”'+(e.path?` <span class="muted3">on ${esc(admPage(e.path))}</span>`:''); if(e.type==='signup')return 'Signed up'; return esc(e.label||e.type); }
async function admOpenPerson(id){ state.adminTab='traffic'; state.admAn='people'; state.admPerson=id; if(document.getElementById('adm_body')) renderAdminTraffic(document.getElementById('adm_body')); else render(); }
window.admOpenPerson=admOpenPerson;
function admPeopleSearch(v){ state.admPeopleQ=v; clearTimeout(state._admPq); state._admPq=setTimeout(()=>renderAdminPeople(document.getElementById('adm_body')),300); }
window.admPeopleSearch=admPeopleSearch;
async function renderAdminPeople(box){ if(!box)return;
  if(state.admPerson) return renderAdminPerson(box,state.admPerson);
  const q=state.admPeopleQ||'';
  if(!document.getElementById('adm_pq')) box.innerHTML=admAnNav()+`<div class="flex ac gap2 mb3"><input id="adm_pq" type="search" placeholder="Search by email or name" value="${esc(q)}" oninput="admPeopleSearch(this.value)" style="max-width:320px"></div><div id="adm_plist">${comingSoon('users','Loading people…','')}</div>`;
  const list=document.getElementById('adm_plist'); if(!list)return;
  let rows; try{ rows=await API.adminPeople(q); }catch(e){ list.innerHTML=comingSoon('users',"Couldn't load people",e.message||'Try again in a moment.'); return; }
  const yes=(b,t)=>b?`<span class="badge b-pos"><span class="dot"></span>${t}</span>`:'<span class="muted3">—</span>';
  list.innerHTML=`<div class="txs muted3 mb2">${rows.length} ${rows.length===1?'person':'people'}${q?` matching “${esc(q)}”`:''}, most recently active first. Open someone to see everything they did.</div>
    <div class="tw"><table><thead><tr><th>Person</th><th>Last seen</th><th>Active days (30d)</th><th>Networks</th><th>Posts</th><th>Published</th><th>Plan</th><th>Paid</th></tr></thead><tbody>${rows.length?rows.map(u=>`<tr style="cursor:pointer" onclick="admOpenPerson('${esc(u.id)}')"><td><div class="flex ac gap3"><span class="avatar avatar-sm">${esc((u.email||'?')[0]).toUpperCase()}</span><div><div class="tsm fsb">${esc(u.email)}</div><div class="txs muted3">${esc(u.name||'')}${u.name?' · ':''}joined ${new Date(u.joined).toLocaleDateString()}${u.confirmed?'':' · email not confirmed'}</div></div></div></td><td class="txs muted">${admAgo(u.lastSeen)}</td><td class="tsm mono">${u.activeDays30}</td><td class="tsm mono">${u.networks}</td><td class="tsm mono">${u.posts}</td><td class="tsm mono">${u.published}</td><td class="tsm">${esc(u.plan)}</td><td>${yes(u.paid,'paid')}</td></tr>`).join(''):`<tr><td colspan="8" class="muted">No people yet.</td></tr>`}</tbody></table></div>`;
}
async function renderAdminPerson(box,id){ box.innerHTML=admAnNav()+comingSoon('users','Loading…','');
  let p; try{ p=await API.adminPerson(id); }catch(e){ box.innerHTML=admAnNav()+`<button class="btn btn-secondary btn-sm mb3" onclick="admAnGo('people')">← All people</button>`+comingSoon('users',"Couldn't load this person",e.message||''); return; }
  const u=p.user, st=p.stats||{};
  const tiles=[['clock','Last seen',admAgo(st.lastSeen)],['calendar','Active days',fmt(st.activeDays||0)],['eye','Pages viewed',fmt(st.pageviews||0)],['at','Networks',fmt(st.networks||0)],['edit','Posts',fmt(st.posts||0)],['send','Published',fmt(st.published||0)]];
  const ms=(p.milestones||[]).map(m=>`<div class="flex ac gap3" style="padding:7px 0;border-top:1px solid var(--line)"><span style="width:18px;display:inline-flex">${m.at?ic('checkCircle','ico-sm'):`<span class="muted3">${ic('clock','ico-sm')}</span>`}</span><span class="tsm ${m.at?'fsb':'muted'}" style="flex:1">${esc(m.label)}</span><span class="txs muted mono">${m.at?new Date(m.at).toLocaleString():'not yet'}</span></div>`).join('');
  const money=(a,c)=>((a||0)/100).toLocaleString('en-US',{style:'currency',currency:c||'USD'});
  const tl=p.timeline||[]; let lastDay='';
  const rows=tl.map(e=>{ const d=new Date(e.at); const day=d.toLocaleDateString(undefined,{weekday:'short',month:'short',day:'numeric'}); const head=day!==lastDay?`<div class="txs fsb muted" style="padding:10px 0 4px">${day}</div>`:''; lastDay=day; return head+`<div class="flex ac gap3" style="padding:4px 0"><span class="txs muted mono" style="width:52px">${d.toLocaleTimeString(undefined,{hour:'2-digit',minute:'2-digit'})}</span><span class="tsm">${admEventText(e)}</span></div>`; }).join('');
  box.innerHTML=admAnNav()+`<button class="btn btn-secondary btn-sm mb3" onclick="admAnGo('people')">← All people</button>
    <div class="card mb3"><div class="flex ac gap3"><span class="avatar">${esc((u.email||'?')[0]).toUpperCase()}</span><div style="flex:1"><div class="fsb">${esc(u.email)}</div><div class="txs muted3">${esc(u.name||'No name')} · joined ${new Date(u.joined).toLocaleDateString()} · ${u.confirmed?'email confirmed':'email not confirmed'}${u.google?' · Google sign-in':''}</div></div><div class="txs muted" style="text-align:right">${(u.workspaces||[]).map(w=>`${esc(w.name)}: <b>${esc(w.plan)}</b>`).join('<br>')}</div></div></div>
    <div class="stat-row">${tiles.map(([i,l,n])=>`<div class="stat"><div class="stat-top">${ic(i,'ico-sm')}<span class="stat-label">${l}</span></div><div class="stat-val">${n}</div></div>`).join('')}</div>
    <div class="g-auto mb3" style="align-items:start">
      <div class="card"><div class="section-row">${ic('target','ico-sm')}<span class="card-title">Journey</span></div>${ms}</div>
      <div class="card"><div class="section-row">${ic('globe','ico-sm')}<span class="card-title">Where they came from</span></div>
        <div class="tsm" style="padding:4px 0">Came from: <b>${esc(p.acquisition&&p.acquisition.referrer||'Direct or unknown')}</b></div>
        <div class="tsm" style="padding:4px 0">First page: <b>${esc(admPage(p.acquisition&&p.acquisition.landingPage))}</b></div>
        <div class="tsm" style="padding:4px 0">Device: <b>${esc(p.device.device)} · ${esc(p.device.os)} · ${esc(p.device.browser)}</b></div>
        ${(p.networks||[]).length?`<div class="txs muted3 mt2">Networks: ${p.networks.map(n=>`${esc(n.platform)} (${esc(n.handle)}${n.status!=='connected'?', '+esc(n.status):''})`).join(', ')}</div>`:''}
        ${(p.payments||[]).length?`<div class="txs muted3 mt2">Payments: ${p.payments.map(x=>`${money(x.amount,x.currency)} ${esc(x.plan||x.kind||'')} on ${new Date(x.at).toLocaleDateString()}${x.status!=='active'?' ('+esc(x.status)+')':''}`).join(', ')}</div>`:''}
      </div>
    </div>
    <div class="card"><div class="section-row">${ic('clock','ico-sm')}<span class="card-title">Activity</span><span class="badge b-gray" style="margin-left:auto">${tl.length} latest</span></div>${tl.length?rows:'<div class="txs muted3" style="padding:6px 0">No visits recorded yet. Activity shows here from their next visit.</div>'}</div>`;
}
state.admFunnelDays = state.admFunnelDays || 30;
function admFunnelDays(d){ state.admFunnelDays=Number(d)||30; renderAdminFunnel(document.getElementById('adm_body')); }
window.admFunnelDays=admFunnelDays;
async function renderAdminFunnel(box){ if(!box)return; box.innerHTML=admAnNav()+comingSoon('target','Loading funnel…','');
  let f; try{ f=await API.adminFunnel(state.admFunnelDays); }catch(e){ box.innerHTML=admAnNav()+comingSoon('target',"Couldn't load the funnel",e.message||''); return; }
  const steps=f.steps||[]; const max=Math.max(1,...steps.map(s=>s.count));
  box.innerHTML=admAnNav()+`<div class="flex ac gap2 mb3" style="justify-content:flex-end">${[7,30,90,365].map(d=>`<button class="btn btn-sm ${state.admFunnelDays===d?'btn-primary':'btn-secondary'}" onclick="admFunnelDays(${d})">${d}d</button>`).join('')}</div>
    <div class="card"><div class="section-row">${ic('target','ico-sm')}<span class="card-title">From visit to paid · last ${f.days} days</span></div>
    <div class="txs muted3 mb2">Visitors are everyone who opened the site. Every later step counts the people who signed up in this period and how far each one has got so far.</div>
    ${steps.map((s,i)=>`<div style="padding:8px 0;border-top:1px solid var(--line)"><div class="flex ac gap2 mb1"><span class="tsm fsb" style="flex:1">${i+1}. ${esc(s.label)}</span><span class="tsm mono fsb">${fmt(s.count)}</span><span class="txs muted mono" style="width:150px;text-align:right">${i===0?'':`${s.fromPrev}% of step ${i} · ${s.fromFirst}% overall`}</span></div><div style="height:8px;background:var(--surface-2);border-radius:4px;overflow:hidden"><div style="height:100%;width:${Math.max(s.count?2:0,Math.round(s.count/max*100))}%;background:var(--accent)"></div></div></div>`).join('')}
    </div>`;
}
async function renderAdminReturning(box){ if(!box)return; box.innerHTML=admAnNav()+comingSoon('refresh','Loading…','');
  let g; try{ g=await API.adminEngagement(); }catch(e){ box.innerHTML=admAnNav()+comingSoon('refresh',"Couldn't load active users",e.message||''); return; }
  const a=g.active||{}; const daily=g.daily||[]; const max=Math.max(1,...daily.map(d=>d.users));
  const bars=daily.map(d=>`<div class="abar" title="${new Date(d.date).toLocaleDateString(undefined,{month:'short',day:'numeric'})}: ${d.users} active"><div class="abar-fill" style="height:${Math.round(d.users/max*100)}%"></div></div>`).join('');
  const cell=v=>v===null?'<td class="txs muted3" style="text-align:center">·</td>':`<td class="txs mono" style="text-align:center;background:color-mix(in srgb, var(--accent) ${Math.round(v*0.6)}%, transparent)">${v}%</td>`;
  const ret=g.retention||[];
  box.innerHTML=admAnNav()+`<div class="stat-row">${[['users','Active today',a.today],['calendar','Active this week',a.week],['chart','Active this month',a.month],['refresh','Of this month\'s users, active this week',a.month?Math.round(a.week/a.month*100)+'%':'—']].map(([i,l,n])=>`<div class="stat"><div class="stat-top">${ic(i,'ico-sm')}<span class="stat-label">${l}</span></div><div class="stat-val">${typeof n==='number'?fmt(n):n}</div></div>`).join('')}</div>
    <div class="card mb3"><div class="section-row">${ic('chart','ico-sm')}<span class="card-title">Signed-in people active each day · last 30 days</span></div><div class="achart">${bars}</div></div>
    <div class="card"><div class="section-row">${ic('refresh','ico-sm')}<span class="card-title">Who comes back</span></div>
    <div class="txs muted3 mb2">Each row is the people who signed up in one week. Each column shows the share who used SocioPost again that many weeks later.</div>
    <div class="tw"><table><thead><tr><th>Signed up week of</th><th>People</th>${[1,2,3,4,5,6].map(k=>`<th style="text-align:center">Week ${k}</th>`).join('')}</tr></thead><tbody>${ret.map(r=>`<tr><td class="tsm">${new Date(r.week).toLocaleDateString(undefined,{month:'short',day:'numeric'})}</td><td class="tsm mono">${r.users}</td>${r.users?r.weeks.map(cell).join(''):r.weeks.map(()=>'<td class="txs muted3" style="text-align:center">—</td>').join('')}</tr>`).join('')}</tbody></table></div></div>`;
}
async function doGenCodes(){ await guard(async()=>{ const r=await API.adminGenCodes({tierKey:document.getElementById('adm_tier').value,count:Number(document.getElementById('adm_count').value)||1}); const g=document.getElementById('adm_gen'); if(g)g.textContent=`Generated ${r.created}. Sample: ${(r.sample||[]).join(', ')}`; loadAdmin(); }); }
async function doRevokeCode(id){ if(!confirm('Revoke this code? Anyone who redeemed it loses lifetime access.'))return; await guard(async()=>{ await API.adminRevokeCode(id); toast('Code revoked','It can no longer be used.','success'); loadAdmin(); }); }

// ---------- modals ----------
document.addEventListener('keydown',e=>{ if(e.key==='Escape'&&state.modal) closeModal(); });
function closeModal(){ state.modal=null; const m=document.getElementById('modal-root'); if(m)m.remove(); }
function renderModal(){ const ex=document.getElementById('modal-root'); if(ex)ex.remove(); if(!state.modal)return; const d=document.createElement('div'); d.id='modal-root'; d.innerHTML=state.modal==='connect'?ConnectModal():state.modal==='pick'?PickModal():state.modal==='upgrade'?UpgradeModal():state.modal==='review'?ReviewModal():state.modal==='redeem'?RedeemModal():state.modal==='auto'?AutoModal():state.modal==='success'?SuccessModal():''; document.body.appendChild(d); if(state.modal==='connect')renderConnectFields(); }
function ConnectModal(){ const ready=state.platforms.filter(p=>connectKind(p.key)==='manual'&&CONNECT_SPECS[p.key]); return `<div class="overlay" onclick="if(event.target===this)closeModal()"><div class="modal">
  <div class="mh"><span class="mt">Connect a network</span><button class="iconbtn" aria-label="Close" onclick="closeModal()">${ic('x')}</button></div>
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
  <div class="mh"><span class="mt">Choose where to post on ${esc(platName(d.platformKey))}</span><button class="iconbtn" aria-label="Close" onclick="closeModal()">${ic('x')}</button></div>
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
function UpgradeModal(){ const paid=state.plans.filter(p=>p.monthlyPrice>0); const live=!!state.payCfg.paymentsEnabled; const hasAnnual=paid.some(p=>p.annualPrice>0); const iv=hasAnnual?upgradeInterval:'monthly'; const india=live&&inINR(); return `<div class="overlay" onclick="if(event.target===this)closeModal()"><div class="modal">
  <div class="mh"><span class="mt">${esc(upgradeMsg)}</span><button class="iconbtn" aria-label="Close" onclick="closeModal()">${ic('x')}</button></div>
  <div class="mb"><div class="note mb3">${ic('bolt')}<span>${!live?"You've used this allowance. Billing opens at launch — for now, redeem an AppSumo code or contact us for early access.":india?'Pick a plan and pay in rupees with UPI, a card or netbanking through Razorpay. Each payment covers one month or one year and never charges you again by itself; we remind you before it ends. Changed your mind? You get a full refund within 7 days, no questions asked.':'Pick a plan. It turns on as soon as your PayPal payment goes through, then renews automatically every month or year until you cancel in Settings → Plan & billing. Changed your mind? You get a full refund within 7 days, no questions asked.'}</span></div>
    ${live&&hasAnnual?`<div class="flex ac gap2 mb3"><button class="btn btn-sm ${iv==='monthly'?'btn-primary':'btn-secondary'}" onclick="setUpgradeInterval('monthly')">Monthly</button><button class="btn btn-sm ${iv==='annual'?'btn-primary':'btn-secondary'}" onclick="setUpgradeInterval('annual')">Yearly · 2 months free</button></div>`:''}
    ${paid.map(p=>{ const annual=iv==='annual'&&p.annualPrice>0; const price=planPrice(p,iv); const rp=india?planPriceInr(p,iv):null; const label=rp?inr(rp):'$'+(price/100).toFixed(0); return `<div class="flex ac" style="justify-content:space-between;padding:9px 0;border-top:1px solid var(--line);gap:10px"><div><div class="tsm fsb">${esc(p.name)}</div><div class="txs muted3">${p.adaptivePosts>=100000?'unlimited posting':p.adaptivePosts+' posts'} · ${p.maxAccounts} account${p.maxAccounts===1?'':'s'}${p.maxAccountsPerPost&&p.maxAccountsPerPost<p.maxAccounts?', '+p.maxAccountsPerPost+' per post':''}${p.maxPostChars?' · '+p.maxPostChars+' characters per post':''}</div></div><div class="flex ac gap2"><span style="text-align:right"><span class="mono fb">${label}${annual?'/yr':'/mo'}</span>${live?`<span class="txs muted3" style="display:block">${rp?(annual?'pays for 1 year, no auto-charge':'pays for 1 month, no auto-charge'):'renews automatically, cancel anytime'}</span>`:''}</span>${live?`<button class="btn btn-primary btn-sm" onclick="payPlan('${p.key}','${esc(String(p.name||'').replace(/['\\]/g,''))}',${price},'${annual?'annual':'monthly'}')">Choose</button>`:''}</div></div>`; }).join('')}
    ${live&&rzpReady()?`<div class="txs muted3" style="padding:10px 0 0;border-top:1px solid var(--line);margin-top:4px">${india?`Prices in rupees for India. <a class="link" onclick="switchUpgradeRegion('intl')" style="cursor:pointer;text-decoration:underline">Not in India? See US dollar prices</a>`:`Paying from India? <a class="link" onclick="switchUpgradeRegion('in')" style="cursor:pointer;text-decoration:underline">See prices in rupees and pay with UPI</a>`}</div>`:''}
    <div class="flex ac" style="justify-content:space-between;padding:11px 0 0;border-top:1px solid var(--line);margin-top:4px"><span class="tsm muted">Not sure which plan?</span><button class="btn btn-secondary btn-sm" onclick="contactUs()">${ic('message','ico-sm')} Contact us</button></div>
  </div></div></div>`; }

// ---------- In-app subscription checkout (Razorpay India / PayPal + Google Pay global) ----------
let PAY_PLAN=null;
function inAppPayModal(){
  let m=document.getElementById('appPay'); if(m) return m;
  m=document.createElement('div'); m.id='appPay';
  m.innerHTML=`<div class="overlay" onclick="if(event.target===this)closeAppPay()"><div class="modal" style="max-width:380px">
    <div class="mh"><span class="mt" id="apTitle">Checkout</span><button class="iconbtn" aria-label="Close" onclick="closeAppPay()">${ic('x')}</button></div>
    <div class="mb">
      <div class="fb" id="apAmt" style="color:var(--accent,#1f45ff);margin-bottom:12px"></div>
      <button id="apRzp" class="btn btn-primary btn-full">Pay with card / UPI / Google Pay</button>
      <div id="apOr" class="flex ac" style="gap:10px;margin:14px 0 10px;color:var(--muted3,#8a8d96);font-size:12px"><span style="flex:1;height:1px;background:var(--line)"></span>or pay internationally<span style="flex:1;height:1px;background:var(--line)"></span></div>
      <div id="apPaypal"></div><div id="apGpay" style="margin-top:8px"></div>
      <div id="apRenew" style="font-size:12px;color:var(--muted3,#8a8d96);text-align:center;margin-top:8px"></div>
      <div id="apMsg" style="min-height:18px;font-size:13px;text-align:center;margin-top:10px"></div>
      <div id="apSwitch" style="font-size:12px;color:var(--muted3,#8a8d96);text-align:center;margin-top:6px"></div>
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
  const p=(state.plans||[]).find(x=>x.key===planKey);
  const rupees=p?planPriceInr(p,interval):(planKey==='test_dollar'?9900:null);
  // Buyers in India pay in rupees with Razorpay, unless this plan already renews through PayPal.
  const india=inINR()&&!!rupees&&!(b.state==='renews'&&b.planKey===planKey);
  const rzp=document.getElementById('apRzp'), pp=document.getElementById('apPaypal'), gp=document.getElementById('apGpay');
  pp.innerHTML=''; gp.innerHTML=''; apMsg('');
  document.getElementById('apOr').style.display='none';
  const sw=document.getElementById('apSwitch');
  if(india){
    PAY_PLAN.rupees=rupees;
    document.getElementById('apAmt').textContent=inr(rupees)+(interval==='annual'?' for 1 year':' for 1 month');
    rzp.textContent=`Pay ${inr(rupees)} with UPI, card or netbanking`;
    rzp.style.display='block'; rzp.disabled=false; rzp.onclick=payPlanRazorpay;
    const ext=b.planKey===planKey&&b.paidThrough&&new Date(b.paidThrough).getTime()>Date.now();
    document.getElementById('apRenew').textContent=(ext?`This adds ${interval==='annual'?'a year':'a month'} after your current end date, ${fmtDay(b.paidThrough)}. `:'')+`Paid once through Razorpay. Nothing is charged again by itself; we remind you before it ends so you can pay for the next ${interval==='annual'?'year':'month'}.`+((b.state==='renews'||b.state==='payment_failed')&&b.planKey&&b.planKey!==planKey?` Your ${b.planName||'current'} plan stops renewing through PayPal.`:'');
    if(state.payCfg.razorpayTestMode) apMsg("Razorpay test mode: only testers see this, and no real money moves. Pay with Razorpay's test card or test UPI.");
    sw.innerHTML=`Not paying from India? <a class="link" onclick="setPayRegion('intl');payPlan(PAY_PLAN.planKey,PAY_PLAN.name,PAY_PLAN.priceCents,PAY_PLAN.interval)" style="cursor:pointer;text-decoration:underline">Pay in US dollars with PayPal</a>`;
    if(!window.Razorpay){ rzp.style.display='none'; apMsg("Razorpay couldn't load in this browser. An ad blocker or privacy setting may be blocking it. Turn it off for this site, or try another browser.",true); }
    return;
  }
  rzp.style.display='none';
  sw.innerHTML=rzpReady()&&p&&planPriceInr(p,interval)&&!(b.state==='renews'&&b.planKey===planKey)?`Paying from India? <a class="link" onclick="setPayRegion('in');payPlan(PAY_PLAN.planKey,PAY_PLAN.name,PAY_PLAN.priceCents,PAY_PLAN.interval)" style="cursor:pointer;text-decoration:underline">Pay ${inr(planPriceInr(p,interval))} with UPI instead</a>`:'';
  // Turning auto-renew on for the plan already paid for: first charge when that time runs out.
  const later=b.planKey===planKey&&b.state!=='renews'&&b.paidThrough&&new Date(b.paidThrough).getTime()>Date.now()+864e5;
  const switching=(b.state==='renews'||b.state==='payment_failed')&&b.planKey&&b.planKey!==planKey;
  document.getElementById('apAmt').textContent='$'+(priceCents/100).toFixed(0)+(interval==='annual'?' a year':' a month')+' · renews automatically, cancel anytime';
  document.getElementById('apRenew').textContent=later?`Your first payment is on ${fmtDay(b.paidThrough)}, when your paid time runs out. Cancel any time in Settings → Plan & billing.`
    :switching?(b.state==='payment_failed'?`Your new plan starts today. Your ${b.planName||'current'} plan's failed payment won't be tried again, so you're only charged for the new plan.`:`Your new plan starts today and your ${b.planName||'current'} plan stops renewing. Cancel any time in Settings → Plan & billing.`)
    :(b.state==='payment_failed'&&b.planKey===planKey)?`This pays for your plan now with the method you choose, and renews with it from then on. The payment that failed won't be tried again.`
    :`PayPal charges you every ${interval==='annual'?'year':'month'} until you cancel in Settings → Plan & billing.`;
  apMsg('Loading payment options…');
  const avail = window.SocioPay ? await window.SocioPay.available() : {paypal:false};
  apMsg('');
  if(!avail.paypal){ apMsg("Checkout isn't available right now. Please contact us and we'll sort it out.",true); return; }
  // Monthly and yearly plans renew through PayPal Subscriptions. (Google Pay
  // can't set up a renewing payment, so only the PayPal button shows here.)
  const subOpts={
    createSubscription: async()=>{ apMsg(''); try{ const r=await API.paypalSubscribe({planKey,interval}); if(!r.subscriptionId) throw new Error(r.error||"Couldn't start PayPal."); return r.subscriptionId; }catch(e){ apMsg(e.message||"Couldn't start PayPal.",true); throw new Error('no order'); } },
    onApprove: async(subId)=>{ await confirmPlanSub(subId); },
    onCancel: ()=>apMsg("Cancelled. You haven't been charged."),
    onError: (e)=>{ if(e&&e.message!=='no order') apMsg("PayPal didn't go through. Please try again.",true); },
  };
  const subShown=await window.SocioPay.renderPayPalSubscription(pp,subOpts);
  if(!subShown) apMsg("PayPal couldn't load in this browser. An ad blocker or privacy setting may be blocking it. Turn it off for this site, or try another browser.",true);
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
  const btn=document.getElementById('apRzp'); if(btn) btn.disabled=true;
  apMsg('Starting checkout…');
  try{
    const r=await API.checkout({kind:'subscription',planKey:PAY_PLAN.planKey,interval:PAY_PLAN.interval||'monthly'});
    if(!(r&&r.provider==='razorpay'&&r.orderId&&window.Razorpay)) throw new Error((r&&r.error)||"Couldn't start the Razorpay checkout. Please try again.");
    apMsg('');
    new window.Razorpay({ key:r.keyId, order_id:r.orderId, amount:r.amount, currency:r.currency, name:'SocioPost', description:r.name,
      prefill:{email:state.user&&state.user.email||''}, theme:{color:'#1f45ff'},
      handler:(resp)=>confirmRazorpay(resp),
      modal:{ ondismiss:()=>{ if(btn) btn.disabled=false; apMsg("Cancelled. You haven't been charged."); } },
    }).open();
  }catch(e){ if(btn) btn.disabled=false; apMsg((e.data&&e.data.error)||e.message||'Something went wrong.',true); }
}
// After paying in the Razorpay window: the server checks the payment with Razorpay
// and turns the plan on. The browser's word is never taken for it.
async function confirmRazorpay(resp){
  apMsg('Confirming your payment with Razorpay…');
  const body={orderId:resp.razorpay_order_id,paymentId:resp.razorpay_payment_id,signature:resp.razorpay_signature};
  for(let i=0;i<5;i++){
    let r; try{ r=await API.razorpayConfirm(body); }catch(e){ apMsg((e.data&&e.data.error)||"We couldn't confirm the payment yet. If Razorpay charged you, your plan turns on within a few minutes and your receipt is emailed.",true); return; }
    if(r&&r.ok){ await payPlanDone(); return; }
    await new Promise(res=>setTimeout(res,3000));
  }
  apMsg("Razorpay is still confirming your payment. Your plan turns on as soon as it does, and your receipt is emailed then. You can close this window.",false);
}
async function payPlanDone(renewsOn){
  // Entitlement is granted server-side; refresh credits/plan and confirm.
  try{ state.credits=await API.aiCredits(); const me=await API.me(); state.user=me.user; state.billing=await API.billingStatus(); }catch(_){}
  closeAppPay(); closeModal();
  const until=state.billing&&state.billing.paidWith==='razorpay'&&state.billing.paidThrough;
  toast('You’re upgraded!',`Your ${PAY_PLAN?PAY_PLAN.name:''} plan is now active.${renewsOn?` It renews automatically on ${fmtDay(renewsOn)}.`:until?` It's paid until ${fmtDay(until)}.`:''}`,'success');
  render();
}

// ---------- render ----------
const PAGES={dashboard:Dashboard,accounts:Accounts,compose:Compose,calendar:Calendar,scheduled:Scheduled,'ai-text':AIText,'ai-image':AIImage,media:Media,automations:Automations,profile:Profile};
const ASYNC_PAGES={analytics:Analytics,admin:Admin,brand:Brand};
function render(){ const root=document.getElementById('root'); if(!root||!state.user)return;
  let fn=PAGES[state.page]||ASYNC_PAGES[state.page]||Dashboard;
  const result=fn();
  const draw=(body)=>{ root.innerHTML=`<div class="app">${Sidebar()}${state.sidebarOpen?`<div class="nav-scrim" onclick="toggleSidebar()"></div>`:''}<div class="main">${RenewalBanner()}${body}</div></div>`; if(state.page==='analytics')loadAnalytics(); if(state.page==='admin')loadAdmin(); if(state.page==='brand')loadBrand(); if(state.page==='media')loadMedia(); if(state.page==='automations')loadAutomations(); if(state.page==='profile'&&state.profileTab==='billing'&&!isUnlimited())loadBilling(); };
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
let redeemPrefill='';
function redeemInApp(prefill){ redeemPrefill=typeof prefill==='string'?prefill:''; state.modal='redeem'; renderModal(); const i=document.getElementById('r_code'); if(i) i.focus(); }
function RedeemModal(){ return `<div class="overlay" onclick="if(event.target===this)closeModal()"><div class="modal" role="dialog" aria-modal="true" aria-labelledby="r_title" style="max-width:440px">
  <div class="mh"><span class="mt" id="r_title">Redeem a code</span><button class="iconbtn" aria-label="Close" onclick="closeModal()">${ic('x')}</button></div>
  <div class="mb"><form onsubmit="event.preventDefault();doRedeemInApp()" novalidate>
    <div class="fg"><label class="fl" for="r_code">Lifetime or AppSumo code</label><input id="r_code" autocomplete="off" autocapitalize="characters" spellcheck="false" placeholder="PRE-XXXXXXXXXX or AS-SOCIOPOST-XXXXXX" style="font-family:var(--mono);text-transform:uppercase" value="${esc(redeemPrefill)}"><div class="ferr" id="e_r_code" role="alert"></div></div>
    <button id="r_btn" type="submit" class="btn btn-primary btn-full">Activate</button>
  </form></div></div></div>`; }
async function doRedeemInApp(){ const c=(document.getElementById('r_code').value||'').trim().toUpperCase(); pErr('r_code',''); if(!c) return pErr('r_code','Enter your code.');
  btnBusy('r_btn',true,'Activating…');
  try{ const res=await API.redeem(c); closeModal(); toast('Activated',(res.tier||'Lifetime')+' unlocked.','success'); await boot(); }
  catch(e){ btnBusy('r_btn',false); if(e.status===401) return guard(()=>{throw e;}); pErr('r_code',e.message||'Could not redeem that code.'); } }
window.doRedeemInApp=doRedeemInApp;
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
// A failed load keeps the session: only an expired or ended session goes back to
// the log-in screen; anything else shows a retry screen.
async function boot(){ try{ await loadData(); render(); pollPosts(); if(!handleOAuthReturn()) openBuyFromLink(); }catch(e){ if(e.status===401){ API.setToken(''); API.setWs(''); renderAuth('login','Your session has ended. Please log in again.','info'); } else { renderAuth('load_error'); } } }
async function retryBoot(){ busy(true,'Loading…'); await boot(); }
window.renderAuth=renderAuth; window.doLogin=doLogin; window.doSignup=doSignup; window.doRedeem=doRedeem; window.doVerify=doVerify; window.resendCode=resendCode; window.onCodeInput=onCodeInput; window.doForgot=doForgot; window.doReset=doReset; window.goForgot=goForgot; window.togglePw=togglePw; window.retryBoot=retryBoot;
window.navigate=navigate; window.toggleDark=toggleDark; window.toggleSidebar=toggleSidebar; window.logout=logout;
window.showConnect=showConnect; window.setConnectPlat=setConnectPlat; window.doConnect=doConnect; window.openSetup=openSetup; window.pasteInto=pasteInto; window.removeAccount=removeAccount; window.oauthConnect=oauthConnect; window.closeModal=closeModal; window.adaptAll=adaptAll; window.togglePick=togglePick; window.doPick=doPick;
window.byokSave=byokSave; window.byokRemove=byokRemove;
window.setComposeTarget=setComposeTarget; window.editContent=editContent; window.resetVariant=resetVariant; window.toggleComposeAccount=toggleComposeAccount; window.toggleAllAccounts=toggleAllAccounts; window.doValidate=doValidate; window.doPost=doPost; window.confirmPost=confirmPost;
window.newPost=newPost; window.editDraft=editDraft; window.deleteDraft=deleteDraft; window.cancelEdit=cancelEdit;
window.onUploadMedia=onUploadMedia; window.onLibraryUpload=onLibraryUpload; window.useLibraryItem=useLibraryItem; window.deleteLibraryItem=deleteLibraryItem; window.composeGenImage=composeGenImage; window.removeMedia=removeMedia;
window.genAI=genAI; window.setAiMode=setAiMode; window.linkImageToCompose=linkImageToCompose; window.rewriteAI=rewriteAI; window.sendToCompose=sendToCompose; window.copyText=copyText; window.genImage=genImage; window.imageToCompose=imageToCompose;
window.doGenCodes=doGenCodes; window.doRevokeCode=doRevokeCode; window.showUpgrade=showUpgrade; window.cancelAutoRenew=cancelAutoRenew; window.dismissRenewBanner=dismissRenewBanner; window.goBilling=goBilling; window.resumePlan=resumePlan; window.setUpgradeInterval=setUpgradeInterval; window.redeemInApp=redeemInApp; window.contactUs=contactUs; window.admSetDays=admSetDays;
window.payPlan=payPlan; window.closeAppPay=closeAppPay;
window.brandSave=brandSave; window.brandAnalyze=brandAnalyze; window.brandGenerate=brandGenerate; window.brandToCompose=brandToCompose;

async function start(){
  let q; try{ q=new URLSearchParams(location.search); }catch(_){ q=new URLSearchParams(); }
  // Back from Google: ?google_login=<one-time code> or ?google_error=<reason>.
  const gCode=q.get('google_login'), gErr=q.get('google_error');
  if(gCode||gErr){ try{ history.replaceState(null,'',location.pathname+location.hash); }catch(_){} }
  if(gCode){
    let intent=''; try{ intent=sessionStorage.getItem('sp_google_intent')||''; sessionStorage.removeItem('sp_google_intent'); }catch(_){}
    const existing=q.get('existing')==='1';
    try{ const r=await API.googleExchange(gCode); API.setToken(r.token); API.setWs(r.workspaces&&r.workspaces[0]?r.workspaces[0].id:''); await boot();
      if(intent==='signup'&&existing) toast('You already have an account','This Google email already had a SocioPost account, so we signed you in to it.','info');
      else if(!existing) toast('Welcome to SocioPost','Your account is ready.','success');
      return; }
    catch(e){ if(API.isAuthed()){ loadGoogleStatus(); boot(); return; } await loadGoogleStatus(); renderAuth('login', esc(e.message)||GOOGLE_ERRORS.failed); return; }
  }
  // A password-reset link: check it before showing the form. Works signed in or out;
  // saving the new password signs every device out.
  const reset=q.get('reset');
  if(reset){ AUTH.resetToken=reset; clearAuthUrl(); await loadGoogleStatus();
    try{ const c=await API.checkReset(reset); renderAuth(c.valid?'reset':'reset_bad'); }catch(e){ renderAuth('reset_bad'); }
    return; }
  const verified=q.get('verified')==='1', verifyErr=q.get('verify_error')==='1';
  if(verified||verifyErr) clearAuthUrl();
  // Signing out shows the sign-in screen without a reload, so learn the setting now too.
  if(API.isAuthed()){ loadGoogleStatus(); await boot(); if(verified) toast('Email confirmed','Thanks, your email address is confirmed.','success'); if(verifyErr) toast('That link has expired','Your email may already be confirmed. If not, use "Send the confirmation email" in Settings.','warning'); return; }
  await loadGoogleStatus();
  if(gErr){ renderAuth('login', GOOGLE_ERRORS[gErr]||GOOGLE_ERRORS.failed); return; }
  if(verified){ renderAuth('login','Your email is confirmed. Log in to continue.','success'); return; }
  if(verifyErr){ renderAuth('login',"That confirmation link has expired or was already used. Log in and we'll email you a new code if your address still needs confirming.",'info'); return; }
  const code=q.get('redeem')||'';
  if(code){ AUTH.pendingRedeem=code.toUpperCase(); try{ const u=new URL(location.href); u.searchParams.delete('redeem'); history.replaceState(null,'',u.pathname+u.search+u.hash); }catch(_){} renderAuth('redeem'); return; }
  const mode=q.get('mode');
  renderAuth(mode==='signup'||mode==='register'?'register':mode==='forgot'?'forgot':mode==='redeem'?'redeem':'login');
}
async function loadGoogleStatus(){ try{ googleOn=!!(await API.googleStatus()).enabled; }catch(_){ googleOn=false; } }
start();
