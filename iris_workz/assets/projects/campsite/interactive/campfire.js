// =====================================================================
// NIGHT CAMPSITE — portfolio adaptation of the campfire scene
//
// Original: Con1_Space/campsite.js by Iris Xu, December 2025 (p5.js,
// ArtCenter coursework; the original runs unchanged at
// https://irisxu10.github.io/XXU_Artcenter/Con1_Space/home.html).
//
// Part 1 is copied from the original: every function below it keeps its
// original name, body and comments, except where a line is marked
// ADAPTED. Part 2 (2026) is new: it sizes the canvas to the page, moves
// the backpack and item-detail panels into HTML so they work with a
// keyboard and touch, and replaces prompt() with an inline note field.
// Left out of the adaptation: the RV interior scenes (an illustration of
// unconfirmed source), the tree and rock PNGs (redrawn as simple shapes)
// and the campfire recording (unconfirmed source).
// =====================================================================

// ---------------------------------------------------------------------
// PART 1 — ORIGINAL (2025)
// ---------------------------------------------------------------------
const CONFIG = {
  maxWidth: 1200,
  skyGradient: {
    top: { r: 15, g: 25, b: 55 },      
    mid: { r: 45, g: 50, b: 85 },     
    bottom: { r: 95, g: 70, b: 75 }     
},
  
  groundColor: { r: 15, g: 18, b: 16 },
  firePosition: { yOffset: 120 }
};


let stars = [];
let fireTime = 0;
let embers = [];
let smoke = [];
let innerSparks = [];
let ashParticles = [];
let fireIntensity = 1;
let windOffset = 0;
let groundRocks = [];      //石头
let grassTufts = [];       //草丛
let moon;                  //月亮
let mountains = [];        //远山
let rockImages = [];       //石头
let treeImages = [];       //树
let backgroundTrees = [];  //树
let foregroundBushes = []; //灌木
let flameOffsetY = 18;     //火焰位置修正

let currentScene = 'RV_LIGHT';
let rvLightImg;
let rvDarkImg;
let imgAspectRatio;
let glowPhase = 0;
let campfireSound;


// === 背包系统 ===
let backpackIcon = {
  x: 0,
  y: 0,
  size: 45,
  sceneScale: 1,
  isOpen: false,
  items: []  // 背包中的物品
};
let backpackPanel = {
  x: 0,
  y: 0,
  width: 320,
  height: 450,
  visible: false,
  scrollOffset: 0,  
  maxScroll: 0         
};
// === 放置系统（新增） ===
let placementMode = {
  active: false,        // 是否在放置模式
  item: null,           // 当前要放置的物品
  previewAlpha: 150     // 预览透明度
};
// === 已放置的物品（新增） ===
let placedItems = [];  // 存储已放置到场景中的物品

// The seventeen keepsakes, translated. `original` keeps the source's own name.
let availableItems = [
  { name: 'Teddy bear', original: '泰迪熊', emoji: '🧸', description: 'A plush toy' },
  { name: 'Old camera', original: '旧相机', emoji: '📷', description: 'A camera' },
  { name: 'Diary', original: '日记本', emoji: '📔', description: 'Notes' },
  { name: 'Shell', original: '贝壳', emoji: '🐚', description: 'A shell' },
  { name: 'Postcard', original: '明信片', emoji: '📮', description: 'A postcard' },
  { name: 'Map', original: '地图', emoji: '🗺️', description: 'A map' },
  { name: 'Maple leaf', original: '枫叶', emoji: '🍁', description: 'A specimen collected in autumn' },
  { name: 'Feather', original: '羽毛', emoji: '🪶', description: 'A bird feather found in the mountains' },
  { name: 'Stone', original: '石头', emoji: '🪨', description: 'A stone kept from a hike' },
  { name: 'Watch', original: '手表', emoji: '⌚', description: 'A watch' },
  { name: 'Key', original: '钥匙', emoji: '🔑', description: 'A key' },
  { name: 'Scarf', original: '围巾', emoji: '🧣', description: 'A warm scarf' },
  { name: 'Book', original: '书', emoji: '📖', description: 'A book' },
  { name: 'Firewood', original: '木柴', emoji: '🪵', description: 'Firewood' },
  { name: 'Flower', original: '花朵', emoji: '🌸', description: 'A flower' },
  { name: 'Mushroom', original: '蘑菇', emoji: '🍄', description: 'A mushroom' },
  { name: 'Leaf', original: '树叶', emoji: '🍃', description: 'A leaf' }
];
let selectedItem = null;

function drawNightSky() {
  noFill();
  for (let y = 0; y < height; y++) {
    let t = y / height;
    let r, g, b;
    
    if (t < 0.5) {
      // 上半部分：从深蓝到中蓝
      let localT = t / 0.5;
      r = lerp(CONFIG.skyGradient.top.r, CONFIG.skyGradient.mid.r, localT);
      g = lerp(CONFIG.skyGradient.top.g, CONFIG.skyGradient.mid.g, localT);
      b = lerp(CONFIG.skyGradient.top.b, CONFIG.skyGradient.mid.b, localT);
    } else {
      // 下半部分：从中蓝到地平线浅蓝
      let localT = (t - 0.5) / 0.5;
      r = lerp(CONFIG.skyGradient.mid.r, CONFIG.skyGradient.bottom.r, localT);
      g = lerp(CONFIG.skyGradient.mid.g, CONFIG.skyGradient.bottom.g, localT);
      b = lerp(CONFIG.skyGradient.mid.b, CONFIG.skyGradient.bottom.b, localT);
    }
    
    stroke(r, g, b);
    line(0, y, width, y);
  }
  noStroke();
}

function initializeMoon() {
  moon = {
    x: width * 0.75,
    y: height * 0.2,
    size: 55, 
    craters: []  // 👈 存储环形山位置
  };
  
  // 生成随机的环形山位置
  for (let i = 0; i < 12; i++) {
    let angle = random(TWO_PI);
    let distance = random(moon.size * 0.15, moon.size * 0.4);  // 距离月心的距离
    moon.craters.push({
      x: cos(angle) * distance,
      y: sin(angle) * distance,
      size: random(4, 12),
      depth: random(0.3, 0.7)  // 深浅程度
    });
  }
}

