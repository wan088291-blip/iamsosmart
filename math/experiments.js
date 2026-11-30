const COLORS = {
  ink: "#3C3424",
  muted: "#706343",
  line: "#D8CCA8",
  red: "#8A0000",
  green: "#45694F",
  blue: "#426481",
  paper: "#EFEFCC"
};

const width = 480;
const height = 226;
const clamp = (value, min, max) => Math.max(min, Math.min(max, value));

function number(value, digits = 3) {
  if (typeof value !== "number") return String(value);
  if (!Number.isFinite(value)) return value === Infinity ? "∞" : "—";
  if (value !== 0 && Math.abs(value) < 10 ** -digits) return value.toExponential(2);
  return String(Number(value.toFixed(digits)));
}

function mean(values) {
  return values.reduce((sum, value) => sum + value, 0) / values.length;
}

function median(values) {
  const sorted = [...values].sort((a, b) => a - b);
  const middle = Math.floor(sorted.length / 2);
  return sorted.length % 2 ? sorted[middle] : (sorted[middle - 1] + sorted[middle]) / 2;
}

export function lineResiduals(points, slope, intercept) {
  const residuals = points.map(([x, y]) => y - (intercept + slope * x));
  return { residuals, sse: residuals.reduce((sum, residual) => sum + residual ** 2, 0) };
}

export function fitLeastSquares(points) {
  const xMean = mean(points.map(([x]) => x));
  const yMean = mean(points.map(([, y]) => y));
  const xVariance = points.reduce((sum, [x]) => sum + (x - xMean) ** 2, 0);
  const slope = xVariance
    ? points.reduce((sum, [x, y]) => sum + (x - xMean) * (y - yMean), 0) / xVariance
    : 0;
  const intercept = yMean - slope * xMean;
  return { slope, intercept, ...lineResiduals(points, slope, intercept) };
}

export function theilSen(points) {
  const slopes = [];
  for (const [index, [x, y]] of points.entries()) {
    for (const [nextX, nextY] of points.slice(index + 1)) {
      if (x !== nextX) slopes.push((nextY - y) / (nextX - x));
    }
  }
  const slope = slopes.length ? median(slopes) : 0;
  return { slope, intercept: median(points.map(([x, y]) => y - slope * x)) };
}

export function nearParallelMatrix(epsilon) {
  // For A = [[1, 1], [1, 1+ε]], the singular-value product equals |det A|.
  const trace = 3 + (1 + epsilon) ** 2;
  const largest = Math.sqrt((trace + Math.sqrt(trace ** 2 - 4 * epsilon ** 2)) / 2);
  const smallest = Math.abs(epsilon) / largest;
  return { largest, smallest, determinant: epsilon, rank: epsilon === 0 ? 1 : 2 };
}

const range = (key, label, min, max, step, initial) => ({ key, label, min, max, step, initial });
const select = (key, label, options, initial = options[0][0]) => ({ key, label, options, initial });
const mode = (key, label, options, initial) => select(key, label, options, initial);

const point = (x, y, color = COLORS.red, radius = 5) =>
  '<circle cx="' + x + '" cy="' + y + '" r="' + radius + '" fill="' + color + '" />';
const line = (x1, y1, x2, y2, color = COLORS.muted, thickness = 2, dash = "") =>
  '<line x1="' + x1 + '" y1="' + y1 + '" x2="' + x2 + '" y2="' + y2 + '" stroke="' + color + '" stroke-width="' + thickness + '" stroke-dasharray="' + dash + '" stroke-linecap="round" />';
const rect = (x, y, w, h, fill, border = "none") =>
  '<rect x="' + x + '" y="' + y + '" width="' + w + '" height="' + h + '" rx="2" fill="' + fill + '" stroke="' + border + '" />';
const label = (x, y, message, color = COLORS.ink, anchor = "start", fontSize = 15) =>
  '<text x="' + x + '" y="' + y + '" fill="' + color + '" text-anchor="' + anchor + '" font-size="' + fontSize + '">' + message + '</text>';
const pathLine = (coords, color = COLORS.red, thickness = 2.5, dash = "") => coords.length
  ? '<polyline points="' + coords.map(([x, y]) => x + "," + y).join(" ") + '" fill="none" stroke="' + color + '" stroke-width="' + thickness + '" stroke-dasharray="' + dash + '" stroke-linecap="round" stroke-linejoin="round" />'
  : "";
const polygon = (coords, fill, stroke = "none", thickness = 1) =>
  '<polygon points="' + coords.map(([x, y]) => x + "," + y).join(" ") + '" fill="' + fill + '" stroke="' + stroke + '" stroke-width="' + thickness + '" />';
const circle = (x, y, radius, fill, stroke, thickness = 1.5) =>
  '<circle cx="' + x + '" cy="' + y + '" r="' + radius + '" fill="' + fill + '" stroke="' + stroke + '" stroke-width="' + thickness + '" />';

function chart(content, description, plotWidth = width) {
  return '<svg class="mx-chart" viewBox="0 0 ' + plotWidth + ' ' + height + '" role="img" aria-label="' + description + '">' + content + '</svg>';
}

function xy(xMin, xMax, yMin, yMax) {
  const left = 46;
  const right = 456;
  const top = 16;
  const bottom = 191;
  const x = value => left + (value - xMin) * (right - left) / (xMax - xMin);
  const y = value => bottom - (value - yMin) * (bottom - top) / (yMax - yMin);
  const pair = ([a, b]) => [x(a), y(b)];
  const grid = (xTicks = [], yTicks = [], xLabel = "x", yLabel = "y") => {
    const xAxis = y(clamp(0, yMin, yMax));
    const yAxis = x(clamp(0, xMin, xMax));
    return yTicks.map(value =>
      line(left, y(value), right, y(value), COLORS.line, 1)
      + label(left - 6, y(value) + 4, number(value, 2), COLORS.muted, "end", 12)).join("")
      + xTicks.map(value =>
        line(x(value), top, x(value), bottom, COLORS.line, 1)
        + label(x(value), bottom + 18, number(value, 2), COLORS.muted, "middle", 12)).join("")
      + line(left, xAxis, right, xAxis, COLORS.muted, 1)
      + line(yAxis, top, yAxis, bottom, COLORS.muted, 1)
      + label(right + 7, bottom + 17, xLabel, COLORS.muted, "start", 12)
      + label(left - 7, top - 3, yLabel, COLORS.muted, "end", 12);
  };
  const curve = (fn, from = xMin, to = xMax, color = COLORS.red, dash = "") => {
    const coords = Array.from({ length: 101 }, (_, index) => {
      const value = from + (to - from) * index / 100;
      return pair([value, fn(value)]);
    });
    return pathLine(coords, color, 2.5, dash);
  };
  const clip = content =>
    '<svg x="' + left + '" y="' + top + '" width="' + (right - left) + '" height="' + (bottom - top)
    + '" viewBox="' + left + " " + top + " " + (right - left) + " " + (bottom - top)
    + '" overflow="hidden">' + content + '</svg>';
  return { x, y, pair, grid, curve, clip, left, right, top, bottom };
}

function markerArrow(x1, y1, x2, y2, color) {
  const direction = Math.atan2(y2 - y1, x2 - x1);
  const ends = [direction + 2.6, direction - 2.6].map(angle => [x2 + 10 * Math.cos(angle), y2 + 10 * Math.sin(angle)]);
  return line(x1, y1, x2, y2, color, 2.5) + polygon([[x2, y2], ...ends], color);
}

function fitPlot(points, models, { residualModel, xMax = 4, yMin = -2, yMax = 6 } = {}) {
  const axes = xy(-0.35, xMax + 0.35, yMin, yMax);
  const xTicks = Array.from({ length: xMax + 1 }, (_, index) => index);
  const yTicks = Array.from({ length: 6 }, (_, index) => yMin + (yMax - yMin) * index / 5);
  const strokes = models.map(({ slope, intercept, color, dash }) =>
    axes.curve(x => slope * x + intercept, -0.3, xMax + 0.3, color, dash)).join("");
  const residuals = residualModel ? points.map(([x, y]) => {
    const expected = residualModel.intercept + residualModel.slope * x;
    return line(axes.x(x), axes.y(y), axes.x(x), axes.y(expected), COLORS.red, 2, "4 3");
  }).join("") : "";
  const dots = points.map(([x, y]) => point(axes.x(x), axes.y(y), COLORS.ink)).join("");
  return chart(axes.grid(xTicks, yTicks) + axes.clip(strokes + residuals + dots), "数据点、拟合直线与竖向残差");
}

