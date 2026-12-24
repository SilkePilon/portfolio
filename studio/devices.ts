import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import { canvasMap, paint, rounded } from '@/engine/toon'
import { G5_SILVER, G6_PANEL, MINI, g5Grille, g6Slats, miniPorts, type Mini } from '@/engine/pole/mini-front'
import { block, slab } from './shapes'
import type { Kit } from './kit'
import type { BufferGeometry, Object3D, Shape } from 'three'

type C = CanvasRenderingContext2D
type Vec = [number, number, number]
type Look = Parameters<typeof paint>[1]
const TAU = Math.PI * 2, flat = Math.PI / 2

const BERRY = 'm19.8955 10.8961-.1726-.3028c.0068-2.1746-1.0022-3.061-2.1788-3.7348.356-.0938.7237-.1711.8245-.6182.6118-.1566.7397-.4398.8011-.7398.16-.1066.6955-.4061.6394-.9211.2998-.2069.4669-.4725.3819-.8487.3222-.3515.407-.6419.2702-.9096.3868-.4805.2152-.7295.05-.9817.2897-.5254.0341-1.0887-.7758-.9944-.3221-.4733-1.0244-.3659-1.133-.3637-.1215-.1519-.2819-.2821-.7755-.219-.3197-.2851-.6771-.2364-1.0458-.0964-.4378-.3403-.7275-.0675-1.0584.0356-.53-.1706-.6513.0631-.9117.1583-.5781-.1203-.7538.1416-1.0309.4182l-.3224-.0063c-.8719.5061-1.305 1.5366-1.4585 2.0664-.1536-.5299-.5858-1.5604-1.4575-2.0664l-.3223.0063C9.942.5014 9.7663.2394 9.1883.3597 8.9279.2646 8.807.0309 8.2766.2015c-.2172-.0677-.417-.2084-.6522-.2012l.0004.0002C7.5017.0041 7.369.049 7.2185.166c-.3688-.1401-.7262-.1887-1.0459.0964-.4936-.0631-.654.0671-.7756.219C5.2887.4791 4.5862.3717 4.264.845c-.8096-.0943-1.0655.4691-.7756.9944-.1653.2521-.3366.5013.05.9819-.1367.2677-.0519.5581.2703.9096-.085.3763.0822.6418.3819.8487-.0561.515.4795.8144.6394.9211.0614.3001.1894.5832.8011.7398.1008.4472.4685.5244.8245.6183-1.1766.6737-2.1856 1.56-2.1788 3.7348l-.1724.3028c-1.3491.8082-2.5629 3.4056-.6648 5.5167.124.6609.3319 1.1355.5171 1.6609.2769 2.117 2.0841 3.1082 2.5608 3.2255.6984.524 1.4423 1.0212 2.449 1.3696.949.964 1.977 1.3314 3.0107 1.3308.0152 0 .0306.0002.0457 0 1.0337.0006 2.0618-.3668 3.0107-1.3308 1.0067-.3483 1.7506-.8456 2.4491-1.3696.4766-.1173 2.2838-1.1085 2.5607-3.2255.1851-.5253.3931-1 .517-1.6609 1.8981-2.1113.6843-4.7089-.6649-5.517zm-1.0386-.3715c-.0704.8759-4.6354-3.0504-3.8472-3.1808 2.1391-.3558 3.9191.896 3.8472 3.1808zm-2.0155 4.3649c-1.1481.7409-2.8025.2626-3.6953-1.0681-.8928-1.3306-.6858-3.0101.4623-3.7509 1.1481-.7409 2.8025-.2627 3.6953 1.068.8927 1.3307.6858 3.0101-.4623 3.751zM13.6591 1.3721c.0396.1967.0843.321.1354.3577.2537-.272.4611-.5506.7878-.8123.0011.1537-.0776.3205.1169.4425.1752-.2356.4119-.4459.7263-.6244-.1514.2611-.026.3404.0554.4486.24-.2059.4681-.4144.9109-.5759-.121.1474-.2902.2914-.1108.4607.2473-.1544.496-.3086 1.0833-.4183-.1323.1475-.4059.295-.2401.4426.3104-.1186.6539-.2047 1.034-.2546-.182.1496-.3337.2963-.1846.4122.3323-.1022.7899-.2398 1.2372-.1212l-.2832.2849c-.0314.0382.6623.0297 1.1202.0364-.167.2321-.3375.4562-.437.8548.0454.0459.2723.0204.4862 0-.2194.4618-.6004.5783-.6893.776.134.1015.32.075.5232.006-.158.3254-.4892.5484-.7509.8123.0662.047.1818.075.4555.0425-.2418.257-.5339.492-.8802.7032.0614.0708.2722.0681.4678.0727-.3136.3069-.7173.466-1.0955.6668.1885.1288.3234.0988.4678.097-.2676.2198-.7225.3342-1.1448.4668.0803.1249.1607.1589.3324.194-.447.2473-1.0873.1343-1.2679.2607.0435.1243.1665.2053.3139.2728-.7197.0418-2.6879-.0262-3.0652-1.5156.7367-.8094 2.0813-1.7593 4.394-2.934-1.7994.6022-3.4229 1.405-4.7817 2.5096-1.5978-.7436-.4965-2.6197.283-3.3645zm-1.6126 5.3718c1.1329-.0123 2.5356.8325 2.53 1.6286-.005.7027-.9851 1.2715-2.5213 1.2607-1.5043-.0177-2.5172-.7148-2.5137-1.3957.003-.5603 1.2282-1.5263 2.505-1.4936zm-5.7646-.6006c.1717-.0351.252-.0692.3323-.194-.4223-.1327-.8772-.247-1.1448-.4668.1444.0018.2792.0318.4678-.097-.3783-.2008-.782-.3599-1.0956-.6668.1955-.0048.4064-.002.4677-.0728-.3462-.2113-.6383-.4463-.8801-.7033.2738.0325.3893.0045.4555-.0425-.2617-.264-.593-.487-.7509-.8123.2032.069.3892.0954.5232-.006-.089-.1977-.47-.3142-.6894-.776.214.0204.4409.0459.4863 0-.0994-.3985-.2698-.6226-.4369-.8547.4579-.0067 1.1516.0018 1.1202-.0364l-.2831-.2849c.4472-.1186.9049.019 1.2371.1213.1492-.1159-.0026-.2626-.1847-.4123.3801.05.7236.1361 1.034.2547.1659-.1476-.1076-.2951-.24-.4426.5872.1097.8361.2639 1.0833.4183.1794-.1694.0103-.3133-.1108-.4607.4428.1615.6709.37.911.5759.0814-.1082.2068-.1875.0554-.4486.3143.1785.5511.3888.7263.6244.1945-.122.1159-.2888.1169-.4426.3267.2618.534.5404.7879.8124.0511-.0366.0959-.161.1354-.3577.7794.7448 1.8807 2.6208.2831 3.3646-1.3589-1.1039-2.9817-1.9064-4.78-2.5086 2.3115 1.174 3.6556 2.1239 4.392 2.9328-.3773 1.4895-2.3455 1.5575-3.0651 1.5157.1473-.0676.2703-.1485.3139-.2728-.1806-.1264-.8209-.0134-1.2679-.2607zm2.8175 1.1334c.7881.1304-3.7769 4.0567-3.8472 3.1809-.0719-2.2846 1.7079-3.5367 3.8472-3.1809zm-4.847 8.7567c-1.1094-.8789-1.4668-3.4529.5901-4.6097 1.2394-.3273.4184 5.051-.5901 4.6097zm4.2656 4.5989c-.6257.3719-2.1452.2187-3.2252-1.3095-.7283-1.2823-.6345-2.5872-.123-2.9705.7648-.4589 1.9464.1609 2.8559 1.2003.7923.9405 1.1536 2.5927.4923 3.0797zm-1.2415-5.6086c-1.1481-.7409-1.3551-2.4203-.4623-3.7511.8928-1.3307 2.5472-1.8089 3.6952-1.068 1.1481.7409 1.3551 2.4203.4623 3.7509-.8926 1.3308-2.5471 1.809-3.6952 1.0682zm4.7948 8.2279c-1.3763.0584-2.7258-1.1105-2.7081-1.5157-.0206-.594 1.6758-1.0578 2.782-1.0306 1.1131-.0479 2.6068.3531 2.6097.8851.0184.5166-1.3547 1.6838-2.6836 1.6612zm2.7584-5.8578c.0081 1.3899-1.226 2.5225-2.7562 2.5299-1.5302.0073-2.7773-1.1135-2.7854-2.5033v-.0265c-.008-1.3899 1.2259-2.5226 2.7562-2.5299 1.5302-.0073 2.7773 1.1134 2.7853 2.5033a.7794.7794 0 0 1 .0001.0265zm3.855 2.0029c-1.186 1.6208-2.7916 1.684-3.3896 1.2325-.6255-.5811-.148-2.3854.7094-3.3747v-.0003c.9812-1.0912 2.0302-1.8037 2.7609-1.2469.4919.4828.7805 2.3008-.0807 3.3894zm1.0724-3.4301c-1.0086.4413-1.8298-4.9372-.5901-4.61 2.0568 1.1569 1.6994 3.731.5901 4.61zm-.0256-8.3279h.2985v-.5304h.2986c.1502 0 .2053.0624.2262.2052.0152.1088.0113.2395.0477.3253h.2984c-.0533-.0763-.0515-.2358-.0571-.3213-.0097-.1373-.0513-.2796-.1977-.3176v-.0037c.1502-.061.2149-.1807.2149-.341 0-.2048-.1539-.3738-.3974-.3738h-.732v1.3573zm.2985-1.1255h.3269c.1333 0 .2054.0573.2054.188 0 .1369-.0721.1942-.2054.1942H20.03v-.3822zm-1.0337.4633c0 .7009.5682 1.2694 1.2695 1.2694s1.2695-.5684 1.2695-1.2694c0-.7013-.5683-1.2697-1.2695-1.2697-.7013 0-1.2695.5684-1.2695 1.2697zm2.3275 0c0 .5845-.4737 1.058-1.058 1.058s-1.058-.4735-1.058-1.058c0-.5849.4737-1.058 1.058-1.058s1.058.4731 1.058 1.058z'

