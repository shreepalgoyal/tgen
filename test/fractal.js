const assert = require("node:assert");
const tgen = require("./../src/tgen-base-with-presets.js");

const assertFloatEqual = (actual, expected, epsilon = 1e-9) => {
  assert.ok(
    Math.abs(actual - expected) < epsilon,
    `${actual} is not within ${epsilon} of ${expected}`
  );
};

const renderFractal = function (effect, params, options = {}) {
  const width = options.width || 16;
  const height = options.height || 16;
  const fill = options.fill || [0, 0, 0, 255];
  const generator = tgen.init(width, height);

  generator.render({
    items: [
      [0, "fill", { rgba: fill }],
      [0, effect, params],
    ],
  });

  return generator;
};

const effectParams = function (generator) {
  return generator.params().items[1][2];
};

const pixelAt = function (generator, width, x, y) {
  const data = generator.texture.data;
  const index = (y * width + x) * 4;

  return [data[index], data[index + 1], data[index + 2], data[index + 3]];
};

const litPixels = function (generator, width, height) {
  const lit = [];

  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      const pixel = pixelAt(generator, width, x, y);

      if (pixel[0] > 0 || pixel[1] > 0 || pixel[2] > 0) {
        lit.push({ x: x, y: y, pixel: pixel });
      }
    }
  }

  return lit;
};