function equation(slope, intercept) {
  return "ŷ = " + number(slope) + "x " + (intercept < 0 ? "− " : "+ ") + number(Math.abs(intercept));
}

const projectionData = [[0, 1], [1, 2], [2, 2]];
const sampleDemos = {
  "lin-projection": {
    title: "从残差看最小二乘投影",
    predict: "在候选斜率改变时，哪一个候选会让三个竖向误差的平方和最小？",
    reference: "把斜率拨到 0.5。截距是 7/6，残差为 −1/6、1/3、−1/6，平方和为 1/6。",
    controls: [range("slope", "候选斜率 m", -0.5, 1.5, 0.05, 1)],
    draw({ slope }) {
      const best = fitLeastSquares(projectionData);
      const intercept = 5 / 3 - slope;
      const candidate = { slope, intercept, color: COLORS.red, ...lineResiduals(projectionData, slope, intercept) };
      return {
        graphic: fitPlot(projectionData, [{ ...best, color: COLORS.green, dash: "6 5" }, candidate], {
          residualModel: candidate, xMax: 2, yMin: -0.25, yMax: 3.5
        }),
        values: [
          ["朱红候选线", equation(slope, intercept)],
          ["绿虚线最优", "ŷ = 1/2 x + 7/6"],
          ["候选残差 y − ŷ", candidate.residuals.map(value => number(value)).join("、")],
          ["候选平方和", number(candidate.sse)],
          ["最优平方和", "1/6 ≈ 0.167"]
        ],
        note: "每条候选线都经过质心 (1, 5/3)。这让每个斜率用上它自己的最佳截距。"
      };
    }
  },
  "lin-outlier": {
    title: "离群点如何拉动最小二乘",
    predict: "把最右边的数据点上移。最小二乘与基于成对斜率中位数的方法，哪条线变得更陡？",
    reference: "把偏移调为 +4。最小二乘斜率从 0.5 变成 1.3，成对斜率中位数仍为 0.5。",
    controls: [range("offset", "最右点的竖向偏移", -5, 5, 0.25, 0)],
    draw({ offset }) {
      const points = [[0, 1], [1, 1.5], [2, 2], [3, 2.5], [4, 3 + offset]];
      const least = fitLeastSquares(points);
      const robust = theilSen(points);
      return {
        graphic: fitPlot(points, [
          { ...robust, color: COLORS.green, dash: "6 5" },
          { ...least, color: COLORS.red }
        ], { residualModel: least, yMin: -2, yMax: 8.5 }),
        values: [
          ["朱红最小二乘", equation(least.slope, least.intercept)],
          ["绿虚线成对中位数", equation(robust.slope, robust.intercept)],
          ["最小二乘平方和", number(least.sse)],
          ["最右数据点", "(4, " + number(3 + offset) + ")"]
        ],
        note: "绿色方法取所有不同 x 的点对斜率中位数，再取 y − mx 的中位数为截距。"
      };
    }
  },
  "lin-rank": {
    title: "两列几乎平行时的秩",
    predict: "把 ε 从 0.5 降到 0.01，再拨到 0。秩在哪一步改变？向量 (1, −1) 的像何时消失？",
    reference: "ε = 0.01 时秩为 2、行列式为 0.01。ε = 0 时两列相同、秩为 1。",
    controls: [range("epsilon", "第二列纵坐标的扰动 ε", 0, 1, 0.01, 0.5)],
    draw({ epsilon }) {
      const state = nearParallelMatrix(epsilon);
      const axes = xy(-0.35, 1.55, -1.08, 2.12);
      const [originX, originY] = axes.pair([0, 0]);
      const second = axes.pair([1, 1 + epsilon]);
      const first = axes.pair([1, 1]);
      const combined = axes.pair([0, -epsilon]);
      return {
        graphic: chart(axes.grid([0, 0.5, 1, 1.5], [-1, 0, 1, 2])
          + markerArrow(originX, originY, ...first, COLORS.green)
          + markerArrow(originX, originY, ...second, COLORS.red)
          + (epsilon ? markerArrow(originX, originY, ...combined, COLORS.blue) : point(originX, originY, COLORS.blue))
          + label(first[0] + 13, first[1] + 17, "c₁", COLORS.green)
          + label(second[0] + 13, second[1] - 7, "c₂", COLORS.red)
          + label(combined[0] + 12, combined[1] + 14, "c₁ − c₂", COLORS.blue), "两列向量以及列向量之差"),
        values: [
          ["两列", "c₁ = (1, 1)，c₂ = (1, " + number(1 + epsilon) + ")"],
          ["精确秩", state.rank],
          ["行列式", number(state.determinant)],
          ["最小奇异值", number(state.smallest)],
          ["放大倍数 σₘₐₓ/σₘᵢₙ", number(state.largest / state.smallest)]
        ],
        note: "精确秩在 ε = 0 才跳变。很小的正 ε 已能让反求系数对误差高度敏感。"
      };
    }
  }
};

function sampled(count, callback) {
  return Array.from({ length: count }, (_, index) => callback(index));
}

function percent(value) {
  return number(value * 100, 2) + "%";
}

export function riemannSquares(n, rule) {
  const shifts = { left: 0, middle: 0.5, right: 1 };
  const dx = 1 / n;
  const heights = sampled(n, index => ((index + shifts[rule]) * dx) ** 2);
  return { heights, area: heights.reduce((sum, value) => sum + value * dx, 0) };
}

export function eulerExponential(n) {
  return sampled(n + 1, index => [index / n, (1 + 1 / n) ** index]);
}