const STEEL = '#d3d5dc', DARK = '#26262d', IVORY = '#efe6cd'
const SCREWS: [number, number][] = [[3.5, 3.5], [61.5, 3.5], [3.5, 52.5], [61.5, 52.5]], PINS: [number, number][] = [[3.5, 46.5], [61.5, 9.5]]

function boardArt(c: C) {
  c.fillStyle = '#109150'; c.beginPath(); c.roundRect(0, 0, 85, 56, 3); c.fill()
  c.strokeStyle = '#1aa862'; c.lineWidth = 0.35; c.lineJoin = 'round'
  for (let i = 0; i < 9; i++) { c.beginPath(); c.moveTo(8 + i * 1.1, 56); c.lineTo(8 + i * 1.1, 47 - i * 0.4); c.lineTo(20 + i * 1.1, 38); c.stroke(); c.beginPath(); c.moveTo(43 + i * 1, 41 + i * 0.6); c.lineTo(58 + i * 0.7, 41 + i * 0.6); c.lineTo(66, 34 + i * 0.6); c.stroke() }
  for (let i = 0; i < 7; i++) { c.beginPath(); c.moveTo(64.5, 16 + i * 1.3); c.lineTo(67.5, 16 + i * 1.3); c.lineTo(71, 19 + i * 1.3); c.stroke() }
  for (const [x, y] of SCREWS) { c.fillStyle = '#f1cf6b'; c.beginPath(); c.arc(x, y, 3, 0, 7); c.fill() }
  c.strokeStyle = '#eafff3'; c.lineWidth = 0.4; c.strokeRect(58.6, 43.6, 5.8, 5.8); c.strokeRect(15.9, 51.4, 5.4, 3.6); c.strokeRect(29.4, 49.6, 6, 3.7)
  c.fillStyle = '#eafff3'; c.font = '700 1.7px "Overpass Variable", sans-serif'; for (const [t, x, y] of [['HDMI0', 23, 48.7], ['UART', 30.4, 55.3], ['HDMI1', 36.4, 48.7], ['PoE', 60, 42.9], ['ETHERNET', 71.4, 55.4]] as const) c.fillText(t, x, y)
  c.globalCompositeOperation = 'destination-out'; for (const [x, y] of SCREWS) { c.beginPath(); c.arc(x, y, 1.35, 0, 7); c.fill() } for (const [x, y] of PINS) { c.beginPath(); c.arc(x, y, 1.5, 0, 7); c.fill() }
  c.globalCompositeOperation = 'source-over'
}

