// sketch.js — 幼兒園數數樂園（H5P ⇄ p5.js 雙向互通數圓圈）
// 功能：
// 1. 隨機產生 4~9 個互不重疊的圓圈，將實際數量傳給 H5P 是非題出題
// 2. 小朋友點擊圓圈時，依序在圓圈中央標上 1, 2, 3... 計數數字
// 3. 答對時圓圈變成綠色，答錯時圓圈變成紅色

let circles = [];
let nextCountNumber = 1;
let feedbackState = "none"; // "none" | "correct" | "wrong"

function setup() {
  const holder = document.getElementById("p5-area") || document.getElementById("p5-canvas-holder") || document.getElementById("canvas-container");
  const w = holder && holder.clientWidth > 200 ? min(holder.clientWidth, 520) : 480;
  const canvas = createCanvas(w, 360);
  if (holder) {
    canvas.parent(holder);
  }
  generateCircles();
}

function draw() {
  background(240, 249, 255);

  for (const c of circles) {
    push();
    if (feedbackState === "correct") {
      fill(34, 197, 94);   // 答對變綠色
      stroke(21, 128, 61);
    } else if (feedbackState === "wrong") {
      fill(239, 68, 68);   // 答錯變紅色
      stroke(185, 28, 28);
    } else if (c.counted) {
      fill(251, 191, 36);  // 已點選數過的圓圈變金黃色
      stroke(217, 119, 6);
    } else {
      fill(96, 165, 250);  // 尚未點選的圓圈為亮藍色
      stroke(37, 99, 235);
    }

    strokeWeight(3);
    circle(c.x, c.y, c.r * 2);

    // 圓圈高光
    noStroke();
    fill(255, 255, 255, 95);
    ellipse(c.x - c.r * 0.28, c.y - c.r * 0.28, c.r * 0.45, c.r * 0.3);

    // 點擊後從 1 開始依序顯示數字
    if (c.counted && c.number !== null) {
      fill(255);
      stroke(0, 0, 0, 85);
      strokeWeight(2);
      textAlign(CENTER, CENTER);
      textSize(24);
      textStyle(BOLD);
      text(c.number, c.x, c.y + 1);
    }
    pop();
  }
}

function mousePressed() {
  if (mouseX < 0 || mouseX > width || mouseY < 0 || mouseY > height) return;
  if (feedbackState !== "none") return;

  for (const c of circles) {
    if (dist(mouseX, mouseY, c.x, c.y) <= c.r) {
      if (!c.counted) {
        c.counted = true;
        c.number = nextCountNumber;
        nextCountNumber++;
        if (typeof window.onCircleCountUpdated === "function") {
          window.onCircleCountUpdated(nextCountNumber - 1, circles.length);
        }
      }
      break;
    }
  }
}

// 隨機產生 4~9 個不重疊圓圈
function generateCircles() {
  circles = [];
  nextCountNumber = 1;
  feedbackState = "none";

  const targetCount = floor(random(4, 10)); // 4 到 9 個
  const radius = 32;
  const padding = 48;
  let attempts = 0;

  while (circles.length < targetCount && attempts < 1000) {
    attempts++;
    const cx = random(padding, width - padding);
    const cy = random(padding, height - padding);

    let overlap = false;
    for (const other of circles) {
      if (dist(cx, cy, other.x, other.y) < radius * 2 + 14) {
        overlap = true;
        break;
      }
    }

    if (!overlap) {
      circles.push({
        x: cx,
        y: cy,
        r: radius,
        counted: false,
        number: null
      });
    }
  }

  // 通知 bridge.js 目前實際產生的圓圈數量
  if (typeof window.onCirclesGenerated === "function") {
    window.onCirclesGenerated(circles.length);
  }
}

// 供 bridge.js 呼叫的公開介面
window.regenerateCircles = function () {
  generateCircles();
};

window.setCirclesFeedbackState = function (state) {
  feedbackState = state; // "correct" | "wrong" | "none"
};

window.getActualCircleCount = function () {
  return circles.length;
};