const calculusDemos = {
  "calc-limit": {
    title: "从左右看极限",
    predict: "让 h 变得越来越小。两边的函数值能否靠近同一个数？换成阶跃函数试试。",
    reference: "h = 0.001 时，sin(h)/h 与 sin(−h)/(−h) 都接近 1。阶跃函数仍是 0 和 1。",
    controls: [
      mode("kind", "函数", [["sinc", "sin x / x"], ["step", "阶跃函数"]]),
      range("places", "距离 h = 10⁻ᵏ 的 k", 0, 5, 1, 0)
    ],
    draw({ kind, places }) {
      const h = 10 ** -places;
      const sinc = x => Math.sin(x) / x;
      const choices = kind === "sinc" ? [sinc, sinc] : [() => 0, () => 1];
      const axes = xy(-2.1, 2.1, -0.1, 1.2);
      const minus = choices[0](-h);
      const plus = choices[1](h);
      const drawn = axes.curve(choices[0], -2, -0.002, COLORS.green)
        + axes.curve(choices[1], 0.002, 2, COLORS.blue)
        + circle(axes.x(0), axes.y(kind === "sinc" ? 1 : 0), 6, "#FBF6E4", COLORS.muted)
        + (kind === "step" ? circle(axes.x(0), axes.y(1), 6, "#FBF6E4", COLORS.muted) : "")
        + point(axes.x(-h), axes.y(minus), COLORS.green, 4)
        + point(axes.x(h), axes.y(plus), COLORS.blue, 4);
      return {
        graphic: chart(axes.grid([-2, -1, 0, 1, 2], [0, 0.5, 1]) + drawn, "从左右靠近零的函数值"),
        values: [["h", number(h, 6)], ["左侧 f(−h)", number(minus, 8)], ["右侧 f(h)", number(plus, 8)]],
        note: "空心点表示示例把 x = 0 排除在定义域之外。左右函数值的数值观察可以提示应证明的结论。"
      };
    }
  },
  "calc-derivative": {
    title: "割线斜率怎样靠近切线",
    predict: "在 x₀ = 1 时，右侧割线和左侧割线会分别从 2 的哪一边靠近？",
    reference: "x₀ = 1、h = 0.2 时，右割线斜率 2.2，左割线 1.8，切线斜率 2。",
    controls: [
      range("x0", "固定点 x₀", -1.5, 1.5, 0.1, 1),
      range("distance", "两点横向距离 h", 0.1, 1, 0.1, 0.8),
      mode("side", "另一个点", [["right", "向右"], ["left", "向左"]])
    ],
    draw({ x0, distance, side }) {
      const dx = side === "left" ? -distance : distance;
      const x1 = x0 + dx;
      const slope = 2 * x0 + dx;
      const tangent = 2 * x0;
      const axes = xy(-2.65, 2.65, -0.9, 6.7);
      const drawn = axes.curve(x => x ** 2, -2.6, 2.6, COLORS.ink)
        + axes.curve(x => x0 ** 2 + tangent * (x - x0), -2.6, 2.6, COLORS.green, "6 5")
        + axes.curve(x => x0 ** 2 + slope * (x - x0), -2.6, 2.6, COLORS.red)
        + point(axes.x(x0), axes.y(x0 ** 2), COLORS.ink)
        + point(axes.x(x1), axes.y(x1 ** 2));
      return {
        graphic: chart(axes.grid([-2, -1, 0, 1, 2], [0, 2, 4, 6]) + axes.clip(drawn), "抛物线、割线和切线"),
        values: [["朱红割线斜率", number(slope)], ["绿虚线切线斜率", number(tangent)], ["割线相对切线的斜率差", number(dx)]],
        note: "对 f(x) = x²，差商恰好为 2x₀ + Δx。从两边缩小 |Δx| 时，偏差都趋近 0。"
      };
    }
  },
  "calc-integral": {
    title: "从矩形面积逼近积分",
    predict: "用同样数量的矩形时，左端点与右端点的估计落在正确面积的哪一侧？",
    reference: "n = 4 时，左端点为 0.21875，右端点为 0.46875，中点为 0.328125。",
    controls: [
      range("n", "小区间数 n", 1, 30, 1, 4),
      mode("rule", "矩形高度取自", [["left", "左端点"], ["right", "右端点"], ["middle", "中点"]])
    ],
    draw({ n, rule }) {
      const area = riemannSquares(n, rule);
      const axes = xy(-0.05, 1.08, -0.05, 1.1);
      const bars = area.heights.map((value, index) => rect(
        axes.x(index / n), axes.y(value), axes.x((index + 1) / n) - axes.x(index / n), axes.y(0) - axes.y(value),
        "#D8E2CC", COLORS.green
      )).join("");
      return {
        graphic: chart(axes.grid([0, 0.25, 0.5, 0.75, 1], [0, 0.5, 1]) + bars
          + axes.curve(x => x ** 2, 0, 1, COLORS.red), "用矩形逼近 x² 在零到一之下的面积"),
        values: [["矩形面积和", number(area.area, 7)], ["精确值", "1/3"], ["估计减精确值", number(area.area - 1 / 3, 7)]],
        note: "同一网格可以用多种取样规则。这一例中 x² 单调上升，左端点低估，右端点高估。"
      };
    }
  },
  "calc-euler": {
    title: "用局部斜率步进微分方程",
    predict: "每步都用起点处的斜率近似，走到 x = 1 时会低于还是高于 e？",
    reference: "n = 4、h = 1/4 时，末值是 (1.25)⁴ ≈ 2.441406；精确值约 2.718282。",
    controls: [range("n", "从 0 到 1 的步数 n", 1, 30, 1, 4)],
    draw({ n }) {
      const points = eulerExponential(n);
      const last = points.at(-1)[1];
      const axes = xy(0, 1.06, 0.85, 2.91);
      return {
        graphic: chart(axes.grid([0, 0.25, 0.5, 0.75, 1], [1, 1.5, 2, 2.5])
          + axes.curve(Math.exp, 0, 1, COLORS.green, "6 5")
          + pathLine(points.map(axes.pair))
          + points.map(pointValue => point(...axes.pair(pointValue), COLORS.red, n > 12 ? 2 : 4)).join(""),
        "欧拉步进折线和指数函数"),
        values: [["步长 h", number(1 / n, 6)], ["朱红欧拉法末值", number(last, 6)], ["绿虚线精确值", number(Math.E, 6)], ["末值误差", number(last - Math.E, 6)]],
        note: "这道题令 y′ = y 且 y(0) = 1。每步遵循 yₖ₊₁ = yₖ + hyₖ，步长减小可改善末值。"
      };
    }
  }
};

export function diagnosticCounts(prevalence, falseRate) {
  const diseased = prevalence * 10;
  const truePositive = diseased * 0.9;
  const falsePositive = (1000 - diseased) * falseRate / 100;
  const probability = truePositive / (truePositive + falsePositive);
  return { diseased, truePositive, falsePositive, probability };
}

export function binomialMass(n, p) {
  let coefficient = 1;
  return sampled(n + 1, index => {
    const weight = coefficient * p ** index * (1 - p) ** (n - index);
    coefficient = coefficient * (n - index) / (index + 1);
    return weight;
  });
}

export function bernoulliSequence(n, probability) {
  // Fixed PRNG seed makes each run an extension of the same sequence.
  let state = 23;
  let successes = 0;
  return sampled(n, index => {
    state = (Math.imul(1664525, state) + 1013904223) >>> 0;
    if (state / 4294967296 < probability) successes += 1;
    return successes / (index + 1);
  });
}

export function simpsonRates(aEasyShare) {
  const a = aEasyShare * 0.9 + (1 - aEasyShare) * 0.3;
  const b = 0.8 * 0.8 + 0.2 * 0.2;
  return { a, b };
}

