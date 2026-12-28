/**
 * Bespoke boss art for Eternal Dream bosses that have no direct Notion
 * portrait. Palette matches Sunlit Sanctuary: ivory #FAF3DF, umber #3A2616 /
 * #4D3621, amber #D48622, portal teal #1A96AA.
 *
 * Every illustration is a 328x526 portrait (same frame as hero portraits) so
 * boss cards and the O2 Boss Lab stay visually consistent.
 */

const FRAME_OPEN = `
  <rect x="0" y="0" width="328" height="526" fill="url(#bg)"/>
  <circle cx="164" cy="176" r="128" fill="url(#halo)"/>
  <g opacity="0.5">
    <path d="M0 420 C60 392 108 436 164 416 C220 396 272 438 328 410 L328 526 L0 526 Z" fill="#1A96AA" opacity="0.22"/>
    <path d="M0 462 C72 438 120 476 176 458 C244 436 290 470 328 452 L328 526 L0 526 Z" fill="#0f5f6c" opacity="0.35"/>
  </g>
  <g opacity="0.35">
    <path d="M0 352 C56 330 108 356 164 340 C226 322 280 352 328 334" fill="none" stroke="#D48622" stroke-width="2"/>
    <path d="M0 380 C70 360 120 382 180 368 C242 352 284 376 328 360" fill="none" stroke="#1A96AA" stroke-width="2"/>
  </g>`;

const FRAME_CLOSE = `
  <rect x="0" y="0" width="328" height="526" fill="url(#vignette)"/>
  <rect x="0.5" y="0.5" width="327" height="525" fill="none" stroke="#D48622" stroke-opacity="0.35"/>
  <g opacity="0.16" fill="#FAF3DF">
    <circle cx="34" cy="42" r="2.2"/><circle cx="292" cy="68" r="1.8"/><circle cx="56" cy="112" r="1.4"/>
    <circle cx="278" cy="210" r="1.6"/><circle cx="36" cy="354" r="1.5"/><circle cx="296" cy="436" r="2"/>
    <circle cx="246" cy="34" r="1.3"/><circle cx="82" cy="486" r="1.7"/>
  </g>`;

