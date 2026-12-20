const tools = require("./noise-tools.js");

const roundValue = function (value) {
  return Math.round(value * 100000) / 100000;
};

const resolveParams = function ($g, params) {
  params.threshold = $g.randByArraySeed(params.threshold);
  params.iteration = $g.randByArraySeed(params.iteration);
  params.x = $g.randByArraySeed(params.x);
  params.y = $g.randByArraySeed(params.y);
  params.size = $g.randByArraySeed(params.size);
  params.power = $g.randItemSeed(params.power);
  params.angle = $g.randByArraySeed(params.angle, true);
  params.density = $g.randByArraySeed(params.density, true);
  params.glow = $g.randByArraySeed(params.glow, true);
  params.inside = $g.randItemSeed(params.inside);
  params.antialias = $g.randByArraySeed(params.antialias);

  $g.colormap.init(params.colormap, 255, function (cmap) {
    params.colormap = cmap;
  });
};

// smooth (fractional) iteration count, -1 inside the set
const iterate = function (state, x, y, juliaSet) {
  const re = juliaSet ? state.cx : x;
  const im = juliaSet ? state.cy : y;

  let zx = x;
  let zy = y;
  let zx2, zy2, px, py, t, i, p;

  for (i = 0; i < state.maxIt; i++) {
    zx2 = zx * zx;
    zy2 = zy * zy;

    if (zx2 + zy2 > state.bailout) {
      return i + 1 - Math.log(Math.log(zx2 + zy2) / 2) / state.logPower;
    }

    if (state.power === 2) {
      zy = 2.0 * zx * zy + im;
      zx = zx2 - zy2 + re;
    } else {
      px = zx;
      py = zy;

      for (p = 1; p < state.power; p++) {
        t = px * zx - py * zy;
        py = px * zy + py * zx;
        px = t;
      }

      zx = px + re;
      zy = py + im;
    }
  }

  return -1;
};

// a random point near the edge of the set: it escapes, but late
const edgePoint = function ($g, params, originX, originY, half, state, juliaSet) {
  // own generator, mixed with the item seed: the seeded one of $g gives
  // shifted sequences for close seeds, the search would find the same
  // point again
  const random = tools.seededRandom($g, params);

  const target = Math.min(32, params.iteration / 2);
  let best = [originX, originY];
  let bestN = -1;

  for (let k = 0; k < 1000; k++) {
    const x = originX + (random() * 2 - 1) * half;
    const y = originY + (random() * 2 - 1) * half;
    const n = iterate(state, x, y, juliaSet);

    if (n > bestN) {
      best = [x, y];
      bestN = n;
    }

    if (n > target) {
      break;
    }
  }

  return best;
};

// area pixels to the complex plane
const toComplex = function (ctx, u, v) {
  const dx =
    ctx.originX - ctx.half + (2 * ctx.half * u) / ctx.areaWidth - ctx.pivotX;
  const dy =
    ctx.originY - ctx.half + (2 * ctx.half * v) / ctx.areaHeight - ctx.pivotY;

  return [
    ctx.pivotX + ctx.cos * dx - ctx.sin * dy,
    ctx.pivotY + ctx.sin * dx + ctx.cos * dy,
  ];
};

// texture pixel distance from the centre, wrapped into -size/2..size/2;
// zoomed in the set is bigger than the texture, so it is mirrored
// around the centre and the wrap line to stay seamless
const toArea = function (k, centre, size, focus, zoom) {
  let d = k - centre;
  d = d - Math.round(d / size) * size;

  if (zoom) {
    d = Math.abs(d) - size / 4;
  }

  return focus + d;
};

// the highest count on the area edges: below it nothing is drawn, so
// the drawn area has no hard edges and can be wrapped without seams;
// zoomed in the area edges are never visible
const computeEdge = function (ctx) {
  let edge = 0;
  const edgeSteps = ctx.zoom ? -1 : 1024;

  for (let k = 0; k <= edgeSteps; k++) {
    const eu = (ctx.areaWidth * k) / edgeSteps;
    const ev = (ctx.areaHeight * k) / edgeSteps;

    for (const point of [
      toComplex(ctx, eu, 0),
      toComplex(ctx, eu, ctx.areaHeight),
      toComplex(ctx, 0, ev),
      toComplex(ctx, ctx.areaWidth, ev),
    ]) {
      const n = iterate(ctx.state, point[0], point[1], ctx.julia);
      edge = Math.max(edge, n < 0 ? ctx.maxIt : n);
    }
  }

  return edge;
};

