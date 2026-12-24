'use client'
import { useLayoutEffect, useRef } from 'react'
import { Scene, H, type Kit, type Piece } from './kit'
import { pi3 } from './devices'
import { slab } from './shapes'
import { box2, canvasMap, extrude, paint, pipe, rounded } from '@/engine/toon'

type C = CanvasRenderingContext2D
type Vec = [number, number, number]

const TAU = Math.PI * 2
const clamp = (x: number, a = 0, b = 1) => Math.min(b, Math.max(a, x))
const ease = (x: number) => { x = clamp(x); return x * x * x * (x * (6 * x - 15) + 10) }
const pulse = (t: number, a: number, b: number, d = 0.4) => ease((t - a) / d) - ease((t - b) / d)

const OUTFIT = '"Outfit Variable", sans-serif'
export const HUE = { blue: '#6ea8ff', green: '#5dd68c', violet: '#a78bfa', amber: '#f5b84a', red: '#f25f5c', cyan: '#67d3f0', white: '#f2f2f4', orange: '#ff7a1a' }

const ICON: Record<string, string> = {
  cpu: 'M6 4h12a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2Z M9.5 9.5h5v5h-5Z M15 1.5V4 M15 20v2.5 M1.5 15H4 M1.5 9H4 M20 15h2.5 M20 9h2.5 M9 1.5V4 M9 20v2.5',
  nodes: 'M3 9V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2v4 M3 15v4a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-4 M3 12h4l2-4 4 8 2-4h6',
  pods: 'M21 8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.73l7 4a2 2 0 0 0 2 0l7-4A2 2 0 0 0 21 16Z M3.3 7 12 12l8.7-5 M12 22V12',
  watts: 'M13 2 3 14h9l-1 8 10-12h-9l1-8Z',
  moon: 'M12 3a6 6 0 0 0 9 9 9 9 0 1 1-9-9Z',
  sun: 'M16 12a4 4 0 1 1-8 0 4 4 0 0 1 8 0Z M12 2v2 M12 20v2 M4.9 4.9l1.4 1.4 M17.7 17.7l1.4 1.4 M2 12h2 M20 12h2 M6.3 17.7l-1.4 1.4 M19.1 4.9l-1.4 1.4',
  rain: 'M4 14.9A7 7 0 1 1 15.7 8h1.8a4.5 4.5 0 0 1 2.5 8.2 M16 14v6 M8 14v6 M12 16v6',
  weather: 'M12 2v2 M4.93 4.93l1.41 1.41 M20 12h2 M19.07 4.93l-1.41 1.41 M15.95 12.65a4 4 0 0 0-5.93-4.13 M13 22H7a5 5 0 1 1 4.9-6H13a3 3 0 0 1 0 6Z',
  wind: 'M17.7 7.7a2.5 2.5 0 1 1 1.8 4.3H2 M9.6 4.6A2 2 0 1 1 11 8H2 M12.6 19.4A2 2 0 1 0 14 16H2',
  thermal: 'M14 4v10.54a4 4 0 1 1-4 0V4a2 2 0 0 1 4 0Z',
  mem: 'M6 19v-3 M10 19v-3 M14 19v-3 M18 19v-3 M8 11V9 M16 11V9 M12 11V9 M2 15h20 M2 7a2 2 0 0 1 2-2h16a2 2 0 0 1 2 2v1.1a2 2 0 0 0 0 3.8V17a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2v-5.1a2 2 0 0 0 0-3.8Z',
  music: 'M9 18V5l12-2v13 M9 18a3 3 0 1 1-6 0 3 3 0 0 1 6 0Z M21 16a3 3 0 1 1-6 0 3 3 0 0 1 6 0Z',
  git: 'M15 12a3 3 0 1 1-6 0 3 3 0 0 1 6 0Z M2 12h7 M15 12h7',
  printer: 'M3 7V5a2 2 0 0 1 2-2h2 M17 3h2a2 2 0 0 1 2 2v2 M21 17v2a2 2 0 0 1-2 2h-2 M7 21H5a2 2 0 0 1-2-2v-2 M12 7l4.5 2.5v5L12 17l-4.5-2.5v-5Z M7.5 9.5 12 12l4.5-2.5 M12 12v5',
  iss: 'M13 7 9 3 5 7l4 4 M17 11l4 4-4 4-4-4 M8 12l4 4 6-6-4-4Z M16 8l3-3 M9 21a6 6 0 0 0-6-6',
}
const icon = (c: C, name: string, x: number, y: number, s: number, color: string, w = 2) => { c.save(); c.translate(x - s / 2, y - s / 2); c.scale(s / 24, s / 24); c.strokeStyle = color; c.lineWidth = w; c.lineCap = c.lineJoin = 'round'; c.stroke(new Path2D(ICON[name])); c.restore() }

const GAP = 0.36
const arc = (c: C, from: number, to: number, color: string, w = 11) => { if (to <= from) return; const a = -Math.PI / 2 + GAP, s = TAU - GAP * 2; c.strokeStyle = color; c.lineWidth = w; c.lineCap = 'round'; c.beginPath(); c.arc(120, 120, 107, a + s * from, a + s * to); c.stroke() }

type Dial = { icon: string; hue: string; ring: number | [number, string][]; n: string; unit?: string; pill: string; low?: (c: C, t: number) => void }