function drawMoon() {
  push();
  
  // === 1. 柔和的外光晕（大范围渐变） ===
  drawingContext.save();
  let outerGlow = drawingContext.createRadialGradient(
    moon.x, moon.y, moon.size * 0.5,
    moon.x, moon.y, moon.size * 3.5
  );
  outerGlow.addColorStop(0, 'rgba(230, 235, 245, 0.15)');
  outerGlow.addColorStop(0.3, 'rgba(220, 230, 245, 0.08)');
  outerGlow.addColorStop(0.6, 'rgba(210, 225, 240, 0.03)');
  outerGlow.addColorStop(1, 'rgba(200, 220, 240, 0)');
  
  drawingContext.fillStyle = outerGlow;
  drawingContext.fillRect(
    moon.x - moon.size * 4,
    moon.y - moon.size * 4,
    moon.size * 8,
    moon.size * 8
  );
  drawingContext.restore();
  
  // === 2. 月亮本体（带渐变） ===
  drawingContext.save();
  let moonGradient = drawingContext.createRadialGradient(
    moon.x - moon.size * 0.15,  // 光源偏左上
    moon.y - moon.size * 0.15,
    0,
    moon.x,
    moon.y,
    moon.size * 0.5
  );
  moonGradient.addColorStop(0, 'rgba(255, 255, 255, 0.95)');  // 中心亮
  moonGradient.addColorStop(0.7, 'rgba(240, 242, 245, 0.9)');
  moonGradient.addColorStop(1, 'rgba(220, 225, 230, 0.85)');  // 边缘稍暗
  
  drawingContext.fillStyle = moonGradient;
  drawingContext.beginPath();
  drawingContext.arc(moon.x, moon.y, moon.size * 0.5, 0, TWO_PI);
  drawingContext.fill();
  drawingContext.restore();
  
  // === 3. 月球表面细节（环形山和阴影） ===
  noStroke();
  
  // 绘制环形山
  for (let crater of moon.craters) {
    let craterX = moon.x + crater.x;
    let craterY = moon.y + crater.y;
    
    // 检查是否在月球范围内
    let distFromCenter = dist(crater.x, crater.y, 0, 0);
    if (distFromCenter > moon.size * 0.45) continue;  // 太靠边的不画
    
    // 环形山阴影（深色圆形）
    let shadowAlpha = map(crater.depth, 0.3, 0.7, 25, 55);
    fill(180, 185, 195, shadowAlpha);
    circle(craterX, craterY, crater.size);
    
    // 环形山边缘高光（亮色小圆）
    fill(255, 255, 255, 20);
    circle(craterX - crater.size * 0.15, craterY - crater.size * 0.15, crater.size * 0.4);
  }
  
  // 大的暗斑（月海）
  fill(205, 210, 220, 35);
  circle(moon.x - 8, moon.y - 5, 14);
  circle(moon.x + 7, moon.y + 6, 10);
  circle(moon.x - 3, moon.y + 12, 8);
  
  // === 4. 月球边缘的柔和光（Limb Darkening 效果） ===
  drawingContext.save();
  drawingContext.globalCompositeOperation = 'source-atop';  // 只在月球内部绘制
  
  let limbDarkening = drawingContext.createRadialGradient(
    moon.x, moon.y, 0,
    moon.x, moon.y, moon.size * 0.5
  );
  limbDarkening.addColorStop(0, 'rgba(255, 255, 255, 0)');
  limbDarkening.addColorStop(0.7, 'rgba(220, 225, 235, 0)');
  limbDarkening.addColorStop(1, 'rgba(200, 210, 225, 0.25)');  // 边缘变暗
  
  drawingContext.fillStyle = limbDarkening;
  drawingContext.beginPath();
  drawingContext.arc(moon.x, moon.y, moon.size * 0.5, 0, TWO_PI);
  drawingContext.fill();
  drawingContext.restore();
  
  // === 5. 近距离光晕（柔和的白色光圈） ===
  for (let i = 2; i > 0; i--) {
    let alpha = map(i, 0, 2, 0, 15);
    fill(240, 245, 250, alpha);
    circle(moon.x, moon.y, moon.size + i * 18);
  }
  
  pop();
}

function initializeStars() {
  stars = [];
  for (let i = 0; i < 100; i++) {
    stars.push({
      x: random(width),
      y: random(height * 0.65),
      size: random(0.8, 3),
      twinkleSpeed: random(0.015, 0.04), 
      twinkleOffset: random(TWO_PI),
      brightness: random(0.5, 1),
      twinkleType: random() < 0.5 ? 'blink' : 'pulse' 
    });
  }
}

function drawStars() {
  push();
  noStroke();
  
  for (let s of stars) {
    // 计算闪烁值
    let t = fireTime * s.twinkleSpeed + s.twinkleOffset;
    let twinkle;
    
    if (s.twinkleType === 'blink') {
      // === 闪烁型：偶尔突然亮一下 ===
      let osc = (sin(t) + 1) / 2;  // 0~1
      // 大部分时间很暗，偶尔突然亮
      twinkle = pow(osc, 4.0);  // 👈 从 2.0 改成 4.0，更极端的对比
      twinkle = lerp(0.2, 1.0, twinkle);
      
    } else {
      // === 呼吸型：缓慢平滑地呼吸 ===
      let osc = (sin(t) + 1) / 2;  // 0~1
      twinkle = lerp(0.5, 1.0, pow(osc, 1.5));  // 👈 更柔和的曲线
    }
    
    // 最终亮度
    let alphaBase = 150;  // 👈 从 130 改成 150，稍微亮一点
    let alpha = alphaBase * s.brightness * twinkle;
    
    // 大小呼吸（微小变化）
    let size = s.size * (0.85 + 0.3 * twinkle);  
    
    // 颜色：更亮的星星带一点暖色
    if (s.brightness > 0.8) {
      fill(255, 250, 240, alpha);  // 暖白色
    } else {
      fill(255, 255, 255, alpha);  // 纯白色
    }
    
    circle(s.x, s.y, size);
    
    // === 可选：给最亮的星星加光芒 ===
    if (s.brightness > 0.85 && twinkle > 0.7) {
      fill(255, 250, 240, alpha * 0.15);
      circle(s.x, s.y, size * 3);  // 外圈光晕
    }
  }
  
  pop();
}

function initializeMountains() {
  mountains = [];
  let segments = 25;
  for (let i = 0; i <= segments; i++) {
    let x = (width / segments) * i;
    let baseHeight = height * 0.68;
    let variance = noise(i * 0.3) * 60 + noise(i * 0.8) * 30;
    mountains.push({ x: x, y: baseHeight - variance });
  }
}

function drawMountains() {
  fill(12, 18, 25, 180);
  beginShape();
  vertex(0, height);
  for (let m of mountains) {
    vertex(m.x, m.y);
  }
  vertex(width, height);
  endShape(CLOSE);
}

function drawGround() {
  // === 绘制不规则的地平线轮廓 ===
  noStroke();
  fill(CONFIG.groundColor.r, CONFIG.groundColor.g, CONFIG.groundColor.b);
  
  beginShape();
  vertex(0, height);  // 左下角
  
  // 地平线的起伏轮廓
  for (let x = 0; x <= width; x += 20) {
    let baseY = height * 0.7;
    // 用噪声制造自然起伏
    let noiseY = noise(x * 0.003, fireTime * 0.05) * 15;
    let y = baseY + noiseY - 5;
    vertex(x, y);
  }
  
  vertex(width, height);  // 右下角
  endShape(CLOSE);
  
  // === 地面渐变色块（模拟深度）===
  for (let i = 0; i < 12; i++) {
    let y = height * 0.7 + i * 15;
    let alpha = map(i, 0, 12, 20, 5);
    fill(CONFIG.groundColor.r - 8, CONFIG.groundColor.g - 8, CONFIG.groundColor.b - 8, alpha);
    let waveOffset = sin(i * 0.5 + fireTime * 0.5) * 3;
    ellipse(width / 2 + waveOffset, y, width * 1.2, 40);
  }
  
  // === 地面颗粒感 ===
  for (let i = 0; i < 150; i++) {
    let x = random(width);
    let y = random(height * 0.7, height);
    let size = random(0.5, 2);
    fill(CONFIG.groundColor.r + random(-5, 5), CONFIG.groundColor.g + random(-5, 5), CONFIG.groundColor.b + random(-5, 5), random(30, 80));
    circle(x, y, size);
  }
}

function drawMountainFog() {
  push();
  
  // 绘制多层半透明雾气，从远山底部向下渐变
  for (let i = 0; i < 5; i++) {
    let y = height * 0.68 + i * 8;
    let alpha = map(i, 0, 5, 30, 5);
    
    fill(15, 22, 30, alpha);
    
    // 用噪声制造不规则的雾气边缘
    beginShape();
    for (let x = 0; x <= width; x += 15) {
      let noiseOffset = noise(x * 0.005, i * 0.5, fireTime * 0.03) * 12;
      vertex(x, y + noiseOffset);
    }
    vertex(width, height * 0.72);
    vertex(0, height * 0.72);
    endShape(CLOSE);
  }
  
  pop();
}

function initializeForegroundBushes() {
  foregroundBushes = [];
  
  // 沿着地平线密集分布小灌木
  for (let i = 0; i < 25; i++) {
    foregroundBushes.push({
      x: random(width * 0.05, width * 0.95),
      y: height * 0.70 + random(-5, 5),   // 紧贴地平线
      width: random(30, 80),
      height: random(12, 30),
      noiseOffset: random(1000)            // 每个灌木的噪声偏移
    });
  }
  
  // 按 x 坐标排序
  foregroundBushes.sort((a, b) => a.x - b.x);
}