const T = 1.6
type Hole = [number, number]
function board(k: Kit, to: Object3D, art: (c: C) => void, pins: Hole[] = []) {
  const { THREE } = k
  const put = (geo: BufferGeometry, look: Look, at: Vec = [0, 0, 0], turn: Vec = [0, 0, 0]) => k.add(geo, look, at, turn, to)
  const geo = (x: number, z: number, w: number, d: number, y: number, h: number, r = 0.3) => block(w, h, d, r).translate(x + w / 2 - 42.5, T + y + h / 2, z + d / 2 - 28)
  const box = (x: number, z: number, w: number, d: number, y: number, h: number, color: string, r = 0.3, shade = 0.2, noInk = false) => put(geo(x, z, w, d, y, h, r), { color, shade, noInk })
  const many = (list: BufferGeometry[], color: string, shade = 0.2, noInk = false) => put(mergeGeometries(list), { color, shade, noInk })
  const top = (x: number, z: number, w: number, d: number, y: number, draw: (c: C) => void, res = 14) => { const p = new THREE.PlaneGeometry(w, d); p.rotateX(-flat); put(p, { map: canvasMap(w, d, draw, res).map, shade: 0, noInk: true }, [x + w / 2 - 42.5, T + y, z + d / 2 - 28]) }
  const right = (z: number, y: number, w: number, h: number, x: number, draw: (c: C) => void) => { const p = new THREE.PlaneGeometry(w, h); p.rotateY(flat); put(p, { map: canvasMap(w, h, draw, 14).map, shade: 0, noInk: true }, [x - 42.5, T + y + h / 2, z + w / 2 - 28]) }

  const s = rounded([[0, 0], [85, 0], [85, 56], [0, 56]], 3)
  for (const [x, z] of SCREWS) s.holes.push(new THREE.Path().absarc(x, 56 - z, 1.35, 0, TAU, true)); for (const [x, z] of pins) s.holes.push(new THREE.Path().absarc(x, 56 - z, 1.5, 0, TAU, true))
  const body = new THREE.ExtrudeGeometry(s, { depth: T, bevelEnabled: false, curveSegments: 14 }); body.rotateX(-flat); body.translate(-42.5, 0, 28)
  put(body, { color: '#0f8a4c', shade: 0.3 }); top(0, 0, 85, 56, 0.03, art, 16)

  many(Array.from({ length: 20 }, (_, i) => geo(7.15 + i * 2.54, 1, 2.42, 5.1, 0, 2.5, 0.35)), DARK, 0.3)
  many(Array.from({ length: 40 }, (_, i) => geo(8.05 + (i >> 1) * 2.54, 1.95 + (i & 1) * 2.54, 0.64, 0.64, 2.5, 6, 0.05)), '#e8d9a8', 0.3, true)

  const usb = (z: number, x: number, w: number, d: number, blue = false) => {
    const end = x + w, tongue = blue ? '#2b6fe8' : '#8e8f9a'
    box(x, z, w, d, 0, 16, STEEL, 0.5, 0.26); box(end - 0.5, z - 0.4, 0.7, d + 0.8, 0.3, 15.9, '#e4e5ea', 0.3, 0.26)
    right(z + (d - 12.4) / 2, 0.6, 12.4, 14.8, end + 0.26, c => { for (const y of [0.4, 8]) { c.fillStyle = '#121217'; c.beginPath(); c.roundRect(0, y, 12.4, 6.2, 0.6); c.fill(); c.fillStyle = tongue; c.fillRect(1.3, y + 1.4, 9.8, 2.1); c.fillStyle = '#d9b65c'; for (const q of [2.2, 4.8, 7.4, 9]) c.fillRect(q, y + 3.1, 1, 0.5) } })
    top(end - 15.4, z, 15, d, 16.05, c => { for (const y of [d / 2 - 2.8, d / 2 + 2.8]) { c.fillStyle = blue ? '#2b6fe8' : '#5a5b66'; c.beginPath(); c.moveTo(9.4, y - 1.5); c.lineTo(14.2, y - 1); c.lineTo(14.2, y + 1); c.lineTo(9.4, y + 1.5); c.closePath(); c.fill(); c.fillStyle = STEEL; c.beginPath(); c.moveTo(10.5, y - 0.75); c.lineTo(14.4, y - 0.4); c.lineTo(14.4, y + 0.4); c.lineTo(10.5, y + 0.75); c.closePath(); c.fill() } })
  }
  const ethernet = (z: number, x: number, w: number, d: number) => {
    box(x, z, w, d, 0, 13.5, '#c6c8d0', 0.4, 0.26)
    right(z + (d - 14.8) / 2, 0.6, 14.8, 12.4, x + w + 0.06, c => { c.fillStyle = '#e9eaee'; c.beginPath(); c.roundRect(0, 0, 14.8, 12.4, 0.5); c.fill(); c.fillStyle = '#121217'; c.beginPath(); c.moveTo(1.5, 2); c.lineTo(13.3, 2); c.lineTo(13.3, 8.6); c.lineTo(10.6, 8.6); c.lineTo(10.6, 10.4); c.lineTo(4.2, 10.4); c.lineTo(4.2, 8.6); c.lineTo(1.5, 8.6); c.closePath(); c.fill(); c.fillStyle = '#d9b65c'; for (let i = 0; i < 8; i++) c.fillRect(3.2 + i * 1.08, 2, 0.5, 2); c.fillStyle = '#59e08a'; c.fillRect(0.9, 10, 2.4, 1.4); c.fillStyle = '#ffc14a'; c.fillRect(11.5, 10, 2.4, 1.4) })
  }
  const poe = (x: number, z: number) => { box(x, z, 5, 5, 0, 2.5, DARK, 0.3, 0.3); many([0, 1, 2, 3].map(i => geo(x + 1 + (i & 1) * 2.54, z + 1 + (i >> 1) * 2.54, 0.7, 0.7, 2.5, 5.6, 0.05)), '#e8d9a8', 0.3, true) }
  const socket = (x: number, w: number, h: number, lip: number, z = 49.2, end = 57.4) => { box(x, z, w, end - z, 0, h, STEEL, 0.5); put(slab(w - 1.5, h - 1.5, 0.3, lip), { color: '#17171c', shade: 0, noInk: true }, [x + w / 2 - 42.5, T + h / 2, end - 28 + 0.02]) }
  return { put, geo, box, many, top, usb, ethernet, poe, socket }
}

