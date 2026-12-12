/* 每款酒的“构图配置”——这里是临时测试数据。
 * 正式版由 GPT 提供美术资产与图层配置，按同样的字段填写即可，不需要改引擎。
 *
 * 字段说明（坐标都是海报相对坐标 0~1，角度 0°=向右、90°=向下）
 *  image        海报正面图片
 *  under        撕开后露出的底层 {color, image}
 *  paper        纸张 {back 纸背颜色, backImage 纸背纹理图, backTint 纸背着色强度, fibers 纤维强度, flapEdge 翘片描边, curlShade 卷曲明暗强度, grain 纸背颗粒, coreAlpha 纸芯透明度, shadowBlur/shadowY 洞内阴影（占宽比例）, castShadow 翘片投影强度, contact 接触阴影, fiber 纤维颜色, core 撕口纸芯颜色, edge 纸芯白边宽度(占宽比例), shadow 洞内阴影}
 *  tears[]      撕口，可以多个
 *    origin     起撕点（通常在边缘上）
 *    angle      撕的方向
 *    length     最多能撕多长（占海报对角线比例）
 *    width      [起点宽, 末端宽]（占海报宽度比例）
 *    endRound   撕口末端收圆的范围（占长度比例，0 = 平口）
 *    jagFine    细碎撕口强度（像真纸那样的小锯齿，0=关）
 *    jag        边缘起伏强度 0~0.4；wander 撕条左右游走强度
 *    seed       随机种子：同一个数字每次撕出来形状一样
 *    maxBend    手指可以偏离方向多少度
 *    complete   撕到多少比例算完成（0~1）
 *    final      完成后纸片停在哪个位置（0~1）；finalBend 完成时纸片的偏转角
 *    flapRough  翘片外缘撕口起伏
 *    flapScale  翘片长度缩放（0.75 = 缩短 25%）；flapBend 翘片自然弯曲角度（度）
 *    flapTip    完成后翘片尖端停在哪里 [x,y]（可选）
 *    curl       纸片卷成锥形的程度 0~1；curlPivot 卷向折线哪一端（-1~1）
 *    finalFold  最终折线两个端点 [[x1,y1],[x2,y2]]，设置后优先于 final/finalBend
 *    lift       拖动时纸片翘起程度（0.4 很翘 ~ 1 贴平，默认 0.6）；finalLift 完成后（默认 0.95）
 *  need         'all' 所有撕口都撕开才算完成，'any' 任意一个即可
 *  reveal       隐藏文字 {x, y, w, size(字号占宽比例), align, gradient[], gradientAngle, color2, rotate,
 *               font 字体（或 {zh,en,th} 分语言）, lineHeight（数字或分语言）, h 文字区高度（超出自动缩字，最小 minSize）, weight 粗细, tracking 字距(em), vertical 竖排, color 纯色(不用渐变)}
 *               也可以是数组：每块用 tear 绑定某个撕口，lines 选 ['l1'] 主句 / ['l2'] 副句
 */