function drawForegroundBushes() {
  noStroke();
  
  for (let bush of foregroundBushes) {
    push();
    fill(6, 12, 10, 200);  // 深色剪影
    
    // 用噪声生成不规则的灌木轮廓（像真实草丛）
    beginShape();
    
    // 底部贴着地面
    vertex(bush.x - bush.width / 2, bush.y);
    
    // 顶部不规则轮廓
    let segments = 12;
    for (let i = 0; i <= segments; i++) {
      let t = i / segments;
      let x = bush.x - bush.width / 2 + t * bush.width;
      
      // 用噪声制造不规则高度
      let noiseVal = noise(bush.noiseOffset + i * 0.3);
      let heightVariation = map(noiseVal, 0, 1, 0.5, 1);
      
      // 中间高，两边低（自然的灌木形状）
      let centerCurve = sin(t * PI) * 0.8 + 0.2;
      
      let y = bush.y - bush.height * heightVariation * centerCurve;
      vertex(x, y);
    }
    
    // 右下角
    vertex(bush.x + bush.width / 2, bush.y);
    
    endShape(CLOSE);
    pop();
  }
}

function initializeBackgroundTrees() {
  backgroundTrees = [];
  
  // === 远景树层（最远、最小、最透明）===
  for (let i = 0; i < 25; i++) {
    backgroundTrees.push({
      x: random(width * 0.05, width * 0.95),
      y: height * 0.60 + random(-25, 25),  // 更靠上
      size: random(50, 100),                // 最小
      type: floor(random(2)),
      alpha: random(100, 150),              // 最透明
      flipX: random() > 0.5,
      layer: 'far'                          // 标记为远景
    });
  }
  
  // === 中景树层（中等大小和透明度）===
  // 固定位置分布
  let positions = [0.08, 0.15, 0.25, 0.38, 0.52, 0.65, 0.78, 0.88, 0.94];
  for (let pos of positions) {
    backgroundTrees.push({
      x: width * pos,
      y: height * 0.68 + random(-15, 15),
      size: random(80, 160),                // 中等
      type: floor(random(2)),
      alpha: random(160, 220),              // 中等透明度
      flipX: random() > 0.5,
      layer: 'mid'                          // 标记为中景
    });
  }
  
  // === 近景树层（最大、最清晰、在画面边缘）===
  // 左右两侧各 2-3 棵大树
  let nearPositions = [
    { side: 'left', xRange: [0.02, 0.12] },   // 左侧区域
    { side: 'left', xRange: [0.05, 0.15] },
    { side: 'right', xRange: [0.85, 0.95] },  // 右侧区域
    { side: 'right', xRange: [0.88, 0.98] }
  ];
  
  for (let nearPos of nearPositions) {
    backgroundTrees.push({
      x: random(width * nearPos.xRange[0], width * nearPos.xRange[1]),
      y: height * 0.75 + random(-10, 10),  // 更靠下（更近）
      size: random(180, 280),               // 最大
      type: floor(random(2)),
      alpha: random(200, 255),              // 几乎不透明
      flipX: nearPos.side === 'left' ? false : true, 
      layer: 'near'                         // 标记为近景
    });
  }
  
  // 按 y 坐标排序，确保远的树在后面绘制
  backgroundTrees.sort((a, b) => a.y - b.y);
}

function initializeGroundDetails() {
  groundRocks = [];
  let fireX = width / 2;
  let fireY = height / 2 + CONFIG.firePosition.yOffset;
  let minDistanceFromFire = 120;  // 石头距离篝火的最小距离
  let minGrassDistance = 100;     // 草的最小距离
  
  for (let i = 0; i < 7; i++) {
    let rockType = floor(random(2));
    let rockSize;
    
    if (rockType === 0) {
      rockSize = random(30, 70);
    } else {
      rockSize = random(10, 25);
    }
    
    // 生成位置，直到找到不与篝火重叠的位置
    let rockX, rockY, attempts = 0;
    do {
      rockX = random(width * 0.05, width * 1);
      rockY = height * 0.72 + random(0, height * 0.15);
      attempts++;
      
      // 计算与篝火的距离
      let distToFire = dist(rockX, rockY, fireX, fireY);
      
      if (distToFire > minDistanceFromFire || attempts > 50) {
        break;
      }
    } while (true);
    
    groundRocks.push({
      x: rockX,
      y: rockY,
      size: rockSize,
      // rotation: random(TWO_PI),
      type: rockType
    });
  }
  
  // == 草丛生成（加入距离检测）==
  grassTufts = [];
  for (let i = 0; i < 70; i++){
    let grassX, grassY, attempts = 0;
    do {
      grassX = random(width * 0.12, width * 0.90);
      grassY = height * 0.72 + random(0, height * 0.16);
      attempts++;
      
      let distToFire = dist(grassX, grassY, fireX, fireY);
      if (distToFire > minGrassDistance || attempts > 50) {
        break;
      }
    } while (true);
    
    grassTufts.push({
      x: grassX,
      y: grassY,
      blades: floor(random(5, 9)),       // 每簇 5～9 根细草
      height: random(5, 10), 
      tuftWidth: random(10, 20),         // 一小撮的宽度
      baseWidth: random(8, 12),  
      swayPhase: random(TWO_PI),         // 每簇的相位
      swaySpeed: random(0.05, 0.15),     // 摇动速度：很慢
      swayAmp: random(0.01, 0.03)        // 摇动幅度：很小
    });
  }
}

function drawEnvironmentalLighting(cx, cy) {
  drawingContext.save();
  drawingContext.globalCompositeOperation = 'lighter';
  
  // 大范围光晕
  let gradient = drawingContext.createRadialGradient(cx, cy, 0, cx, cy, 450);
  gradient.addColorStop(0, `rgba(255, 140, 50, ${0.18 * fireIntensity})`);
  gradient.addColorStop(0.2, `rgba(255, 110, 40, ${0.12 * fireIntensity})`);
  gradient.addColorStop(0.5, `rgba(200, 80, 30, ${0.05 * fireIntensity})`);
  gradient.addColorStop(1, 'rgba(0, 0, 0, 0)');
  
  drawingContext.fillStyle = gradient;
  drawingContext.fillRect(0, 0, width, height);
  
  drawingContext.restore();
  
  // 地面直接照亮区域
  for (let i = 8; i > 0; i--) {
    let alpha = map(i, 0, 8, 0, 45 * fireIntensity);
    let size = map(i, 0, 8, 80, 280);
    fill(255, 130, 50, alpha);
    ellipse(cx, cy + 40, size, size * 0.3);
  }
}

function drawCampfire(cx, cy) {
  noStroke();
  
  drawFirewoodWithEmbers(cx, cy);
  drawSmoke(cx, cy);
  
  // 6层火焰
  drawFlameLayer(cx, cy, 58, 110, [130, 35, 20], 170, 1.25);
  drawFlameLayer(cx, cy, 50, 98,  [195, 60, 28], 185, 1.15);
  drawFlameLayer(cx, cy, 40, 82,  [255, 115, 40], 205, 1.05);
  drawFlameLayer(cx, cy, 30, 65,  [255, 175, 75], 215, 0.95);
  drawFlameLayer(cx, cy, 20, 48,  [255, 225, 130], 205, 0.85);
  drawFlameLayer(cx, cy, 12, 32,  [255, 250, 210], 185, 0.75);
  
  drawInnerSparks(cx, cy);
  drawFlameGlow(cx, cy);
  drawEmbers(cx, cy);
  drawAsh(cx, cy);
}