export function pi5(k: Kit, to: Object3D, { cooler = true }: { cooler?: boolean } = {}) {
  const { put, geo, box, many, top, usb, ethernet, poe, socket } = board(k, to, boardArt, PINS)

  box(7.2, 7.1, 10.5, 13, 0, 1.6, '#cfd1d8'); box(26, 12, 14.5, 10, 0, 1, DARK); box(52.4, 15, 12, 12, 0, 1.1, DARK); box(8.1, 37.8, 6, 6, 0, 0.9, DARK, 0.2, 0.3)
  if (!cooler) { box(24.6, 24.8, 17, 17, 0, 1, '#b9bbc4'); box(24.6, 27.4, 17, 11.6, 1, 1.4, '#d9dbe1', 0.4); top(52.4, 15, 12, 12, 1.14, c => { c.translate(3, 3); c.scale(0.25, 0.25); c.fillStyle = '#8f8f9b'; c.fill(new Path2D(BERRY)) }) }
  put(block(6, 0.9, 6, 0.2), { color: DARK, shade: 0.3 }, [64 - 42.5, T + 0.45, 32.6 - 28], [0, flat / 2, 0])
  many([[5.6, 32.8], [8.2, 32.8], [12.4, 32.8], [14.9, 32.8]].map(([x, z]) => geo(x, z, 2, 2.6, 0, 1.5)), '#b8bac3'); many([[4.2, 38.1], [4.2, 41.5], [16.1, 38.1], [16.1, 41.5], [7.6, 45.7], [11, 45.7], [13.6, 45.7], [42, 43.2], [55.3, 6.6]].map(([x, z]) => geo(x, z, 1.8, 1.4, 0, 0.8, 0.1)), DARK)
  box(65.5, 8.4, 4.2, 7.2, 0, 2.6, DARK, 0.3, 0.3); box(65.4, 1, 3.1, 6, 0, 4.2, IVORY, 0.4); box(66.2, 1.8, 1.5, 4.4, 4.2, 0.1, '#cbbf9c', 0.1, 0, true)

  for (const [x, z, d, turn] of [[1.2, 20.8, 10.5, 0], [47.2, 39.9, 15.5, 1], [53.4, 39.9, 15.5, 1]] as const) {
    box(x, z, 1.7, d, 0, 2.7, turn ? '#5b5149' : '#4a4440', 0.2, 0.3); box(x + 1.7, z + 0.7, 1.4, d - 1.4, 0, 1.9, IVORY, 0.2)
    many(Array.from({ length: Math.floor((d - 2.4) / 1.1) }, (_, i) => geo(x + 2, z + 1.4 + i * 1.1, 1.6, 0.4, 0, 2, 0.05)), '#d8b255', 0.1, true)
  }
  box(0.4, 35.4, 2.6, 4.5, 0, 2, STEEL); box(-0.5, 36.5, 1.2, 2.2, 0.4, 1.2, DARK, 0.2, 0.3); box(0.2, 41.2, 1.2, 2.6, 0, 1, '#59e08a', 0.3, 0, true)
  box(-1.8, 22.4, 13, 11.4, -T - 1.4, 1.3, STEEL)

  socket(6.75, 8.9, 3.3, 0.85, 50); socket(22.55, 6.5, 3.4, 0.4, 49.1); socket(35.95, 6.5, 3.4, 0.4, 49.1)
  for (const x of [22.55, 35.95]) top(x + 0.8, 50.6, 4.9, 5, 3.44, c => { c.strokeStyle = '#6f717c'; c.lineWidth = 0.5; for (const q of [0.9, 4]) { c.beginPath(); c.moveTo(q, 4.8); c.lineTo(q < 2 ? q + 0.8 : q - 0.8, 1); c.stroke() } })
  for (const [x, w] of [[17, 4], [29.9, 5]]) { box(x, 50, w, 2.9, 0, 3.6, IVORY, 0.3); box(x + 0.8, 50.8, w - 1.6, 1.3, 3.6, 0.1, '#8f866c', 0.1, 0, true) }
  poe(59, 43.9)

  usb(2.3, 71, 17.4, 13.6); usb(20.3, 71, 17.4, 13.6, true); ethernet(37.9, 66.8, 21.3, 16)
  if (cooler) activeCooler(k, to, put, T + 2.6)
}

