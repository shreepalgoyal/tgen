const assert = require("node:assert");
const tgen = require("./../src/tgen-base-with-presets.js");

const assertFloatEqual = (actual, expected, epsilon = 1e-9) => {
  assert.ok(
    Math.abs(actual - expected) < epsilon,
    `${actual} is not within ${epsilon} of ${expected}`
  );
};

describe("easing", function () {
  let easing;

  before(function () {
    easing = tgen.init().easing;
  });

  describe("InOutExpo", function () {
    it("returns 0 when x is 0", function () {
      assert.strictEqual(easing.InOutExpo(0), 0);
    });

    it("returns 1 when x is 1", function () {
      assert.strictEqual(easing.InOutExpo(1), 1);
    });

    it("uses the accelerating branch below 0.5", function () {
      assertFloatEqual(easing.InOutExpo(0.25), Math.pow(2, -5) / 2);
      assertFloatEqual(easing.InOutExpo(0.1), Math.pow(2, -8) / 2);
      assertFloatEqual(easing.InOutExpo(0.49), Math.pow(2, -0.2) / 2);
    });

    it("uses the decelerating branch at and above 0.5", function () {
      assertFloatEqual(easing.InOutExpo(0.5), (2 - Math.pow(2, 0)) / 2);
      assertFloatEqual(easing.InOutExpo(0.75), (2 - Math.pow(2, -5)) / 2);
      assertFloatEqual(easing.InOutExpo(0.9), (2 - Math.pow(2, -8)) / 2);
      assertFloatEqual(easing.InOutExpo(0.51), (2 - Math.pow(2, -0.2)) / 2);
    });

    it("maps 0.5 to 0.5 and stays monotonic", function () {
      assertFloatEqual(easing.InOutExpo(0.5), 0.5);
      assert.ok(easing.InOutExpo(0.25) < easing.InOutExpo(0.5));
      assert.ok(easing.InOutExpo(0.5) < easing.InOutExpo(0.75));
    });
  });
});