function drawFlameBase(cx, cy) {
  push();
  
  // 绘制多层不规则的火焰基座
  for (let layer = 3; layer > 0; layer--) {
    let baseWidth = 70 - layer * 10;
    let baseHeight = 25 - layer * 5;
    let baseY = cy + 10 - layer * 3;
    
    // 颜色从深红到橙红
    let r = map(layer, 1, 3, 255, 150);
    let g = map(layer, 1, 3, 140, 50);
    let b = map(layer, 1, 3, 60, 20);
    let alpha = map(layer, 1, 3, 200, 140);
    
    fill(r, g, b, alpha);
    
    beginShape();
    let segments = 10;
    for (let i = 0; i <= segments; i++) {
      let t = i / segments;
      let x = cx + map(t, 0, 1, -baseWidth, baseWidth);
      
      // 顶部不规则
      let topNoise = noise(fireTime * 2 + i * 0.5 + layer * 10) * 8;
      let y = baseY - baseHeight + topNoise;
      
      vertex(x, y);
    }
    
    // 底部连接到木柴
    vertex(cx + baseWidth, cy + 12);
    vertex(cx - baseWidth, cy + 12);
    endShape(CLOSE);
  }
  
  pop();
}

function drawFirewoodWithEmbers(cx, cy) {
  push();
  rectMode(CENTER);
  
  // === 木柴 1（左下） ===
  push();
  translate(cx - 25, cy + 35);
  rotate(radians(-30));
  
  // 木柴主体
  fill(45, 30, 20);
  rect(0, 0, 120, 18, 9);
  
  // 木柴纹理（深色条纹）
  fill(35, 22, 15);
  rect(-15, 0, 8, 18);
  rect(20, 0, 6, 18);
  
  // 木柴高光（受火光照亮的一侧）
  fill(65, 45, 30, 100);
  rect(-30, -3, 40, 8);
  pop();
  
  // === 木柴 2（右下） ===
  push();
  translate(cx + 20, cy + 32);
  rotate(radians(35));
  
  fill(42, 28, 18);
  rect(0, 0, 115, 17, 8);
  
  // 纹理
  fill(32, 20, 13);
  rect(-20, 0, 7, 17);
  rect(15, 0, 5, 17);
  
  // 高光
  fill(62, 42, 28, 100);
  rect(25, -2, 35, 7);
  pop();
  
  // === 木柴 3（后面，较暗） ===
  push();
  translate(cx - 5, cy + 38);
  rotate(radians(-10));
  
  fill(38, 25, 17);
  rect(0, 0, 100, 15, 7);
  
  fill(28, 18, 12);
  rect(-10, 0, 6, 15);
  pop();
  
  pop();
  
  // === 炭火效果（保持原有，稍微调整） ===
  for (let i = 0; i < 10; i++) {  // 从 8 增加到 10
    let glowX = cx + random(-50, 50);
    let glowY = cy + 30 + random(-12, 12);
    let glowSize = random(4, 14) * fireIntensity;
    let pulseAlpha = map(sin(fireTime * 2.5 + i * 0.8), -1, 1, 30, 100);
    
    // 炭火核心
    fill(255, 85, 20, pulseAlpha);
    circle(glowX, glowY, glowSize);
    
    // 炭火光晕
    fill(200, 50, 15, pulseAlpha * 0.3);
    circle(glowX, glowY, glowSize * 2.5);
  }
}

function drawFlameLayer(cx, cy, radiusBase, heightBase, colorRGB, alpha, intensityMult) {
  // 整体下移
  cy += flameOffsetY;

  // 高度和宽度：稍微“呼吸”一下，不要太死板
  let pulse = 1 + 0.05 * sin(fireTime * 3.0 + heightBase * 0.1);
  let h = heightBase * fireIntensity * intensityMult * 0.95 * pulse;
  let r = radiusBase * (1.35 + fireIntensity * 0.1);


  // 轻微左右晃动 + 风
  let sway = sin(fireTime * 1.8 + heightBase * 0.07) * 3;
  let topX = cx + sway + windOffset * 0.12;
  let topY = cy - h;

  // 底部基线（尽量靠近木柴）
  let baseY = cy + 6;

  // 顶部圆润程度
  let topRadius = r * 0.65;                       // 越大越圆
  let topCurveY = lerp(topY, baseY, 0.32);       // 数字越大，顶部越圆鼓、越不尖

  fill(colorRGB[0], colorRGB[1], colorRGB[2], alpha);

  beginShape();

  // ===== 顶部圆润尖（不是针一样的尖） =====
  // 先到火焰尖
  vertex(topX, topY);

  // 从尖往右侧的圆弧
  bezierVertex(
    topX + topRadius * 0.5, topCurveY,            // 控制点1
    topX + topRadius * 0.5, topCurveY,            // 控制点2
    cx + r * 0.55, lerp(topY, baseY, 0.55)        // 右侧中段
  );

  // ===== 右侧往下，到右下角 =====
  bezierVertex(
    cx + r * 0.9,  lerp(topY, baseY, 0.9),        // 靠近底部的控制点
    cx + r * 0.6,  baseY + 10,                    // 底部右控制点
    cx + r * 0.4,  baseY                          // 底部右端点
  );

  // ===== 圆圆的底部，从右到底左 =====
  bezierVertex(
    cx + r * 0.18, baseY + 10,                    // 右下弧控制点
    cx - r * 0.18, baseY + 10,                    // 左下弧控制点
    cx - r * 0.4,  baseY                          // 底部左端点
  );

  // ===== 左侧往上 =====
  bezierVertex(
    cx - r * 0.6,  baseY + 10,                    // 左下控制点
    cx - r * 0.9,  lerp(topY, baseY, 0.9),        // 靠近底部的左侧控制点
    cx - r * 0.55, lerp(topY, baseY, 0.55)        // 左侧中段
  );

  // ===== 左侧回到顶部圆弧，再收回尖端 =====
  bezierVertex(
    topX - topRadius * 0.5, topCurveY,            // 左上弧控制点1
    topX - topRadius * 0.2, topCurveY,            // 左上弧控制点2
    topX, topY                                    // 回到顶部尖端
  );

  endShape(CLOSE);
}

function drawFlameGlow(cx, cy) {
  drawingContext.save();
  drawingContext.globalCompositeOperation = 'lighter';
  drawingContext.filter = 'blur(15px)';
  
  fill(255, 190, 90, 50 * fireIntensity);
  ellipse(cx + windOffset * 0.25, cy - 45, 95, 135);
  
  drawingContext.filter = 'none';
  drawingContext.restore();
}

function initializeInnerSparks(count) {
  innerSparks = [];
  for (let i = 0; i < count; i++) {
    innerSparks.push({
      angle: random(TWO_PI),
      radius: random(12, 38),
      speed: random(0.015, 0.045),
      size: random(2.5, 7),
      life: random(0.8, 1),
      orbitSpeed: random(0.8, 1.2)
    });
  }
}

function drawInnerSparks(cx, cy) {
  for (let spark of innerSparks) {
    spark.angle += spark.speed * spark.orbitSpeed;
    spark.life -= 0.008;
    
    if (spark.life <= 0) {
      spark.life = random(0.7, 1);
      spark.radius = random(12, 38);
      spark.angle = random(TWO_PI);
    }
    
    let x = cx + cos(spark.angle) * spark.radius * fireIntensity;
    let y = cy - 35 + sin(spark.angle) * spark.radius * 0.55;
    
    let alpha = spark.life * 220 * fireIntensity;
    
    fill(255, 245, 210, alpha);
    circle(x, y, spark.size * spark.life);
    
    fill(255, 200, 140, alpha * 0.35);
    circle(x, y, spark.size * spark.life * 2.2);
  }
}

function initializeSmoke(count) {
  smoke = [];
  for (let i = 0; i < count; i++) {
    smoke.push(createSmokeParticle());
  }
}