function activeCooler({ THREE }: Kit, to: Object3D, put: (geo: BufferGeometry, look: Look, at?: Vec, turn?: Vec) => Object3D, y: number) {
  const up = (s: Shape, depth: number, from: number, look: Look, curveSegments = 16) => { const g = new THREE.ExtrudeGeometry(s, { depth, bevelEnabled: false, curveSegments }); g.rotateX(-flat); g.translate(-42.5, from, 28); return put(g, look) }
  const at = (x: number, z: number, h: number): Vec => [x - 42.5, h, z - 28]
  const plate = rounded([[7.1, 49.2], [64.1, 49.2], [64.1, 18.2], [46.2, 18.2], [37.4, 9.1], [7.8, 9.1], [5.6, 6.6], [1.2, 6.6], [0.4, 11.4], [7.1, 18.6]], [0.6, 2.4, 2, 1.6, 1.6, 1, 0.6, 2.4, 2.4, 1.4])
  up(plate, 1.4, y, { color: '#d5d7de', shade: 0.24 })
  const fins: BufferGeometry[] = []
  for (let i = 0; i < 6; i++) for (let j = 0; j < 9; j++) fins.push(block(2.1, 7.9, 2.8, 0.35).translate(8.6 + i * 3.4 - 42.5, y + 1.4 + 3.95, 8.3 + j * 4.65 - 28))
  put(mergeGeometries(fins), { color: '#eceef2', shade: 0.42 })
  const berry = canvasMap(6, 6, c => { c.scale(0.25, 0.25); c.fillStyle = '#8d8f9a'; c.fill(new Path2D(BERRY)) }, 24).map, p = new THREE.PlaneGeometry(6, 6); p.rotateX(-flat); put(p, { map: berry, shade: 0, noInk: true }, at(32.8, 42.4, y + 1.45))

  const X = 27.7, Z = 7.9, cx = 42, cz = 22.1, lid = rounded([[X, 56 - Z], [X + 30, 56 - Z], [X + 30, 56 - Z - 30], [X, 56 - Z - 30]], 0.8), hole = new THREE.Path().absarc(cx, 56 - cz, 10.6, 0, TAU, true)
  const ring = lid.clone(); ring.holes.push(hole)
  up(ring, 6, y + 2.6, { color: '#1c1c22', shade: 0.3 }, 40); up(ring, 0.5, y + 8.7, { color: '#c9cbd3', shade: 0.24 }, 40)
  put(new THREE.CylinderGeometry(10.6, 10.6, 0.4, 40), { color: '#0c0c10', shade: 0, noInk: true }, at(cx, cz, y + 5.6))
  put(mergeGeometries(Array.from({ length: 23 }, (_, i) => block(3.2, 2, 0.5, 0.1).translate(8.6, 0, 0).rotateY((i / 23) * TAU))), { color: '#4b4b57', shade: 0.2, noInk: true }, at(cx, cz, y + 7))
  put(new THREE.CylinderGeometry(6.7, 6.7, 2.8, 36), { color: '#2b2b33', shade: 0.2 }, at(cx, cz, y + 7.2))
  for (const [x, z] of [[31.6, 9.9], [54.6, 10.6], [54.6, 35.3]]) put(new THREE.CylinderGeometry(1.6, 1.7, 1.1, 18), { color: '#eceef2', shade: 0.3 }, at(x, z, y + 9.7))

  for (const [x, z] of PINS) {
    put(mergeGeometries([0, 1, 2, 3, 4].map(i => new THREE.TorusGeometry(2.1, 0.4, 6, 20).rotateX(flat).translate(0, i * 1.45, 0))), { color: '#a9abb5', shade: 0.3, noInk: true }, at(x, z, y + 2.1))
    put(new THREE.CylinderGeometry(1.3, 1.3, 9, 14), { color: '#e6e6e2', shade: 0.2, noInk: true }, at(x, z, y + 4.5)); put(new THREE.CylinderGeometry(3.3, 3.3, 1.5, 6), { color: '#f6f6f2', shade: 0.24 }, at(x, z, y + 9.6), [0, 0.35, 0])
  }
  const wires = [['#e0392e', 0], ['#f2c230', 0.75], ['#3a62d8', 1.5]] as const
  for (const [color, o] of wires) { const v = (x: number, z: number, h: number) => new THREE.Vector3(...at(x, z, h)); put(new THREE.TubeGeometry(new THREE.CatmullRomCurve3([v(57.4, 27 + o, y + 5), v(61.5, 26.4 + o, y + 5.4), v(67 + o * 0.4, 21, y + 6.6), v(68.4 + o * 0.5, 13, y + 6), v(66.4 + o, 7, y + 5), v(66.3 + o, 4, y + 2.6)]), 40, 0.45, 8), { color, shade: 0.2, noInk: true }) }
}