const spark = (hue: string, pts: number[]) => (c: C) => {
  c.strokeStyle = hue; c.lineWidth = 5; c.lineCap = c.lineJoin = 'round'; c.beginPath()
  const n = pts.length - 1; pts.forEach((p, i) => { const x = 76 + (i / n) * 88, y = 202 - p * 24; if (i) c.lineTo(x, y); else c.moveTo(x, y) }); c.stroke()
  c.fillStyle = '#fff'; c.beginPath(); c.arc(164, 202 - pts[n] * 24, 5.5, 0, 7); c.fill()
}
const bars = (list: number[], color: (i: number) => string, w = 9) => (c: C) => { const n = list.length, s = w + 5, x0 = 120 - (n * s - 5) / 2; list.forEach((v, i) => { c.fillStyle = '#2b2b33'; c.beginPath(); c.roundRect(x0 + i * s, 176, w, 26, w / 2.6); c.fill(); c.fillStyle = color(i); const h = Math.max(w * 0.7, v * 26); c.beginPath(); c.roundRect(x0 + i * s, 202 - h, w, h, w / 2.6); c.fill() }) }
const load = (x: number) => 0.34 + 0.12 * Math.sin(x * TAU) + 0.07 * Math.sin(x * TAU * 3 + 1) + 0.52 * Math.exp(-(((((x % 1) + 1) % 1) - 0.55) ** 2) / 0.0016)

export const DIALS: Record<string, Dial> = {
  cpu: { icon: 'cpu', hue: HUE.blue, ring: 0.39, n: '39', unit: '%', pill: 'cpu load', low: (c, t) => spark(HUE.blue, Array.from({ length: 34 }, (_, i) => load(i / 34 * 0.8 + t / 6 + 0.02)))(c) },
  nodes: { icon: 'nodes', hue: HUE.green, ring: Array.from({ length: 7 }, () => [1 / 7, HUE.green]), n: '7/7', pill: 'nodes ready', low: (c, t) => { c.fillStyle = HUE.green; c.globalAlpha = 0.45 + 0.55 * Math.cos(t * TAU / 1.5) ** 2; c.beginPath(); c.arc(120, 190, 7, 0, 7); c.fill(); c.globalAlpha = 1 } },
  pods: { icon: 'pods', hue: HUE.green, ring: 0.965, n: '57', pill: 'pods running' },
  mem: { icon: 'mem', hue: HUE.violet, ring: 0.67, n: '67', unit: '%', pill: 'memory', low: spark(HUE.violet, [0.3, 0.28, 0.36, 0.34, 0.42, 0.5, 0.48, 0.62, 0.66, 0.78]) },
  thermal: { icon: 'thermal', hue: HUE.red, ring: 0.83, n: '78', unit: '°', pill: 'hottest node', low: bars([1, 0.24, 0.46, 0.24, 0.42, 0.2, 0.36], i => i ? '#3f8f63' : HUE.red) },
  watts: { icon: 'watts', hue: HUE.amber, ring: Array.from({ length: 24 }, (_, i) => [1 / 24, i > 17 ? '#8a6c35' : i > 14 ? '#3b7a63' : i > 13 ? '#f2f2f4' : i > 6 ? HUE.amber : i ? i % 3 ? '#4cc38a' : '#55c8c0' : HUE.amber]), n: '63', unit: 'W', pill: 'rack power' },
  weather: { icon: 'weather', hue: HUE.amber, ring: 0.6, n: '16', unit: '°', pill: 'rain 19:00', low: spark(HUE.amber, [0.62, 0.74, 0.8, 0.8, 0.74, 0.62, 0.48, 0.32]) },
  wind: { icon: 'wind', hue: HUE.cyan, ring: 0.3, n: '20', pill: 'km/h wind', low: c => { for (let i = 0; i < 9; i++) { c.strokeStyle = i === 5 ? HUE.cyan : '#6a6a75'; c.lineWidth = 4; c.lineCap = 'round'; c.beginPath(); c.moveTo(80 + i * 10, 180); c.lineTo(80 + i * 10, i % 2 ? 188 : 196); c.stroke() } } },
  rain: { icon: 'rain', hue: HUE.blue, ring: 0.78, n: '5', pill: 'min to rain', low: bars([0.1, 0.5, 1, 0.7, 0.3, 0.1, 0.1], () => HUE.blue) },
  moon: { icon: 'moon', hue: '#cfcfda', ring: 0.2, n: '20', unit: '%', pill: 'moon' },
  sun: { icon: 'sun', hue: HUE.amber, ring: 0.52, n: '20:15', pill: 'sunset' },
  git: { icon: 'git', hue: '#4cc38a', ring: 0.68, n: '28', pill: 'contributions', low: bars([0.95, 0.05, 0.05, 0.05, 0.05, 0.05, 0.05], i => i ? '#2b2b33' : '#4cc38a') },
  printer: { icon: 'printer', hue: '#ff6a13', ring: 0.17, n: '17', unit: '%', pill: '56 min left' },
}

export function dial(c: C, name: string, t = 0, over: Partial<Dial> = {}) {
  const d = { ...DIALS[name], ...over }
  c.fillStyle = '#0a0a0d'; c.fillRect(0, 0, 240, 240); arc(c, 0, 1, '#2b2b33')
  if (typeof d.ring === 'number') arc(c, 0, d.ring, d.hue)
  else { let a = 0; const n = d.ring.length, g = n > 9 ? 0.01 : 0.013; for (const [part, color] of d.ring) { arc(c, a + (a ? g : 0), a + part - (a + part < 0.999 ? g : 0), color); a += part } }
  icon(c, d.icon, 120, 18, 31, '#a5a5b0', 2.3)
  const size = d.n.length > 3 ? 66 : 84
  c.textBaseline = 'alphabetic'; c.textAlign = 'left'; c.font = `700 ${size}px ${OUTFIT}`; const w = c.measureText(d.n).width
  c.font = `600 34px ${OUTFIT}`; const u = d.unit ? c.measureText(d.unit).width + 4 : 0, x = 120 - (w + u * 0.75) / 2
  c.fillStyle = '#f2f2f4'; c.font = `700 ${size}px ${OUTFIT}`; c.fillText(d.n, x, size > 70 ? 118 : 112)
  if (d.unit) { c.fillStyle = '#9b9ba6'; c.font = `600 34px ${OUTFIT}`; c.fillText(d.unit, x + w + 4, 84) }
  c.font = `600 26px ${OUTFIT}`; const pw = c.measureText(d.pill).width + 24, y = d.low ? 150 : 160
  c.globalAlpha = 0.24; c.fillStyle = d.hue; c.beginPath(); c.roundRect(120 - pw / 2, y - 18, pw, 36, 18); c.fill(); c.globalAlpha = 1
  c.fillStyle = d.hue; c.textAlign = 'center'; c.fillText(d.pill, 120, y + 8.6)
  d.low?.(c, t)
}