const getColor = function (ctx, n) {
  if (ctx.$g.colormap.data !== null) {
    return ctx.$g.colormap.get(n * ctx.params.density);
  }

  return [
    (n % ctx.params.rgba[0]) * ctx.mr,
    (n % ctx.params.rgba[1]) * ctx.mg,
    (n % ctx.params.rgba[2]) * ctx.mb,
  ];
};

const sampleAt = function (ctx, u, v) {
  const point = toComplex(ctx, u, v);
  let n = iterate(ctx.state, point[0], point[1], ctx.julia);
  let alpha;

  if (n < 0) {
    if (ctx.params.inside !== "color") {
      return null;
    }

    alpha = 1;
    n = 0;
  } else if (n <= ctx.minIteration) {
    return null;
  } else {
    alpha =
      ctx.params.glow > 0
        ? Math.min(1, (n - ctx.minIteration) / ctx.params.glow)
        : 1;
  }

  return { color: getColor(ctx, n), alpha: alpha };
};

const addSampleRow = function (ctx, kx, v, accum) {
  for (let sx = 0; sx < ctx.samples; sx++) {
    const u = toArea(
      kx + (sx + 0.5) / ctx.samples - 0.5,
      ctx.centreX,
      ctx.width,
      ctx.focusU,
      ctx.zoom
    );

    if (u < 0 || u > ctx.areaWidth) {
      continue;
    }

    const sample = sampleAt(ctx, u, v);

    if (sample === null) {
      continue;
    }

    accum.r += sample.color[0] * sample.alpha;
    accum.g += sample.color[1] * sample.alpha;
    accum.b += sample.color[2] * sample.alpha;
    accum.a += sample.alpha;
  }
};

const renderPixel = function (ctx, kx, ky) {
  const accum = { r: 0, g: 0, b: 0, a: 0 };

  for (let sy = 0; sy < ctx.samples; sy++) {
    const v = toArea(
      ky + (sy + 0.5) / ctx.samples - 0.5,
      ctx.centreY,
      ctx.height,
      ctx.focusV,
      ctx.zoom
    );

    if (v < 0 || v > ctx.areaHeight) {
      continue;
    }

    addSampleRow(ctx, kx, v, accum);
  }

  return accum;
};

const renderPixels = function (ctx) {
  for (let ky = 0; ky < ctx.height; ky++) {
    for (let kx = 0; kx < ctx.width; kx++) {
      const accum = renderPixel(ctx, kx, ky);

      if (accum.a > 0) {
        ctx.$g.point.rgba = [
          accum.r / accum.a,
          accum.g / accum.a,
          accum.b / accum.a,
          (ctx.params.rgba[3] * accum.a) / ctx.sampleCount,
        ];
        ctx.$g.point.set(kx, ky);
      }
    }
  }
};