function board3Art(c: C) {
  c.fillStyle = '#109150'; c.beginPath(); c.roundRect(0, 0, 85, 56, 3); c.fill()
  c.strokeStyle = '#1aa862'; c.lineWidth = 0.35; c.lineJoin = 'round'
  for (let i = 0; i < 8; i++) { c.beginPath(); c.moveTo(34, 20 + i * 1.1); c.lineTo(46, 20 + i * 1.1); c.lineTo(50, 24 + i * 1.1); c.lineTo(57, 24 + i * 1.1); c.stroke(); c.beginPath(); c.moveTo(22 + i * 1.2, 32); c.lineTo(22 + i * 1.2, 36 + i * 0.6); c.lineTo(27 + i * 1.2, 41 + i * 0.6); c.lineTo(27 + i * 1.2, 46); c.stroke() }
  for (let i = 0; i < 6; i++) { c.beginPath(); c.moveTo(66, 24.5 + i * 1.2); c.lineTo(69.5, 24.5 + i * 1.2); c.stroke(); c.beginPath(); c.moveTo(58 + i * 1.2, 33); c.lineTo(58 + i * 1.2, 36); c.lineTo(64 + i * 0.8, 40); c.stroke() }
  for (const [x, y] of SCREWS) { c.fillStyle = '#f1cf6b'; c.beginPath(); c.arc(x, y, 3, 0, 7); c.fill() }
  c.fillStyle = '#eafff3'; c.save(); c.translate(51.6, 12.4); c.scale(0.33, 0.33); c.fill(new Path2D(BERRY)); c.restore()
  c.font = '700 2.3px "Overpass Variable", sans-serif'; c.fillText('Raspberry Pi 3 Model B+', 23.4, 11); c.font = '600 1.8px "Overpass Variable", sans-serif'; c.fillText('© Raspberry Pi 2017', 23.4, 13.8); c.fillText('PoE', 55, 10.2); c.fillText('ETHERNET', 71.5, 55.5); c.fillText('USB', 73, 17.8); c.fillText('USB', 73, 35.8)
  c.font = '800 3px "Overpass Variable", sans-serif'; c.fillText('HDMI', 28.2, 44)
  c.save(); c.rotate(-flat); c.font = '700 2.2px "Overpass Variable", sans-serif'; c.fillText('DISPLAY', -34, 8.6); c.fillText('CAMERA', -51, 42.4); c.restore()
  c.strokeStyle = '#eafff3'; c.lineWidth = 0.4; c.strokeRect(58.5, 14.8, 5.8, 2.6); c.fillStyle = '#f1cf6b'; for (const x of [60.1, 62.7]) { c.beginPath(); c.arc(x, 16.1, 0.9, 0, 7); c.fill() }
  c.globalCompositeOperation = 'destination-out'; for (const [x, y] of SCREWS) { c.beginPath(); c.arc(x, y, 1.35, 0, 7); c.fill() } c.globalCompositeOperation = 'source-over'
}

