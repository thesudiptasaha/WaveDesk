/* DESIGN STYLE 1 - the original look (pure black dark theme, stock Tailwind colours, and the hand-written
   light-theme patches). Kept complete so it can be switched on from the header menu. It is active when the
   <html> element has the class "s1". DESIGN STYLE 2 (utils/theme.js) is the default. */

export const STYLE_ONE_VARS = '--c-white: 255 255 255; --c-black: 0 0 0; --c-panel: 18 18 21; --c-panel2: 26 26 31; --c-deep: 9 9 11; --c-zinc-50: 250 250 250; --c-zinc-100: 244 244 245; --c-zinc-200: 228 228 231; --c-zinc-300: 212 212 216; --c-zinc-400: 161 161 170; --c-zinc-500: 113 113 122; --c-zinc-600: 82 82 91; --c-zinc-700: 63 63 70; --c-zinc-800: 39 39 42; --c-zinc-900: 24 24 27; --c-zinc-950: 9 9 11; --c-sky-50: 240 249 255; --c-sky-100: 224 242 254; --c-sky-200: 186 230 253; --c-sky-300: 125 211 252; --c-sky-400: 56 189 248; --c-sky-500: 14 165 233; --c-sky-600: 2 132 199; --c-sky-700: 3 105 161; --c-sky-800: 7 89 133; --c-sky-900: 12 74 110; --c-sky-950: 8 47 73; --c-emerald-50: 236 253 245; --c-emerald-100: 209 250 229; --c-emerald-200: 167 243 208; --c-emerald-300: 110 231 183; --c-emerald-400: 52 211 153; --c-emerald-500: 16 185 129; --c-emerald-600: 5 150 105; --c-emerald-700: 4 120 87; --c-emerald-800: 6 95 70; --c-emerald-900: 6 78 59; --c-emerald-950: 2 44 34; --c-amber-50: 255 251 235; --c-amber-100: 254 243 199; --c-amber-200: 253 230 138; --c-amber-300: 252 211 77; --c-amber-400: 251 191 36; --c-amber-500: 245 158 11; --c-amber-600: 217 119 6; --c-amber-700: 180 83 9; --c-amber-800: 146 64 14; --c-amber-900: 120 53 15; --c-amber-950: 69 26 3; --c-red-50: 254 242 242; --c-red-100: 254 226 226; --c-red-200: 254 202 202; --c-red-300: 252 165 165; --c-red-400: 248 113 113; --c-red-500: 239 68 68; --c-red-600: 220 38 38; --c-red-700: 185 28 28; --c-red-800: 153 27 27; --c-red-900: 127 29 29; --c-red-950: 69 10 10; --c-violet-50: 245 243 255; --c-violet-100: 237 233 254; --c-violet-200: 221 214 254; --c-violet-300: 196 181 253; --c-violet-400: 167 139 250; --c-violet-500: 139 92 246; --c-violet-600: 124 58 237; --c-violet-700: 109 40 217; --c-violet-800: 91 33 182; --c-violet-900: 76 29 149; --c-violet-950: 46 16 101; --c-yellow-50: 254 252 232; --c-yellow-100: 254 249 195; --c-yellow-200: 254 240 138; --c-yellow-300: 253 224 71; --c-yellow-400: 250 204 21; --c-yellow-500: 234 179 8; --c-yellow-600: 202 138 4; --c-yellow-700: 161 98 7; --c-yellow-800: 133 77 14; --c-yellow-900: 113 63 18; --c-yellow-950: 66 32 6; --c-pink-50: 253 242 248; --c-pink-100: 252 231 243; --c-pink-200: 251 207 232; --c-pink-300: 249 168 212; --c-pink-400: 244 114 182; --c-pink-500: 236 72 153; --c-pink-600: 219 39 119; --c-pink-700: 190 24 93; --c-pink-800: 157 23 77; --c-pink-900: 131 24 67; --c-pink-950: 80 7 36; --c-rose-50: 255 241 242; --c-rose-100: 255 228 230; --c-rose-200: 254 205 211; --c-rose-300: 253 164 175; --c-rose-400: 251 113 133; --c-rose-500: 244 63 94; --c-rose-600: 225 29 72; --c-rose-700: 190 18 60; --c-rose-800: 159 18 57; --c-rose-900: 136 19 55; --c-rose-950: 76 5 25; --c-teal-50: 240 253 250; --c-teal-100: 204 251 241; --c-teal-200: 153 246 228; --c-teal-300: 94 234 212; --c-teal-400: 45 212 191; --c-teal-500: 20 184 166; --c-teal-600: 13 148 136; --c-teal-700: 15 118 110; --c-teal-800: 17 94 89; --c-teal-900: 19 78 74; --c-teal-950: 4 47 46; --c-orange-50: 255 247 237; --c-orange-100: 255 237 213; --c-orange-200: 254 215 170; --c-orange-300: 253 186 116; --c-orange-400: 251 146 60; --c-orange-500: 249 115 22; --c-orange-600: 234 88 12; --c-orange-700: 194 65 12; --c-orange-800: 154 52 18; --c-orange-900: 124 45 18; --c-orange-950: 67 20 7; --c-fuchsia-50: 253 244 255; --c-fuchsia-100: 250 232 255; --c-fuchsia-200: 245 208 254; --c-fuchsia-300: 240 171 252; --c-fuchsia-400: 232 121 249; --c-fuchsia-500: 217 70 239; --c-fuchsia-600: 192 38 211; --c-fuchsia-700: 162 28 175; --c-fuchsia-800: 134 25 143; --c-fuchsia-900: 112 26 117; --c-fuchsia-950: 74 4 78; --c-purple-50: 250 245 255; --c-purple-100: 243 232 255; --c-purple-200: 233 213 255; --c-purple-300: 216 180 254; --c-purple-400: 192 132 252; --c-purple-500: 168 85 247; --c-purple-600: 147 51 234; --c-purple-700: 126 34 206; --c-purple-800: 107 33 168; --c-purple-900: 88 28 135; --c-purple-950: 59 7 100; --c-green-50: 240 253 244; --c-green-100: 220 252 231; --c-green-200: 187 247 208; --c-green-300: 134 239 172; --c-green-400: 74 222 128; --c-green-500: 34 197 94; --c-green-600: 22 163 74; --c-green-700: 21 128 61; --c-green-800: 22 101 52; --c-green-900: 20 83 45; --c-green-950: 5 46 22; --c-blue-50: 239 246 255; --c-blue-100: 219 234 254; --c-blue-200: 191 219 254; --c-blue-300: 147 197 253; --c-blue-400: 96 165 250; --c-blue-500: 59 130 246; --c-blue-600: 37 99 235; --c-blue-700: 29 78 216; --c-blue-800: 30 64 175; --c-blue-900: 30 58 138; --c-blue-950: 23 37 84; --c-indigo-50: 238 242 255; --c-indigo-100: 224 231 255; --c-indigo-200: 199 210 254; --c-indigo-300: 165 180 252; --c-indigo-400: 129 140 248; --c-indigo-500: 99 102 241; --c-indigo-600: 79 70 229; --c-indigo-700: 67 56 202; --c-indigo-800: 55 48 163; --c-indigo-900: 49 46 129; --c-indigo-950: 30 27 75;';