function createSmokeParticle() {
  return {
    x: random(-25, 25),
    y: -65,
    speed: random(0.25, 0.65),
    size: random(18, 45),
    life: random(0.65, 1),
    wobble: random(TWO_PI),
    wobbleSpeed: random(0.018, 0.038)
  };
}

function drawSmoke(cx, cy) {
  for (let s of smoke) {
    s.y -= s.speed;
    s.wobble += s.wobbleSpeed;
    s.size += 0.2;  
    s.life -= 0.005;  
    
    let drift = sin(s.wobble) * 20 + windOffset * 0.7;  
    let alpha = s.life * 35;  // 
    
    fill(85, 90, 95, alpha);  // 
    circle(cx + s.x + drift, cy + s.y, s.size);
    
    if (s.y < -220 || s.life <= 0) {  
      Object.assign(s, createSmokeParticle());
    }
  }
}

function initializeEmbers(count) {
  embers = [];
  for (let i = 0; i < count; i++) {
    embers.push(createEmber());
  }
}

function createEmber() {
  return {
    x: random(-35, 35),
    y: random(-12, 8),
    speed: random(0.4, 1.6),
    size: random(1.5, 5.5),
    life: random(0.4, 1),
    wobble: random(TWO_PI),
    brightness: random(0.65, 1),
    wobbleSpeed: random(0.04, 0.08)
  };
}

function drawEmbers(cx, cy) {
  for (let ember of embers) {
    ember.y -= ember.speed;
    ember.wobble += ember.wobbleSpeed;
    
    let drift = sin(ember.wobble) * 2.5 + cos(ember.wobble * 0.7) * 1.5 + windOffset * 0.35;
    let travelDistance = abs(ember.y);
    let maxDistance = 130;
    let fadeAlpha = map(travelDistance, 0, maxDistance, 250 * ember.life, 0);
    fadeAlpha = constrain(fadeAlpha, 0, 255);
    
    let colorProgress = pow(travelDistance / maxDistance, 0.7);
    let emberColor = lerpColor(
      color(255, 150, 70),
      color(255, 245, 230),
      colorProgress
    );
    
    fill(red(emberColor), green(emberColor), blue(emberColor), fadeAlpha * ember.brightness);
    circle(cx + ember.x + drift, cy + ember.y, ember.size);
    
    fill(red(emberColor), green(emberColor), blue(emberColor), fadeAlpha * 0.28);
    circle(cx + ember.x + drift, cy + ember.y, ember.size * 2.8);
    
    if (fadeAlpha <= 5 || ember.y < -maxDistance) {
      Object.assign(ember, createEmber());
    }
  }
}

function initializeAsh(count) {
  ashParticles = [];
  for (let i = 0; i < count; i++) {
    ashParticles.push(createAshParticle());
  }
}

function createAshParticle() {
  return {
    x: random(-40, 40),
    y: random(-5, 5),
    speed: random(0.15, 0.45),
    size: random(3.5, 10),
    rotation: random(TWO_PI),
    rotationSpeed: random(-0.025, 0.025),
    wobble: random(TWO_PI),
    life: random(0.55, 1)
  };
}

function drawAsh(cx, cy) {
  for (let ash of ashParticles) {
    ash.y -= ash.speed;
    ash.wobble += 0.025;
    ash.rotation += ash.rotationSpeed;
    
    let drift = sin(ash.wobble) * 3.5 + windOffset * 0.45;
    let travelDistance = abs(ash.y);
    let maxDistance = 110;
    let fadeAlpha = map(travelDistance, 0, maxDistance, 160 * ash.life, 0);
    
    push();
    translate(cx + ash.x + drift, cy + ash.y);
    rotate(ash.rotation);
    
    fill(170, 95, 55, fadeAlpha);
    rect(-ash.size / 2, -ash.size / 2, ash.size, ash.size * 0.75, 2);
    pop();
    
    if (fadeAlpha <= 5 || ash.y < -maxDistance) {
      Object.assign(ash, createAshParticle());
    }
  }
}

function drawSceneBackpack(fireX, fireY) {
  push();
  
  // 计算背包到篝火的距离（用于火光影响）
  let distToFire = dist(backpackIcon.x, backpackIcon.y, fireX, fireY);
  let fireInfluence = constrain(map(distToFire, 80, 250, 1, 0), 0, 1);
  
  // 检测鼠标悬停
  let isHovering = isMouseOverBackpack();
  
  // 轻微的呼吸动画
  let breathe = sin(fireTime * 2) * 0.03 + 1;
  backpackIcon.sceneScale = lerp(backpackIcon.sceneScale, 
                                  isHovering ? 1.15 : breathe, 
                                  0.1);
  
  translate(backpackIcon.x, backpackIcon.y);
  scale(backpackIcon.sceneScale);
  
  // 背包阴影
  fill(0, 0, 0, 40);
  ellipse(3, backpackIcon.size * 0.35, backpackIcon.size * 0.9, backpackIcon.size * 0.3);
  
  // 背包主体（受火光影响）
  let backpackBaseColor = color(80, 70, 60);
  let backpackFireColor = color(140, 110, 80);
  let backpackColor = lerpColor(backpackBaseColor, backpackFireColor, 
                                 fireInfluence * fireIntensity * 0.5);
  
  fill(backpackColor);
  stroke(isHovering ? 255 : 200, isHovering ? 220 : 180, isHovering ? 150 : 120, 
         isHovering ? 255 : 180);
  strokeWeight(isHovering ? 3 : 2);
  circle(0, 0, backpackIcon.size);
  
  // 背包图标
  noStroke();
  textAlign(CENTER, CENTER);
  textSize(backpackIcon.size * 0.6);
  text('🎒', 0, 0);
  
  // 物品数量标识
  if (backpackIcon.items.length > 0) {
    fill(255, 180, 60, 230);
    circle(backpackIcon.size * 0.35, -backpackIcon.size * 0.35, 18);
    
    fill(255);
    textSize(11);
    textStyle(BOLD);
    text(backpackIcon.items.length, backpackIcon.size * 0.35, -backpackIcon.size * 0.35);
    textStyle(NORMAL);
  }
  
  // 悬停提示
  if (isHovering && !backpackPanel.visible) {
    fill(40, 50, 60, 220);
    stroke(150, 160, 170);
    strokeWeight(2);
    rectMode(CENTER);
    rect(0, -backpackIcon.size * 0.8, 100, 30, 5);
    
    noStroke();
    fill(255);
    textSize(13);
    text('Open backpack', 0, -backpackIcon.size * 0.8); // ADAPTED: was '打开背包'
    
    fill(40, 50, 60, 220);
    triangle(-8, -backpackIcon.size * 0.8 + 15,
             8, -backpackIcon.size * 0.8 + 15,
             0, -backpackIcon.size * 0.8 + 22);
  }
  
  pop();
}

function isMouseOverBackpack() {
  let d = dist(mouseX, mouseY, backpackIcon.x, backpackIcon.y);
  return d < backpackIcon.size * backpackIcon.sceneScale / 2;
}

function drawPlacedItems(fireX, fireY) {
  push();
  
  for (let i = 0; i < placedItems.length; i++) {
    let item = placedItems[i];
    
    // 计算物品到篝火的距离（火光影响）
    let distToFire = dist(item.x, item.y, fireX, fireY);
    let fireInfluence = constrain(map(distToFire, 50, 300, 1, 0), 0, 1);
    
    // 检测鼠标悬停
    let isHovering = isMouseOverPlacedItem(item);
    
    push();
    translate(item.x, item.y);
    
    // 悬停时稍微放大
    if (isHovering) {
      scale(1.15);
    }
    
    // 物品阴影
    fill(0, 0, 0, 40);
    ellipse(2, item.size * 0.3, item.size * 0.8, item.size * 0.25);
    
    // 物品背景圆形（受火光影响）
    let itemBaseColor = color(90, 85, 80);
    let itemFireColor = color(150, 120, 90);
    let itemColor = lerpColor(itemBaseColor, itemFireColor, 
                               fireInfluence * fireIntensity * 0.4);
    
    fill(itemColor);
    stroke(isHovering ? 255 : 200, isHovering ? 220 : 180, isHovering ? 150 : 120, 
           isHovering ? 255 : 180);
    strokeWeight(isHovering ? 3 : 2);
    circle(0, 0, item.size);
    
    // 物品 emoji
    noStroke();
    textAlign(CENTER, CENTER);
    textSize(item.size * 0.6);
    text(item.emoji, 0, 0);
    
    // 悬停提示
    if (isHovering) {
      fill(255, 255, 255, 200);
      textSize(11);
      text(item.name, 0, -item.size * 0.7);
    }
    
    pop();
  }
  
  pop();
}