const LAND = '*-90,-156 -87,-160 -101,-162 -108,-160 -97,-156|*-137,-142 -138,-144 -142,-145 -150,-144 -148,-143 -144,-142 -143,-139 -141,-138|*-117,-128 -124,-130 -124,-132 -131,-136 -124,-141 -122,-147 -141,-153 -154,-153 -147,-156 -156,-157 -156,-158 -116,-166 -57,-161 -59,-159 -71,-159 -71,-156 -35,-150 -31,-149 -33,-148 -31,-146 -14,-142 0,-143 15,-140 22,-142 27,-140 54,-141 68,-137 77,-140 109,-132 123,-136 138,-136 139,-138 136,-141 138,-141 136,-144 140,-145 148,-140 176,-132 179,-134 199,-134 206,-131 212,-134 227,-132 235,-134 266,-133 270,-131 275,-134 291,-134 298,-137 341,-143 342,-144 339,-147 327,-152 329,-156 334,-158 324,-158 320,-162 339,-168 360,-169 360,-180 -360,-180 -360,-169 -358,-168 -340,-168 -316,-171 -286,-170 -307,-167 -306,-164 -314,-162 -293,-161 -311,-158 -316,-156 -317,-154 -303,-155 -292,-153 -292,-151 -290,-150 -228,-147 -225,-149 -201,-151 -207,-145 -150,-148 -135,-145 -137,-139 -135,-135 -126,-129 -116,-127|-136,-108 -130,-109 -136,-111 -147,-108 -149,-106 -142,-108 -139,-105|291,-82 297,-82 295,-86 292,-87 289,-82|346,-82 348,-83 346,-88 337,-93 333,-92 334,-90|349,-72 354,-76 357,-75 350,-83 348,-79 349,-75 345,-69|100,-27 101,-31 94,-50 88,-50 87,-43 89,-32 95,-29 98,-24|287,-28 291,-30 293,-38 298,-41 306,-52 306,-63 299,-76 293,-78 290,-76 287,-78 281,-76 276,-71 276,-69 274,-71 276,-66 272,-70 269,-65 263,-63 233,-70 230,-68 232,-64 229,-57 227,-52 228,-53 227,-49 228,-44 228,-45 242,-39 251,-28 259,-30 261,-25 265,-24 265,-22 273,-24 271,-30 280,-35 284,-22|217,-14 222,-13 231,-17 221,-16 211,-14 212,-12|268,-2 271,-7 277,-3 289,-8 302,-21 296,-20 289,-15 285,-19 275,-17 277,-15 276,-11 267,-7 266,-8 264,-6 267,-4 261,-2|250,3 247,0 240,0 242,-3 247,-1 243,-4 246,-11 243,-9 242,-5 241,-11 239,-11 238,-6 240,1|212,-12 205,-8 191,10 195,10 208,0 207,-1 212,-6|236,4 238,2 236,2 232,-8 230,-8 220,-6 218,1 219,4 221,3 233,14 238,11 235,6|253,17 251,11 247,16 246,15 244,14 245,16 251,18 251,20|162,12 160,14 160,20 162,19 164,15|243,37 245,34 243,29 248,28 248,25 247,26 240,30|-145,40 -137,37 -142,37 -149,37 -145,37 -147,39|-159,46 -148,41 -156,40 -154,41 -159,43 -164,45 -170,44 -165,46|282,74 281,70 272,67 270,69 262,68 264,66 261,62 259,67 265,71 271,71 273,75 279,76 281,82 283,83 284,80|288,88 291,89 291,87 280,83 284,91|-112,101 -114,100 -106,97 -106,93 -108,96 -111,94 -119,95 -115,101 -112,103|287,101 289,98 286,99 285,96 287,92 284,92 284,99 284,108|-14,105 -20,104 -19,108 -15,110 -11,109|-6,117 -8,115 -4,115 -6,112 3,105 3,103 -12,100 -7,103 -11,104 -6,108 -11,111 -12,114 -10,117|-29,133 -27,130 -37,127 -46,128 -44,129 -48,130 -44,130 -49,131 -47,133|-350,133 -340,132 -345,131 -346,129 -352,131 -357,132 -360,130 -360,138|-181,139 -181,137 -178,139 -175,134 -171,140 -165,139 -163,138 -163,135 -172,133 -175,130 -186,124 -189,118 -186,118 -185,114 -165,110 -164,107 -160,102 -157,105 -160,109 -153,113 -157,118 -155,120 -156,125 -148,125 -139,122 -139,118 -135,116 -129,121 -124,113 -115,109 -111,104 -120,100 -133,100 -142,94 -130,98 -128,97 -130,96 -129,92 -123,92 -121,94 -120,92 -131,87 -132,89 -129,91 -134,90 -141,86 -140,83 -147,82 -144,82 -148,82 -150,78 -151,79 -152,74 -153,78 -154,76 -151,71 -163,63 -161,50 -168,60 -178,61 -180,58 -188,59 -193,57 -196,45 -193,39 -189,36 -184,37 -181,42 -174,43 -178,32 -167,31 -168,22 -163,18 -159,19 -154,17 -150,22 -144,25 -143,18 -140,24 -136,21 -124,21 -125,20 -114,12 -108,12 -103,8 -100,3 -101,0 -90,-3 -89,-5 -80,-6 -71,-10 -69,-15 -77,-26 -82,-44 -95,-50 -98,-57 -108,-69 -112,-70 -117,-68 -114,-74 -118,-77 -125,-78 -125,-82 -130,-82 -127,-85 -135,-91 -135,-93 -131,-94 -138,-101 -136,-105 -143,-108 -151,-103 -151,-97 -148,-94 -151,-93 -149,-88 -146,-89 -145,-85 -149,-86 -147,-74 -143,-65 -140,-40 -143,-35 -152,-29 -160,-14 -162,-12 -160,-5 -162,-4 -162,-2 -154,8 -156,17 -159,18 -162,14 -171,20 -175,27 -207,37 -211,40 -212,46 -228,63 -230,64 -229,60 -219,47 -220,46 -224,49 -225,52 -230,55 -228,57 -235,66 -241,69 -249,81 -249,96 -245,94 -246,98 -255,102 -256,105 -268,116 -294,122 -303,118 -301,123 -317,112 -330,109 -315,115 -314,118 -324,117 -324,119 -332,123 -329,126 -322,128 -323,129 -322,130 -330,129 -336,131 -323,132 -334,137 -313,143 -273,138 -256,141 -218,135 -216,136 -218,137 -216,137 -212,138 -203,135 -195,137 -192,136 -192,135 -188,138 -193,140 -190,144|-228,146 -220,146 -216,143 -217,146 -211,145 -209,142 -202,139 -205,139 -205,138 -214,138 -232,138 -235,140 -225,141 -236,141 -232,143 -239,143|-173,146 -172,145 -165,148 -161,144 -156,145 -144,143 -136,140 -134,138 -138,137 -124,134 -128,130 -136,133 -129,127 -130,125 -138,127 -132,124 -150,129 -157,129 -148,131 -146,135 -158,140 -177,141 -180,144 -177,147 -172,148|-241,143 -246,142 -252,144 -248,147 -250,149 -243,149 -231,147|115,141 107,142 103,144 111,150 122,153 138,153 117,149 111,145|-189,154 -178,151 -162,151 -160,151 -161,149 -185,150 -188,153 -194,154|214,154 228,152 219,148 246,146 247,147 254,147 263,142 265,144 280,143 278,145 281,146 318,142 322,139 336,139 339,137 342,138 341,140 357,139 360,138 360,130 355,129 359,125 347,123 341,120 327,120 324,116 326,115 324,110 314,102 312,114 327,122 329,125 320,121 319,124 313,123 308,120 310,118 284,118 270,109 280,108 283,104 276,93 270,87 265,87 255,80 259,74 258,70 253,69 252,73 254,74 249,76 251,79 242,78 243,82 236,78 238,75 245,75 238,70 244,63 243,56 232,46 222,43 221,41 217,43 212,40 219,27 218,23 210,17 210,20 200,27 198,18 206,11 208,3 203,6 200,13 197,16 198,23 194,34 188,32 189,36 183,46 174,43 173,40 161,32 160,21 155,16 147,32 145,43 141,42 133,51 115,51 113,54 109,53 103,56 100,60 96,60 102,50 103,52 104,48 108,48 113,53 114,48 120,45 111,34 87,25 85,34 69,56 70,59 68,55 65,60 74,44 75,37 87,25 85,23 89,21 102,24 101,18 93,6 81,-5 77,-12 82,-29 70,-40 71,-48 65,-51 64,-58 56,-66 40,-70 37,-68 28,-43 23,-33 27,-21 24,-10 18,-2 19,7 17,10 12,9 9,13 -4,9 -18,10 -33,24 -35,29 -32,36 -34,44 -29,53 -19,60 -19,65 -12,72 -4,70 3,73 19,75 22,74 21,68 38,61 43,66 58,62 68,62 72,73 55,73 52,79 67,84 77,82 83,84 73,90 78,95 70,93 73,90 68,89 65,91 67,92 61,93 55,85 58,82 45,81 48,75 46,76 45,73 39,81 39,83 26,91 25,88 37,80 34,81 32,76 31,80 18,89 6,86 6,84 2,82 0,77 -4,73 -11,72 -18,74 -19,86 -3,88 -2,92 -9,97 -3,97 -4,100 3,100 9,106 16,107 17,114 21,115 22,113 19,111 22,108 39,109 43,110 43,115 48,114 49,117 47,118 58,120 46,120 43,121 43,126 51,130 44,131 36,125 34,123 38,120 34,117 32,112 26,111 21,119 17,117 11,117 10,124 30,136 49,142 56,142 63,141 60,140 62,139 81,136 82,134 80,133 66,133 70,132 70,129 74,128 74,130 79,129 84,133 88,132 89,134 87,137 93,137 94,135 91,134 93,133 107,138 120,137 122,138 121,140 137,136 138,137 134,139 133,142 138,146 145,146 144,143 147,137 143,133 145,132 150,136 147,139 149,141 146,143 149,146 153,142 152,144 155,145 163,144 161,147 174,148 172,149 174,150 202,153 209,155|*-137,166 -124,165 -154,159 -151,157 -160,154 -156,154 -179,153 -176,154 -177,156 -170,155 -176,157 -170,159 -174,161 -164,161 -175,161 -183,164|*-54,167 -42,165 -63,164 -24,163 -40,160 -35,160 -39,158 -37,154 -43,153 -40,152 -39,150 -41,150 -39,149 -47,147 -45,144 -50,145 -44,141 -51,143 -53,140 -45,140 -80,131 -86,125 -87,120 -93,122 -98,123 -107,132 -108,134 -102,140 -109,139 -109,142 -103,141 -112,143 -109,145 -115,149 -123,152 -137,152 -143,154 -134,155 -146,157 -131,159 -136,160 -121,164 -89,163 -94,165 -87,166'
  .split('|').map(s => ({ ice: s[0] === '*', pts: s.replace('*', '').split(' ').map(p => p.split(',').map(v => +v / 2) as [number, number]) }))
