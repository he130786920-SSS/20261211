// sketch.js — 知識樹視覺化（H5P × p5.js 知識樹測驗）
// 功能：
// 1. 答對長出果實（紅蘋果）、答錯葉子掉落
// 2. 點擊樹會搖晃（shake）
// 3. 滑鼠移到果實上會顯示該題題目與作答資訊（Tooltip）

let fruits = [];       // { x, y, scale, question, answer, index }
let fallingLeaves = []; // { x, y, vx, vy, rot, vrot, alpha, color }
let treeLeaves = [];   // 樹冠上的裝飾葉子
let shakeAngle = 0;
let shakeTime = 0;

// 預設果實生長座標（相對 480x360 畫布）
const fruitSpots = [
  { x: 195, y: 125 }, { x: 265, y: 110 }, { x: 235, y: 155 },
  { x: 160, y: 170 }, { x: 305, y: 160 }, { x: 225, y: 92 },
  { x: 185, y: 200 }, { x: 280, y: 195 }, { x: 240, y: 188 },
  { x: 148, y: 135 }, { x: 315, y: 130 }, { x: 210, y: 135 },
  { x: 255, y: 140 }, { x: 172, y: 148 }, { x: 290, y: 142 }
];

function setup() {
  const holder = document.getElementById("p5-area") || document.getElementById("p5-canvas-holder") || document.getElementById("canvas-container");
  const w = holder && holder.clientWidth > 200 ? min(holder.clientWidth, 520) : 480;
  const canvas = createCanvas(w, 360);
  if (holder) {
    canvas.parent(holder);
  }
  initTreeLeaves();
}

function initTreeLeaves() {
  treeLeaves = [];
  for (let i = 0; i < 28; i++) {
    const angle = random(TWO_PI);
    const rx = random(20, 95);
    const ry = random(15, 65);
    treeLeaves.push({
      dx: cos(angle) * rx,
      dy: sin(angle) * ry,
      rot: random(TWO_PI),
      shade: random() > 0.5 ? color(56, 142, 60) : color(102, 187, 106)
    });
  }
}

function draw() {
  background(224, 244, 255);

  // 太陽與白雲
  drawSunAndClouds();

  // 草地
  noStroke();
  fill(129, 199, 132);
  rect(0, 300, width, 60);
  fill(76, 175, 80);
  rect(0, 300, width, 10);

  // 計算樹搖晃角度
  if (shakeTime > 0) {
    shakeAngle = sin(shakeTime * 0.45) * map(shakeTime, 0, 35, 0, 0.08);
    shakeTime--;
  } else {
    shakeAngle = 0;
  }

  const cx = width * 0.5;
  const baseY = 305;

  push();
  translate(cx, baseY);
  rotate(shakeAngle);
  translate(-cx, -baseY);

  // 繪製樹幹、樹枝與樹冠
  drawTrunkAndBranches(cx, baseY);
  drawCanopy(cx, 150);

  // 繪製果實（答對長出的紅蘋果）
  let hoveredFruit = null;
  for (let i = 0; i < fruits.length; i++) {
    const f = fruits[i];
    if (f.scale < 1) {
      f.scale = min(1, f.scale + 0.07);
    }
    const fx = cx + (f.x - 240);
    const fy = f.y;
    drawFruit(fx, fy, f.scale, i + 1);

    // 偵測滑鼠是否移到果實上
    if (dist(mouseX, mouseY, fx, fy) <= 15) {
      hoveredFruit = { ...f, screenX: fx, screenY: fy, num: i + 1 };
    }
  }
  pop();

  // 繪製答錯掉落的葉子動畫
  updateAndDrawFallingLeaves();

  // 滑鼠移到果實上顯示題目 Tooltip
  if (hoveredFruit) {
    drawFruitTooltip(hoveredFruit);
  }
}

function drawSunAndClouds() {
  noStroke();
  fill(255, 213, 79);
  circle(width - 55, 50, 46);
  fill(255, 236, 139, 110);
  circle(width - 55, 50, 62);

  fill(255, 255, 255, 215);
  ellipse(80, 60, 56, 30);
  ellipse(60, 65, 36, 22);
  ellipse(102, 65, 40, 24);
}

function drawTrunkAndBranches(cx, baseY) {
  noStroke();
  fill(121, 85, 72);
  beginShape();
  vertex(cx - 20, baseY);
  vertex(cx + 20, baseY);
  vertex(cx + 12, 180);
  vertex(cx - 12, 180);
  endShape(CLOSE);

  stroke(121, 85, 72);
  strokeWeight(12);
  line(cx - 5, 218, cx - 55, 170);
  line(cx + 5, 208, cx + 55, 165);
  noStroke();
}