function isMouseOverPlacedItem(item) {
  let d = dist(mouseX, mouseY, item.x, item.y);
  return d < item.size / 2;
}

function drawPlacementPreview() {
  if (!placementMode.item) return;
  
  push();
  
  translate(mouseX, mouseY);
  
  let previewSize = 40;
  
  // 背景圆形
  fill(255, 255, 255, placementMode.previewAlpha * 0.3);
  stroke(255, 255, 255, placementMode.previewAlpha);
  strokeWeight(2);
  circle(0, 0, previewSize);
  
  // 物品 emoji
  noStroke();
  textAlign(CENTER, CENTER);
  textSize(previewSize * 0.6);
  fill(255, 255, 255, placementMode.previewAlpha);
  text(placementMode.item.emoji, 0, 0);
  
  // 提示文字
  fill(255, 255, 255, 200);
  textSize(13);
  text('Click to place', 0, previewSize * 0.8); // ADAPTED: was '点击放置'
  
  pop();
  
  // 预览透明度动画（呼吸效果）
  placementMode.previewAlpha = 120 + sin(frameCount * 0.1) * 30;
}

function updateAndDrawPlacedItems() {
  for (let item of placedItems) {
    if (item.isDropping) {
      // 应用重力
      item.velocityY += item.gravity;
      item.y += item.velocityY;
      
      // 检测是否到达目标位置
      if (item.y >= item.targetY) {
        item.y = item.targetY;
        
        // 弹跳效果
        if (Math.abs(item.velocityY) > 0.5) {
          item.velocityY = -item.velocityY * item.bounce;
        } else {
          // 速度很小时停止
          item.velocityY = 0;
          item.isDropping = false;
        }
      }
    }
    
    // 绘制物品
    push();
    textSize(item.size);
    textAlign(CENTER, CENTER);
    text(item.emoji, item.x, item.y);
    pop();
  }
}

function drawBackgroundTrees() {
  for (let tree of backgroundTrees) {
    push();
    translate(tree.x, tree.y);
    
    // 水平翻转（增加多样性）
    if (tree.flipX) {
      scale(-1, 1);
    }
    
    // 根据层次设置不同的颜色
    if (tree.layer === 'far') {
      // 远景树：最暗、最蓝
      fill(4, 10, 16, tree.alpha);
    } else if (tree.layer === 'mid') {
      // 中景树：稍微亮一点
      fill(6, 12, 18, tree.alpha);
    } else if (tree.layer === 'near') {
      // 近景树：更清晰，有轻微的暖色（受火光影响）
      fill(8, 15, 20, tree.alpha);
    }
    
    // ADAPTED: the original drew a tree PNG here; see ncPine() below.
    noStroke();
    ncPine(tree.size * 0.6, tree.size, tree.type);
    
    noTint();
    pop();
  }
}

function drawGroundDetails(fireX, fireY) {
  // 石头
  for (let rock of groundRocks) {
    let distToFire = dist(rock.x, rock.y, fireX, fireY);
    let fireInfluence = constrain(map(distToFire, 50, 300, 1, 0), 0, 1);
    
    // 石头阴影
    fill(0, 0, 0, 40);
    ellipse(rock.x + 5, rock.y + rock.size * 0.3, rock.size * 1.2, rock.size * 0.4);
    
    // 使用 PNG 绘制石头
    push();
    translate(rock.x, rock.y);
    // rotate(rock.rotation);
    
    // 🔥 火光影响：近处亮且暖色，远处暗且冷色
    let darkTint = color(80, 85, 90);        // 远处：暗灰蓝色
    let fireTint = color(255, 170, 110);     // 近处：暖橙色
    let currentTint = lerpColor(darkTint, fireTint, fireInfluence * fireIntensity * 0.8);
    
    // ADAPTED: a tint multiplied a grey PNG; a flat shape needs the darker product
    fill(red(currentTint) * 0.42, green(currentTint) * 0.42, blue(currentTint) * 0.44);
    noStroke();
    
    // ADAPTED: the original drew a rock PNG here; see ncRock() below.
    ncRock(rock.size, rock.type, rock.x);
    
    noTint();
    pop();
  }
  
  // == 草丛 ==
  for (let grass of grassTufts) {
    let distToFire = dist(grass.x, grass.y, fireX, fireY);
    let fireInfluence = constrain(map(distToFire, 50, 300, 1, 0), 0, 1);
    
    push();
    translate(grass.x, grass.y);

    // 整簇草的基础轻微摇动（非常慢 + 偶尔动）
    let slowPhase = fireTime * grass.swaySpeed + grass.swayPhase;
    // 包一层 envelope，让它“偶尔才比较动一下”
    let envelope = (sin(fireTime * 0.08 + grass.swayPhase * 0.7) + 1) / 2; // 0~1
    envelope = pow(envelope, 3); // 大部分时间靠近 0，只有偶尔变大
    let baseSway = sin(slowPhase) * grass.swayAmp * envelope;

    for (let i = 0; i < grass.blades; i++) {
      // 范围变窄：更像小草，不是海草
      let angle = map(i, 0, grass.blades - 1, -PI / 14, PI / 14);
      let bladeLength = grass.height * random(0.85, 1.1);
      let bladeWidth = random(1, 2);
      
      // 草从暗绿到被火光照的暖黄色
      let baseGreen = color(15, 25, 20);
      let fireGreen = color(90, 75, 45);
      let bladeColor = lerpColor(baseGreen, fireGreen, fireInfluence * fireIntensity * 0.6);
      
      // 每一片叶子在 baseSway 上加一点点偏差
      let swayAmount = baseSway + i * 0.004;

      stroke(bladeColor);
      strokeWeight(bladeWidth);
      noFill();
      
      beginShape();
      vertex(0, 0);

      // 控制点不要太弯 → 更像小草
      let controlX1 = sin(angle) * bladeLength * 0.25 + swayAmount * bladeLength * 3;
      let controlY1 = -bladeLength * 0.45;
      let endX = sin(angle) * bladeLength * 0.4 + swayAmount * bladeLength * 2;
      let endY = -bladeLength;
      
      bezier(0, 0, controlX1, controlY1, controlX1, controlY1, endX, endY);
      endShape();
    }
    
    // 草根部的小椭圆
    noStroke();
    let baseGreen = color(18, 28, 22);
    let fireGreen = color(80, 68, 42);
    let baseColor = lerpColor(baseGreen, fireGreen, fireInfluence * fireIntensity * 0.5);
    fill(baseColor);
    ellipse(0, 1.5, grass.baseWidth, grass.baseWidth * 0.55);
    
    pop();
  }
  
  noStroke();
}

function initializeBackpack() {
  let fireX = width / 2;
  let fireY = height / 2 + CONFIG.firePosition.yOffset;
  
  // 背包在篝火右侧
  let angle = random(PI * 0.2, PI * 0.4);
  let distance = random(150, 180);
  
  backpackIcon.x = fireX + cos(angle) * distance;
  backpackIcon.y = fireY + sin(angle) * distance;
  
  backpackIcon.x = constrain(backpackIcon.x, 100, width - 100);
  backpackIcon.y = constrain(backpackIcon.y, height * 0.75, height - 50);
  
  // 背包面板位置（屏幕中央）
  backpackPanel.x = (width - backpackPanel.width) / 2;
  backpackPanel.y = (height - backpackPanel.height) / 2;
  
  // 初始化背包物品（所有物品都在背包里）
  backpackIcon.items = availableItems.slice();
}