const DRY: [number, number][][] = [
  [[-17, 16], [-15, 27], [-8, 30], [10, 33], [25, 31], [35, 32], [47, 31], [57, 24], [52, 17], [43, 12.5], [36, 17], [20, 15], [0, 16]],
  [[122, -20], [135, -19], [142, -25], [138, -31], [126, -31], [118, -26]], [[60, 38], [75, 44], [100, 44], [112, 42], [98, 37], [80, 37], [64, 30], [54, 31]], [[13, -18], [17, -28], [24, -26], [21, -19]],
]
export const orbit = (a: number): [number, number] => { const i = 51.6 * Math.PI / 180, s = Math.asin(Math.sin(i) * Math.sin(a)); return [Math.atan2(Math.cos(i) * Math.sin(a), Math.cos(a)) * 180 / Math.PI - 62, s * 180 / Math.PI] }

export function globe(c: C, x: number, y: number, R: number, lon: number, lat: number, small = false) {
  const p0 = lat * Math.PI / 180, l0 = lon * Math.PI / 180
  const at = (lo: number, la: number, k = 1): Vec => { const p = la * Math.PI / 180, l = lo * Math.PI / 180 - l0, cp = Math.cos(p); return [x + R * k * cp * Math.sin(l), y - R * k * (Math.cos(p0) * Math.sin(p) - Math.sin(p0) * cp * Math.cos(l)), Math.sin(p0) * Math.sin(p) + Math.cos(p0) * cp * Math.cos(l)] }
  const shape = (pts: [number, number][]) => {
    const p = new Path2D(); let seen = false, first = true
    pts.forEach((a, i) => {
      const b = pts[(i + 1) % pts.length], n = Math.max(1, Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) / 6))
      for (let k = 0; k < n; k++) {
        let [X, Y, Z] = at(a[0] + (b[0] - a[0]) * k / n, a[1] + (b[1] - a[1]) * k / n)
        if (Z < 0) { const d = Math.hypot(X - x, Y - y) || 1; X = x + (X - x) / d * R * 1.02; Y = y + (Y - y) / d * R * 1.02; Z = 0 } else seen = true
        if (first) p.moveTo(X, Y); else p.lineTo(X, Y); first = false
      }
    })
    p.closePath(); return seen ? p : null
  }
  c.save(); c.beginPath(); c.arc(x, y, R, 0, 7); c.clip(); c.fillStyle = '#1f5fd6'; c.fillRect(x - R, y - R, R * 2, R * 2)
  const land = new Path2D()
  for (const l of LAND) { const p = shape(l.pts); if (!p) continue; if (!l.ice) land.addPath(p); c.fillStyle = l.ice ? '#f4f7fb' : '#35b36a'; c.fill(p) }
  c.save(); c.clip(land); for (const d of DRY) { const p = shape(d); if (p) { c.fillStyle = '#f2c878'; c.fill(p) } } c.restore()
  const night = new Path2D(); night.rect(x - R * 2, y - R * 2, R * 4, R * 4); night.arc(x + R * 0.24, y - R * 0.12, R * 1.06, 0, 7); c.fillStyle = 'rgba(8,16,52,0.5)'; c.fill(night, 'evenodd')
  if (!small) { const deep = new Path2D(); deep.rect(x - R * 2, y - R * 2, R * 4, R * 4); deep.arc(x + R * 0.4, y - R * 0.2, R * 1.08, 0, 7); c.fill(deep, 'evenodd') }
  c.restore()
  return at
}