window.COMPOSITIONS = {
  // GPT 正式美术试制 art-v1（assets/posters/negroni/，原始参数见同目录 config.json）
  // 映射：finalFold = config.final 两点（最终折线）；width 换算成海报宽度比例；文字区 = config.textArea
  'negroni': {
    label: 'Negroni art-v1',
    image: 'assets/posters/negroni/front.webp',
    under: { color: '#e4d8c6', image: 'assets/posters/negroni/under.webp' },
    paper: { back: '#cfc3b2', backImage: 'assets/posters/negroni/under.webp', backTint: 0.7, curlShade: 1.3, grain: 0.4, core: '#efe8dc', coreAlpha: 0.85, edge: 0.006, fibers: 0.6, flapEdge: 'rgba(250,246,238,.55)', shadow: 'rgba(40,16,4,.32)', shadowBlur: 0.02, shadowY: 0.004, castShadow: 0.7, contact: 0.35 },
    tears: [{
      origin: [1, 0.49], angle: 168, length: 0.38, width: [0.48, 0.3], endRound: 0.35, jag: 0.1, jagFine: 0.55, wander: 0.2, seed: 8,
      maxBend: 35, complete: 0.5,
      finalFold: [[0.46, 0.56], [0.61, 0.74]], finalLift: 0.7, curl: 0.95, curlPivot: -0.2, lift: 0.6, flapTip: [0.34, 0.9], flapScale: 0.75, flapBend: 18, flapRough: 1.2
    }],
    // 调试叠加：美术给的参考揭露区（绿色虚线）
    refPolygon: [[1,0.3],[0.91,0.35],[0.76,0.39],[0.63,0.39],[0.53,0.43],[0.47,0.5],[0.44,0.57],[0.6,0.75],[0.73,0.7],[0.87,0.7],[1,0.68]],
    // 文字层级按 final_reference 量出来：主句约 0.058W、行距 1.2；副句约 0.028W、字距 0.33em、缩进 0.065W
    reveal: [{
      lines: ['l1', 'l2'], x: 0.56, y: 0.465, w: 0.42, h: 0.2, align: 'left',
      // 字体随测试页打包（fonts/，只含用到的字，离线可用）；缺字时回落到系统衬线
      font: { zh: '"YYB Serif SC","Noto Serif SC","Songti SC",serif', th: '"YYB Serif Thai","Noto Serif Thai",serif', en: '"YYB Serif Latin",Georgia,serif' },
      weight: 600, size: 0.058, minSize: 0.034, lineHeight: { zh: 1.2, th: 1.55, en: 1.25 },
      gradient: ['#1d1714', '#2B211D', '#4a2a20'], gradientAngle: 90,
      l2: { size: 0.029, tracking: 0.33, indent: 0.065, marginTop: 0.045, weight: 400, color: '#1d1714', opacity: 1,
            font: { zh: '"YYB Serif SC Light","YYB Serif SC","Noto Serif SC",serif', th: '"YYB Serif Thai",serif', en: '"YYB Serif Latin",Georgia,serif' } }
    }]
  },
  'test-diagonal': {
    label: 'A 对角',
    image: 'assets/test-a.svg',
    under: { color: '#efe7d8', image: 'assets/under-a.svg' },
    paper: { back: '#ebe3d3' },
    tears: [{ origin: [1, 0.02], angle: 128, length: 0.62, width: [0.5, 0.36], jag: 0.16, seed: 11, maxBend: 24, complete: 0.5, final: 0.86, finalBend: -4 }],
    reveal: { x: 0.5, y: 0.09, w: 0.44, size: 0.058, align: 'left', gradient: ['#b5532f', '#c98b3a'], color2: '#5a4a3a' }
  },
  'test-strip': {
    label: 'B 横条',
    image: 'assets/test-b.svg',
    under: { color: '#141210' },
    paper: { back: '#e4dccb' },
    tears: [{ origin: [0, 0.505], angle: 2, length: 0.62, width: [0.26, 0.22], jag: 0.12, wander: 0.6, seed: 5, maxBend: 16, complete: 0.6, final: 0.93, finalBend: 6 }],
    reveal: { x: 0.08, y: 0.425, w: 0.84, size: 0.07, align: 'left', gradient: ['#f2b84b', '#ff7a8a'], color2: '#d9d2c3' }
  },
  'test-double': {
    label: 'C 双撕口',
    image: 'assets/test-c.svg',
    under: { color: '#16151c' },
    paper: { back: '#efe8da' },
    need: 'all',
    tears: [
      { origin: [0.3, 1], angle: -96, length: 0.42, width: [0.34, 0.26], jag: 0.2, seed: 21, maxBend: 20, complete: 0.55, final: 0.82, finalBend: -8 },
      { origin: [0.74, 1], angle: -84, length: 0.34, width: [0.3, 0.2], jag: 0.22, seed: 34, maxBend: 20, complete: 0.55, final: 0.8, finalBend: 8 }
    ],
    reveal: [
      { tear: 0, lines: ['l1'], x: 0.18, y: 0.66, w: 0.25, size: 0.05, align: 'center', gradient: ['#f2b84b', '#ff7a8a'], gradientAngle: 180 },
      { tear: 1, lines: ['l2'], x: 0.63, y: 0.74, w: 0.22, size: 0.034, align: 'center', color2: '#d9d2c3' }
    ]
  }
};
