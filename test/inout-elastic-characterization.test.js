const assert = require("node:assert");
const tgen = require("./../src/tgen-base-with-presets.js");

const assertFloatEqual = (actual, expected, epsilon = 1e-9) => {
  assert.ok(
    Math.abs(actual - expected) < epsilon,
    `${actual} is not within ${epsilon} of ${expected}`
  );
};

describe("easing.InOutElastic characterization", function () {
  it("returns the boundary values 0 and 1 for x equal to 0 and 1", function () {
    const easing = tgen.init().easing;

    assert.strictEqual(easing.InOutElastic(0), 0);
    assert.strictEqual(easing.InOutElastic(1), 1);
  });

  it("keeps the current coefficient state of the easing table", function () {
    const easing = tgen.init().easing;

    assert.strictEqual(easing.c1, 1.70158);
    assert.ok(Number.isNaN(easing.c2));
    assert.ok(Number.isNaN(easing.c3));
    assert.ok(Number.isNaN(easing.c4));
    assert.ok(Number.isNaN(easing.c5));
  });

  it("returns NaN for interior x values with the current generator coefficients", function () {
    const easing = tgen.init().easing;

    assert.ok(Number.isNaN(easing.InOutElastic(0.1)));
    assert.ok(Number.isNaN(easing.InOutElastic(0.25)));
    assert.ok(Number.isNaN(easing.InOutElastic(0.49)));
    assert.ok(Number.isNaN(easing.InOutElastic(0.5)));
    assert.ok(Number.isNaN(easing.InOutElastic(0.75)));
    assert.ok(Number.isNaN(easing.InOutElastic(0.9)));
  });

  it("uses the first half branch for x below 0.5", function () {
    const easing = tgen.init().easing;
    const context = { c5: 1 };

    assertFloatEqual(
      easing.InOutElastic.call(context, 0.1),
      0.0005767735882798257
    );
    assertFloatEqual(
      easing.InOutElastic.call(context, 0.25),
      -0.0024613504845022345
    );
    assertFloatEqual(
      easing.InOutElastic.call(context, 0.49),
      0.422192588277534
    );
  });

  it("uses the second half branch for x of 0.5 and above", function () {
    const easing = tgen.init().easing;
    const context = { c5: 1 };

    assertFloatEqual(
      easing.InOutElastic.call(context, 0.5),
      0.5488662029504524
    );
    assertFloatEqual(
      easing.InOutElastic.call(context, 0.75),
      0.9895405495900353
    );
    assertFloatEqual(
      easing.InOutElastic.call(context, 0.9),
      1.0010895859533027
    );
  });
});