function station(c: C, x: number, y: number, s: number, turn: number) {
  c.save(); c.translate(x, y); c.rotate(turn); c.scale(s, s); c.lineJoin = 'round'
  const part = (X: number, Y: number, w: number, h: number, r: number, fill: string) => { c.beginPath(); c.roundRect(X, Y, w, h, r); c.fillStyle = fill; c.fill(); c.lineWidth = 1.5; c.strokeStyle = '#17171a'; c.stroke() }
  c.lineWidth = 9; c.strokeStyle = '#17171a'; c.strokeRect(-46, -2, 92, 4)
  for (const X of [-46, -33, 23, 36]) for (const Y of [-29, 5]) { part(X, Y, 10, 24, 1.2, '#ffb02e'); c.lineWidth = 0.9; c.beginPath(); c.moveTo(X + 5, Y); c.lineTo(X + 5, Y + 24); for (let i = 1; i < 4; i++) { c.moveTo(X, Y + i * 6); c.lineTo(X + 10, Y + i * 6) } c.stroke() }
  part(-46, -2.6, 92, 5.2, 1.4, '#d9dbe3')
  part(-15, -16, 6, 12, 1, '#ffffff'); part(9, -16, 6, 12, 1, '#ffffff')
  part(-6, -22, 12, 44, 5, '#ffffff'); part(-17, 5, 34, 9, 4, '#ffffff'); part(-6, -8, 12, 7, 1, '#e3e5ec'); part(-4, 22, 8, 7, 2.4, '#d9dbe3')
  c.restore()
}

export function issDial(c: C, a: number, big = false) {
  const [lon, lat] = orbit(a), at = (c.fillStyle = '#0a0a0d', c.fillRect(0, 0, 240, 240), globe(c, 120, 120, 90, lon - (big ? 4 : 16), lat * 0.72 - (big ? 12 : 4), !big))
  const line = (from: number, to: number, dash: number[]) => { c.setLineDash(dash); c.strokeStyle = '#fff'; c.lineWidth = big ? 1.7 : 4; c.lineCap = 'round'; c.beginPath(); let on = false; for (let i = 0; i <= 60; i++) { const [lo, la] = orbit(from + (to - from) * i / 60), [X, Y, Z] = at(lo, la, 1.03); if (Z > 0.02) { if (on) c.lineTo(X, Y); else c.moveTo(X, Y); on = true } else on = false } c.stroke(); c.setLineDash([]) }
  line(a - 1.7, a, []); line(a, a + 0.9, big ? [3.2, 4.2] : [7, 9])
  arc(c, 0, 1, '#f2f2f4', big ? 9 : 11); icon(c, 'iss', 120, 18, big ? 26 : 31, '#c9c9d2', 2.2)
  const [X, Y] = at(lon, lat, 1.03), [X2, Y2] = at(...orbit(a + 0.05), 1.03)
  station(c, X, Y, big ? 0.56 : 0.66, Math.atan2(Y2 - Y, X2 - X) + Math.PI / 2 + 0.5)
}