/** Fuzzy Behemoth — horned, fur-plated bruiser with a teal glare. */
export const FUZZY_BEHEMOTH_SVG = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 328 526" role="img" aria-label="Fuzzy Behemoth">
  <defs>
    <linearGradient id="bg" x1="0" y1="0" x2="0.4" y2="1">
      <stop offset="0" stop-color="#3A2616"/><stop offset="0.55" stop-color="#26170d"/><stop offset="1" stop-color="#140c07"/>
    </linearGradient>
    <radialGradient id="halo" cx="0.5" cy="0.42" r="0.55">
      <stop offset="0" stop-color="#D48622" stop-opacity="0.85"/><stop offset="0.55" stop-color="#D48622" stop-opacity="0.26"/><stop offset="1" stop-color="#D48622" stop-opacity="0"/>
    </radialGradient>
    <linearGradient id="fur" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0" stop-color="#6b4a29"/><stop offset="1" stop-color="#2b1b0f"/>
    </linearGradient>
    <linearGradient id="horn" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0" stop-color="#f0b45c"/><stop offset="0.55" stop-color="#D48622"/><stop offset="1" stop-color="#8a5214"/>
    </linearGradient>
    <linearGradient id="ivory" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0" stop-color="#FAF3DF"/><stop offset="1" stop-color="#c9b489"/>
    </linearGradient>
    <radialGradient id="eye" cx="0.5" cy="0.5" r="0.5">
      <stop offset="0" stop-color="#9ff0f7"/><stop offset="0.6" stop-color="#1A96AA"/><stop offset="1" stop-color="#0d4e58"/>
    </radialGradient>
    <radialGradient id="vignette" cx="0.5" cy="0.5" r="0.75">
      <stop offset="0.55" stop-color="#000" stop-opacity="0"/><stop offset="1" stop-color="#000" stop-opacity="0.55"/>
    </radialGradient>
    <linearGradient id="fang" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0" stop-color="#FAF3DF"/><stop offset="1" stop-color="#b79d6c"/>
    </linearGradient>
  </defs>
  ${FRAME_OPEN}
  <!-- rock ledges -->
  <path d="M0 480 L44 452 L88 486 L132 462 L182 492 L238 458 L282 488 L328 466 L328 526 L0 526 Z" fill="#1c1109"/>
  <path d="M0 496 L58 474 L112 504 L172 480 L236 506 L286 484 L328 498 L328 526 L0 526 Z" fill="#2b1a0e"/>
  <!-- back fur / shoulders -->
  <path d="M56 466 C38 388 48 288 88 226 C108 194 126 176 150 158 L178 158 C206 176 226 198 244 226 C284 288 292 390 272 466 Z" fill="#2e1d10"/>
  <!-- fur tufts -->
  <g fill="url(#fur)" stroke="#1b1008" stroke-width="2.5" stroke-linejoin="round">
    <path d="M56 466 C36 392 44 300 84 236 L72 230 C40 292 26 396 44 470 Z" fill="#4a311b"/>
    <path d="M272 466 C292 392 284 300 244 236 L256 230 C288 292 302 396 284 470 Z" fill="#4a311b"/>
    <path d="M84 236 L98 206 L110 238 L126 198 L140 232 L154 188 L164 226 L176 188 L190 232 L204 198 L216 238 L230 206 L244 236 C218 246 198 256 164 256 C130 256 110 246 84 236 Z" fill="#5a3c21"/>
    <path d="M74 280 L90 252 L104 282 L118 246 L132 278 L146 240 L160 274 L174 240 L188 278 L202 246 L216 282 L230 252 L246 280 C268 330 262 420 244 466 L84 466 C66 420 60 330 74 280 Z" fill="url(#fur)"/>
    <path d="M96 334 L112 304 L126 336 L142 298 L158 332 L174 298 L190 334 L206 304 L222 336 C230 386 224 434 206 462 L122 462 C104 434 88 386 96 334 Z" fill="#3f2a17" stroke="none"/>
  </g>
  <!-- fur highlights -->
  <g fill="none" stroke="#D48622" stroke-opacity="0.4" stroke-width="2.5" stroke-linecap="round">
    <path d="M92 300 C86 340 88 384 100 420"/><path d="M236 300 C242 340 240 384 228 420"/>
    <path d="M116 240 C132 232 148 230 164 230 C180 230 196 232 212 240"/>
    <path d="M120 372 C132 382 146 386 164 386 C182 386 196 382 208 372"/>
  </g>
  <!-- arms and claws -->
  <g>
    <path d="M72 300 C40 320 20 364 26 412 C40 430 66 434 84 420 C76 384 82 342 104 314 Z" fill="#4a311b" stroke="#1b1008" stroke-width="3"/>
    <path d="M256 300 C288 320 308 364 302 412 C288 430 262 434 244 420 C252 384 246 342 224 314 Z" fill="#4a311b" stroke="#1b1008" stroke-width="3"/>
    <path d="M28 406 L14 448 L38 432 L42 462 L58 434 L68 456 L74 422 Z" fill="url(#ivory)" stroke="#2b1a0e" stroke-width="2"/>
    <path d="M300 406 L314 448 L290 432 L286 462 L270 434 L260 456 L254 422 Z" fill="url(#ivory)" stroke="#2b1a0e" stroke-width="2"/>
  </g>
  <!-- horns -->
  <g stroke="#3a220d" stroke-width="3" stroke-linejoin="round">
    <path d="M116 186 C80 160 58 112 68 56 C86 96 110 128 142 150 Z" fill="url(#horn)"/>
    <path d="M212 186 C248 160 270 112 260 56 C242 96 218 128 186 150 Z" fill="url(#horn)"/>
    <path d="M92 128 C96 104 92 82 84 68" fill="none" stroke="#7a4612" stroke-width="3" stroke-linecap="round"/>
    <path d="M236 128 C232 104 236 82 244 68" fill="none" stroke="#7a4612" stroke-width="3" stroke-linecap="round"/>
  </g>
  <!-- ears -->
  <path d="M96 184 L64 158 L88 214 Z" fill="#3a2616" stroke="#1b1008" stroke-width="2.5"/>
  <path d="M232 184 L264 158 L240 214 Z" fill="#3a2616" stroke="#1b1008" stroke-width="2.5"/>
  <!-- head -->
  <path d="M94 206 C94 164 124 140 164 140 C204 140 234 164 234 206 C234 258 206 292 164 292 C122 292 94 258 94 206 Z" fill="#4D3621" stroke="#1b1008" stroke-width="3.5"/>
  <!-- brow ridge -->
  <path d="M104 202 C120 184 142 180 160 192 C144 194 128 204 116 220 Z" fill="#2b1a0e"/>
  <path d="M224 202 C208 184 186 180 168 192 C184 194 200 204 212 220 Z" fill="#2b1a0e"/>
  <!-- eyes -->
  <g>
    <path d="M118 214 C130 204 146 204 156 214 C146 226 128 228 118 214 Z" fill="url(#eye)" stroke="#0c1c1f" stroke-width="2.5"/>
    <path d="M210 214 C198 204 182 204 172 214 C182 226 200 228 210 214 Z" fill="url(#eye)" stroke="#0c1c1f" stroke-width="2.5"/>
    <ellipse cx="139" cy="215" rx="3.2" ry="6.5" fill="#0d1416"/>
    <ellipse cx="189" cy="215" rx="3.2" ry="6.5" fill="#0d1416"/>
    <circle cx="136" cy="211" r="2.2" fill="#FAF3DF"/>
    <circle cx="186" cy="211" r="2.2" fill="#FAF3DF"/>
  </g>
  <!-- muzzle -->
  <path d="M118 248 C126 232 146 226 164 226 C182 226 202 232 210 248 C214 272 196 296 164 296 C132 296 114 272 118 248 Z" fill="#6b4a2a" stroke="#1b1008" stroke-width="3"/>
  <path d="M146 250 C152 242 176 242 182 250 C184 260 178 268 164 268 C150 268 144 260 146 250 Z" fill="#1b1008"/>
  <ellipse cx="155" cy="251" rx="3" ry="2" fill="#FAF3DF" opacity="0.55"/>
  <ellipse cx="173" cy="251" rx="3" ry="2" fill="#FAF3DF" opacity="0.55"/>
  <!-- mouth & fangs -->
  <path d="M120 276 C138 294 190 294 208 276 C202 312 186 330 164 330 C142 330 126 312 120 276 Z" fill="#170d07" stroke="#1b1008" stroke-width="2.5"/>
  <g fill="url(#fang)">
    <path d="M130 282 L140 284 L134 314 Z"/><path d="M152 288 L166 288 L159 324 Z"/><path d="M178 288 L192 288 L185 322 Z"/><path d="M198 282 L208 280 L204 310 Z"/>
    <path d="M142 316 L152 314 L148 334 Z" opacity="0.9"/><path d="M178 316 L188 314 L184 332 Z" opacity="0.9"/>
  </g>
  <path d="M140 300 C152 308 176 308 188 300 C182 312 172 318 164 318 C156 318 146 312 140 300 Z" fill="#D48622" opacity="0.8"/>
  <!-- forehead rune -->
  <path d="M164 160 L172 176 L164 192 L156 176 Z" fill="#D48622" opacity="0.9"/>
  <path d="M164 168 L167 176 L164 184 L161 176 Z" fill="#FAF3DF" opacity="0.85"/>
  <!-- chest rune -->
  <g opacity="0.95">
    <path d="M164 344 L182 374 L164 404 L146 374 Z" fill="#3A2616" stroke="#D48622" stroke-width="2.5"/>
    <path d="M164 358 L173 374 L164 390 L155 374 Z" fill="#1A96AA"/>
    <circle cx="164" cy="374" r="4" fill="#FAF3DF"/>
  </g>
  <!-- ground shadow -->
  <ellipse cx="164" cy="486" rx="132" ry="22" fill="#0c0704" opacity="0.55"/>
  ${FRAME_CLOSE}