function mouseMoved() {
  // 在放置模式下，光标改为十字
  if (placementMode.active) {
    cursor(CROSS);
    return;
  }
  
  let shouldShowHand = false;
  
  // 检查是否悬停在背包图标上
  if (isMouseOverBackpack()) {
    shouldShowHand = true;
  }
  
  // 检查是否悬停在已放置的物品上
  for (let item of placedItems) {
    if (isMouseOverPlacedItem(item)) {
      shouldShowHand = true;
      break;
    }
  }
  
  // 检查是否悬停在面板内
  if (backpackPanel.visible) {
    let px = backpackPanel.x;
    let py = backpackPanel.y;
    let pw = backpackPanel.width;
    let ph = backpackPanel.height;
    
    if (mouseX > px && mouseX < px + pw && mouseY > py && mouseY < py + ph) {
      shouldShowHand = true;
    }
  }
  
  cursor(shouldShowHand ? HAND : ARROW);
}

function removeItemFromScene(item) {
  let index = placedItems.findIndex(i => i.id === item.id);
  if (index !== -1) {
    placedItems.splice(index, 1);
    console.log('物品已收起:', item.name);
    
    // 可选：将物品放回背包
    // backpackIcon.items.push({...item}); 
  }
  
  detailPanel.visible = false;
  selectedItem = null;
}

function drawCampfireScene() {
  // == 背景层 ==
  drawNightSky();
  drawMoon();
  drawStars();
  drawMountains();
  drawMountainFog();  
  drawBackgroundTrees();
  
  // == 中景层 ==
  drawGround();
  drawForegroundBushes();   
  
  // 环境光照（影响所有物体）
  let fireX = width / 2;
  let fireY = height / 2 + CONFIG.firePosition.yOffset;
  
  drawEnvironmentalLighting(fireX, fireY);
  
  // == 前景 ==
  drawGroundDetails(fireX, fireY);  
  
  // == 篝火 ==
  drawCampfire(fireX, fireY);
  
  // 绘制已放置的物品
  drawPlacedItems(fireX, fireY);
  
  // 绘制放置预览（如果在放置模式）
  if (placementMode.active) {
    drawPlacementPreview();
  }
  
  // 绘制场景中的背包
  drawSceneBackpack(fireX, fireY);
  
  // 绘制背包面板
  // ADAPTED: the canvas-drawn backpack panel is now HTML (see ncOpenPack)
  
  updateAndDrawPlacedItems();
}

// ---------------------------------------------------------------------
// PART 2 — PORTFOLIO ADAPTATION (2026)
// ---------------------------------------------------------------------
currentScene = 'CAMPFIRE';
let ncStage, ncCanvasEl, ncPaused = false, ncOnScreen = true, ncLastTouch = 0;
let detailPanel = { visible: false }; // the original's removeItemFromScene() still sets this
const ncReduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

// Stand-ins for the original sprites: a layered pine and a low stone.
function ncPine(w, h, type) {
  const tiers = type === 0 ? 4 : 5;
  rect(-w * 0.04, h * 0.32, w * 0.08, h * 0.18);
  for (let i = 0; i < tiers; i++) {
    const t = i / tiers;
    const y0 = -h * 0.5 + h * 0.82 * t;
    const tw = w * (0.32 + 0.68 * (i + 1) / tiers) * 0.5;
    triangle(0, y0, -tw, y0 + h * 0.3, tw, y0 + h * 0.3);
  }
}

function ncRock(size, type, seed) {
  const rx = size * (type === 0 ? 0.9 : 1.1), ry = size * (type === 0 ? 0.62 : 0.5);
  beginShape();
  for (let i = 0; i < 10; i++) {
    const a = PI + (i / 9) * PI;
    const r = 0.82 + noise(seed * 0.01 + i * 0.6) * 0.3;
    vertex(cos(a) * rx * r, sin(a) * ry * r + ry * 0.35);
  }
  endShape(CLOSE);
}

function ncSize() {
  const w = ncStage.clientWidth;
  return { w: w, h: Math.round(w < 640 ? w * 1.15 : w * 0.5) };
}

function setup() {
  ncStage = document.getElementById('nc-stage');
  const s = ncSize();
  const c = createCanvas(s.w, s.h);
  c.parent(ncStage);
  ncCanvasEl = c.elt;
  ncCanvasEl.setAttribute('role', 'img');
  ncCanvasEl.setAttribute('aria-label', 'A night campsite drawn in code: a campfire under a full moon, mountains and pines on the horizon, and a backpack on the ground beside the fire.');
  pixelDensity(1);
  ncInitScene();
  ncUI();
  ncPlot();
  if ('IntersectionObserver' in window) {
    new IntersectionObserver(function (e) { ncOnScreen = e[0].isIntersecting; ncSync(); }).observe(ncStage);
  }
  if (ncReduce) ncSetPaused(true, true);
}

function ncInitScene() {
  initializeStars();
  initializeMoon();
  initializeMountains();
  initializeGroundDetails();
  initializeEmbers(30);
  initializeSmoke(18);
  initializeInnerSparks(15);
  initializeAsh(10);
  initializeBackgroundTrees();
  initializeForegroundBushes();
  initializeBackpack();
}

function draw() {
  background(0);
  drawCampfireScene();
  fireTime += 0.018;
  
  // 火焰强度：主波动 + 细微震颤 + 偶尔"爆发"
  let mainPulse = sin(fireTime * 0.3) * 0.12;
  let microFlutter = noise(fireTime * 2) * 0.08;
  let burst = (noise(fireTime * 0.15) > 0.85) ? 0.15 : 0; 
  fireIntensity = 0.85 + mainPulse + microFlutter + burst;
  
  // 风向变化
  windOffset = sin(fireTime * 0.35) * 10 + noise(fireTime * 0.18) * 6;
  

    if (selectedItem && !selectedItem.isDropping) {
      push();
      noFill();
      stroke(100, 150, 255);
      strokeWeight(3);
      circle(selectedItem.x, selectedItem.y, selectedItem.size + 10);
      pop();
    }
    
}

function windowResized() {
  const s = ncSize();
  if (s.w === width && s.h === height) return;
  const sx = s.w / width, sy = s.h / height;
  resizeCanvas(s.w, s.h);
  ncInitScene();
  placedItems.forEach(function (it) { it.x *= sx; it.y *= sy; it.targetY *= sy; });
  if (!isLooping()) redraw();
}

function ncSync() {
  if (ncPaused || !ncOnScreen) noLoop(); else loop();
}

function ncSetPaused(p, quiet) {
  ncPaused = p;
  const b = document.getElementById('nc-pause');
  b.setAttribute('aria-pressed', String(p));
  b.textContent = p ? 'Let the fire burn' : 'Pause the fire';
  ncSync();
  if (p) redraw();
  if (!quiet) ncSay(p ? 'The fire is paused.' : 'The fire is burning.');
}

function ncSay(msg) { document.getElementById('nc-live').textContent = msg; }

// --- canvas input: only presses that land on the canvas count ---------
// A tap fires touchstart and then a copy as a mouse event; act once.
function touchStarted(e) {
  if (!e || e.target !== ncCanvasEl) return;
  ncLastTouch = Date.now();
  return ncPress();
}

function mousePressed(e) {
  if (!e || e.target !== ncCanvasEl) return;
  if (Date.now() - ncLastTouch < 700) return false;
  return ncPress();
}

function ncPress() {
  if (placementMode.active) { ncPlace(mouseX, mouseY); return false; }
  if (isMouseOverBackpack()) { ncOpenPack(); return false; }
  for (let item of placedItems) {
    if (isMouseOverPlacedItem(item)) { ncSelect(item); return false; }
  }
  ncCloseDetail();
}