module.exports = function (tgen) {
  // fractals: mandelbrot and julia sets

  const defaults = {
    seed: null,
    blend: "opacity",
    rgba: "randomalpha",
    iteration: [64, 256],
    // iterations below this are not drawn (not "skip": that skips the whole
    // item for the renderer)
    threshold: [0, 8],
    x: [0, 100], // centre, in percent of the width
    y: [0, 100], // centre, in percent of the height
    size: [50, 400], // in percent of the texture size, above 100 zooms in
    // zoom only: the point of the set in the centre, in percent of the
    // set area, null: a random point near the edge of the set
    focusX: null,
    focusY: null,
    power: [2, 2, 3, 4], // z^power, picks one
    angle: [0, 360], // rotation of the set
    colormap: null, // by the iteration count
    density: [2, 12], // colormap cycle speed
    glow: [2, 8], // iterations to fade in from transparent, 0: hard edge
    inside: "transparent", // inside of the set: "transparent" or "color"
    antialias: 2, // samples per pixel on each axis
  };

  const fractal = function ($g, params, julia) {
    resolveParams($g, params);

    const width = $g.texture.width;
    const height = $g.texture.height;

    const power = Math.max(2, Math.round(params.power));
    const logPower = Math.log(power);
    const maxIt = params.iteration;
    const bailout = 256; // big radius for smooth coloring

    // square window around the whole set, the set fits into its inner
    // circle, so it stays inside in any rotation
    const half = julia ? 1.8 : power === 2 ? 1.4 : 1.5;
    const originX = julia || power !== 2 ? 0 : -0.7;
    const originY = 0;

    const state = {
      power: power,
      logPower: logPower,
      maxIt: maxIt,
      bailout: bailout,
      cx: 0,
      cy: 0,
    };

    // julia constant: a point near the edge of the mandelbrot set
    if (julia) {
      if (params.c === null) {
        params.c = edgePoint(
          $g,
          params,
          originX,
          originY,
          half,
          state,
          false
        ).map(roundValue);
      }

      state.cx = params.c[0];
      state.cy = params.c[1];
    }

    if (params.focusX === null || params.focusY === null) {
      const focus = edgePoint($g, params, originX, originY, half, state, julia);
      params.focusX =
        params.focusX === null
          ? roundValue(((focus[0] - originX + half) / (2 * half)) * 100)
          : params.focusX;
      params.focusY =
        params.focusY === null
          ? roundValue(((focus[1] - originY + half) / (2 * half)) * 100)
          : params.focusY;
    }

    params.focusX = $g.randByArraySeed(params.focusX, true);
    params.focusY = $g.randByArraySeed(params.focusY, true);

    const areaWidth = (width * params.size) / 100;
    const areaHeight = (height * params.size) / 100;
    const centreX = (width * params.x) / 100;
    const centreY = (height * params.y) / 100;

    // the point of the set at the centre, in area pixels
    const zoom = params.size > 100;
    const focusU = zoom ? (areaWidth * params.focusX) / 100 : areaWidth / 2;
    const focusV = zoom ? (areaHeight * params.focusY) / 100 : areaHeight / 2;

    // rotated around the focus point (zoom) or the window centre
    const rad = params.angle * (Math.PI / 180);
    const cos = Math.cos(rad);
    const sin = Math.sin(rad);
    const pivotX = originX - half + (2 * half * focusU) / areaWidth;
    const pivotY = originY - half + (2 * half * focusV) / areaHeight;

    const samples = Math.max(1, Math.round(params.antialias));
    const sampleCount = samples * samples;

    const mr = 256 / params.rgba[0];
    const mg = 256 / params.rgba[1];
    const mb = 256 / params.rgba[2];

    const ctx = {
      $g: $g,
      params: params,
      julia: julia,
      state: state,
      width: width,
      height: height,
      maxIt: maxIt,
      originX: originX,
      originY: originY,
      half: half,
      areaWidth: areaWidth,
      areaHeight: areaHeight,
      centreX: centreX,
      centreY: centreY,
      zoom: zoom,
      focusU: focusU,
      focusV: focusV,
      pivotX: pivotX,
      pivotY: pivotY,
      cos: cos,
      sin: sin,
      samples: samples,
      sampleCount: sampleCount,
      minIteration: 0,
      mr: mr,
      mg: mg,
      mb: mb,
    };

    const edge = computeEdge(ctx);
    ctx.minIteration = Math.max(params.threshold, edge + 0.5);

    renderPixels(ctx);

    return params;
  };

  tgen.effect("mandelbrot", { ...defaults }, function ($g, params) {
    return fractal($g, params, false);
  });

  tgen.effect(
    "julia",
    {
      ...defaults,
      // [real, imaginary], null: a random point near the edge of the
      // mandelbrot set (with the same power)
      c: null,
    },
    function ($g, params) {
      return fractal($g, params, true);
    }
  );
};