const probabilityDemos = {
  "prob-conditional": {
    title: "阳性之后的概率",
    predict: "检验能识别 90% 的患病者。在患病率很低时，阳性的人里会有多少确实患病？",
    reference: "患病率 1%、假阳性率 10% 时，9 个预期真阳性、99 个预期假阳性，阳性后的患病概率约 8.33%。",
    controls: [
      range("prevalence", "检验人群的患病率（%）", 1, 20, 1, 1),
      range("falseRate", "健康者的假阳性率（%）", 1, 20, 1, 10)
    ],
    draw({ prevalence, falseRate }) {
      const counts = diagnosticCounts(prevalence, falseRate);
      const positive = counts.truePositive + counts.falsePositive;
      const trueWidth = 380 * counts.probability;
      const fullWidth = 380 * positive / 1000;
      const y = [61, 140];
      const drawn = label(54, y[0] - 12, "所有被检人群")
        + rect(54, y[0], 380, 22, "#E8DFC0")
        + rect(54, y[0], fullWidth, 22, COLORS.blue)
        + label(54, y[1] - 12, "阳性人群放大")
        + rect(54, y[1], 380, 22, COLORS.blue)
        + rect(54, y[1], trueWidth, 22, COLORS.red)
        + label(54, 187, "朱红：患病且阳性", COLORS.red)
        + label(435, 187, "蓝色：健康且阳性", COLORS.blue, "end");
      return {
        graphic: chart(drawn, "全部人群中的阳性占比及阳性内的真阳性占比"),
        values: [["预期真阳性人数", number(counts.truePositive)], ["预期假阳性人数", number(counts.falsePositive)],
          ["P(患病 | 阳性)", percent(counts.probability)]],
        note: "把两类阳性一起当作分母。人数是每 1000 人的期望计数，可以出现小数。"
      };
    }
  },
  "prob-binomial": {
    title: "十次独立试验的成功数",
    predict: "把单次成功概率从 0.5 改成 0.8。高峰往哪里移？至少 8 次成功的概率如何变？",
    reference: "p = 0.5、阈值 k = 8 时，所求概率为 56/1024 ≈ 5.47%。",
    controls: [range("p", "单次成功概率 p", 0.05, 0.95, 0.05, 0.5), range("k", "至少成功 k 次", 0, 10, 1, 8)],
    draw({ p, k }) {
      const mass = binomialMass(10, p);
      const tail = mass.slice(k).reduce((sum, value) => sum + value, 0);
      const axes = xy(-0.62, 10.65, 0, 0.64);
      const bars = mass.map((value, index) =>
        rect(axes.x(index - 0.36), axes.y(value), axes.x(index + 0.36) - axes.x(index - 0.36),
          axes.y(0) - axes.y(value), index < k ? COLORS.green : COLORS.red)).join("");
      return {
        graphic: chart(axes.grid(sampled(11, index => index), [0, 0.2, 0.4, 0.6], "k", "P") + bars,
          "二项分布柱形图，朱红色为阈值右尾"),
        values: [["所求尾部概率", percent(tail)], ["期望成功次数", number(10 * p)], ["标准差", number(Math.sqrt(10 * p * (1 - p)))]],
        note: "每一根柱是一种成功次数的概率。所求概率加总所有朱红柱，样本量固定为 10。"
      };
    }
  },
  "prob-lln": {
    title: "用固定样本看频率收敛",
    predict: "增加独立试验次数。相对频率每一步都更接近理论概率吗？",
    reference: "p = 0.5、n = 1 时第一次成功，频率为 1。回到 n = 10，仍然是同一序列的前十项。",
    controls: [range("n", "重复次数 n", 1, 400, 1, 30), range("p", "真实成功概率 p", 0.1, 0.9, 0.1, 0.5)],
    draw({ n, p }) {
      const history = bernoulliSequence(n, p);
      const last = history.at(-1);
      const axes = xy(0, Math.max(10, n), 0, 1.05);
      const chartPoints = history.map((frequency, index) => axes.pair([index + 1, frequency]));
      return {
        graphic: chart(axes.grid([0, Math.max(10, n)], [0, 0.25, 0.5, 0.75, 1], "n", "率")
          + line(axes.x(0), axes.y(p), axes.x(Math.max(10, n)), axes.y(p), COLORS.green, 2.5, "6 5")
          + pathLine(chartPoints) + point(...chartPoints.at(-1)), "同一个固定伪随机序列的样本频率轨迹"),
        values: [["朱红当前频率", percent(last)], ["绿虚线真实概率", percent(p)], ["当前成功次数", Math.round(last * n)]],
        note: "移动 n 会缩放同一序列。大数定律允许少量试验的频率起伏，也允许某一步比上一步偏离更远。"
      };
    }
  },
  "prob-simpson": {
    title: "分组胜出，总体却翻转",
    predict: "A 在简单任务和困难任务都领先。拨动 A 的任务构成，能让 B 的汇总值更高吗？",
    reference: "A 的简单占比为 20% 时，总成功率 A 为 42%、B 为 68%。占比同为 80% 时，A 为 78%。",
    controls: [range("aEasy", "A 的简单任务占比（%）", 0, 100, 1, 20)],
    draw({ aEasy }) {
      const results = simpsonRates(aEasy / 100);
      const axes = xy(0, 1.02, 0, 4);
      const groups = [["简单", 0.9, 0.8], ["困难", 0.3, 0.2], ["汇总", results.a, results.b]];
      const stripes = groups.map(([title, a, b], i) => {
        const y = 31 + 62 * i;
        return label(14, y + 22, title, COLORS.ink, "start", 13)
          + rect(axes.x(0.02), y, 365 * a, 14, COLORS.red)
          + rect(axes.x(0.02), y + 19, 365 * b, 14, COLORS.blue)
          + label(axes.x(0.02) + 365 * a + 6, y + 12, percent(a), COLORS.red, "start", 12)
          + label(axes.x(0.02) + 365 * b + 6, y + 32, percent(b), COLORS.blue, "start", 12);
      }).join("");
      return {
        graphic: chart(stripes + label(58, 217, "朱红 A", COLORS.red, "start", 14)
          + label(150, 217, "蓝色 B", COLORS.blue, "start", 14), "简单、困难与汇总的成功率对照"),
        values: [["A 简单/困难", "90% / 30%"], ["B 简单/困难", "80% / 20%"],
          ["汇总 A / B", percent(results.a) + " / " + percent(results.b)]],
        note: "B 的简单任务占比固定为 80%。汇总率按各自的任务构成加权。极端占比下，缺失组仍显示预设成功率。"
      };
    }
  }
};

export function residue(value, modulus) {
  return ((value % modulus) + modulus) % modulus;
}

export function pascalTriangle(n) {
  const rows = [[1]];
  for (let index = 1; index <= n; index += 1) {
    const previous = rows[index - 1];
    rows.push(sampled(index + 1, col => (previous[col - 1] || 0) + (previous[col] || 0)));
  }
  return rows;
}

export function findShortestPath(count, edges, start, end) {
  const unvisited = new Set(sampled(count, index => index));
  const distance = Array(count).fill(Infinity);
  const previous = Array(count).fill(null);
  distance[start] = 0;
  while (unvisited.size) {
    const current = [...unvisited].reduce((best, node) => distance[node] < distance[best] ? node : best);
    if (!Number.isFinite(distance[current]) || current === end) break;
    unvisited.delete(current);
    for (const [a, b, weight] of edges) {
      const next = a === current ? b : b === current ? a : null;
      if (next === null || !unvisited.has(next)) continue;
      const length = distance[current] + weight;
      if (length >= distance[next]) continue;
      distance[next] = length;
      previous[next] = current;
    }
  }
  if (!Number.isFinite(distance[end])) return { distance: Infinity, path: [] };
  const path = [end];
  while (path[0] !== start) path.unshift(previous[path[0]]);
  return { distance: distance[end], path };
}

export function cycleEdges(count) {
  return sampled(count, index => [index, (index + 1) % count]);
}

export function graphColoring(count, edges, colors) {
  const neighbors = sampled(count, index => edges.filter(([a, b]) => a === index || b === index)
    .map(([a, b]) => a === index ? b : a));
  const assignment = Array(count).fill(-1);
  function place(node) {
    if (node === count) return true;
    for (let color = 0; color < colors; color += 1) {
      if (neighbors[node].some(other => assignment[other] === color)) continue;
      assignment[node] = color;
      if (place(node + 1)) return true;
      assignment[node] = -1;
    }
    return false;
  }
  return place(0) ? assignment : null;
}

function circleLayout(count, x, y, radius) {
  return sampled(count, index => {
    const angle = 2 * Math.PI * index / count - Math.PI / 2;
    return [x + radius * Math.cos(angle), y + radius * Math.sin(angle)];
  });
}

function graphDraw(coords, edges, nodes, { weights = false, highlighted = new Set() } = {}) {
  const strokes = edges.map(([a, b, weight]) => {
    const [x1, y1] = coords[a];
    const [x2, y2] = coords[b];
    const selected = highlighted.has(edgeKey(a, b));
    return line(x1, y1, x2, y2, selected ? COLORS.red : COLORS.muted, selected ? 4 : 2)
      + (weights ? circle((x1 + x2) / 2, (y1 + y2) / 2, 12, "#FBF6E4", COLORS.line)
        + label((x1 + x2) / 2, (y1 + y2) / 2 + 5, number(weight), COLORS.ink, "middle", 14) : "");
  }).join("");
  return strokes + nodes.map(({ name, color, textColor = "#FFF9E7" }, index) => {
    const [x, y] = coords[index];
    return circle(x, y, 16, color, COLORS.muted) + label(x, y + 5, name, textColor, "middle", 14);
  }).join("");
}

const edgeKey = (a, b) => a < b ? a + "-" + b : b + "-" + a;