</svg>`;

/** Gunboat Overlord — ironclad dreadnought with a teal cannon core. */
export const GUNBOAT_OVERLORD_SVG = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 328 526" role="img" aria-label="Gunboat Overlord">
  <defs>
    <linearGradient id="bg" x1="0" y1="0" x2="0.3" y2="1">
      <stop offset="0" stop-color="#2c1c10"/><stop offset="0.5" stop-color="#1d120a"/><stop offset="1" stop-color="#0c181b"/>
    </linearGradient>
    <radialGradient id="halo" cx="0.55" cy="0.28" r="0.5">
      <stop offset="0" stop-color="#D48622" stop-opacity="0.85"/><stop offset="0.6" stop-color="#D48622" stop-opacity="0.2"/><stop offset="1" stop-color="#D48622" stop-opacity="0"/>
    </radialGradient>
    <linearGradient id="wood" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0" stop-color="#4D3621"/><stop offset="1" stop-color="#24150b"/>
    </linearGradient>
    <linearGradient id="iron" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0" stop-color="#5c574c"/><stop offset="0.5" stop-color="#322c24"/><stop offset="1" stop-color="#181411"/>
    </linearGradient>
    <linearGradient id="gold" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0" stop-color="#f2bb66"/><stop offset="0.55" stop-color="#D48622"/><stop offset="1" stop-color="#845010"/>
    </linearGradient>
    <radialGradient id="core" cx="0.5" cy="0.5" r="0.5">
      <stop offset="0" stop-color="#FAF3DF"/><stop offset="0.35" stop-color="#7fe3ee"/><stop offset="0.75" stop-color="#1A96AA"/><stop offset="1" stop-color="#0b3d46"/>
    </radialGradient>
    <radialGradient id="vignette" cx="0.5" cy="0.5" r="0.75">
      <stop offset="0.55" stop-color="#000" stop-opacity="0"/><stop offset="1" stop-color="#000" stop-opacity="0.55"/>
    </radialGradient>
    <linearGradient id="hull" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0" stop-color="#5a3e24"/><stop offset="1" stop-color="#24160c"/>
    </linearGradient>
  </defs>
  ${FRAME_OPEN}
  <!-- moon -->
  <circle cx="208" cy="110" r="62" fill="#D48622" opacity="0.88"/>
  <circle cx="208" cy="110" r="54" fill="#f2bb66" opacity="0.4"/>
  <circle cx="190" cy="96" r="9" fill="#b06a16" opacity="0.35"/>
  <circle cx="224" cy="128" r="13" fill="#b06a16" opacity="0.3"/>
  <circle cx="214" cy="84" r="5" fill="#b06a16" opacity="0.3"/>
  <!-- clouds / smoke -->
  <g fill="#FAF3DF" opacity="0.1">
    <ellipse cx="76" cy="112" rx="68" ry="18"/><ellipse cx="260" cy="172" rx="56" ry="14"/>
    <ellipse cx="58" cy="182" rx="44" ry="11"/>
  </g>
  <g fill="#1A96AA" opacity="0.16">
    <circle cx="98" cy="86" r="24"/><circle cx="122" cy="70" r="18"/><circle cx="62" cy="140" r="27"/>
  </g>
  <!-- mast & pennant -->
  <rect x="156" y="46" width="7" height="128" rx="3" fill="#3a2616" stroke="#170e07" stroke-width="2"/>
  <path d="M163 56 C188 62 206 72 228 70 C214 82 214 94 228 108 C204 104 184 100 163 104 Z" fill="url(#gold)" stroke="#5f3a0e" stroke-width="2"/>
  <path d="M180 74 L192 82 L180 90 L186 82 Z" fill="#1A96AA"/>
  <!-- fortress tower -->
  <path d="M112 176 L216 176 L226 312 L102 312 Z" fill="url(#wood)" stroke="#170e07" stroke-width="3.5"/>
  <path d="M104 176 L164 140 L224 176 Z" fill="url(#iron)" stroke="#170e07" stroke-width="3.5"/>
  <path d="M104 176 L224 176" stroke="#D48622" stroke-width="4"/>
  <!-- battlement -->
  <g fill="#3a2616" stroke="#170e07" stroke-width="2">
    <rect x="102" y="196" width="18" height="16"/><rect x="130" y="196" width="18" height="16"/><rect x="158" y="196" width="18" height="16"/>
    <rect x="186" y="196" width="18" height="16"/><rect x="210" y="196" width="18" height="16"/>
  </g>
  <!-- tower windows (teal) -->
  <g fill="#1A96AA" stroke="#0c3a42" stroke-width="2">
    <rect x="130" y="232" width="20" height="28" rx="10"/><rect x="178" y="232" width="20" height="28" rx="10"/>
  </g>
  <g fill="#8fe9f2" opacity="0.8">
    <rect x="135" y="237" width="6" height="14" rx="3"/><rect x="183" y="237" width="6" height="14" rx="3"/>
  </g>
  <!-- tower emblem: ship wheel -->
  <g transform="translate(164 288)" stroke="#D48622" stroke-width="4" fill="none">
    <circle r="22"/><circle r="8" fill="#D48622"/>
    <path d="M0 -32 V-22 M0 22 V32 M-32 0 H-22 M22 0 H32 M-22 -22 L-16 -16 M22 22 L16 16 M-22 22 L-16 16 M22 -22 L16 -16"/>
  </g>
  <!-- hull -->
  <path d="M36 336 L294 336 L268 430 C230 444 98 444 60 430 Z" fill="url(#hull)" stroke="#170e07" stroke-width="4"/>
  <path d="M48 360 L284 360" stroke="#D48622" stroke-width="4" opacity="0.85"/>
  <path d="M58 400 L272 400" stroke="#D48622" stroke-width="2.5" opacity="0.55"/>
  <!-- armored prow shield -->
  <path d="M106 388 L164 356 L222 388 L208 442 L120 442 Z" fill="url(#iron)" stroke="#D48622" stroke-width="3"/>
  <path d="M136 404 L164 386 L192 404 L184 430 L144 430 Z" fill="#1A96AA" opacity="0.85"/>
  <path d="M164 396 L176 412 L164 428 L152 412 Z" fill="#FAF3DF"/>
  <!-- portholes -->
  <g fill="#1A96AA" stroke="#0c3a42" stroke-width="2.5">
    <circle cx="78" cy="378" r="8"/><circle cx="250" cy="378" r="8"/>
    <circle cx="86" cy="414" r="6"/><circle cx="242" cy="414" r="6"/>
  </g>
  <g fill="#c9f6fb">
    <circle cx="76" cy="376" r="2.6"/><circle cx="248" cy="376" r="2.6"/><circle cx="85" cy="412" r="2"/><circle cx="241" cy="412" r="2"/>
  </g>
  <!-- side cannons -->
  <g stroke="#170e07" stroke-width="3">
    <rect x="44" y="316" width="56" height="18" rx="8" fill="url(#iron)"/>
    <rect x="228" y="316" width="56" height="18" rx="8" fill="url(#iron)"/>
    <rect x="36" y="311" width="18" height="28" rx="6" fill="url(#gold)"/>
    <rect x="274" y="311" width="18" height="28" rx="6" fill="url(#gold)"/>
  </g>
  <!-- huge central cannon -->
  <g>
    <circle cx="164" cy="326" r="52" fill="#150d08" stroke="#D48622" stroke-width="6"/>
    <circle cx="164" cy="326" r="42" fill="#0c2024" stroke="#8a5214" stroke-width="4"/>
    <circle cx="164" cy="326" r="32" fill="url(#core)"/>
    <circle cx="164" cy="326" r="15" fill="#FAF3DF" opacity="0.85"/>
    <circle cx="164" cy="326" r="48" fill="none" stroke="#FAF3DF" stroke-opacity="0.25" stroke-width="2" stroke-dasharray="4 8"/>
    <!-- glow rays -->
    <g stroke="#7fe3ee" stroke-width="2.5" stroke-linecap="round" opacity="0.7">
      <path d="M164 270 V252"/><path d="M164 382 V400"/><path d="M108 326 H90"/><path d="M220 326 H238"/>
      <path d="M124 286 L112 274"/><path d="M204 286 L216 274"/><path d="M124 366 L112 378"/><path d="M204 366 L216 378"/>
    </g>
  </g>
  <!-- waves -->
  <path d="M0 436 C44 420 74 448 116 436 C158 424 190 450 232 438 C268 428 300 444 328 432 L328 526 L0 526 Z" fill="#123f48"/>
  <path d="M0 456 C48 440 82 468 126 454 C168 442 206 466 248 454 C282 444 306 458 328 450 L328 526 L0 526 Z" fill="#1A96AA" opacity="0.55"/>
  <path d="M0 486 C48 470 90 496 138 482 C184 470 222 492 266 480 C292 474 314 484 328 478 L328 526 L0 526 Z" fill="#0e343c" opacity="0.9"/>
  <g fill="none" stroke="#FAF3DF" stroke-opacity="0.55" stroke-width="2.5" stroke-linecap="round">
    <path d="M22 450 C42 440 58 440 74 448"/><path d="M214 458 C234 448 252 448 270 456"/>
    <path d="M88 482 C108 472 126 472 144 480"/><path d="M246 492 C262 484 278 484 292 490"/>
  </g>
  <g fill="#FAF3DF" opacity="0.6">
    <circle cx="98" cy="424" r="2"/><circle cx="240" cy="418" r="1.6"/><circle cx="186" cy="448" r="1.5"/>
  </g>
  ${FRAME_CLOSE}
</svg>`;