export function pi3(k: Kit, to: Object3D) {
  const { put, geo, box, many, top, usb, ethernet, poe, socket } = board(k, to, board3Art), { THREE } = k
  box(6.4, 6.7, 10.6, 13.1, 0, 1.7, STEEL, 0.6, 0.24); top(8, 9.4, 7.4, 7.4, 1.74, c => { c.scale(7.4 / 24, 7.4 / 24); c.fillStyle = '#a3a5b0'; c.fill(new Path2D(BERRY)) }, 24)
  box(19.9, 17.5, 14, 14, 0, 1.1, '#b9bbc4', 0.4); box(21.4, 19, 11, 11, 1.1, 0.8, '#e4e5ea', 1.2, 0.2)
  box(56.9, 23.6, 9.2, 9.2, 0, 1, DARK, 0.3, 0.3); box(10.6, 38.3, 5, 5, 0, 0.9, DARK, 0.3, 0.3); box(17.3, 48.4, 3, 6.4, 0, 2.2, DARK, 0.4, 0.3)
  many([[17.6, 38.2], [17.6, 41], [8.2, 37.2], [8.2, 43], [36.4, 18], [36.4, 21.4], [36.4, 27.6], [52.6, 26.2], [52.6, 30], [56.8, 35.4]].map(([x, z]) => geo(x, z, 1.8, 1.4, 0, 0.8, 0.1)), DARK, 0.2)
  many([[12, 33.4], [15, 33.4], [38.6, 33.4]].map(([x, z]) => geo(x, z, 2, 2.4, 0, 1.6)), '#b8bac3')
  for (const [x, z, d, side] of [[1.6, 16.7, 22.4, 1], [43.4, 33.4, 22.3, 0]] as const) { box(x + (side ? 0 : 1.7), z, 2.2, d, 0, 5.5, '#2d2d35', 0.3, 0.3); box(x + (side ? 2.2 : 0), z + 2.2, 1.7, d - 4.4, 0, 4.6, IVORY, 0.3) }
  box(0.7, 43.7, 1, 1.8, 0, 0.9, '#59e08a', 0.2, 0, true); box(0.7, 47.2, 1, 1.8, 0, 0.9, '#ff5a4a', 0.2, 0, true)
  socket(6.7, 7.6, 2.9, 0.6, 51.3, 57.3); socket(24.6, 14.6, 6.5, 0.7, 45.3, 57.6)
  box(49.8, 43.5, 7.1, 12.6, 0, 6, DARK, 0.4, 0.3); put(new THREE.CylinderGeometry(3, 3, 2.6, 28).rotateX(flat), { color: '#3a3a44', shade: 0.3 }, [53.4 - 42.5, T + 3, 57.4 - 28]); put(new THREE.CircleGeometry(1.8, 24), { color: '#0c0c10', shade: 0, noInk: true }, [53.4 - 42.5, T + 3, 58.72 - 28])
  box(-1.8, 21.8, 14, 11.8, -T - 1.4, 1.3, STEEL)
  poe(58.9, 7.2); usb(2.2, 69.3, 17.6, 13.6); usb(20.2, 69.3, 17.6, 13.6); ethernet(37.8, 65.6, 21.4, 15.9)
}