describe("fractal characterization", function () {
  it("resolves seeded array parameters for mandelbrot", function () {
    const generator = renderFractal("mandelbrot", {
      rgba: [37, 11, 59, 255],
      threshold: [1, 5],
      iteration: [8, 12],
      x: [10, 90],
      y: [20, 80],
      size: [40, 60],
      power: [2, 2, 3, 4],
      angle: [0, 360],
      density: [2, 12],
      glow: [0, 4],
      inside: ["transparent", "color"],
      antialias: [1, 2],
      colormap: null,
      seed: 123,
    });

    const params = effectParams(generator);

    assert.strictEqual(params.seed, 123);
    assert.deepStrictEqual(params.rgba, [37, 11, 59, 255]);
    assert.strictEqual(params.threshold, 4);
    assert.strictEqual(params.iteration, 9);
    assert.strictEqual(params.x, 65);
    assert.strictEqual(params.y, 60);
    assert.strictEqual(params.size, 57);
    assert.strictEqual(params.power, 2);
    assertFloatEqual(params.angle, 288.4724090696909);
    assertFloatEqual(params.density, 5.965944031151594);
    assertFloatEqual(params.glow, 2.854614930360185);
    assert.strictEqual(params.inside, "transparent");
    assert.strictEqual(params.antialias, 2);
    assert.strictEqual(params.colormap, null);
    assert.strictEqual(params.focusX, 91.08891);
    assert.strictEqual(params.focusY, 33.13666);

    const lit = litPixels(generator, 16, 16);

    assert.strictEqual(lit.length, 29);
    assert.deepStrictEqual(
      lit.slice(0, 3).map((item) => [item.x, item.y]),
      [
        [9, 6],
        [10, 6],
        [9, 7],
      ]
    );

    const pixel0 = pixelAt(generator, 16, 9, 6);
    assertFloatEqual(pixel0[0], 3.510406732559204);
    assertFloatEqual(pixel0[1], 11.807731628417969);
    assertFloatEqual(pixel0[2], 2.201441526412964);
    assert.strictEqual(pixel0[3], 255);

    const pixel1 = pixelAt(generator, 16, 10, 6);
    assertFloatEqual(pixel1[0], 1.8479342460632324);
    assertFloatEqual(pixel1[1], 6.215778827667236);
    assertFloatEqual(pixel1[2], 1.1588740348815918);
    assert.strictEqual(pixel1[3], 255);

    const pixel2 = pixelAt(generator, 16, 9, 7);
    assertFloatEqual(pixel2[0], 23.809925079345703);
    assertFloatEqual(pixel2[1], 80.08792877197266);
    assertFloatEqual(pixel2[2], 14.931647300720215);
    assert.strictEqual(pixel2[3], 255);

    const pixel3 = pixelAt(generator, 16, 10, 14);
    assertFloatEqual(pixel3[0], 8.033395767211914);
    assertFloatEqual(pixel3[1], 27.02142333984375);
    assertFloatEqual(pixel3[2], 5.0378923416137695);
    assert.strictEqual(pixel3[3], 255);

    const pixel4 = pixelAt(generator, 16, 11, 14);
    assertFloatEqual(pixel4[0], 1.3988194465637207);
    assertFloatEqual(pixel4[1], 4.705120086669922);
    assertFloatEqual(pixel4[2], 0.8772257566452026);
    assert.strictEqual(pixel4[3], 255);
  });

  it("renders a non-zoomed power-2 mandelbrot with glow and fallback colors", function () {
    const generator = renderFractal("mandelbrot", {
      rgba: [255, 128, 64, 255],
      iteration: 8,
      threshold: 0,
      x: 50,
      y: 50,
      size: 50,
      power: 2,
      angle: 0,
      antialias: 1,
      inside: "transparent",
      glow: 4,
      colormap: null,
      seed: 42,
      density: 2,
    });

    const params = effectParams(generator);

    assert.strictEqual(params.focusX, 37.64975);
    assert.strictEqual(params.focusY, 29.68381);
    assert.strictEqual(params.power, 2);
    assert.strictEqual(params.colormap, null);

    const lit = litPixels(generator, 16, 16);
    assert.strictEqual(lit.length, 8);

    const pixel0 = pixelAt(generator, 16, 9, 5);
    assertFloatEqual(pixel0[0], 0.48853737115859985);
    assertFloatEqual(pixel0[1], 0.9732580780982971);
    assertFloatEqual(pixel0[2], 1.9465161561965942);
    assert.strictEqual(pixel0[3], 255);

    const pixel1 = pixelAt(generator, 16, 10, 5);
    assertFloatEqual(pixel1[0], 2.1931002140045166);
    assertFloatEqual(pixel1[1], 4.369067192077637);
    assertFloatEqual(pixel1[2], 8.738134384155273);
    assert.strictEqual(pixel1[3], 255);

    const mirrored0 = pixelAt(generator, 16, 9, 11);
    assertFloatEqual(mirrored0[0], 0.48853737115859985);
    assertFloatEqual(mirrored0[1], 0.9732580780982971);
    assertFloatEqual(mirrored0[2], 1.9465161561965942);

    const mirrored1 = pixelAt(generator, 16, 10, 11);
    assertFloatEqual(mirrored1[0], 2.1931002140045166);
    assertFloatEqual(mirrored1[1], 4.369067192077637);
    assertFloatEqual(mirrored1[2], 8.738134384155273);
  });

  it("renders a zoomed power-3 mandelbrot with inside color and colormap", function () {
    const generator = renderFractal(
      "mandelbrot",
      {
        rgba: [255, 255, 255, 255],
        iteration: 12,
        threshold: 0,
        x: 50,
        y: 50,
        size: 150,
        power: 3,
        focusX: 50,
        focusY: 50,
        angle: 45,
        antialias: 2,
        inside: "color",
        glow: 0,
        colormap: "fire",
        seed: 5,
        density: 3,
      },
      { width: 8, height: 8 }
    );

    const params = effectParams(generator);

    assert.strictEqual(params.focusX, 50);
    assert.strictEqual(params.focusY, 50);
    assert.strictEqual(params.power, 3);
    assert.strictEqual(params.colormap, "fire");
    assert.strictEqual(params.inside, "color");

    const lit = litPixels(generator, 8, 8);
    assert.strictEqual(lit.length, 64);

    assert.deepStrictEqual(pixelAt(generator, 8, 0, 0), [255, 255, 255, 255]);
    assert.deepStrictEqual(pixelAt(generator, 8, 7, 7), [255, 255, 255, 255]);
  });

  it("crops zoomed samples outside the area at the top-right focus", function () {
    const generator = renderFractal(
      "mandelbrot",
      {
        rgba: [200, 100, 50, 255],
        iteration: 12,
        threshold: 0,
        x: 100,
        y: 0,
        size: 150,
        power: 2,
        focusX: 100,
        focusY: 0,
        angle: 30,
        antialias: 1,
        inside: "transparent",
        glow: 0,
        colormap: null,
        seed: 11,
      },
      { width: 8, height: 8 }
    );

    const params = effectParams(generator);
    assert.strictEqual(params.focusX, 100);
    assert.strictEqual(params.focusY, 0);

    const lit = litPixels(generator, 8, 8);
    assert.strictEqual(lit.length, 25);
    assert.deepStrictEqual(lit[0], {
      x: 0,
      y: 2,
      pixel: [2.2743191719055176, 4.548638343811035, 9.09727668762207, 255],
    });
    assert.deepStrictEqual(lit[1], {
      x: 1,
      y: 2,
      pixel: [2.289074420928955, 4.57814884185791, 9.15629768371582, 255],
    });
    assert.deepStrictEqual(pixelAt(generator, 8, 0, 0), [0, 0, 0, 255]);

    const last = pixelAt(generator, 8, 7, 6);
    assertFloatEqual(last[0], 2.289074420928955);
    assertFloatEqual(last[1], 4.57814884185791);
    assertFloatEqual(last[2], 9.15629768371582);
  });

  it("crops zoomed samples outside the area at the bottom-left focus", function () {
    const generator = renderFractal(
      "mandelbrot",
      {
        rgba: [200, 100, 50, 255],
        iteration: 12,
        threshold: 0,
        x: 0,
        y: 100,
        size: 150,
        power: 2,
        focusX: 0,
        focusY: 100,
        angle: 30,
        antialias: 1,
        inside: "transparent",
        glow: 0,
        colormap: null,
        seed: 11,
      },
      { width: 8, height: 8 }
    );

    const lit = litPixels(generator, 8, 8);
    assert.strictEqual(lit.length, 25);
    assert.deepStrictEqual(lit[0], {
      x: 2,
      y: 0,
      pixel: [2.3728065490722656, 4.745613098144531, 9.491226196289062, 255],
    });
    assert.deepStrictEqual(lit[1], {
      x: 3,
      y: 0,
      pixel: [2.441530704498291, 4.883061408996582, 9.766122817993164, 255],
    });
    assert.deepStrictEqual(pixelAt(generator, 8, 0, 0), [0, 0, 0, 255]);

    const last = pixelAt(generator, 8, 6, 7);
    assertFloatEqual(last[0], 2.023221492767334);
    assertFloatEqual(last[1], 4.046442985534668);
    assertFloatEqual(last[2], 8.092885971069336);
  });

  it("renders julia with fixed c and a partially resolved focus", function () {
    const generator = renderFractal("julia", {
      rgba: [255, 255, 255, 255],
      c: [-0.8, 0.156],
      iteration: 16,
      threshold: 0,
      x: 50,
      y: 50,
      size: 80,
      power: 2,
      angle: 30,
      antialias: 1,
      inside: "transparent",
      glow: 2,
      colormap: null,
      seed: 9,
      focusX: 25,
      focusY: null,
    });

    const params = effectParams(generator);

    assert.deepStrictEqual(params.c, [-0.8, 0.156]);
    assert.strictEqual(params.focusX, 25);
    assert.strictEqual(params.focusY, 42.04965);

    const lit = litPixels(generator, 16, 16);
    assert.strictEqual(lit.length, 52);

    const pixel0 = pixelAt(generator, 16, 7, 4);
    assertFloatEqual(pixel0[0], 0.35439857840538025);
    assertFloatEqual(pixel0[1], 0.35439857840538025);
    assertFloatEqual(pixel0[2], 0.35439857840538025);
    assert.strictEqual(pixel0[3], 255);

    const pixel1 = pixelAt(generator, 16, 8, 4);
    assertFloatEqual(pixel1[0], 0.6682851314544678);
    assertFloatEqual(pixel1[1], 0.6682851314544678);
    assertFloatEqual(pixel1[2], 0.6682851314544678);

    const pixel2 = pixelAt(generator, 16, 9, 4);
    assertFloatEqual(pixel2[0], 0.951831042766571);
    assertFloatEqual(pixel2[1], 0.951831042766571);
    assertFloatEqual(pixel2[2], 0.951831042766571);
  });

  it("keeps julia set interior transparent or colored by inside mode", function () {
    const params = {
      rgba: [255, 255, 255, 255],
      c: [0, 0],
      iteration: 8,
      threshold: 0,
      x: 50,
      y: 50,
      size: 100,
      power: 2,
      angle: 0,
      antialias: 1,
      glow: 0,
      colormap: null,
      seed: 3,
      focusX: 50,
      focusY: 50,
    };

    const transparent = renderFractal(
      "julia",
      { ...params, inside: "transparent" },
      { fill: [255, 0, 0, 255] }
    );
    const transparentData = transparent.texture.data;
    assert.deepStrictEqual(pixelAt(transparent, 16, 8, 8), [255, 0, 0, 255]);

    let transparentBlack = 0;
    let transparentRed = 0;
    let transparentOther = 0;

    for (let y = 0; y < 16; y++) {
      for (let x = 0; x < 16; x++) {
        const pixel = pixelAt(transparent, 16, x, y);

        if (pixel[0] === 0 && pixel[1] === 0 && pixel[2] === 0) {
          transparentBlack++;
        } else if (pixel[0] === 255 && pixel[1] === 0 && pixel[2] === 0) {
          transparentRed++;
        } else {
          transparentOther++;
        }
      }
    }

    assert.strictEqual(transparentBlack, 0);
    assert.strictEqual(transparentRed, 180);
    assert.strictEqual(transparentOther, 76);
    assert.strictEqual(transparentData.length, 16 * 16 * 4);

    const colored = renderFractal(
      "julia",
      { ...params, inside: "color" },
      { fill: [255, 0, 0, 255] }
    );
    assert.deepStrictEqual(pixelAt(colored, 16, 8, 8), [0, 0, 0, 255]);

    let coloredBlack = 0;
    let coloredRed = 0;
    let coloredOther = 0;

    for (let y = 0; y < 16; y++) {
      for (let x = 0; x < 16; x++) {
        const pixel = pixelAt(colored, 16, x, y);

        if (pixel[0] === 0 && pixel[1] === 0 && pixel[2] === 0) {
          coloredBlack++;
        } else if (pixel[0] === 255 && pixel[1] === 0 && pixel[2] === 0) {
          coloredRed++;
        } else {
          coloredOther++;
        }
      }
    }

    assert.strictEqual(coloredBlack, 69);
    assert.strictEqual(coloredRed, 111);
    assert.strictEqual(coloredOther, 76);

    const borderPixel = pixelAt(colored, 16, 5, 2);
    assertFloatEqual(borderPixel[0], 2.289360284805298);
    assertFloatEqual(borderPixel[1], 2.289360284805298);
    assertFloatEqual(borderPixel[2], 2.289360284805298);
  });

  it("computes a julia constant and both focus values when unset", function () {
    const generator = renderFractal("julia", {
      rgba: [180, 90, 45, 255],
      c: null,
      iteration: 12,
      threshold: 1,
      x: 50,
      y: 50,
      size: 80,
      power: 2,
      angle: 0,
      antialias: 1,
      inside: "transparent",
      glow: 3,
      colormap: null,
      seed: 77,
      focusX: null,
      focusY: null,
    });

    const params = effectParams(generator);

    assert.deepStrictEqual(params.c, [0.08376, -0.83705]);
    assert.strictEqual(params.focusX, 26.51009);
    assert.strictEqual(params.focusY, 32.97181);

    const lit = litPixels(generator, 16, 16);
    assert.strictEqual(lit.length, 75);

    const pixel0 = pixelAt(generator, 16, 5, 3);
    assertFloatEqual(pixel0[0], 0.10838257521390915);
    assertFloatEqual(pixel0[1], 0.2167651504278183);
    assertFloatEqual(pixel0[2], 0.4335303008556366);
    assert.strictEqual(pixel0[3], 255);

    const pixel1 = pixelAt(generator, 16, 6, 3);
    assertFloatEqual(pixel1[0], 0.3057313859462738);
    assertFloatEqual(pixel1[1], 0.6114627718925476);
    assertFloatEqual(pixel1[2], 1.2229255437850952);

    const pixel2 = pixelAt(generator, 16, 7, 3);
    assertFloatEqual(pixel2[0], 0.4554566442966461);
    assertFloatEqual(pixel2[1], 0.9109132885932922);
    assertFloatEqual(pixel2[2], 1.8218265771865845);
  });

  it("keeps a fixed focusY while computing a missing focusX", function () {
    const generator = renderFractal("julia", {
      rgba: [180, 90, 45, 255],
      c: null,
      iteration: 4,
      threshold: 1,
      x: 50,
      y: 50,
      size: 80,
      power: 2,
      angle: 0,
      antialias: 1,
      inside: "transparent",
      glow: 3,
      colormap: null,
      seed: 5,
      focusX: null,
      focusY: 30,
    });

    const params = effectParams(generator);

    assert.deepStrictEqual(params.c, [-1.54296, -1.05307]);
    assert.strictEqual(params.focusX, 89.3156);
    assert.strictEqual(params.focusY, 30);

    const lit = litPixels(generator, 16, 16);
    assert.strictEqual(lit.length, 0);
  });
});