export function Draw({ w, h = H, t = 0, draw }: { w: number; h?: number; t?: number; draw: (c: C, t: number) => void }) {
  const ref = useRef<HTMLCanvasElement>(null)
  useLayoutEffect(() => { const c = ref.current!.getContext('2d')!; c.setTransform(2, 0, 0, 2, 0, 0); c.clearRect(0, 0, w, h); draw(c, t) })
  return <canvas ref={ref} width={w * 2} height={h * 2} style={{ position: 'absolute', left: 0, top: 0, width: w, height: h }} />
}
const round = (c: C, x: number, y: number, r: number, draw: (c: C) => void) => { c.save(); c.beginPath(); c.arc(x, y, r, 0, 7); c.clip(); c.translate(x - r, y - r); c.scale(r / 120, r / 120); draw(c); c.restore() }

const flat = Math.PI / 2
type Add = Kit['add']

export function panel(add: Add, parent: import('three').Object3D, THREE: Kit['THREE'], draws: ((c: C, t: number) => void)[], res = 2.6) {
  const at = (geo: import('three').BufferGeometry, look: Parameters<typeof paint>[1], p: Vec, r: Vec = [0, 0, 0]) => add(geo, look, p, r, parent)
  at(slab(1120, 292, 70, 30, 5), { color: '#292932', shade: 0.34 }, [0, 0, -35])
  const maps = draws.map((draw, i) => {
    const x = (i - 1.5) * 246, ring = new THREE.Shape(); ring.absarc(0, 0, 113, 0, TAU, false); const hole = new THREE.Path(); hole.absarc(0, 0, 101, 0, TAU, true); ring.holes.push(hole)
    at(extrude(ring, 12, 48), { color: '#3a3a46', shade: 0.3 }, [x, 0, 0])
    const m = canvasMap(240, 240, c => draw(c, 0), res); at(new THREE.CircleGeometry(102, 72), { map: m.map, glow: 1, shade: 0 }, [x, 0, 3])
    return m
  })
  for (const x of [-526, 526]) for (const y of [-108, 108]) screw(add, parent, THREE, x, y, 0, 15)
  return (t: number) => maps.forEach((m, i) => m.redraw(c => draws[i](c, t)))
}
export function screw(add: Add, parent: import('three').Object3D, THREE: Kit['THREE'], x: number, y: number, z: number, r: number) {
  add(new THREE.CylinderGeometry(r, r, r * 0.9, 30), { color: '#e4e5ea', shade: 0.18 }, [x, y, z + r * 0.45], [flat, 0, 0], parent)
  add(new THREE.CircleGeometry(r * 0.52, 6), { color: '#55555f', shade: 0 }, [x, y, z + r * 0.9 + 0.4], [0, 0, 0.3], parent)
}

const lerp = (a: number, b: number, x: number) => a + (b - a) * x
const mixDial = (c: C, a: (c: C) => void, b: (c: C) => void, x: number) => { (x < 0.5 ? a : b)(c); const k = 1 - Math.abs(x * 2 - 1); if (k > 0) { c.fillStyle = '#0a0a0d'; c.globalAlpha = k; c.fillRect(0, 0, 240, 240); c.globalAlpha = 1 } }

const live: ((c: C, t: number) => void)[] = [
  (c, t) => { const v = 0.39 + 0.19 * pulse(t, 0.9, 3.6, 0.9) + 0.06 * pulse(t, 4.2, 5.1, 0.4); dial(c, 'cpu', t, { ring: v, n: String(Math.round(v * 100)) }) },
  (c, t) => dial(c, 'nodes', t),
  (c, t) => { mixDial(c, c => issDial(c, lerp(0.5, 1.35, (t < 4.4 ? t : t - 6) / 4.4)), c => dial(c, 'watts', t), pulse(t, 3.6, 5.2, 0.7)) },
  (c, t) => mixDial(c, c => dial(c, 'pods', t, { ring: 0.965 }), c => dial(c, 'weather', t), pulse(t, 1.3, 4, 0.7)),
]

const D = 52, G = 4, PW = D * 4 + G * 3, WATER = 45
type P = (x: number, y: number, color: string, w?: number, h?: number) => void
const sprite = (p: P, rows: string[], x: number, y: number, key: Record<string, string>, turn = false) => rows.forEach((r, j) => [...r].forEach((v, i) => { if (key[v]) p(x + (turn ? r.length - 1 - i : i), y + j, key[v]) }))
const CAT: Record<string, string[]> = {
  leap: ['..................', '##...........#..#.', '.##..........####.', '..##.......######.', '...##############y', '....############.#', '...############...', '..###......####...', '.##..........##...', '##............##..'],
  land: ['...........#..#...', '#..........####...', '#.........#####y..', '##.......#######..', '.##..#########....', '..###########.....', '..###########.....', '..####...####.....', '..##.#...##.#.....', '..................'],
  fall: ['##................', '.##...............', '..##.........#..#.', '..#####......####.', '...##############y', '....#############.', '....###########...', '...###....#####...', '...#.......#.##...', '...........#..#...'],
}
const GULL = [['....ww......', '....www.....', '.....www....', '.gwwwwwwww..', '..gwwwwwwkw.', '....wwww..oo'], ['............', '............', '.gwwwwwwww..', '..gwwwwwwkw.', '....wwww..oo', '...www......', '...ww.......']]
const FISH = ['s..ss.', 'sssssk', 's..ss.']
const HOUSE = [
  { x: -4, w: 25, y: 28, kind: 'step', c: '#8c2f45', d: '#6d2338' }, { x: 22, w: 24, y: 24, kind: 'bell', c: '#2f3f9e', d: '#25327f' }, { x: 47, w: 26, y: 29, kind: 'spout', c: '#c4502f', d: '#9e3e24' },
  { x: 74, w: 25, y: 23, kind: 'step', c: '#236b5b', d: '#1a5347' }, { x: 100, w: 26, y: 27, kind: 'neck', c: '#8c2f45', d: '#6d2338' }, { x: 127, w: 24, y: 31, kind: 'spout', c: '#2f3f9e', d: '#25327f' },
  { x: 152, w: 26, y: 25, kind: 'step', c: '#c4502f', d: '#9e3e24' }, { x: 179, w: 24, y: 23, kind: 'bell', c: '#4d2f7d', d: '#3c2463' }, { x: 204, w: 25, y: 28, kind: 'neck', c: '#236b5b', d: '#1a5347' },
]
const gable = (kind: string, d: number, half: number) => Math.min(half, kind === 'step' ? 3 + Math.floor(d / 2.5) * 2.4 : kind === 'spout' ? 2 + d * 1.15 : kind === 'bell' ? (d < 3 ? 3 : d < 7 ? 5 : 5 + (d - 6) ** 1.7) : d < 9 ? 5 : half)