const discreteDemos = {
  "disc-mod": {
    title: "把整数按余数放到同一只钟上",
    predict: "把整数加上一个完整周期。红点会挪到另一个位置吗？负数 −1 会落在哪里？",
    reference: "模 5 时，−1 与 4 同余，都落在余数 4。",
    controls: [range("modulus", "模数 m", 2, 12, 1, 5), range("input", "整数 a", -24, 24, 1, -1)],
    draw({ modulus, input }) {
      const value = residue(input, modulus);
      const coords = circleLayout(modulus, 240, 108, 77);
      const drawn = circle(240, 108, 77, "none", COLORS.line)
        + coords.map(([x, y], index) => point(x, y, index === value ? COLORS.red : "#947F59", index === value ? 17 : 14)
          + label(x, y + 5, index, "#FFFAED", "middle", 13)).join("")
        + label(240, 113, "mod " + modulus, COLORS.muted, "middle", 21);
      return {
        graphic: chart(drawn, "整数余数的时钟位置"),
        values: [["标准余数", value], ["同余等式", input + " ≡ " + value + " (mod " + modulus + ")"],
          ["商余分解", input + " = " + (input - value) / modulus + " × " + modulus + " + " + value]],
        note: "按余数归类时，两个整数的差能被 m 整除，当且仅当它们落在同一个位置。"
      };
    }
  },
  "disc-pascal": {
    title: "组合数怎样拆成两个子问题",
    predict: "从 n 个物件选 k 个，固定其中一个物件后，有哪两个互斥的选法？",
    reference: "n = 5、k = 2 时，上方两个数是 4 和 6，合成 C(5,2) = 10。",
    controls: [range("n", "物件数 n", 1, 9, 1, 5), range("k", "要选的个数 k", 0, 9, 1, 2)],
    draw({ n, k }) {
      const rows = pascalTriangle(n);
      const possible = k <= n;
      const left = rows[n - 1][k - 1] || 0;
      const right = rows[n - 1][k] || 0;
      const grid = rows.map((row, depth) => row.map((value, column) => {
        const x = width / 2 - depth * 22 + 44 * column;
        const y = 17 + 21 * depth;
        const active = possible && depth === n && column === k;
        const parent = possible && depth === n - 1 && [k - 1, k].includes(column);
        return rect(x - 18, y - 9.5, 36, 20, active ? COLORS.red : parent ? "#D8E2CC" : "#EFDFC0")
          + label(x, y + 5, value, active ? "#FFF9E7" : COLORS.ink, "middle", 14);
      }).join("")).join("");
      return {
        graphic: chart(grid, "帕斯卡三角与当前组合数的两项来源"),
        values: [["C(n, k)", rows[n][k] || 0], ["选这个物件 C(n−1, k−1)", left], ["略过这个物件 C(n−1, k)", right]],
        note: possible ? "绿色标的是两个来源中存在的位置。越界项按 0 处理。" : "k 大于 n，无法完成选择，对应的两项都为 0。"
      };
    }
  },
  "disc-path": {
    title: "哪条路线实际更短",
    predict: "直达边越来越贵时，哪一刻值得改走多段？经过更少的边一定更快吗？",
    reference: "直达代价 7 时，A → B → D → E；代价 3 时，A → E。",
    controls: [range("direct", "A 到 E 的直达代价", 1, 12, 1, 7)],
    draw({ direct }) {
      const coords = [[65, 103], [162, 42], [157, 179], [307, 42], [413, 103]];
      const edges = [[0, 1, 1], [0, 2, 2], [1, 3, 2], [2, 3, 4], [2, 4, 7], [3, 4, 2], [0, 4, direct]];
      const names = ["A", "B", "C", "D", "E"];
      const route = findShortestPath(coords.length, edges, 0, 4);
      const used = new Set(route.path.slice(1).map((node, index) => edgeKey(route.path[index], node)));
      const nodes = names.map(name => ({ name, color: COLORS.ink }));
      return {
        graphic: chart(graphDraw(coords, edges, nodes, { weights: true, highlighted: used }), "带权图中朱红线路为当前最短路"),
        values: [["最短路", route.path.map(index => names[index]).join(" → ")], ["总价", route.distance], ["直达代价", direct]],
        note: "这张图边权都为正。直达代价等于 5 时有两条最优路线，图中显示求解器找到的一条。"
      };
    }
  },
  "disc-color": {
    title: "用两种颜色着色一圈",
    predict: "沿环交替换色，走回起点会不会撞色？把顶点数由 6 改到 7。",
    reference: "6 个顶点、2 色可行；7 个顶点、2 色不可行，增到 3 色可行。",
    controls: [range("count", "环上的顶点数", 3, 8, 1, 6), range("colors", "可使用颜色数", 2, 4, 1, 2)],
    draw({ count, colors }) {
      const edges = cycleEdges(count);
      const assigned = graphColoring(count, edges, colors);
      const palette = [COLORS.red, COLORS.green, COLORS.blue, "#6F4580"];
      const nodes = sampled(count, index => ({ name: index + 1, color: assigned ? palette[assigned[index]] : "#95866C" }));
      const coords = circleLayout(count, 240, 112, 78);
      return {
        graphic: chart(graphDraw(coords, edges, nodes), "环图顶点着色"),
        values: [["是否有方案", assigned ? "有" : "没有"], ["前后相邻的顶点", "必须异色"],
          ["按顶点编号的配色", assigned ? assigned.map(index => index + 1).join("、") : "不存在"]],
        note: "在 2 色时，选择第一个颜色就固定了沿环交替的方式。回到起点前的顶点需要和起点异色。"
      };
    }
  }
};

export function intervalBallWithin(center, radius, kind) {
  const isOpen = kind === "open";
  const isClosed = kind === "closed";
  const centerInside = (center > 0 || !isOpen) && (center < 1 || isClosed);
  const epsilon = 1e-12;
  return { centerInside, ballInside: centerInside && radius <= Math.min(center, 1 - center) + epsilon };
}

export function chosenSubcover(n, kind) {
  const right = 1 - 1 / n;
  return { right, covers: kind === "closed" && n >= 3, witness: kind === "half" ? 1 - 1 / (2 * n) : 0.5 };
}

export function distanceFromOrigin(x, y, norm) {
  if (norm === "taxicab") return Math.abs(x) + Math.abs(y);
  if (norm === "max") return Math.max(Math.abs(x), Math.abs(y));
  return Math.hypot(x, y);
}

export function distanceAcrossSeam(delta) {
  return { ordinary: 1 - 2 * delta, wrapped: 2 * delta, chord: 2 * Math.sin(2 * Math.PI * delta) };
}

function horizontalInterval(x1, x2, y, color, { left = false, right = false, thickness = 3 } = {}) {
  return line(x1, y, x2, y, color, thickness)
    + circle(x1, y, 5, left ? color : "#FBF6E4", color, 2)
    + circle(x2, y, 5, right ? color : "#FBF6E4", color, 2);
}

