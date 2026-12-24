// Crisp inline SVG data URL for the FRAGILE sticker (used in ResiCardPrint & PDF export)
const FRAGILE_SVG = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 360 250" width="360" height="250">
  <rect x="0" y="0" width="360" height="250" fill="#FFFFFF"/>
  <!-- Top Red Header -->
  <rect x="4" y="4" width="352" height="118" fill="#D92B1E"/>
  <text x="180" y="72" text-anchor="middle" font-family="Arial, Helvetica, sans-serif" font-weight="900" font-size="68" fill="#FFFFFF" letter-spacing="2">FRAGILE</text>
  <text x="14" y="96" font-family="Arial, Helvetica, sans-serif" font-weight="700" font-size="16" fill="#FFFFFF" letter-spacing="0.5">HANDLE WITH CARE</text>
  <text x="14" y="114" font-family="Arial, Helvetica, sans-serif" font-weight="700" font-size="15" fill="#FFFFFF" letter-spacing="0.3">DONT FALL NOT PRESSURE</text>

  <!-- Bottom 4 Icon Boxes -->
  <!-- Box 1: Fragile Glass -->
  <rect x="4" y="126" width="85" height="120" fill="#FFFFFF" stroke="#D92B1E" stroke-width="2.5"/>
  <path d="M32 136 L60 136 L58 164 C57 174 51 180 46 180 C41 180 35 174 34 164 Z" fill="#D92B1E"/>
  <path d="M46 136 L43 150 L49 156 L45 168" fill="none" stroke="#FFFFFF" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"/>
  <rect x="44" y="179" width="4" height="24" fill="#D92B1E"/>
  <rect x="33" y="201" width="26" height="5" rx="1" fill="#D92B1E"/>
  <text x="46.5" y="236" text-anchor="middle" font-family="Arial, Helvetica, sans-serif" font-weight="800" font-size="11.5" fill="#D92B1E">FRAGILE</text>

  <!-- Box 2: Keep Dry (Umbrella) -->
  <rect x="93" y="126" width="85" height="120" fill="#FFFFFF" stroke="#D92B1E" stroke-width="2.5"/>
  <path d="M110 170 C110 148 161 148 161 170 C154 166 148 166 143 170 C138 166 133 166 128 170 C123 166 117 166 110 170 Z" fill="#D92B1E"/>
  <rect x="134" y="140" width="3" height="6" fill="#D92B1E"/>
  <path d="M135.5 168 L135.5 198 C135.5 204 127 204 127 198" fill="none" stroke="#D92B1E" stroke-width="4" stroke-linecap="round"/>
  <circle cx="118" cy="142" r="2.5" fill="#D92B1E"/>
  <circle cx="152" cy="142" r="2.5" fill="#D92B1E"/>
  <circle cx="126" cy="136" r="2" fill="#D92B1E"/>
  <circle cx="145" cy="136" r="2" fill="#D92B1E"/>
  <text x="135.5" y="236" text-anchor="middle" font-family="Arial, Helvetica, sans-serif" font-weight="800" font-size="11.5" fill="#D92B1E">KEEP DRY</text>

  <!-- Box 3: Upward (Two Arrows) -->
  <rect x="182" y="126" width="85" height="120" fill="#FFFFFF" stroke="#D92B1E" stroke-width="2.5"/>
  <polygon points="208,140 197,158 204,158 204,196 212,196 212,158 219,158" fill="#D92B1E"/>
  <polygon points="241,140 230,158 237,158 237,196 245,196 245,158 252,158" fill="#D92B1E"/>
  <rect x="196" y="200" width="57" height="5" fill="#D92B1E"/>
  <text x="224.5" y="236" text-anchor="middle" font-family="Arial, Helvetica, sans-serif" font-weight="800" font-size="11.5" fill="#D92B1E">UPWARD</text>

  <!-- Box 4: Do Not Trample -->
  <rect x="271" y="126" width="85" height="120" fill="#FFFFFF" stroke="#D92B1E" stroke-width="2.5"/>
  <path d="M294 148 L314 144 L322 156 L338 159 C342 160 344 164 342 167 L292 167 Z" fill="#D92B1E"/>
  <rect x="292" y="169" width="22" height="5" fill="#D92B1E"/>
  <line x1="286" y1="184" x2="342" y2="184" stroke="#D92B1E" stroke-width="3.5"/>
  <line x1="288" y1="176" x2="340" y2="202" stroke="#D92B1E" stroke-width="4" stroke-linecap="round"/>
  <line x1="340" y1="176" x2="288" y2="202" stroke="#D92B1E" stroke-width="4" stroke-linecap="round"/>
  <text x="313.5" y="226" text-anchor="middle" font-family="Arial, Helvetica, sans-serif" font-weight="800" font-size="11" fill="#D92B1E">DONT</text>
  <text x="313.5" y="238" text-anchor="middle" font-family="Arial, Helvetica, sans-serif" font-weight="800" font-size="10.5" fill="#D92B1E">TRAMPLE</text>
</svg>`;

export const FRAGILE_STICKER_DATA_URL = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(
  FRAGILE_SVG
)}`;
export const FRAGILE_STICKER_ASPECT_RATIO = 360 / 250;
