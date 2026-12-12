/* 每款酒的“构图配置”——这里是临时测试数据。
 * 正式版由 GPT 提供美术资产与图层配置，按同样的字段填写即可，不需要改引擎。
 *
 * 字段说明（坐标都是海报相对坐标 0~1，角度 0°=向右、90°=向下）
 *  image        海报正面图片
 *  under        撕开后露出的底层 {color, image}
 *  paper        纸张 {back 纸背颜色, fiber 纤维颜色, core 撕口纸芯颜色, shadow 洞内阴影}
 *  tears[]      撕口，可以多个
 *    origin     起撕点（通常在边缘上）
 *    angle      撕的方向
 *    length     最多能撕多长（占海报对角线比例）
 *    width      [起点宽, 末端宽]（占海报宽度比例）
 *    jag        边缘起伏强度 0~0.4；wander 撕条左右游走强度
 *    seed       随机种子：同一个数字每次撕出来形状一样
 *    maxBend    手指可以偏离方向多少度
 *    complete   撕到多少比例算完成（0~1）
 *    final      完成后纸片停在哪个位置（0~1）；finalBend 完成时纸片的偏转角
 *    curl       纸片卷成锥形的程度 0~1；curlPivot 卷向折线哪一端（-1~1）
 *    lift       拖动时纸片翘起程度（0.4 很翘 ~ 1 贴平，默认 0.6）；finalLift 完成后（默认 0.95）
 *  need         'all' 所有撕口都撕开才算完成，'any' 任意一个即可
 *  reveal       隐藏文字 {x, y, w, size(字号占宽比例), align, gradient[], gradientAngle, color2, rotate,
 *               font 字体, weight 粗细, tracking 字距(em), vertical 竖排, color 纯色(不用渐变)}
 *               也可以是数组：每块用 tear 绑定某个撕口，lines 选 ['l1'] 主句 / ['l2'] 副句
 */
window.COMPOSITIONS = {
  // 按 Yip 提供的尼格罗尼效果图反推。正面图里被撕开的那块是算法补的（会有点糊），正式版需要 GPT 出完整正面图。
  'negroni': {
    label: '尼格罗尼（参考图）',
    image: 'assets/negroni-front.webp',
    under: { color: '#e1cfc0', image: 'assets/negroni-under.webp' },
    paper: { back: '#d3ccc2', core: '#f4efe6', shadow: 'rgba(40,10,0,.55)' },
    tears: [{ origin: [1, 0.485], angle: 170.5, length: 0.37, width: [0.58, 0.4], jag: 0.1, wander: 0.5, seed: 8, maxBend: 30, complete: 0.5, final: 0.92, finalBend: -23, lift: 0.6, finalLift: 0.55, curl: 0.75, curlPivot: -0.7 }],
    reveal: []   // 文案已经排进底层图里（也可以改成程序排版的随机文案）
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