function town(p: P, t: number) {
  const BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5], sky = ['#2c1f70', '#52288a', '#8c3297', '#cf4688', '#f4705e', '#ffa24a']
  for (let y = 0; y < WATER; y++) for (let x = 0; x < PW; x++) { const v = y / 6.6, i = Math.floor(v); p(x, y, sky[Math.min(5, i + ((v - i - 0.4) / 0.6 > (BAYER[y % 4 * 4 + x % 4] + 0.5) / 16 ? 1 : 0))]) }
  for (let i = 0; i < 26; i++) { const x = (i * 47 + 11) % PW, y = (i * 29) % 13, on = Math.sin(t * TAU / 6 * (1 + i % 3) + i) > -0.6; if (on) p(x, y, i % 4 ? '#b9a5ee' : '#ffffff') }
  for (let y = -15; y <= 15; y++) { const w = Math.floor(Math.sqrt(15.4 ** 2 - y * y)); p(137 - w, 20 + y, '#ffd84a', w * 2 + 1) }
  for (let x = 0; x < PW; x++) { const h = 36 - [0, 2, 1, 3][(x / 9 | 0) % 4] ; p(x, h, '#5b2a78', 1, WATER - h) }
  for (const h of HOUSE) {
    const half = h.w / 2, mid = h.x + half
    for (let y = h.y; y < WATER; y++) { const g = Math.round(gable(h.kind, y - h.y, half)), before = y > h.y ? Math.round(gable(h.kind, y - h.y - 1, half)) : 0, a = Math.round(mid - g); p(a, y, h.c, g * 2); p(a + g * 2 - 2, y, h.d, 2); if (g !== before || y === h.y) { p(a, y, '#ffe4c4', Math.max(1, g - before)); p(a + g * 2 - Math.max(1, g - before), y, '#ffe4c4', Math.max(1, g - before)) } }
    p(Math.round(mid) - 1, h.y + 4, '#1d1640', 2, 3)
    for (let r = 0; r < 3; r++) for (let k = -1; k <= 1; k++) { const y = h.y + 10 + r * 7, x = Math.round(mid + k * 7) - 2; if (y + 4 > WATER - 1) continue; const s = Math.sin((h.x * 13 + r * 71 + k * 37) * 12.9898) * 43758.5453, q = s - Math.floor(s), lit = q > 0.42 && !(q > 0.8 && t > 1.2 + q && t < 3 + q); p(x, y, lit ? '#ffcf4a' : '#1d1640', 4, 4); p(x, y + 2, lit ? '#d98a2b' : '#30265c', 4, 1); if (lit) p(x, y, '#fff0a8', 2, 2) }
  }
  p(0, WATER - 1, '#f0d3b0', PW); p(0, WATER, '#3d2350', PW)
}

function show(x: CanvasRenderingContext2D, time: number) {
  const t = Math.floor(time * 12 + 1e-4) / 12
  const p: P = (X, Y, color, w = 1, h = 1) => { x.fillStyle = color; x.fillRect(Math.round(X), Math.round(Y), w, h) }
  town(p, t)
  const stops: [number, number][] = [[7, 30], ...HOUSE.slice(1, 8).map(h => [h.x + h.w / 2, h.y] as [number, number]), [214, 30]], n = stops.length - 1
  const where = (time: number): [number, number, number] => { const k = clamp(time / 6 * n, 0, n - 1e-6), i = Math.floor(k), f = k - i, g = clamp((f - 0.22) / 0.78), a = stops[i], b = stops[i + 1]; return [lerp(a[0], b[0], g), lerp(a[1], b[1], g) - 9 * 4 * g * (1 - g), g] }
  const [cx, cy, g] = where(t), pose = g <= 0 || g > 0.97 ? 'land' : g < 0.55 ? 'leap' : 'fall'
  const gx = lerp(7, 214, ((t + 0.95) / 6) % 1), gy = 10 + Math.sin(t * TAU / 1.5) * 2.4
  sprite(p, GULL[Math.floor(t * 6) % 2], gx - 6, gy - 3, { w: '#ffffff', g: '#b9bfd4', k: '#17171a', o: '#ff9a1f' }); sprite(p, FISH, gx + 5, gy + (Math.floor(t * 6) % 2 ? 1 : 3), { s: '#7cc8ff', k: '#17171a' })
  sprite(p, CAT[pose], cx - 9, cy - 9, { '#': '#141018', y: '#ffe14a' })
  const water = x.getImageData(0, 0, PW, WATER - 1), out = x.createImageData(PW, D - WATER - 1)
  for (let j = 0; j < out.height; j++) for (let i = 0; i < PW; i++) { const s = Math.round(Math.sin(j * 1.9 + t * TAU / 2 + i * 0.05) * 1.3), sy = WATER - 3 - j * 3, si = (sy * PW + clamp(i + s, 0, PW - 1)) * 4, o = (j * PW + i) * 4, deep = [34, 26, 92]; for (let q = 0; q < 3; q++) out.data[o + q] = water.data[si + q] * 0.5 + deep[q] * 0.5; out.data[o + 3] = 255 }
  x.putImageData(out, 0, WATER + 1)
  for (let i = 0; i < 16; i++) { const w = 4 + i % 4; p((i * 31 + Math.round(Math.sin(t * TAU / 6 * (1 + i % 2) + i) * 7) + PW) % PW, WATER + 1 + i % 6, i % 3 ? '#6a4fae' : '#ffb27a', w) }
  const bx = 208 - (((t / 6 + 0.62) % 1) * 216), by = WATER - 1 + (Math.floor(t * 2) % 2)
  for (let i = 0; i < 4; i++) p(bx + i, by + 2 + i, i ? '#1b2350' : '#ea2a1f', 28 - i * 2, 1)
  p(bx + 8, by - 2, '#ffffff', 14, 4); p(bx + 7, by - 3, '#ea2a1f', 16, 1); for (let i = 0; i < 3; i++) p(bx + 9 + i * 4, by - 1, '#ffcf4a', 3, 2)
}