export function eliteDesk(k: Kit, to: Object3D, kind: Mini, chip: string) {
  const { THREE } = k, { w, h, r } = MINI
  const put = (geo: BufferGeometry, look: Look, at: Vec = [0, 0, 0], turn: Vec = [0, 0, 0]) => k.add(geo, look, at, turn, to)
  const front = (points: [number, number][], round: number | number[], z0: number, z1: number, look: Look) => { const g = new THREE.ExtrudeGeometry(rounded(points.map(([x, y]) => [x - w / 2, h - y]), round), { depth: z1 - z0, bevelEnabled: false, curveSegments: 10 }); g.translate(0, 0, z0); return put(g, look) }
  const art = (z: number, draw: (c: C) => void) => put(new THREE.PlaneGeometry(w, h), { map: canvasMap(w, h, draw, 12).map, shade: 0, noInk: true }, [0, h / 2, z])
  const lid = (x: number, z: number, W: number, D: number, y: number, draw: (c: C) => void, res = 10) => { const p = new THREE.PlaneGeometry(W, D); p.rotateX(-flat); put(p, { map: canvasMap(W, D, draw, res).map, shade: 0, noInk: true }, [x, y, z]) }
  const case_ = kind === 'g6' ? '#303139' : '#2c2d36', seam = kind === 'g6' ? 75.5 : 80, shape: [number, number][] = [[0, 0], [w, 0], [w, h], [0, h]]

  front(shape, r, -87.5, seam, { color: case_, shade: 0.3 })
  if (kind === 'g6') {
    const s = rounded(shape.map(([x, y]) => [x - w / 2, y]), r), i = 2.1, inner = rounded([[i - w / 2, i], [w / 2 - i, i], [w / 2 - i, h - i], [i - w / 2, h - i]], r - 1.7); s.holes.push(new THREE.Path(inner.getPoints(10).reverse()))
    const g = new THREE.ExtrudeGeometry(s, { depth: 87.5 - seam, bevelEnabled: false, curveSegments: 10 }); g.translate(0, 0, seam); put(g, { color: case_, shade: 0.3 })
    front([[1.9, 1.9], [w - 1.9, 1.9], [w - 1.9, h - 1.9], [1.9, h - 1.9]], 2.8, seam, 85.8, { color: '#575863', shade: 0.24 }); art(85.88, g6Slats)
    front(G6_PANEL.map(([x, y]) => [x, Math.min(y, h - 0.2)]), [1.2, 1.2, 0.6, 0.6], 83, 88.6, { color: '#666773', shade: 0.24 }); art(88.68, c => miniPorts(c, 'g6'))
    lid(0, -6, 151, 134, h + 0.06, c => { c.fillStyle = '#0c0c10'; for (let y = 0; y < 39; y++) for (let x = 0; x < 44; x++) c.fillRect(0.8 + x * 3.42, 0.8 + y * 3.42, 2.25, 2.25) }, 14)
  } else {
    const S = G5_SILVER; front([[0, 0], [w, 0], [w, S - 0.4], [0, S - 0.4]], [r, r, 0.2, 0.2], seam, 87.2, { color: '#3b3c45', shade: 0.3 }); art(87.28, c => g5Grille(c))
    front([[0, S], [w, S], [w, h], [0, h]], [0.2, 0.2, r, r], seam, 88, { color: '#dcdde3', shade: 0.26 }); art(88.08, c => miniPorts(c, 'g5'))
  }
  lid(-74, 65.6, 16, 16, h + 0.12, c => { c.fillStyle = '#f3f4f7'; c.beginPath(); c.roundRect(0, 0, 16, 16, 1); c.fill(); c.fillStyle = '#26262d'; c.textAlign = 'center'; c.font = '700 4.2px "Host Grotesk Variable", sans-serif'; c.fillText('CORE', 8, 7); c.font = '700 6px "Host Grotesk Variable", sans-serif'; c.fillText(chip, 8, 12.9) }, 14)
}