/** Wild Dragoness — crowned amber dragon with teal flame breath. */
export const WILD_DRAGONESS_SVG = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 328 526" role="img" aria-label="Wild Dragoness">
  <defs>
    <linearGradient id="bg" x1="0.2" y1="0" x2="0.8" y2="1">
      <stop offset="0" stop-color="#3a2616"/><stop offset="0.5" stop-color="#24160d"/><stop offset="1" stop-color="#101a1c"/>
    </linearGradient>
    <radialGradient id="halo" cx="0.48" cy="0.34" r="0.52">
      <stop offset="0" stop-color="#D48622" stop-opacity="0.9"/><stop offset="0.5" stop-color="#D48622" stop-opacity="0.3"/><stop offset="1" stop-color="#D48622" stop-opacity="0"/>
    </radialGradient>
    <linearGradient id="scale" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0" stop-color="#f0b45c"/><stop offset="0.45" stop-color="#D48622"/><stop offset="1" stop-color="#7a4612"/>
    </linearGradient>
    <linearGradient id="scaleDark" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0" stop-color="#b5741d"/><stop offset="1" stop-color="#4d3621"/>
    </linearGradient>
    <linearGradient id="belly" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0" stop-color="#FAF3DF"/><stop offset="1" stop-color="#c9a66a"/>
    </linearGradient>
    <linearGradient id="wing" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0" stop-color="#4D3621"/><stop offset="0.6" stop-color="#2b1a0e"/><stop offset="1" stop-color="#1A96AA" stop-opacity="0.55"/>
    </linearGradient>
    <linearGradient id="horn" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0" stop-color="#FAF3DF"/><stop offset="0.65" stop-color="#D48622"/><stop offset="1" stop-color="#6b3c0c"/>
    </linearGradient>
    <radialGradient id="eye" cx="0.45" cy="0.42" r="0.55">
      <stop offset="0" stop-color="#c9f9fd"/><stop offset="0.45" stop-color="#1A96AA"/><stop offset="1" stop-color="#0a3138"/>
    </radialGradient>
    <linearGradient id="tealFlame" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0" stop-color="#8fe9f2"/><stop offset="0.5" stop-color="#1A96AA"/><stop offset="1" stop-color="#0c3f48"/>
    </linearGradient>
    <radialGradient id="vignette" cx="0.5" cy="0.5" r="0.75">
      <stop offset="0.55" stop-color="#000" stop-opacity="0"/><stop offset="1" stop-color="#000" stop-opacity="0.55"/>
    </radialGradient>
  </defs>
  ${FRAME_OPEN}
  <!-- distant peaks -->
  <path d="M0 448 L52 394 L92 432 L132 382 L168 422 L214 372 L262 426 L300 394 L328 418 L328 526 L0 526 Z" fill="#1a1008" opacity="0.85"/>
  <!-- wings -->
  <g stroke="#1b1008" stroke-width="3.5" stroke-linejoin="round">
    <path d="M136 282 C84 222 48 172 26 104 C72 126 120 148 158 182 C172 210 176 250 170 292 Z" fill="url(#wing)"/>
    <path d="M192 282 C244 222 280 172 302 104 C256 126 208 148 170 182 C156 210 152 250 158 292 Z" fill="url(#wing)"/>
    <!-- wing ribs -->
    <g fill="none" stroke="#D48622" stroke-width="3" opacity="0.8" stroke-linecap="round">
      <path d="M134 274 C104 230 76 182 48 130"/><path d="M146 262 C128 216 110 174 94 138"/>
      <path d="M194 274 C224 230 252 182 280 130"/><path d="M182 262 C200 216 218 174 234 138"/>
    </g>
  </g>
  <!-- body / neck -->
  <path d="M112 500 C110 436 118 382 140 330 C152 300 178 286 196 300 C226 322 232 392 228 446 C226 470 222 488 220 500 Z" fill="url(#scaleDark)" stroke="#1b1008" stroke-width="3.5"/>
  <!-- belly plates -->
  <path d="M142 330 C132 382 130 444 136 500 L188 500 C196 446 196 384 188 330 C176 318 154 318 142 330 Z" fill="url(#belly)" opacity="0.92"/>
  <g fill="none" stroke="#8a6a3a" stroke-width="2.5" stroke-linecap="round" opacity="0.75">
    <path d="M140 356 C156 366 174 366 190 356"/><path d="M136 386 C154 396 176 396 194 386"/>
    <path d="M134 416 C152 426 176 426 194 416"/><path d="M134 446 C152 456 174 456 192 446"/>
    <path d="M134 476 C152 486 174 486 190 476"/>
  </g>
  <!-- neck scales -->
  <g fill="none" stroke="#D48622" stroke-width="2.5" opacity="0.6" stroke-linecap="round">
    <path d="M116 414 C122 408 130 408 134 414"/><path d="M114 442 C120 436 128 436 132 442"/>
    <path d="M224 414 C218 408 210 408 206 414"/><path d="M226 442 C220 436 212 436 208 442"/>
  </g>
  <!-- dorsal spines -->
  <g fill="url(#scale)" stroke="#3a220d" stroke-width="2.5" stroke-linejoin="round">
    <path d="M112 440 L92 418 L114 410 Z"/><path d="M118 400 L96 374 L122 370 Z"/>
    <path d="M132 360 L112 332 L140 332 Z"/>
    <path d="M228 440 L248 418 L226 410 Z"/><path d="M222 400 L244 374 L218 370 Z"/>
    <path d="M208 360 L228 332 L200 332 Z"/>
  </g>
  <!-- head -->
  <g>
    <!-- neck to skull -->
    <path d="M124 322 C122 282 132 240 154 212 C170 192 198 184 224 192 C244 198 258 216 262 238 C266 260 256 280 238 292 C220 304 196 314 178 330 Z" fill="url(#scale)" stroke="#1b1008" stroke-width="3.5"/>
    <!-- snout (facing left/down) -->
    <path d="M156 222 C126 226 98 244 82 268 C74 282 78 296 94 300 C118 306 148 298 170 284 C182 276 188 262 186 246 C184 232 172 222 156 222 Z" fill="url(#scale)" stroke="#1b1008" stroke-width="3.5"/>
    <!-- upper snout ridge highlight -->
    <path d="M150 228 C126 232 104 246 90 266" fill="none" stroke="#FAF3DF" stroke-opacity="0.55" stroke-width="3" stroke-linecap="round"/>
    <!-- nostril -->
    <path d="M96 258 C102 252 112 252 118 258 C112 262 102 264 96 258 Z" fill="#2b1a0e"/>
    <ellipse cx="105" cy="255" rx="3.4" ry="1.8" fill="#FAF3DF" opacity="0.5"/>
    <!-- brow & eye -->
    <path d="M158 224 C176 212 200 210 220 222 C202 228 184 236 170 248 Z" fill="#4D3621" stroke="#1b1008" stroke-width="2.5"/>
    <path d="M168 236 C180 226 200 224 214 234 C204 250 184 254 170 248 Z" fill="url(#eye)" stroke="#0a252a" stroke-width="2.5"/>
    <ellipse cx="191" cy="238" rx="4.2" ry="8.5" fill="#0b1719" transform="rotate(-18 191 238)"/>
    <circle cx="186" cy="234" r="2.4" fill="#FAF3DF"/>
    <!-- lower jaw -->
    <path d="M98 296 C116 310 146 310 172 298 C196 286 214 270 224 250 C238 270 230 300 204 320 C176 340 136 338 110 318 C100 310 94 302 98 296 Z" fill="#3a2616" stroke="#1b1008" stroke-width="3.5"/>
    <!-- mouth interior -->
    <path d="M104 294 C126 302 156 300 178 288 C192 280 204 268 214 256 C218 274 208 294 186 308 C160 324 128 320 108 306 Z" fill="#4a130b"/>
    <path d="M118 306 C142 316 170 310 190 296 C182 308 164 320 142 322 C130 322 122 316 118 306 Z" fill="#D48622" opacity="0.75"/>
    <!-- fangs -->
    <g fill="url(#belly)" stroke="#3a220d" stroke-width="1.6">
      <path d="M116 292 L124 292 L120 314 Z"/><path d="M138 298 L147 296 L143 320 Z"/><path d="M160 298 L170 294 L164 318 Z"/>
      <path d="M180 290 L190 284 L182 310 Z"/>
      <path d="M126 318 L136 318 L131 335 Z"/><path d="M148 326 L158 324 L153 342 Z"/>
    </g>
    <!-- cheek frill -->
    <g fill="url(#scaleDark)" stroke="#1b1008" stroke-width="2.5" stroke-linejoin="round">
      <path d="M214 284 L252 302 L222 310 Z"/><path d="M222 262 L262 272 L234 286 Z"/><path d="M226 240 L266 242 L238 260 Z"/>
    </g>
    <!-- horns -->
    <g fill="url(#horn)" stroke="#3a220d" stroke-width="3" stroke-linejoin="round">
      <path d="M206 212 C224 180 252 146 288 124 C272 166 254 196 236 220 C226 222 214 220 206 212 Z"/>
      <path d="M190 208 C196 172 212 136 238 104 C236 146 228 180 216 208 C208 214 198 214 190 208 Z"/>
      <path d="M232 226 C256 216 282 216 306 226 C284 236 262 242 242 242 Z"/>
    </g>
    <!-- horn ridges -->
    <g fill="none" stroke="#7a4612" stroke-width="2.4" opacity="0.8" stroke-linecap="round">
      <path d="M224 192 C238 170 252 150 270 136"/><path d="M204 186 C210 164 218 146 228 130"/>
    </g>
    <!-- crown / crest gem -->
    <g>
      <path d="M176 186 L188 162 L200 178 L212 158 L222 184 L208 196 L190 198 Z" fill="url(#scale)" stroke="#3a220d" stroke-width="2.5" stroke-linejoin="round"/>
      <path d="M198 172 L206 184 L198 194 L190 184 Z" fill="#1A96AA" stroke="#0a2d32" stroke-width="1.5"/>
      <circle cx="194" cy="180" r="2" fill="#FAF3DF" opacity="0.8"/>
    </g>
  </g>
  <!-- teal flame breath -->
  <g>
    <path d="M84 280 C58 268 38 278 28 300 C44 302 54 314 50 334 C72 326 86 306 86 290 Z" fill="url(#tealFlame)" opacity="0.9"/>
    <path d="M72 286 C56 280 44 288 38 300 C50 302 56 312 54 324 C66 316 74 302 74 292 Z" fill="#FAF3DF" opacity="0.75"/>
    <path d="M92 300 C72 320 50 342 26 358 C48 362 66 354 82 336 C78 352 70 368 58 382 C82 372 98 348 102 322 Z" fill="url(#tealFlame)" opacity="0.7"/>
    <g fill="#8fe9f2" opacity="0.85">
      <circle cx="44" cy="346" r="3"/><circle cx="64" cy="364" r="2.2"/><circle cx="30" cy="372" r="2"/><circle cx="82" cy="252" r="2.4"/>
    </g>
  </g>
  <!-- foreground rock + embers -->
  <path d="M0 492 C44 470 86 494 128 484 C170 474 210 496 252 486 C284 478 308 492 328 484 L328 526 L0 526 Z" fill="#160e08"/>
  <path d="M0 508 C54 492 96 512 150 502 C206 492 252 514 300 502 L328 506 L328 526 L0 526 Z" fill="#0d0805"/>
  <g fill="#D48622">
    <circle cx="72" cy="148" r="3" opacity="0.8"/><circle cx="252" cy="78" r="2.4" opacity="0.7"/>
    <circle cx="284" cy="342" r="2.8" opacity="0.7"/><circle cx="40" cy="414" r="2.4" opacity="0.6"/>
    <circle cx="226" cy="454" r="2.2" opacity="0.6"/>
  </g>
  ${FRAME_CLOSE}
</svg>`;

export const BESPOKE_BOSS_ART = {
  'fuzzy-behemoth': { file: 'fuzzy-behemoth.svg', svg: FUZZY_BEHEMOTH_SVG },
  'gunboat-overlord': { file: 'gunboat-overlord.svg', svg: GUNBOAT_OVERLORD_SVG },
  'wild-dragoness': { file: 'wild-dragoness.svg', svg: WILD_DRAGONESS_SVG },
};

/**
 * Boss slug -> hero slug whose real Notion portrait represents the boss.
 * Only direct matches are listed; everything else gets bespoke art above.
 */
export const BOSS_NOTION_PORTRAIT_MAP = {
  'crimson-mars': 'crimson-mars',
  'monkey-king': 'apespear',
  'nature-prophet': 'prophet',
  'naga-goddess': 'medusa',
  'seductive-queen': 'queen-of-pain',
  'fallen-angel': 'doomsday-envoy',
  'frozen-witch': 'lich-queen',
  'torch-swordman': 'swordmaster',
  'frenzy-warlock': 'demon-warlock',
};