export const STYLE_ONE_LIGHT_CSS = `
  /* surfaces that used hard-coded hex colours in the original code (now bg-panel, bg-panel2, bg-deep) */
  html.s1.light { --c-panel: 252 250 245; --c-panel2: 244 240 230; --c-deep: 235 230 218; }
  html.s1.light select option, html.s1.light select optgroup { background-color: #ffffff; color: #1c1917; }
  html.s1.light, html.s1.light body { background: #f7f4ed; color: #28231d; }
  html.s1.light ::selection { background: rgba(70, 90, 34, 0.26); }
  html.s1.light ::-webkit-scrollbar-thumb { background: rgba(105, 85, 60, 0.22); background-clip: content-box; border: 2px solid transparent; }
  html.s1.light ::-webkit-scrollbar-thumb:hover { background: rgba(105, 85, 60, 0.35); background-clip: content-box; border: 2px solid transparent; }

  /* surfaces: warm paper & linen */
  html.s1.light .bg-black { background-color: #f7f4ed; }
  html.s1.light [class~="bg-[#121215]"] { background-color: #fcfaf5; }
  html.s1.light [class~="bg-[#121215]/95"] { background-color: rgba(252, 250, 245, 0.98); }
  html.s1.light [class~="bg-black/60"][class~="sticky"] { background-color: rgba(247, 244, 237, 0.88); }
  html.s1.light aside[class~="bg-black/60"] { background-color: rgba(251, 248, 242, 0.96); }
  html.s1.light [class~="bg-black/60"][class~="inset-0"], html.s1.light [class~="bg-black/70"][class~="inset-0"] { background-color: rgba(45, 38, 30, 0.42); }
  html.s1.light footer[class~="bg-black/70"] { background-color: rgba(247, 244, 237, 0.92); }
  html.s1.light [class~="bg-black/30"] { background-color: rgba(105, 85, 60, 0.04); }
  html.s1.light [class~="bg-black/70"] { background-color: rgba(251, 248, 242, 0.96); }
  html.s1.light [class~="bg-red-950/70"] { background-color: #fbeae8; }
  html.s1.light [class~="bg-emerald-950/70"] { background-color: #edf4e6; }

  /* soft fills: subtle warm paper layering */
  html.s1.light [class~="bg-white/[0.02]"] { background-color: rgba(90, 75, 55, 0.025); }
  html.s1.light [class~="bg-white/[0.025]"] { background-color: rgba(90, 75, 55, 0.03); }
  html.s1.light [class~="bg-white/[0.03]"] { background-color: rgba(90, 75, 55, 0.04); }
  html.s1.light [class~="bg-white/[0.04]"] { background-color: rgba(90, 75, 55, 0.05); }
  html.s1.light [class~="bg-white/[0.05]"] { background-color: rgba(90, 75, 55, 0.06); }
  html.s1.light [class~="bg-white/[0.06]"] { background-color: rgba(90, 75, 55, 0.07); }
  html.s1.light [class~="bg-white/[0.08]"] { background-color: rgba(90, 75, 55, 0.085); }
  html.s1.light [class~="bg-white/[0.1]"] { background-color: rgba(90, 75, 55, 0.10); }
  html.s1.light [class~="bg-white/15"] { background-color: rgba(90, 75, 55, 0.15); }
  html.s1.light [class~="hover:bg-white/[0.04]"]:hover { background-color: rgba(90, 75, 55, 0.05); }
  html.s1.light [class~="hover:bg-white/[0.05]"]:hover { background-color: rgba(90, 75, 55, 0.065); }
  html.s1.light [class~="hover:bg-white/[0.07]"]:hover { background-color: rgba(90, 75, 55, 0.08); }
  html.s1.light [class~="hover:bg-white/[0.08]"]:hover { background-color: rgba(90, 75, 55, 0.095); }
  html.s1.light [class~="hover:bg-white/[0.09]"]:hover { background-color: rgba(90, 75, 55, 0.11); }
  html.s1.light [class~="hover:bg-white/10"]:hover { background-color: rgba(90, 75, 55, 0.12); }
  html.s1.light [class~="focus:bg-white/[0.06]"]:focus { background-color: #ffffff; }

  /* buttons: earthy olive green primary, earthy maroon red destructive */
  html.s1.light [class~="bg-white"][class~="font-semibold"],
  html.s1.light [class~="bg-white"][class~="font-bold"] {
    background-color: #465a22;
    color: #fdfdfa;
  }
  html.s1.light [class~="bg-white"][class~="font-semibold"]:hover,
  html.s1.light [class~="bg-white"][class~="font-semibold"][class~="hover:bg-zinc-200"]:hover,
  html.s1.light [class~="bg-white"][class~="font-bold"]:hover {
    background-color: #384a1b;
    color: #ffffff;
  }
  html.s1.light [class~="bg-white"][class~="font-semibold"]:active,
  html.s1.light [class~="bg-white"][class~="font-bold"]:active {
    background-color: #2d3b15;
  }
  html.s1.light [class~="bg-sky-500"][class~="text-white"] {
    background-color: #465a22;
    color: #ffffff;
  }
  html.s1.light [class~="bg-sky-500"][class~="text-white"]:hover {
    background-color: #384a1b;
  }
  html.s1.light [class~="bg-red-500"][class~="text-white"],
  html.s1.light [class~="bg-red-600"][class~="text-white"] {
    background-color: #802c2c;
    color: #ffffff;
  }
  html.s1.light [class~="bg-red-500"][class~="text-white"]:hover,
  html.s1.light [class~="bg-red-600"][class~="text-white"]:hover {
    background-color: #6a2323;
  }
  html.s1.light [class~="border-red-500/30"][class~="bg-red-500/10"] {
    border-color: rgba(128, 44, 44, 0.35);
    background-color: rgba(128, 44, 44, 0.10);
    color: #822929;
  }
  html.s1.light [class~="border-red-500/30"][class~="bg-red-500/10"]:hover {
    background-color: rgba(128, 44, 44, 0.18);
    color: #6a2323;
  }

  /* borders: warm natural stone */
  html.s1.light [class~="border-white/[0.04]"] { border-color: rgba(105, 85, 60, 0.06); }
  html.s1.light [class~="border-white/[0.05]"] { border-color: rgba(105, 85, 60, 0.08); }
  html.s1.light [class~="border-white/[0.06]"] { border-color: rgba(105, 85, 60, 0.10); }
  html.s1.light [class~="border-white/[0.08]"] { border-color: rgba(105, 85, 60, 0.13); }
  html.s1.light [class~="border-white/[0.1]"], html.s1.light [class~="border-white/10"] { border-color: rgba(105, 85, 60, 0.16); }
  html.s1.light [class~="border-white/[0.14]"] { border-color: rgba(105, 85, 60, 0.24); }
  html.s1.light [class~="border-white/[0.15]"] { border-color: rgba(105, 85, 60, 0.22); }
  html.s1.light [class~="ring-white/10"] { --tw-ring-color: rgba(105, 85, 60, 0.16); }
  html.s1.light [class~="to-white/[0.16]"] { --tw-gradient-to: rgb(90 75 55 / 0.16) var(--tw-gradient-to-position); }
  html.s1.light [class~="shadow-black"], html.s1.light [class~="shadow-black/60"], html.s1.light [class~="shadow-black/70"] { --tw-shadow-color: rgba(65, 50, 35, 0.14); --tw-shadow: var(--tw-shadow-colored); }

  /* text: warm espresso & charcoal (low eye fatigue) */
  html.s1.light .text-white { color: #28231d; }
  html.s1.light .text-zinc-100 { color: #28231d; }
  html.s1.light .text-zinc-200 { color: #3d372f; }
  html.s1.light .text-zinc-300 { color: #544b41; }
  html.s1.light .text-zinc-400 { color: #6e6457; }
  html.s1.light .text-zinc-500 { color: #877c6f; }
  html.s1.light .text-zinc-600 { color: #9e9487; }
  html.s1.light .text-zinc-700 { color: #b5aca0; }
  html.s1.light [class~="placeholder:text-zinc-600"]::placeholder { color: #a3988b; }
  html.s1.light [class~="hover:text-white"]:hover { color: #1a1612; }
  html.s1.light [class~="hover:text-zinc-300"]:hover { color: #28231d; }
  html.s1.light [class~="hover:text-sky-300"]:hover { color: #465a22; }
  html.s1.light [class~="hover:text-red-400"]:hover { color: #802c2c; }

  /* colored text & chips: muted earthy tones */
  html.s1.light .text-sky-200, html.s1.light .text-sky-300, html.s1.light [class~="text-sky-300/80"] { color: #285a80; }
  html.s1.light .text-sky-400 { color: #3a6a92; }
  html.s1.light .text-emerald-200, html.s1.light .text-emerald-300 { color: #3f5120; }
  html.s1.light .text-emerald-400 { color: #465a22; }
  html.s1.light .text-amber-300, html.s1.light [class~="text-amber-300/80"], html.s1.light [class~="text-amber-400/80"] { color: #8c581c; }
  html.s1.light .text-yellow-300, html.s1.light .text-yellow-400 { color: #855212; }
  html.s1.light .text-red-200, html.s1.light .text-red-300, html.s1.light .text-red-400 { color: #872b2b; }
  html.s1.light .text-violet-300 { color: #653a7a; }
  html.s1.light .text-teal-300 { color: #26635a; }
  html.s1.light .text-pink-300 { color: #8f3555; }
  html.s1.light .text-orange-300 { color: #964718; }
  html.s1.light .text-indigo-300 { color: #4a457a; }

  /* status chips: muted earth tones */
  html.s1.light [class~="bg-zinc-500/15"] { background-color: #ece6da; }
  html.s1.light [class~="bg-red-500/15"] { background-color: #f0dcd9; }
  html.s1.light [class~="bg-amber-500/15"] { background-color: #f2dfb5; }
  html.s1.light .text-amber-500 { color: #8a5410; }
  html.s1.light [class~="bg-yellow-400/10"] { background-color: #f5efb5; }
  html.s1.light .text-yellow-200 { color: #6b5f00; }
  html.s1.light [class~="bg-emerald-500/15"] { background-color: #e1e7cc; }
  html.s1.light [class~="bg-sky-500/15"] { background-color: #dce8f3; }
  html.s1.light [class~="bg-teal-500/15"] { background-color: #dcebe6; }
  html.s1.light [class~="bg-zinc-950"] { background-color: #1c1814; }
  html.s1.light [class~="bg-zinc-950"][class~="text-zinc-300"] { color: #e9e2d6; }
  html.s1.light [class~="ring-zinc-400/25"], html.s1.light [class~="ring-red-400/25"], html.s1.light [class~="ring-amber-400/25"], html.s1.light [class~="ring-yellow-300/25"], html.s1.light [class~="ring-emerald-400/25"], html.s1.light [class~="ring-sky-400/25"], html.s1.light [class~="ring-teal-400/25"] { --tw-ring-color: rgba(105, 85, 60, 0.16); }
  html.s1.light [class~="ring-zinc-500/50"] { --tw-ring-color: #1c1814; }
  
  /* modal / form panels, drawer and inputs */
  html.s1.light [class~="bg-[#121215]/90"] { background-color: rgba(251, 248, 242, 0.97) !important; }
  html.s1.light aside[class~="bg-black/60"] { background-color: rgba(251, 248, 242, 0.96) !important; }
  html.s1.light input, html.s1.light textarea, html.s1.light select {
    color: #28231d;
    background-color: #fcfaf5;
  }
  html.s1.light input:focus, html.s1.light textarea:focus, html.s1.light select:focus {
    background-color: #ffffff;
    border-color: rgba(70, 90, 34, 0.6);
  }

`;