const topologyDemos = {
  "top-open": {
    title: "一个点在集合里，还要看周围",
    predict: "把中心拖到 S 的端点。能否选一个正半径，让整个开球留在 S 内？",
    reference: "S = [0,1]，x = 0 时，任何正半径都会让开球伸到负数区域。",
    controls: [
      mode("kind", "集合 S", [["open", "(0, 1)"], ["closed", "[0, 1]"], ["half", "[0, 1)"]], "closed"),
      range("center", "开球中心 x", 0, 1, 0.05, 0.25),
      range("radius", "开球半径 ε", 0.05, 0.5, 0.05, 0.2)
    ],
    draw({ kind, center, radius }) {
      const x = value => 144 + 192 * value;
      const { centerInside, ballInside } = intervalBallWithin(center, radius, kind);
      const drawing = line(35, 100, 447, 100, COLORS.muted, 1)
        + horizontalInterval(x(0), x(1), 73, COLORS.green, { left: kind !== "open", right: kind === "closed" })
        + horizontalInterval(x(center - radius), x(center + radius), 146, COLORS.red)
        + point(x(center), 146, COLORS.red, 4)
        + label(x(0), 120, "0", COLORS.muted, "middle")
        + label(x(1), 120, "1", COLORS.muted, "middle")
        + label(29, 53, "集合 S", COLORS.green)
        + label(29, 186, "开球 B(x, ε)", COLORS.red);
      return {
        graphic: chart(drawing, "数轴上的集合与以 x 为中心的开球"),
        values: [["中心属于 S", centerInside ? "是" : "否"], ["整个开球包含于 S", ballInside ? "是" : "否"],
          ["开球两端", "(" + number(center - radius) + ", " + number(center + radius) + ")"]],
        note: "环境是实数轴。空心端点被排除。开球刚好碰到集合边界但仍不含那一点时，可以被包含。"
      };
    }
  },
  "top-compact": {
    title: "有限截取为什么盖不住半开区间",
    predict: "一直把开集的数量加大。半开区间里是否总能找到一个没被盖住的点？",
    reference: "半开区间选到 N = 5 时，最右边界为 0.8，点 0.9 未覆盖。闭区间的示例加入跨过 1 的 V。",
    controls: [
      mode("kind", "被覆盖的集合", [["half", "[0, 1)"], ["closed", "[0, 1]（加入开集 V）"]]),
      range("n", "目前用到 U_N 的 N", 2, 20, 1, 5)
    ],
    draw({ kind, n }) {
      const current = chosenSubcover(n, kind);
      const x = value => 102 + 280 * value;
      const right = x(current.right);
      const drawn = horizontalInterval(x(0), x(1), 50, COLORS.ink, { left: true, right: kind === "closed" })
        + label(10, 53, "目标", COLORS.ink)
        + line(32, 103, right, 103, COLORS.green, 8)
        + circle(right, 103, 5, "#FBF6E4", COLORS.green)
        + label(29, 90, "U₂ ∪ … ∪ U_N", COLORS.green)
        + (kind === "closed" ? line(x(0.5), 147, 453, 147, COLORS.blue, 8)
          + circle(x(0.5), 147, 5, "#FBF6E4", COLORS.blue)
          + label(37, 152, "另加 V", COLORS.blue) : "")
        + (current.covers ? label(373, 187, "没有缺口", COLORS.green, "middle")
          : point(x(current.witness), 50, COLORS.red, 6)
          + label(Math.min(x(current.witness), 434), 25, "未覆盖点", COLORS.red, "middle"))
        + label(x(0), 189, "0", COLORS.muted, "middle")
        + label(x(1), 189, "1", COLORS.muted, "middle");
      return {
        graphic: chart(drawn, "目标区间与从开覆盖中取出的有限个开集"),
        values: [["U_N 的右边界", number(current.right)], ["该有限族覆盖目标", current.covers ? "是" : "否"],
          ["未覆盖的样点", current.covers ? "—" : number(current.witness)]],
        note: kind === "half"
          ? "U_n = (−1, 1−1/n)。全体 U_n 覆盖 [0,1)，任取有限多个，最大编号仍留下右侧缺口。"
          : "同样的 U_n 族先加 V = (0.5, 2)。当 N ≥ 3 时，U₃ 与 V 已覆盖 [0,1]。这展示一个覆盖的做法，闭区间的紧性适用于任意开覆盖。"
      };
    }
  },
  "top-metric": {
    title: "到原点的距离由哪把尺决定",
    predict: "把点放在 (0.7,0.7)。换不同的距离定义，它还在半径 1 的开球中吗？",
    reference: "在 (0.7, 0.7)，L¹ 距离 1.4，L² 距离约 0.990，L∞ 距离 0.7。",
    controls: [
      mode("norm", "距离", [["euclid", "欧氏距离 L²"], ["taxicab", "曼哈顿距离 L¹"], ["max", "最大坐标距离 L∞"]]),
      range("x", "点 p 的横坐标", -1.2, 1.2, 0.1, 0.7),
      range("y", "点 p 的纵坐标", -1.2, 1.2, 0.1, 0.7)
    ],
    draw({ norm, x, y }) {
      const d = distanceFromOrigin(x, y, norm);
      const axes = xy(-2.95, 2.95, -1.26, 1.26);
      const origin = axes.pair([0, 0]);
      const mark = axes.pair([x, y]);
      const boundaries = {
        taxicab: [[1, 0], [0, 1], [-1, 0], [0, -1]],
        max: [[1, 1], [-1, 1], [-1, -1], [1, -1]],
        euclid: sampled(80, index => [Math.cos(index * Math.PI / 40), Math.sin(index * Math.PI / 40)])
      };
      return {
        graphic: chart(axes.grid([-1, 0, 1], [-1, 0, 1])
          + polygon(boundaries[norm].map(axes.pair), "#D8E2CC", COLORS.green, 2)
          + line(...origin, ...mark, COLORS.red, 1.4, "4 3") + point(...mark)
          + label(mark[0] + 9, mark[1] - 6, "p", COLORS.red), "三种度量各自的单位球边界与测试点"),
        values: [["到原点距离", number(d)], ["属于半径 1 的开球", d < 1 ? "是" : "否"]],
        note: "图中描的是单位球的边界，开球判断使用 d &lt; 1。三种距离在二维平面上给出同一个通常拓扑。"
      };
    }
  },
  "top-circle": {
    title: "圆上的接缝与参数下标",
    predict: "把相位往 0 与 1 的接缝推。编号距离不断增大时，两个圆上点如何移动？",
    reference: "δ = 0.05 时，下标相差 0.9 圈，较短弧只有 0.1 圈。",
    controls: [range("delta", "离接缝的相位 δ", 0.01, 0.25, 0.01, 0.12)],
    draw({ delta }) {
      const result = distanceAcrossSeam(delta);
      const phaseToPoint = phase => [245 + 68 * Math.cos(2 * Math.PI * phase), 87 - 68 * Math.sin(2 * Math.PI * phase)];
      const first = phaseToPoint(delta);
      const second = phaseToPoint(1 - delta);
      const arc = sampled(41, index => phaseToPoint(-delta + index * delta / 20));
      const axisX = value => 52 + 380 * value;
      const drawn = circle(245, 87, 68, "none", COLORS.line, 2)
        + pathLine(arc, COLORS.green, 4) + line(...first, ...second, COLORS.blue, 2, "4 3")
        + point(...first) + point(...second) + label(319, 92, "接缝", COLORS.muted)
        + horizontalInterval(axisX(0), axisX(1), 183, COLORS.ink, { left: true })
        + point(axisX(delta), 183) + point(axisX(1 - delta), 183)
        + label(axisX(0), 208, "0", COLORS.muted, "middle")
        + label(axisX(1), 208, "1", COLORS.muted, "middle");
      return {
        graphic: chart(drawn, "圆上的相位与半开参数区间的接缝"),
        values: [["普通参数距离", number(result.ordinary) + " 圈"], ["绿线较短弧距离", number(result.wrapped) + " 圈"],
          ["蓝虚线弦长", number(result.chord)]],
        note: "用 [0,1) 唯一编号单位圆上的点，圆上接近接缝两侧的点，其编号在普通实数距离下可以相差接近 1。"
      };
    }
  }
};

export function eigenImage(degrees) {
  const angle = degrees * Math.PI / 180;
  const u = [Math.cos(angle), Math.sin(angle)];
  const image = [2 * u[0] + u[1], u[0] + 2 * u[1]];
  const crossProduct = u[0] * image[1] - u[1] * image[0];
  return { u, image, crossProduct, stretch: Math.hypot(...image) };
}

const eigenDemo = {
  title: "寻找变换后方向不变的箭头",
  predict: "转动单位向量，找出方向没有转过的两处。长度倍数分别是多少？",
  reference: "45° 时长度放大 3 倍，135° 时长度不变。两处的行列式 det[u, Au] 都为 0。",
  controls: [range("degrees", "单位向量方向 θ（°）", 0, 180, 5, 30)],
  draw({ degrees }) {
    const result = eigenImage(degrees);
    const origin = [225, 114];
    const project = ([x, y]) => [origin[0] + 29 * x, origin[1] - 29 * y];
    const target = project(result.image);
    const source = project(result.u);
    const drawing = line(109, origin[1], 350, origin[1], COLORS.line, 1)
      + line(origin[0], 12, origin[0], 214, COLORS.line, 1)
      + circle(...origin, 29, "none", COLORS.muted, 1)
      + markerArrow(...origin, ...target, COLORS.red)
      + markerArrow(...origin, ...source, COLORS.green)
      + label(target[0] + 13, target[1] + 2, "Au", COLORS.red)
      + label(source[0] - 6, source[1] + 15, "u", COLORS.green, "end");
    return {
      graphic: chart(drawing, "原向量与矩阵变换后的向量"),
      values: [["矩阵 A 的两行", "(2, 1)，(1, 2)"], ["Au 的长度", number(result.stretch)],
        ["有向面积 det[u, Au]", number(Math.abs(result.crossProduct) < 1e-13 ? 0 : result.crossProduct)]],
      note: "本例的两条特征方向是 (1,1)、(−1,1)。方向共线对应有向面积为零。"
    };
  }
};