// The original placeItemInScene(), with the position passed in so a
// keyboard can place an item too.
function ncPlace(x, y) {
  if (!placementMode.item) return;
  const it = placementMode.item;
  placedItems.push({
    id: Date.now() + Math.random(),
    name: it.name, original: it.original, emoji: it.emoji, description: it.description,
    x: x, y: y - 25, targetY: y,
    velocityY: 0, gravity: 0.5, bounce: 0.2, size: 50,
    dateAdded: new Date().toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' }),
    isDropping: true
  });
  placementMode.active = false;
  placementMode.item = null;
  const keyboard = document.activeElement && document.activeElement.id === 'nc-place-here';
  document.getElementById('nc-placing').hidden = true;
  ncRenderPlaced();
  if (keyboard) document.getElementById('nc-pack').focus();
  ncSay(it.name + ' set down by the fire.');
  if (!isLooping()) { for (let i = 0; i < 60; i++) updateAndDrawPlacedItems(); redraw(); }
}

function ncPlaceNearFire() {
  const fx = width / 2, fy = height / 2 + CONFIG.firePosition.yOffset;
  const a = random(-PI * 0.15, PI * 1.15), d = random(110, 210);
  ncPlace(constrain(fx + cos(a) * d, 40, width - 40), constrain(fy + abs(sin(a)) * d * 0.45 + 20, height * 0.7, height - 30));
}

// --- HTML panels -------------------------------------------------------
function ncUI() {
  const list = document.getElementById('nc-pack-list');
  availableItems.forEach(function (it, i) {
    const li = document.createElement('li');
    const b = document.createElement('button');
    b.type = 'button';
    b.innerHTML = '<span class="nc-emoji" aria-hidden="true">' + it.emoji + '</span><span>' + it.name + '</span>';
    b.addEventListener('click', function () { ncChoose(i); });
    li.appendChild(b);
    list.appendChild(li);
  });
  document.getElementById('nc-pack-count').textContent = availableItems.length;
  document.getElementById('nc-pack').addEventListener('click', function () {
    document.getElementById('nc-pack-panel').hidden ? ncOpenPack() : ncClosePack();
  });
  document.getElementById('nc-pack-close').addEventListener('click', ncClosePack);
  document.getElementById('nc-place-here').addEventListener('click', ncPlaceNearFire);
  document.getElementById('nc-place-cancel').addEventListener('click', function () {
    placementMode.active = false; placementMode.item = null;
    document.getElementById('nc-placing').hidden = true;
    ncSay('Back in the backpack.');
  });
  document.getElementById('nc-detail-close').addEventListener('click', ncCloseDetail);
  document.getElementById('nc-putback').addEventListener('click', function () {
    if (!selectedItem) return;
    const name = selectedItem.name;
    removeItemFromScene(selectedItem);
    ncCloseDetail(true);
    ncRenderPlaced();
    ncSay(name + ' put back.');
    if (!isLooping()) redraw();
  });
  document.getElementById('nc-note').addEventListener('input', function (e) {
    if (selectedItem) selectedItem.notes = e.target.value;
  });
  document.getElementById('nc-pause').addEventListener('click', function () { ncSetPaused(!ncPaused); });
  document.addEventListener('keydown', function (e) {
    if (e.key !== 'Escape') return;
    if (!document.getElementById('nc-pack-panel').hidden) ncClosePack(true);
    else if (!document.getElementById('nc-detail').hidden) ncCloseDetail(true);
  });
}

function ncOpenPack() {
  ncCloseDetail();
  document.getElementById('nc-pack-panel').hidden = false;
  document.getElementById('nc-pack').setAttribute('aria-expanded', 'true');
  document.querySelector('#nc-pack-list button').focus();
}

function ncClosePack(refocus) {
  document.getElementById('nc-pack-panel').hidden = true;
  document.getElementById('nc-pack').setAttribute('aria-expanded', 'false');
  if (refocus) document.getElementById('nc-pack').focus();
}

function ncChoose(i) {
  placementMode.active = true;
  placementMode.item = availableItems[i];
  ncClosePack();
  const p = document.getElementById('nc-placing');
  document.getElementById('nc-placing-name').textContent = availableItems[i].name;
  p.hidden = false;
  document.getElementById('nc-place-here').focus();
  ncSay('Holding the ' + availableItems[i].name.toLowerCase() + '. Click the ground to set it down.');
}

function ncSelect(item) {
  selectedItem = item;
  ncClosePack();
  const d = document.getElementById('nc-detail');
  document.getElementById('nc-detail-emoji').textContent = item.emoji;
  document.getElementById('nc-detail-name').textContent = item.name;
  document.getElementById('nc-detail-original').textContent = item.original;
  document.getElementById('nc-detail-desc').textContent = item.description;
  document.getElementById('nc-detail-date').textContent = 'Added ' + item.dateAdded;
  document.getElementById('nc-note').value = item.notes || '';
  d.hidden = false;
  document.getElementById('nc-note').focus({ preventScroll: true });
  if (!isLooping()) redraw();
}

function ncCloseDetail(refocus) {
  const d = document.getElementById('nc-detail');
  if (d.hidden) return;
  d.hidden = true;
  selectedItem = null;
  if (refocus) document.getElementById('nc-pack').focus();
  if (!isLooping()) redraw();
}

function ncRenderPlaced() {
  const ul = document.getElementById('nc-placed-list');
  ul.innerHTML = '';
  placedItems.forEach(function (it) {
    const li = document.createElement('li');
    const b = document.createElement('button');
    b.type = 'button';
    b.innerHTML = '<span aria-hidden="true">' + it.emoji + '</span> ' + it.name;
    b.addEventListener('click', function () { ncSelect(it); });
    li.appendChild(b);
    ul.appendChild(li);
  });
  document.getElementById('nc-placed').hidden = placedItems.length === 0;
}

// --- the fire's rule, plotted: 60 seconds of fireIntensity -------------
function ncPlot() {
  const cv = document.getElementById('nc-plot');
  if (!cv) return;
  const r = window.devicePixelRatio || 1, W = cv.clientWidth, H = cv.clientHeight;
  cv.width = W * r; cv.height = H * r;
  const g = cv.getContext('2d');
  g.scale(r, r);
  const steps = 60 * 60 * 5, lo = 0.6, hi = 1.25;
  let flares = 0;
  const y = function (v) { return H - 14 - (v - lo) / (hi - lo) * (H - 28); };
  g.strokeStyle = 'rgba(242, 233, 220, .14)'; g.lineWidth = 1;
  [0.85].forEach(function (v) { g.beginPath(); g.moveTo(0, y(v)); g.lineTo(W, y(v)); g.stroke(); });
  g.fillStyle = 'rgba(255, 170, 80, .16)';
  let t = 0, inBurst = false, bx = 0;
  for (let i = 0; i <= steps; i++, t += 0.018) {
    const b = noise(t * 0.15) > 0.85, x = i / steps * W;
    if (b && !inBurst) { inBurst = true; bx = x; }
    if ((!b || i === steps) && inBurst) { inBurst = false; flares++; g.fillRect(bx, 0, x - bx, H); }
  }
  g.beginPath(); t = 0;
  for (let i = 0; i <= steps; i++, t += 0.018) {
    const v = 0.85 + sin(t * 0.3) * 0.12 + noise(t * 2) * 0.08 + ((noise(t * 0.15) > 0.85) ? 0.15 : 0);
    const x = i / steps * W;
    i ? g.lineTo(x, y(v)) : g.moveTo(x, y(v));
  }
  g.strokeStyle = '#FFB45A'; g.lineWidth = 1.2; g.stroke();
  const k = document.getElementById('nc-plot-flares');
  if (k) k.hidden = flares === 0;
}
