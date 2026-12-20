/* Colour tokens for the dark and light themes (N174). Pure data, no imports.
   Every colour class (text-zinc-400, bg-sky-500/15, ...) reads these through CSS variables,
   so one set of classes works in both themes. Change a colour here, not in the components. */

const HUE_SHADES = [50, 100, 200, 300, 400, 500, 600, 700, 800, 900, 950];

export const NEUTRAL_DARK = {"50":"#f4f0e6","100":"#ebe6da","200":"#d6d0c2","300":"#bbb4a4","400":"#a09988","500":"#837d6f","600":"#5c574c","700":"#403c34","800":"#2c2923","900":"#211f19","950":"#181611"};
export const NEUTRAL_LIGHT = {"50":"#1a1612","100":"#28231d","200":"#3d372f","300":"#544b41","400":"#6e6457","500":"#7f7467","600":"#9e9487","700":"#c9c1b3","800":"#ded8cb","900":"#ebe6da","950":"#f1ede3"};
export const BASE_DARK = {"white":"#ebe6da","black":"#14120e","panel":"#1d1b15","panel2":"#25221b","deep":"#0f0d0a"};
export const BASE_LIGHT = {"white":"#28231d","black":"#f7f4ed","panel":"#fdfbf6","panel2":"#f2eee4","deep":"#ebe6da"};

/* Hue scales for the dark theme. The light theme mirrors them: shade N in light = shade (1000 - N) in dark. */
export const HUES_DARK = {"sky":{"50":"#dfeef7","100":"#d3e6f3","200":"#b5d9ec","300":"#86c3e0","400":"#5cafd4","500":"#3895bf","600":"#2778a2","700":"#216083","800":"#1f526d","900":"#1f455b","950":"#142d3d"},"emerald":{"50":"#ddf4e9","100":"#c8ecda","200":"#a6dfc5","300":"#85d0b2","400":"#52b591","500":"#309976","600":"#217a5f","700":"#1a624e","800":"#174e3f","900":"#144035","950":"#0a241e"},"amber":{"50":"#f9f2d9","100":"#f3e8bc","200":"#ead78a","300":"#e4c666","400":"#ddb242","500":"#d4962c","600":"#bb7524","700":"#9c5621","800":"#804420","900":"#69391e","950":"#3c1d0c"},"red":{"50":"#f7e0e0","100":"#f5d3d3","200":"#f2bfbf","300":"#eaa2a2","400":"#df7878","500":"#d45f5f","600":"#bf4343","700":"#a03535","800":"#852f2f","900":"#6f2d2d","950":"#3c1313"},"violet":{"50":"#e5e1f8","100":"#dfdaf4","200":"#d2ccf1","300":"#beb2ea","400":"#a692df","500":"#977bd7","600":"#855ec9","700":"#754bb6","800":"#623f98","900":"#51357d","950":"#332154"},"yellow":{"50":"#f7f4d6","100":"#f4eeb7","200":"#ede187","300":"#e6d05e","400":"#ddbb32","500":"#cea424","600":"#b1811d","700":"#8e5e1a","800":"#764c1d","900":"#65401e","950":"#3b210d"},"pink":{"50":"#f4e2ec","100":"#f2d9e7","200":"#edc6dc","300":"#e5a7c9","400":"#d77dac","500":"#cd6799","600":"#b9497b","700":"#9e3862","800":"#843052","900":"#6f2c47","950":"#421527"},"rose":{"50":"#f8dfe1","100":"#f6d5d7","200":"#f1c3c9","300":"#e9a3ac","400":"#df7b8a","500":"#d36073","600":"#be405c","700":"#9f314c","800":"#862b44","900":"#73283f","950":"#3f121f"},"teal":{"50":"#e1f4ef","100":"#c4ece4","200":"#9dded2","300":"#7acec1","400":"#4eb3a6","500":"#35978c","600":"#287972","700":"#24615d","800":"#204f4c","900":"#1f4240","950":"#0d2626"},"orange":{"50":"#f9ebdb","100":"#f5e2c7","200":"#eecca5","300":"#e5b079","400":"#de9559","500":"#d77938","600":"#c9622d","700":"#a74c27","800":"#863e26","900":"#6c3522","950":"#3a1910"},"fuchsia":{"50":"#f4e2f8","100":"#efd9f6","200":"#e8c7f0","300":"#deabe7","400":"#d084db","500":"#c068cd","600":"#a549b0","700":"#8a3992","800":"#723177","900":"#602c63","950":"#3d133f"},"purple":{"50":"#ede3f8","100":"#e7d9f6","200":"#ddcbf2","300":"#cdb2eb","400":"#b68de0","500":"#a775d7","600":"#9158c5","700":"#7c44ac","800":"#683c8d","900":"#553172","950":"#391a51"},"green":{"50":"#e0f4e6","100":"#d0f0db","200":"#b6e6c7","300":"#8cd6a7","400":"#66c288","500":"#41a666","600":"#318851","700":"#296c42","800":"#255638","900":"#20472f","950":"#0d2617"},"blue":{"50":"#dee9f7","100":"#cfdef2","200":"#b9d0ee","300":"#97bce5","400":"#7da8dd","500":"#5f8bd2","600":"#4b71c5","700":"#415fb4","800":"#3a4f93","900":"#334475","950":"#232b48"},"indigo":{"50":"#dee4f7","100":"#d3daf4","200":"#c0c9ee","300":"#a6b1e6","400":"#8a92dc","500":"#7f81d5","600":"#6b66c5","700":"#5c55ad","800":"#4b478c","900":"#403f70","950":"#262541"}};