export function diffuseImpulse(steps, rate) {
  let cells = sampled(11, index => index === 5 ? 1 : 0);
  for (let time = 0; time < steps; time += 1) {
    cells = cells.map((value, index) =>
      index === 0 || index === cells.length - 1 ? 0 : value + rate * (cells[index - 1] - 2 * value + cells[index + 1]));
  }
  return cells;
}

export function fitForExtrapolation(lastX) {
  const truth = x => 1 + 0.6 * x + 0.3 * x ** 2;
  const offsets = [0.1, -0.1, -0.1, 0.1];
  const points = sampled(lastX + 1, x => [x, truth(x) + offsets[x % offsets.length]]);
  return { points, truth, model: fitLeastSquares(points) };
}

export function flowSchedule(jobs, order) {
  let availableFirst = 0;
  let availableSecond = 0;
  const tasks = [];
  for (const id of order) {
    const [first, second] = jobs[id];
    const firstEnd = availableFirst + first;
    tasks.push({ id, device: 0, start: availableFirst, end: firstEnd });
    availableFirst = firstEnd;
    const secondStart = Math.max(firstEnd, availableSecond);
    availableSecond = secondStart + second;
    tasks.push({ id, device: 1, start: secondStart, end: availableSecond });
  }
  return { tasks, makespan: availableSecond };
}

export function graphLaplacian(values, edges) {
  const effect = values.map(() => 0);
  let energy = 0;
  for (const [a, b] of edges) {
    const difference = values[a] - values[b];
    effect[a] += difference;
    effect[b] -= difference;
    energy += difference ** 2;
  }
  return { effect, energy };
}

const appliedDemos = {
  "app-diffusion": {
    title: "扩散计算怎样因时间步而失真",
    predict: "同一团非负温度放到网格上。若一步变化过大，有没有格点立刻变成负数？",
    reference: "只做一步，r = 0.25 时，中央为 0.5、相邻各 0.25。换成 r = 0.7，中央变成 −0.4。",
    controls: [range("rate", "无量纲步长 r", 0.05, 0.75, 0.05, 0.25), range("steps", "推进步数", 0, 18, 1, 4)],
    draw({ rate, steps }) {
      const current = diffuseImpulse(steps, rate);
      const lowest = Math.min(...current);
      const highest = Math.max(...current);
      const axes = xy(0, 10, Math.min(-0.1, lowest * 1.1), Math.max(1.1, highest * 1.1));
      const initial = diffuseImpulse(0, rate).map((value, index) => axes.pair([index, value]));
      const points = current.map((value, index) => axes.pair([index, value]));
      return {
        graphic: chart(axes.grid([0, 2, 4, 6, 8, 10], [0, highest].filter((value, index, arr) => arr.indexOf(value) === index), "格", "温")
          + pathLine(initial, COLORS.green, 2, "6 5")
          + pathLine(points) + points.map(([x, y]) => point(x, y, COLORS.red, 3)).join(""),
        "一维热扩散显式步进的初态与温度数值"),
        values: [["中央格点温度", number(current[5])], ["全体格点最小值", number(lowest)], ["全体格点最大值", number(highest)]],
        note: "显式更新把本点乘以 1−2r，再加左右各 r 倍的旧值。r ≤ 1/2 时各权重非负。本例两端固定为零。"
      };
    }
  },
  "app-fit": {
    title: "标定数据之外，直线还能用多远",
    predict: "用小范围的标定值拟合一条线。在同一尺度上往数据区外走，误差会怎样变？",
    reference: "最后标定点为 3 时，预测位置 5 的直线输出 8.2，生成曲线值 11.5，相差 −3.3。",
    controls: [range("lastX", "最后一个标定位置", 2, 5, 1, 3), range("query", "预测的位置", 0, 8, 0.25, 5)],
    draw({ lastX, query }) {
      const { points, truth, model } = fitForExtrapolation(lastX);
      const predicted = model.slope * query + model.intercept;
      const exact = truth(query);
      const axes = xy(0, 8.2, 0, 26.2);
      const drawing = rect(axes.x(0), axes.top, axes.x(lastX) - axes.x(0), axes.bottom - axes.top, "#E8DFC0")
        + axes.curve(truth, 0, 8, COLORS.green, "6 5")
        + axes.curve(x => model.intercept + model.slope * x, 0, 8, COLORS.red)
        + points.map(pair => point(...axes.pair(pair), COLORS.ink, 4)).join("")
        + line(axes.x(query), axes.y(predicted), axes.x(query), axes.y(exact), COLORS.blue, 2)
        + point(axes.x(query), axes.y(predicted), COLORS.red, 4)
        + point(axes.x(query), axes.y(exact), COLORS.green, 4);
      return {
        graphic: chart(axes.grid([0, 2, 4, 6, 8], [0, 6, 12, 18, 24]) + axes.clip(drawing),
          "在线性标定区内外比较拟合线与模拟的生成曲线"),
        values: [["此位置是", query > lastX ? "外推" : "标定区内"], ["朱红拟合线", equation(model.slope, model.intercept)],
          ["预测值 / 生成值", number(predicted) + " / " + number(exact)], ["预测减生成值", number(predicted - exact)]],
        note: "标定点来自 1+0.6x+0.3x² 加固定的小扰动。绿色虚线是真实生成曲线，通常只能在这种受控练习里直接看到。"
      };
    }
  },
  "app-schedule": {
    title: "两道工序的完工时间",
    predict: "设备 1 上最省时的试样 B 先做。两件全部做完会比 A 先做更早吗？",
    reference: "A 的第二道工序用时 5 时，A 先做的两件完工时间是 10，B 先做是 11。",
    controls: [
      mode("first", "两台设备采用同一个顺序", [["a", "A 先做"], ["b", "B 先做"]], "b"),
      range("aTime", "试样 A 的第二道工序耗时", 1, 9, 1, 5)
    ],
    draw({ first, aTime }) {
      const jobs = [[4, aTime], [2, 1]];
      const schedule = flowSchedule(jobs, first === "a" ? [0, 1] : [1, 0]);
      const a = flowSchedule(jobs, [0, 1]).makespan;
      const b = flowSchedule(jobs, [1, 0]).makespan;
      const displayMax = Math.max(a, b);
      const x = value => 91 + 365 * value / displayMax;
      const grid = sampled(displayMax + 1, index => line(x(index), 44, x(index), 163, COLORS.line, 1)
        + label(x(index), 182, index, COLORS.muted, "middle", 12)).join("");
      const bars = schedule.tasks.map(({ id, device, start, end }) => {
        const y = 56 + 62 * device;
        return rect(x(start), y, x(end) - x(start), 30, id ? COLORS.blue : COLORS.red)
          + label((x(start) + x(end)) / 2, y + 21, id ? "B" : "A", "#FFFAED", "middle", 14);
      }).join("");
      return {
        graphic: chart(grid + label(17, 76, "设备 1") + label(17, 138, "设备 2") + bars
          + label(455, 205, "时间", COLORS.muted, "end", 14), "两台设备处理试样的甘特图"),
        values: [["当前完工时间", schedule.makespan], ["A 先 / B 先", a + " / " + b], ["工序耗时 A / B", "(4, " + aTime + ") / (2, 1)"]],
        note: "同一试样必须先做设备 1，设备同一时刻只能处理一件。这里比较两个同序方案。"
      };
    }
  },
  "app-laplacian": {
    title: "图拉普拉斯怎么看局部差异",
    predict: "比较从环上移除 D–A 与从路径上移除 B–C。哪一次会增加零空间的维数？",
    reference: "路径图、x = (1,0,0,0) 时，Lx = (1,−1,0,0)。换成环时得到 (2,−1,0,−1)。从路径移除 B–C 后，零空间从 1 维变为 2 维。",
    controls: [
      mode("kind", "节点的连接方式", [["path", "路径 A–B–C–D"], ["cycle", "环 A–B–C–D–A"], ["cut", "断开中央边 B–C"]]),
      range("a", "节点 A 的数值", -2, 2, 0.25, 1),
      range("c", "节点 C 的数值", -2, 2, 0.25, 0)
    ],
    draw({ kind, a, c }) {
      const values = [a, 0, c, 0];
      const edges = [[0, 1], [2, 3]];
      if (kind !== "cut") edges.push([1, 2]);
      if (kind === "cycle") edges.push([3, 0]);
      const { effect, energy } = graphLaplacian(values, edges);
      const coords = [[88, 55], [252, 55], [252, 161], [88, 161]];
      const nodes = ["A", "B", "C", "D"].map((name, index) => ({
        name,
        color: effect[index] > 0 ? COLORS.red : effect[index] < 0 ? COLORS.blue : COLORS.ink
      }));
      const labels = coords.map(([x, y], index) => {
        const right = index === 1 || index === 2;
        const anchor = right ? "start" : "end";
        const left = x + (right ? 23 : -23);
        return label(left, y - 1, "x = " + number(values[index]), COLORS.ink, anchor, 14)
          + label(left, y + 18, "Lx = " + number(effect[index]), nodes[index].color, anchor, 14);
      }).join("");
      return {
        graphic: chart(graphDraw(coords, edges, nodes) + labels, "节点的连接与每个节点的拉普拉斯分量", 340),
        values: [["节点值 x", "(" + values.map(value => number(value)).join(", ") + ")"],
          ["局部差异 Lx", "(" + effect.map(value => number(value)).join(", ") + ")"],
          ["边上差值平方和", number(energy)], ["连通分量数 / 零空间维数", kind === "cut" ? "2 / 2" : "1 / 1"]],
        note: "在每个节点，把「本节点值减邻点值」相加就是 (Lx)ᵢ。扩散用 −Lx 更新，高值侧下降，低值侧上升。"
      };
    }
  }
};

