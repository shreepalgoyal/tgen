const assert = require("node:assert");
const tgen = require("../src/tgen-base-with-presets.js");

const createPatternGenerator = function (width, height) {
  width = width || 3;
  height = height || 3;

  const generator = tgen.init(width, height, "limitless");
  generator.texture.clear([0, 0, 0, 0]);

  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      generator.texture.set(x, y, [
        x * 10 + y,
        20 + y * 5 + x,
        100 + x + y,
        50 + x * 3 + y * 7,
      ]);
    }
  }

  return generator;
};

const snapshotTexture = function (generator) {
  return Array.from(generator.texture.data);
};

describe("convolute filter", function () {
  it("returns params unchanged for non object or string weights", function () {
    [42, null, undefined, true].forEach(function (weights) {
      const generator = createPatternGenerator();
      const before = snapshotTexture(generator);

      const params = generator.doEffect("convolute", { weights: weights });

      assert.strictEqual(params.weights, weights);
      assert.deepStrictEqual(snapshotTexture(generator), before);
    });
  });

  it("resolves every named preset string to its kernel", function () {
    const presets = {
      edgedetect1: [-1, -1, -1, -1, 8, -1, -1, -1, -1],
      edgedetect2: [0, 1, 0, 1, -4, 1, 0, 1, 0],
      edgedetect3: [1, 0, -1, 0, 0, 0, -1, 0, 1],
      sharpen1: [0, -1, 0, -1, 5, -1, 0, -1, 0],
      sharpen2: [-1, -1, -1, -1, 9, -1, -1, -1, -1],
      emboss1: [1, 1, 1, 1, 0.7, -1, -1, -1, -1],
      emboss2: [-2, -1, 0, -1, 1, 1, 0, 1, 2],
      emboss3: [10, 3, -2, -8, -5, 7, -3, -12, 11],
      emboss4: [-6, 11, -9, -9, 0, -4, 12, 8, -2],
      sobel1: [-1, -2, -1, 0, 0, 0, 1, 2, 1],
      sobel2: [-1, 0, 1, -2, 0, 2, -1, 0, 1],
      sobel3: [-5, -8, 12, -4, -8, -12, 9, 6, 9],
      default1: [1, -11, -7, 5, 2, 4, 4, 9, -2],
      default2: [-5, -21, 25, 22, 31, -16, -2, -21, -10],
      default3: [1, 1, 1, 1, 1, 1, 1, 1, 1],
    };

    const generator = tgen.init(1, 1, "limitless");

    Object.keys(presets).forEach(function (name) {
      const params = generator.doEffect("convolute", { weights: name });
      assert.deepStrictEqual(params.weights, presets[name], name);
    });
  });

  it("returns params unchanged for an unknown preset string", function () {
    const generator = createPatternGenerator();
    const before = snapshotTexture(generator);

    const params = generator.doEffect("convolute", {
      weights: "missing-preset",
    });

    assert.strictEqual(params.weights, "missing-preset");
    assert.deepStrictEqual(snapshotTexture(generator), before);
  });

  it("uses the default1 kernel and accumulates alpha when params are omitted", function () {
    const generator = createPatternGenerator();

    const params = generator.doEffect("convolute", {});

    assert.deepStrictEqual(params.weights, [1, -11, -7, 5, 2, 4, 4, 9, -2]);
    assert.deepStrictEqual(snapshotTexture(generator), [
      127, 0, 492, 540, -123, -25, 467, 540, 77, -5, 487, 540, 183, 280, 548,
      540, -67, 255, 523, 540, 133, 275, 543, 540, 155, 140, 520, 540, -95, 115,
      495, 540, 105, 135, 515, 540,
    ]);
  });

  it("applies a numeric kernel to each pixel and sums alpha across the kernel", function () {
    const generator = createPatternGenerator();

    const params = generator.doEffect("convolute", {
      weights: [0, 0, 0, 0, 1, 0, 0, 0, 0],
    });

    assert.deepStrictEqual(params.weights, [0, 0, 0, 0, 1, 0, 0, 0, 0]);
    assert.deepStrictEqual(snapshotTexture(generator), [
      0, 20, 100, 540, 10, 21, 101, 540, 20, 22, 102, 540, 1, 25, 101, 540, 11,
      26, 102, 540, 21, 27, 103, 540, 2, 30, 102, 540, 12, 31, 103, 540, 22, 32,
      104, 540,
    ]);
  });

  it("sets alpha to 255 when transparent is enabled", function () {
    const weights = [0, 0, 0, 0, 1, 0, 0, 0, 0];

    const opaqueGenerator = tgen.init(2, 2, "limitless");
    opaqueGenerator.texture.clear([10, 20, 30, 40]);
    opaqueGenerator.doEffect("convolute", { weights: weights });

    assert.deepStrictEqual(snapshotTexture(opaqueGenerator), [
      10, 20, 30, 360, 10, 20, 30, 360, 10, 20, 30, 360, 10, 20, 30, 360,
    ]);

    const transparentGenerator = tgen.init(2, 2, "limitless");
    transparentGenerator.texture.clear([10, 20, 30, 40]);
    transparentGenerator.doEffect("convolute", {
      weights: weights,
      transparent: true,
    });

    assert.deepStrictEqual(snapshotTexture(transparentGenerator), [
      10, 20, 30, 255, 10, 20, 30, 255, 10, 20, 30, 255, 10, 20, 30, 255,
    ]);
  });

  it("generates seeded random weights for random string", function () {
    const generator = createPatternGenerator();

    const params = generator.doEffect("convolute", {
      weights: "random",
      seed: 12345,
    });

    assert.deepStrictEqual(params.weights, [
      -29, -4, 20, -18, 11, -27, -15, -30, -18, -25, -22, -27,
    ]);
    assert.deepStrictEqual(snapshotTexture(generator), [
      -1579, -2794, -11238, 540, -819, -2718, -11162, 540, -1169, -2753,
      -11197, 540, -1650, -3149, -11309, 540, -890, -3073, -11233, 540, -1240,
      -3108, -11268, 540, -1571, -2754, -11230, 540, -811, -2678, -11154, 540,
      -1161, -2713, -11189, 540,
    ]);
  });

  it("passes a string-typed array through the randByArraySeed branch", function () {
    const generator = createPatternGenerator();

    const params = generator.doEffect("convolute", { weights: ["only"] });

    assert.ok(Number.isNaN(params.weights));
    assert.deepStrictEqual(snapshotTexture(generator), [
      0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0,
      0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0,
    ]);
  });
});