function hexToChannels(hex) {
  const h = hex.replace('#', '');
  return [0, 2, 4].map((i) => parseInt(h.slice(i, i + 2), 16)).join(' ');
}

function mirrorShade(n) {
  if (n === 50) return 950;
  if (n === 950) return 50;
  return 1000 - n;
}

function varsFor(mode) {
  const dark = mode === 'dark';
  const base = dark ? BASE_DARK : BASE_LIGHT;
  const neutral = dark ? NEUTRAL_DARK : NEUTRAL_LIGHT;
  const lines = [];
  Object.keys(base).forEach((k) => lines.push('--c-' + k + ': ' + hexToChannels(base[k]) + ';'));
  HUE_SHADES.forEach((n) => lines.push('--c-zinc-' + n + ': ' + hexToChannels(neutral[n]) + ';'));
  Object.keys(HUES_DARK).forEach((hue) => {
    HUE_SHADES.forEach((n) => {
      const src = dark ? n : mirrorShade(n);
      lines.push('--c-' + hue + '-' + n + ': ' + hexToChannels(HUES_DARK[hue][src]) + ';');
    });
  });
  return lines.join(' ');
}

/* CSS text: dark variables on :root, light variables on html.light, and the teleprompter always dark. */
export function themeCss() {
  const darkVars = varsFor('dark');
  return (
    ':root { ' + darkVars + ' }\n' +
    'html.light { ' + varsFor('light') + ' }\n' +
    'html:not(.s1) .teleprompter-root, html.light:not(.s1) .teleprompter-root { ' + darkVars + ' color-scheme: dark; }\n'
  );
}

function channelColor(name) {
  return 'rgb(var(--c-' + name + ') / <alpha-value>)';
}

/* Colour map for the Tailwind config. */
export function tailwindThemeColors() {
  const colors = {};
  ['white', 'black', 'panel', 'panel2', 'deep'].forEach((k) => {
    colors[k] = channelColor(k);
  });
  const scale = (name) => {
    const o = {};
    HUE_SHADES.forEach((n) => {
      o[n] = channelColor(name + '-' + n);
    });
    return o;
  };
  colors.zinc = scale('zinc');
  Object.keys(HUES_DARK).forEach((hue) => {
    colors[hue] = scale(hue);
  });
  return colors;
}

/* Hues whose solid 500/600 fill carries white text in the light theme. */
export const SOLID_FILL_HUES = Object.keys(HUES_DARK);