const store: { low?: HTMLCanvasElement } = {}
const lowRes = (t: number) => { const el = store.low ??= Object.assign(document.createElement('canvas'), { width: PW, height: D }), x = el.getContext('2d', { willReadFrequently: true })!; show(x, t); return el }

export const pieces: Piece[] = [
  {
    id: 'bar', w: 1180, loop: 6, poster: 2.6, alt: 'RackScreen: a bar with four round displays, wired to a Raspberry Pi. They show CPU load, ready nodes, the ISS over the Earth and running pods',
    View: ({ t }) => <div style={{ position: 'absolute', inset: 0, background: '#2b4dff' }}>
      <Scene w={1180} t={t} build={k => {
        const { scene, THREE, add } = k, bar = new THREE.Group(); scene.add(bar); const redraw = panel(add, bar, THREE, live)
        bar.position.set(-14, 118, 0); bar.scale.setScalar(0.96)
        const pi = new THREE.Group(); scene.add(pi); pi3(k, pi); pi.scale.setScalar(4.5); pi.position.set(60, -262, 60); pi.rotation.set(0.66, -0.34, 0)
        const color = ['#ffcf0a', '#ffffff', '#ff7a1a', '#7cc8ff']
        for (let i = 0; i < 4; i++) {
          const x = (i - 1.5) * 200, end = -30 + i * 38, y = -126 - i * 9
          add(pipe([[x, 60, -150 + i * 34], [x, -88 - i * 3, -110 + i * 26], [end, -90 - i * 4, -40], [end, y, 40]], 8, 44), { color: color[i], shade: 0.16 })
          add(slab(27, 34, 20, 4), { color: color[i], shade: 0.2 }, [end, y - 9, 44])
        }
        return t => { redraw(t); bar.rotation.set(0.05 + Math.sin(t / 6 * TAU) * 0.012, -0.2 + Math.sin(t / 6 * TAU + 1) * 0.03, -0.035) }
      }} />
    </div>,
  },
  {
    id: 'iss', w: 720, alt: 'The ISS display up close: the space station crosses the Atlantic towards Europe, its next stretch dashed',
    View: () => <div style={{ position: 'absolute', inset: 0, background: '#cfe9ff' }}>
      <Draw w={720} draw={c => {
        c.fillStyle = '#23232b'; c.beginPath(); c.arc(270, 388, 432, 0, 7); c.fill()
        round(c, 270, 388, 412, c => issDial(c, 1.12, true))
      }} />
    </div>,
  },
  {
    id: 'show', w: 1180, loop: 6, poster: 3.9, alt: 'A pixel-art show that runs across all four displays: a cat jumps from gable to gable after a gull with a fish',
    View: ({ t }) => <div style={{ position: 'absolute', inset: 0, background: '#00a862' }}>
      <Draw w={1180} t={t} draw={(c, t) => {
        const low = lowRes(t), px = 7, d = D * px, x0 = (1180 - PW * px) / 2, y0 = (H - d) / 2
        c.imageSmoothingEnabled = false
        for (let i = 0; i < 4; i++) {
          const x = x0 + i * (D + G) * px, mid = x + d / 2, disc = (r: number, fill: string) => { c.fillStyle = fill; c.beginPath(); c.arc(mid, H / 2, r, 0, 7); c.fill() }
          disc(d / 2 + 13, '#a8a8b0'); disc(d / 2 + 11, '#ffffff'); disc(d / 2 + 1.5, '#a8a8b0')
          c.save(); c.beginPath(); c.arc(mid, H / 2, d / 2, 0, 7); c.clip(); c.drawImage(low, i * (D + G), 0, D, D, x, y0, d, d); c.restore()
        }
      }} />
    </div>,
  },
  {
    id: 'dials', w: 860, alt: 'Many RackScreen dials: memory, temperature, power, weather, wind, rain, moon, sunset and a 3D print',
    View: () => <div style={{ position: 'absolute', inset: 0, background: '#ffcf0a' }}>
      <Draw w={860} draw={c => {
        const rows = [['moon', 'weather', 'thermal', 'git'], ['watts', 'sun', 'mem', 'wind', 'pods'], ['rain', 'printer', 'nodes', 'cpu']], r = 122, sx = 262, sy = 230
        rows.forEach((row, j) => row.forEach((name, i) => { const x = 430 + (i - (row.length - 1) / 2) * sx, y = H / 2 + (j - 1) * sy; round(c, x, y, r, c => dial(c, name, 1.2)) }))
      }} />
    </div>,
  },
]