function drawCanopy(cx, cy) {
  noStroke();
  fill(46, 125, 50);
  ellipse(cx, cy, 225, 155);
  ellipse(cx - 68, cy + 20, 140, 112);
  ellipse(cx + 68, cy + 20, 140, 112);

  fill(67, 160, 71);
  ellipse(cx, cy - 14, 198, 132);
  ellipse(cx - 58, cy + 12, 122, 95);
  ellipse(cx + 58, cy + 12, 122, 95);

  // 樹冠上的裝飾葉片
  for (const lf of treeLeaves) {
    push();
    translate(cx + lf.dx, cy + lf.dy);
    rotate(lf.rot);
    fill(lf.shade);
    ellipse(0, 0, 14, 7);
    pop();
  }
}

function drawFruit(x, y, s, num) {
  push();
  translate(x, y);
  scale(s);

  // 果柄與小葉
  stroke(93, 64, 55);
  strokeWeight(2.5);
  line(0, -11, 2, -18);
  noStroke();
  fill(139, 195, 74);
  ellipse(6, -16, 10, 5);

  // 紅蘋果果實
  fill(229, 57, 53);
  ellipse(0, 0, 25, 23);

  // 高光
  fill(255, 255, 255, 150);
  ellipse(-5, -4, 6, 8);

  // 編號
  fill(255);
  textAlign(CENTER, CENTER);
  textSize(10);
  textStyle(BOLD);
  text(num, 0, 1);
  pop();
}

function drawFruitTooltip(item) {
  const label = `第 ${item.num} 顆果實：${item.question || "答對題目"}`;
  textSize(12);
  textStyle(NORMAL);
  const padding = 10;
  const boxW = min(width - 24, textWidth(label) + padding * 2);
  const boxH = 32;
  const bx = constrain(item.screenX - boxW / 2, 12, width - boxW - 12);
  const by = max(12, item.screenY - 46);

  push();
  fill(31, 41, 55, 235);
  noStroke();
  rect(bx, by, boxW, boxH, 8);
  fill(255);
  textAlign(LEFT, CENTER);
  text(label, bx + padding, by + boxH / 2);
  pop();
}

function updateAndDrawFallingLeaves() {
  for (let i = fallingLeaves.length - 1; i >= 0; i--) {
    const lf = fallingLeaves[i];
    lf.x += lf.vx + sin(frameCount * 0.1 + i) * 0.6;
    lf.y += lf.vy;
    lf.rot += lf.vrot;
    if (lf.y > 305) {
      lf.alpha -= 6;
    }

    push();
    translate(lf.x, lf.y);
    rotate(lf.rot);
    noStroke();
    fill(red(lf.color), green(lf.color), blue(lf.color), lf.alpha);
    ellipse(0, 0, 16, 8);
    pop();

    if (lf.alpha <= 0) {
      fallingLeaves.splice(i, 1);
    }
  }
}

// 點擊樹會搖晃
function mousePressed() {
  if (mouseX < 0 || mouseX > width || mouseY < 0 || mouseY > height) return;
  const cx = width * 0.5;
  if (dist(mouseX, mouseY, cx, 180) < 135) {
    shakeTime = 35;
  }
}

// 供 bridge.js 呼叫：答對長出一顆果實（可附帶題目文字）
window.addFruit = function (meta = {}) {
  const idx = fruits.length;
  const spot = fruitSpots[idx % fruitSpots.length];
  const offsetX = idx >= fruitSpots.length ? random(-14, 14) : 0;
  const offsetY = idx >= fruitSpots.length ? random(-14, 14) : 0;

  fruits.push({
    x: spot.x + offsetX,
    y: spot.y + offsetY,
    scale: 0.1,
    question: meta.question || "",
    answer: meta.answer || ""
  });
  shakeTime = 18;
};
window.addAppleToTree = window.addFruit;

// 供 bridge.js 呼叫：答錯時葉子掉落
window.dropLeaves = function (count = 5) {
  const cx = width * 0.5;
  shakeTime = 28;
  for (let i = 0; i < count; i++) {
    fallingLeaves.push({
      x: cx + random(-85, 85),
      y: random(115, 195),
      vx: random(-0.6, 0.6),
      vy: random(1.2, 2.4),
      rot: random(TWO_PI),
      vrot: random(-0.08, 0.08),
      alpha: 255,
      color: random() > 0.4 ? color(230, 126, 34) : color(211, 84, 0)
    });
  }
};

// 供 bridge.js 呼叫：清除紀錄時重設知識樹
window.resetTree = function () {
  fruits = [];
  fallingLeaves = [];
  shakeTime = 0;
};
window.resetTreeApples = window.resetTree;