const demos = {
  ...calculusDemos,
  ...sampleDemos,
  "lin-eigen": eigenDemo,
  ...probabilityDemos,
  ...discreteDemos,
  ...topologyDemos,
  ...appliedDemos
};

export const demoNames = Object.freeze(Object.fromEntries(Object.entries(demos).map(([key, value]) => [key, value.title])));

const styles = [
  ".mx-lab{display:grid;gap:12px;color:var(--ink,#3C3424);min-width:0}",
  ".mx-lab p{margin:0;line-height:1.55}",
  ".mx-predict{padding:9px 11px;border-left:3px solid var(--accent,#8A0000);background:color-mix(in srgb,var(--sidebar,#F5EFD8) 72%,transparent)}",
  ".mx-controls{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,200px),1fr));gap:10px 14px}",
  ".mx-control{display:grid;grid-template-columns:minmax(0,1fr) auto;gap:4px 8px;align-items:center;min-width:0;padding:4px 0}",
  ".mx-control input,.mx-control select{grid-column:1/-1;margin:0;width:100%;min-width:0;box-sizing:border-box;min-height:29px;accent-color:var(--accent,#8A0000)}",
  ".mx-control select{font:inherit;background:#FAF4DE;color:inherit;border:1px solid var(--line,#D8CCA8);border-radius:5px;padding:4px 7px}",
  ".mx-control output{color:var(--accent,#8A0000);font-family:system-ui,sans-serif;font-size:.84em;font-variant-numeric:tabular-nums}",
  ".mx-chart{width:100%;height:auto;display:block;background:#FBF6E4;border:1px solid var(--line,#D8CCA8);border-radius:8px;box-sizing:border-box;font-family:system-ui,sans-serif}",
  ".mx-values{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,145px),1fr));gap:5px 8px;margin:10px 0 0}",
  ".mx-values>div{padding:6px 8px;background:color-mix(in srgb,var(--sidebar,#F5EFD8) 68%,transparent);border-radius:5px;overflow-wrap:anywhere}",
  ".mx-values dt{font-size:.91em;color:var(--muted,#706343)}",
  ".mx-values dd{margin:1px 0 0;font-weight:600;font-variant-numeric:tabular-nums}",
  ".mx-note{font-size:.93em;color:var(--muted,#706343);margin-top:8px!important}",
  ".mx-reference{display:flex;gap:8px;flex-wrap:wrap;align-items:center;justify-content:space-between}",
  ".mx-reference details{flex:1 1 175px;font-size:.93em}",
  ".mx-reference summary{color:var(--accent,#8A0000);cursor:pointer}",
  ".mx-reference details p{margin-top:5px}",
  ".mx-reference button{color:var(--accent,#8A0000);border:1px solid var(--line,#D8CCA8);background:var(--sidebar,#F5EFD8);border-radius:5px;min-height:34px;padding:3px 11px;font:inherit;cursor:pointer}",
  ".mx-lab :focus-visible{outline:2px solid var(--accent,#8A0000);outline-offset:3px}",
  ".mx-announcement{position:absolute;width:1px;height:1px;padding:0;margin:-1px;overflow:hidden;clip:rect(0,0,0,0);white-space:nowrap;border:0}"
].join("\n");

let mountCount = 0;

export function mountExperiment(container, id) {
  const spec = Object.hasOwn(demos, id) ? demos[id] : null;
  if (!spec) throw new Error("找不到对应的互动实验：" + id);
  const doc = container.ownerDocument;
  if (!doc.getElementById("mx-experiment-styles")) {
    const style = doc.createElement("style");
    style.id = "mx-experiment-styles";
    style.textContent = styles;
    doc.head.append(style);
  }

  const element = doc.createElement("section");
  element.className = "mx-lab";
  element.setAttribute("aria-label", spec.title);
  element.innerHTML = '<p class="mx-predict"><strong>先预测</strong>　' + spec.predict + '</p>'
    + '<div class="mx-controls"></div><div class="mx-result"></div>'
    + '<div class="mx-reference"><details><summary>查看复现参考</summary><p>' + spec.reference + '</p></details>'
    + '<button type="button">重置</button></div><p class="mx-announcement" role="status"></p>';
  const controls = element.querySelector(".mx-controls");
  const result = element.querySelector(".mx-result");
  const announcement = element.querySelector(".mx-announcement");
  const controlPairs = [];
  const prefix = "mx-input-" + ++mountCount + "-";
  for (const setting of spec.controls) {
    const wrapper = doc.createElement("div");
    wrapper.className = "mx-control";
    const id = prefix + setting.key;
    const title = doc.createElement("label");
    title.htmlFor = id;
    title.textContent = setting.label;
    const control = doc.createElement(setting.options ? "select" : "input");
    control.id = id;
    const value = doc.createElement("output");
    value.setAttribute("for", id);
    if (setting.options) {
      for (const [key, title] of setting.options) {
        const option = doc.createElement("option");
        option.value = key;
        option.textContent = title;
        control.append(option);
      }
      value.hidden = true;
    } else {
      control.type = "range";
      control.min = setting.min;
      control.max = setting.max;
      control.step = setting.step;
    }
    control.value = setting.initial;
    controlPairs.push({ setting, control, value });
    wrapper.append(title, value, control);
    controls.append(wrapper);
    control.addEventListener("input", () => render(false));
    control.addEventListener("change", () => render(true));
  }

  function render(announce) {
    const parameters = {};
    for (const { setting, control, value } of controlPairs) {
      parameters[setting.key] = setting.options ? control.value : control.valueAsNumber;
      if (!setting.options) value.textContent = number(control.valueAsNumber);
    }
    const { graphic, values, note } = spec.draw(parameters);
    result.innerHTML = graphic + '<dl class="mx-values">'
      + values.map(([label, value]) => '<div><dt>' + label + '</dt><dd>' + value + '</dd></div>').join("")
      + '</dl>' + (note ? '<p class="mx-note">' + note + '</p>' : "");
    if (announce) announcement.textContent = values.map(([label, value]) => label + " " + value).join("。");
  }

  element.querySelector("button").addEventListener("click", () => {
    for (const { setting, control } of controlPairs) control.value = setting.initial;
    render(true);
  });
  container.replaceChildren(element);
  render(false);
  return () => element.remove();
}
