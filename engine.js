/* Eight34 problem engine. Makes exam-style problems, grades typed answers, names the slip.
   Practice only: it sets its own problems and has no calculator for real plant numbers. */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else root.E34 = factory();
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';

  function rng(seed) {
    var a = (seed >>> 0) || 1;
    return function () {
      a = (a + 0x6D2B79F5) | 0;
      var t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }
  function num(r, lo, hi, step) {
    var n = Math.floor((hi - lo) / step + 1e-9);
    var v = lo + Math.floor(r() * (n + 1)) * step;
    var d = (String(step).split('.')[1] || '').length;
    return Number(v.toFixed(d));
  }
  function pick(r, arr) { return arr[Math.floor(r() * arr.length)]; }
  function near(v, step) {
    var d = (String(step).split('.')[1] || '').length;
    return Number((Math.round(v / step) * step).toFixed(d));
  }
  function f(n, dp) {
    if (dp === undefined) {
      var s = String(Number(n.toFixed(Math.abs(n) >= 1000 ? 1 : 6))), p = s.split('.');
      p[0] = p[0].replace(/\B(?=(\d{3})+(?!\d))/g, ',');
      return p.join('.');
    }
    var q = n.toFixed(dp).split('.');
    q[0] = q[0].replace(/\B(?=(\d{3})+(?!\d))/g, ',');
    return q.join('.');
  }
  /* Rounds for display so that the shown value is always inside the 1% window. */
  function show(n) {
    var a = Math.abs(n);
    if (a >= 1000) return f(n, 0);
    if (a >= 100) return f(n, 0);
    if (a >= 10) return f(n, 1);
    if (a >= 1) return f(n, 2);
    return f(n, 3);
  }

  var RIGHT_DIGITS = 'The digits are right but the decimal point is not. Check your million-gallon and percent conversions.';

  /* Each type: topic, formula in our own words, make(r) -> {text, unit, ans, steps, slips} */
  var T = {
    gpm_mgd: { topic: 'units', name: 'gpm to MGD', formula: 'MGD = gpm × 1,440 minutes per day ÷ 1,000,000', make: function (r) {
      var q = num(r, 150, 2900, 25), a = q * 1440 / 1e6;
      return { text: pick(r, ['A lift station pumps a steady ' + f(q) + ' gpm. How many MGD is that?', 'The influent meter reads ' + f(q) + ' gpm. Convert it to MGD.']),
        unit: 'MGD', ans: a,
        steps: [f(q) + ' gal/min × 1,440 min/day = ' + f(q * 1440) + ' gal/day', f(q * 1440) + ' ÷ 1,000,000 = ' + show(a) + ' MGD'],
        slips: [[q * 60 / 1e6, 'You multiplied by 60, which gives gallons per hour. A day has 1,440 minutes.'], [q * 24 / 1e6, 'You multiplied by 24. The flow is per minute, so use 1,440 minutes per day.']] };
    } },
    mgd_gpm: { topic: 'units', name: 'MGD to gpm', formula: 'gpm = MGD × 1,000,000 ÷ 1,440 (or MGD × 694)', make: function (r) {
      var q = num(r, 0.25, 6, 0.05), a = q * 1e6 / 1440;
      return { text: 'A plant treats ' + f(q) + ' MGD. What is that flow in gpm?', unit: 'gpm', ans: a,
        steps: [f(q) + ' MGD × 1,000,000 = ' + f(q * 1e6) + ' gal/day', f(q * 1e6) + ' ÷ 1,440 min/day = ' + show(a) + ' gpm'],
        slips: [[q * 1e6 / 24, 'You divided by 24, which gives gallons per hour. Divide by 1,440 for gallons per minute.'], [q * 1e6 / 60, 'You divided by 60. There are 1,440 minutes in a day, not 60.'], [q * 1440, 'You multiplied by 1,440. Turn MGD into gallons first, then divide by 1,440.']] };
    } },
    cf_gal: { topic: 'units', name: 'cubic feet to gallons', formula: 'gallons = cubic feet × 7.48', make: function (r) {
      var v = num(r, 400, 28000, 100), a = v * 7.48;
      return { text: 'A channel holds ' + f(v) + ' ft³ of wastewater. How many gallons is that?', unit: 'gal', ans: a,
        steps: [f(v) + ' ft³ × 7.48 gal/ft³ = ' + show(a) + ' gal'],
        slips: [[v / 7.48, 'You divided by 7.48. A cubic foot holds 7.48 gallons, so gallons must be the bigger number.'], [v * 8.34, 'You used 8.34. That is pounds per gallon. Gallons per cubic foot is 7.48.'], [v * 62.4, 'You used 62.4, which gives pounds, not gallons.']] };
    } },
    gal_lb: { topic: 'units', name: 'gallons to pounds', formula: 'pounds of water = gallons × 8.34', make: function (r) {
      var g = num(r, 200, 5500, 50), a = g * 8.34;
      return { text: 'A tanker carries ' + f(g) + ' gallons of liquid that weighs the same as water. How many pounds is the load?', unit: 'lb', ans: a,
        steps: [f(g) + ' gal × 8.34 lb/gal = ' + show(a) + ' lb'],
        slips: [[g * 7.48, 'You used 7.48. That is gallons per cubic foot. Pounds per gallon is 8.34.'], [g / 8.34, 'You divided by 8.34. Each gallon weighs 8.34 lb, so multiply.']] };
    } },

    vol_rect: { topic: 'volume', name: 'rectangular tank volume', formula: 'gallons = length × width × depth × 7.48', make: function (r) {
      var L = num(r, 30, 140, 5), W = num(r, 10, 40, 2), H = num(r, 8, 16, 1), c = L * W * H, a = c * 7.48;
      return { text: 'An aeration basin is ' + L + ' ft long, ' + W + ' ft wide and ' + H + ' ft deep. How many gallons does it hold?', unit: 'gal', ans: a,
        steps: [L + ' × ' + W + ' × ' + H + ' = ' + f(c) + ' ft³', f(c) + ' ft³ × 7.48 gal/ft³ = ' + show(a) + ' gal'],
        slips: [[c, 'That is cubic feet. Multiply by 7.48 to get gallons.'], [c * 8.34, 'You used 8.34. That turns gallons into pounds. Use 7.48 here.'], [c / 7.48, 'You divided by 7.48. Multiply to go from cubic feet to gallons.'], [L * W * 7.48, 'The depth is missing. Volume needs all three measurements.']] };
    } },
    vol_circ: { topic: 'volume', name: 'circular tank volume', formula: 'gallons = 0.785 × diameter² × depth × 7.48', make: function (r) {
      var D = num(r, 30, 100, 5), H = num(r, 8, 15, 1), c = 0.785 * D * D * H, a = c * 7.48;
      return { text: 'A circular clarifier is ' + D + ' ft in diameter and ' + H + ' ft deep. How many gallons does it hold? Ignore the sloped floor.', unit: 'gal', ans: a,
        steps: ['0.785 × ' + D + ' × ' + D + ' = ' + f(0.785 * D * D) + ' ft² of surface', f(0.785 * D * D) + ' × ' + H + ' ft = ' + f(c) + ' ft³', f(c) + ' × 7.48 = ' + show(a) + ' gal'],
        slips: [[c * 4 * 7.48, 'You used the diameter as the radius. With 3.14 use half the diameter; with 0.785 use the full diameter.'], [c / 4 * 7.48, 'You used the radius with 0.785. That number needs the full diameter.'], [c, 'That is cubic feet. Multiply by 7.48 to get gallons.'], [c * 8.34, 'You used 8.34. That turns gallons into pounds. Use 7.48 here.'], [0.785 * D * H * 7.48, 'The diameter was not squared. It has to be multiplied by itself.']] };
    } },

    det_hr: { topic: 'detention', name: 'detention time in hours', formula: 'hours = tank gallons ÷ gallons per day × 24', make: function (r) {
      var t = num(r, 1.6, 7.5, 0.1), q = num(r, 0.4, 4.5, 0.1), V = near(t / 24 * q * 1e6, 5000), a = V / (q * 1e6) * 24;
      return { text: 'A tank holds ' + f(V) + ' gallons. The flow through it is ' + f(q) + ' MGD. What is the detention time in hours?', unit: 'hours', ans: a,
        steps: [f(q) + ' MGD = ' + f(q * 1e6) + ' gal/day', f(V) + ' ÷ ' + f(q * 1e6) + ' = ' + f(V / (q * 1e6), 4) + ' days', f(V / (q * 1e6), 4) + ' days × 24 = ' + show(a) + ' hours'],
        slips: [[a / 24, 'That is days. Multiply by 24 to get hours.'], [a * 60, 'That is minutes. The question asks for hours.'], [q * 1e6 / V, 'You divided flow by volume. Detention time is volume divided by flow.'], [q * 1e6 / V * 24, 'Upside down. Divide the volume by the flow, not the flow by the volume.']] };
    } },
    det_circ: { topic: 'detention', name: 'clarifier detention time', formula: 'hours = (0.785 × diameter² × depth × 7.48) ÷ gallons per day × 24', make: function (r) {
      var D = num(r, 35, 90, 5), H = num(r, 9, 14, 1), c = 0.785 * D * D * H, V = c * 7.48, t = num(r, 1.8, 4.2, 0.1), q = Math.max(0.2, near(V / (t / 24) / 1e6, 0.1)), a = V / (q * 1e6) * 24;
      return { text: 'A clarifier is ' + D + ' ft in diameter and ' + H + ' ft deep. It receives ' + f(q) + ' MGD. What is the detention time in hours?', unit: 'hours', ans: a,
        steps: ['0.785 × ' + D + ' × ' + D + ' × ' + H + ' = ' + f(c) + ' ft³', f(c) + ' × 7.48 = ' + f(V, 0) + ' gal', f(V, 0) + ' ÷ ' + f(q * 1e6) + ' gal/day × 24 = ' + show(a) + ' hours'],
        slips: [[a / 7.48, 'The volume was still in cubic feet. Multiply by 7.48 before dividing by the flow.'], [a * 4, 'You used the diameter as the radius. With 3.14 use half the diameter.'], [a / 4, 'You used the radius with 0.785. That number needs the full diameter.'], [a / 24, 'That is days. Multiply by 24 to get hours.'], [a * 60, 'That is minutes. The question asks for hours.']] };
    } },
    fill_min: { topic: 'detention', name: 'time to pump down a wet well', formula: 'minutes = length × width × depth × 7.48 ÷ gpm', make: function (r) {
      var L = num(r, 8, 24, 1), W = num(r, 6, 18, 1), H = num(r, 4, 12, 1), g = L * W * H * 7.48, q = Math.max(50, near(g / num(r, 12, 75, 1), 25)), a = g / q;
      return { text: 'A wet well is ' + L + ' ft by ' + W + ' ft and holds ' + H + ' ft of water. Nothing is flowing in. How many minutes will a ' + f(q) + ' gpm pump take to empty it?', unit: 'minutes', ans: a,
        steps: [L + ' × ' + W + ' × ' + H + ' × 7.48 = ' + f(g, 0) + ' gal', f(g, 0) + ' gal ÷ ' + f(q) + ' gal/min = ' + show(a) + ' minutes'],
        slips: [[a / 7.48, 'The volume was still in cubic feet. Multiply by 7.48 to match a pump rated in gallons.'], [a / 60, 'That is hours. The question asks for minutes.'], [q / g * 60, 'You divided the pump rate by the volume. Turn it over: volume divided by flow.']] };
    } },

    lb_day: { topic: 'pounds', name: 'pounds per day', formula: 'lb/day = flow in MGD × mg/L × 8.34', make: function (r) {
      var q = num(r, 0.3, 6, 0.05), k = pick(r, ['BOD', 'TSS']), c = num(r, 140, 320, 5), a = q * c * 8.34;
      return { text: 'Influent flow is ' + f(q) + ' MGD and the ' + k + ' is ' + c + ' mg/L. How many pounds of ' + k + ' come in each day?', unit: 'lb/day', ans: a,
        steps: [f(q) + ' MGD × ' + c + ' mg/L × 8.34 = ' + show(a) + ' lb/day'],
        slips: [[q * c, 'The 8.34 is missing. Flow × concentration alone is not pounds.'], [a * 1e6, 'You used gallons. The pounds formula needs million gallons (MGD).'], [q * c * 7.48, 'You used 7.48. The pounds formula uses 8.34, the weight of a gallon of water.'], [q * c / 8.34, 'You divided by 8.34. Multiply by it.']] };
    } },
    lb_day_gpm: { topic: 'pounds', name: 'pounds per day from gpm', formula: 'turn gpm into MGD first, then MGD × mg/L × 8.34', make: function (r) {
      var g = num(r, 200, 2400, 50), k = pick(r, ['BOD', 'TSS']), c = num(r, 140, 320, 5), q = g * 1440 / 1e6, a = q * c * 8.34;
      return { text: 'Flow is ' + f(g) + ' gpm and the ' + k + ' is ' + c + ' mg/L. How many pounds of ' + k + ' is that in a day?', unit: 'lb/day', ans: a,
        steps: [f(g) + ' gpm × 1,440 ÷ 1,000,000 = ' + f(q, 4) + ' MGD', f(q, 4) + ' × ' + c + ' × 8.34 = ' + show(a) + ' lb/day'],
        slips: [[g * c * 8.34, 'You used gpm as if it were MGD. Convert the flow first.'], [q * c, 'The 8.34 is missing. Flow × concentration alone is not pounds.'], [q / 24 * c * 8.34, 'The flow was converted with 60 minutes instead of 1,440. That is an hourly flow.'], [a * 1e6, 'You used gallons per day. The formula needs million gallons per day.']] };
    } },
    lb_tank: { topic: 'pounds', name: 'pounds of solids in a tank', formula: 'lb = tank volume in million gallons × mg/L × 8.34', make: function (r) {
      var v = num(r, 120000, 1900000, 10000), c = num(r, 1800, 3800, 50), a = v / 1e6 * c * 8.34;
      return { text: 'An aeration tank holds ' + f(v) + ' gallons and the MLSS is ' + f(c) + ' mg/L. How many pounds of solids are in the tank?', unit: 'lb', ans: a,
        steps: [f(v) + ' gal ÷ 1,000,000 = ' + f(v / 1e6) + ' MG', f(v / 1e6) + ' MG × ' + f(c) + ' mg/L × 8.34 = ' + show(a) + ' lb'],
        slips: [[a / 8.34, 'The 8.34 is missing. Volume × concentration alone is not pounds.'], [a * 1e6, 'You used gallons. Divide the volume by 1,000,000 first.'], [a / 8.34 * 7.48, 'You used 7.48. The pounds formula uses 8.34.']] };
    } },

    rem_pct: { topic: 'removal', name: 'percent removal', formula: 'percent removal = (in − out) ÷ in × 100', make: function (r) {
      var k = pick(r, ['BOD', 'TSS']), i = num(r, 150, 320, 5), o = num(r, 6, 60, 1), a = (i - o) / i * 100;
      return { text: k + ' is ' + i + ' mg/L coming in and ' + o + ' mg/L going out. What is the percent removal?', unit: '%', ans: a,
        steps: [i + ' − ' + o + ' = ' + (i - o) + ' mg/L removed', (i - o) + ' ÷ ' + i + ' × 100 = ' + show(a) + ' %'],
        slips: [[o / i * 100, 'That is the percent still left in the water. Subtract first, then divide.'], [(i - o) / o * 100, 'You divided by the effluent. Divide by what came in.'], [a / 100, 'That is the decimal. Multiply by 100 for a percent.']] };
    } },
    rem_lb: { topic: 'removal', name: 'pounds removed per day', formula: 'lb/day removed = flow in MGD × (in − out) × 8.34', make: function (r) {
      var k = pick(r, ['BOD', 'TSS']), q = num(r, 0.4, 5, 0.1), i = num(r, 160, 320, 10), o = num(r, 24, 70, 2), a = q * (i - o) * 8.34;
      return { text: 'A plant treats ' + f(q) + ' MGD. ' + k + ' drops from ' + i + ' mg/L to ' + o + ' mg/L. How many pounds of ' + k + ' are removed each day?', unit: 'lb/day', ans: a,
        steps: [i + ' − ' + o + ' = ' + (i - o) + ' mg/L removed', f(q) + ' MGD × ' + (i - o) + ' mg/L × 8.34 = ' + show(a) + ' lb/day'],
        slips: [[q * i * 8.34, 'That is all the ' + k + ' coming in. Subtract the effluent first to get what was removed.'], [q * o * 8.34, 'That is the ' + k + ' still leaving the plant. The question asks for what was removed.'], [q * (i - o), 'The 8.34 is missing.'], [a * 1e6, 'You used gallons. The formula needs million gallons per day.']] };
    } },

    sor_circ: { topic: 'surface', name: 'surface overflow rate, round tank', formula: 'gpd/ft² = gallons per day ÷ (0.785 × diameter²)', make: function (r) {
      var D = num(r, 30, 100, 5), A = 0.785 * D * D, q = Math.max(0.2, near(A * num(r, 420, 980, 10) / 1e6, 0.05)), a = q * 1e6 / A;
      return { text: 'A round clarifier ' + D + ' ft in diameter receives ' + f(q) + ' MGD. What is the surface overflow rate in gpd/ft²?', unit: 'gpd/ft²', ans: a,
        steps: ['0.785 × ' + D + ' × ' + D + ' = ' + f(A) + ' ft²', f(q * 1e6) + ' gal/day ÷ ' + f(A) + ' ft² = ' + show(a) + ' gpd/ft²'],
        slips: [[a / 4, 'You used the diameter as the radius, so the area came out four times too big.'], [a * 4, 'You used the radius with 0.785. That number needs the full diameter.'], [q * 1e6 / (3.14 * D), 'You divided by the distance around the tank. That is the weir rate. Surface rate uses the area.'], [a / 1440, 'That is gallons per minute per square foot. The question asks for gallons per day.']] };
    } },
    sor_rect: { topic: 'surface', name: 'surface overflow rate, rectangular tank', formula: 'gpd/ft² = gallons per day ÷ (length × width)', make: function (r) {
      var L = num(r, 50, 140, 5), W = num(r, 12, 36, 2), H = num(r, 8, 13, 1), A = L * W, q = Math.max(0.2, near(A * num(r, 420, 980, 10) / 1e6, 0.05)), a = q * 1e6 / A;
      return { text: 'A rectangular clarifier is ' + L + ' ft long, ' + W + ' ft wide and ' + H + ' ft deep. It receives ' + f(q) + ' MGD. What is the surface overflow rate in gpd/ft²?', unit: 'gpd/ft²', ans: a,
        steps: [L + ' × ' + W + ' = ' + f(A) + ' ft² (the depth is not needed)', f(q * 1e6) + ' gal/day ÷ ' + f(A) + ' ft² = ' + show(a) + ' gpd/ft²'],
        slips: [[a / H, 'You used the depth. Surface rate only needs length × width.'], [q * 1e6 / (2 * (L + W)), 'You divided by the distance around the tank. Surface rate uses the area.'], [q * 1e6 / (A * H * 7.48), 'You divided by the tank volume. Surface rate uses the area.']] };
    } },

    wor_circ: { topic: 'weir', name: 'weir overflow rate, round tank', formula: 'gpd/ft = gallons per day ÷ (3.14 × diameter)', make: function (r) {
      var D = num(r, 30, 100, 5), l = 3.14 * D, q = Math.max(0.3, near(l * num(r, 5500, 17500, 250) / 1e6, 0.1)), a = q * 1e6 / l;
      return { text: 'A clarifier ' + D + ' ft in diameter has a weir around its full outside edge. The flow is ' + f(q) + ' MGD. What is the weir overflow rate in gpd/ft?', unit: 'gpd/ft', ans: a, bad: q * 1e6 / (0.785 * D * D) > 1200,
        steps: ['3.14 × ' + D + ' = ' + f(l) + ' ft of weir', f(q * 1e6) + ' gal/day ÷ ' + f(l) + ' ft = ' + show(a) + ' gpd/ft'],
        slips: [[q * 1e6 / (0.785 * D * D), 'You divided by the surface area. A weir is a length: use the distance around the tank.'], [a * 2, 'You used the radius. The distance around is 3.14 × diameter.'], [a * 3.14, 'You divided by the diameter. The weir runs all the way around: 3.14 × diameter.'], [a / 2, 'The distance around came out twice too long. Use 3.14 × diameter, or 2 × 3.14 × radius.']] };
    } },

    fm: { topic: 'fm', name: 'F/M ratio', formula: 'F/M = lb of BOD fed per day ÷ lb of MLVSS in the tank', make: function (r) {
      var q = num(r, 0.5, 4, 0.1), b = num(r, 120, 240, 5), m = num(r, 1400, 2900, 50), v = Math.max(50000, near(q * b / m / num(r, 0.12, 0.55, 0.01) * 1e6, 10000)), a = q * b / (v / 1e6 * m);
      return { text: 'An aeration tank holds ' + f(v) + ' gallons with an MLVSS of ' + f(m) + ' mg/L. It is fed ' + f(q) + ' MGD with a BOD of ' + b + ' mg/L. What is the F/M ratio?', unit: 'lb BOD/day per lb MLVSS', ans: a,
        steps: ['Food: ' + f(q) + ' × ' + b + ' × 8.34 = ' + f(q * b * 8.34, 0) + ' lb BOD/day', 'Microorganisms: ' + f(v / 1e6) + ' MG × ' + f(m) + ' × 8.34 = ' + f(v / 1e6 * m * 8.34, 0) + ' lb MLVSS', f(q * b * 8.34, 0) + ' ÷ ' + f(v / 1e6 * m * 8.34, 0) + ' = ' + show(a)],
        slips: [[1 / a, 'Upside down. Food goes on top, microorganisms on the bottom.'], [a * 8.34, 'The 8.34 is on the food side only. Use it on both sides, or on neither.'], [a / 8.34, 'The 8.34 is on the microorganism side only. Use it on both sides, or on neither.'], [b / m, 'You compared only the two concentrations. The flow and the tank volume matter too.']] };
    } },
    fm_vs: { topic: 'fm', name: 'F/M ratio from MLSS and percent volatile', formula: 'MLVSS = MLSS × volatile fraction, then F/M = lb BOD per day ÷ lb MLVSS', make: function (r) {
      var q = num(r, 0.5, 4, 0.1), b = num(r, 120, 240, 5), s = num(r, 2000, 3800, 50), p = num(r, 68, 82, 1), m = s * p / 100, v = Math.max(50000, near(q * b / m / num(r, 0.12, 0.55, 0.01) * 1e6, 10000)), a = q * b / (v / 1e6 * m);
      return { text: 'An aeration tank holds ' + f(v) + ' gallons. MLSS is ' + f(s) + ' mg/L and ' + p + '% of it is volatile. The tank is fed ' + f(q) + ' MGD with a BOD of ' + b + ' mg/L. What is the F/M ratio, based on MLVSS?', unit: 'lb BOD/day per lb MLVSS', ans: a,
        steps: ['MLVSS: ' + f(s) + ' × ' + p / 100 + ' = ' + f(m) + ' mg/L', 'Food: ' + f(q) + ' × ' + b + ' × 8.34 = ' + f(q * b * 8.34, 0) + ' lb BOD/day', 'Microorganisms: ' + f(v / 1e6) + ' × ' + f(m) + ' × 8.34 = ' + f(v / 1e6 * m * 8.34, 0) + ' lb MLVSS', f(q * b * 8.34, 0) + ' ÷ ' + f(v / 1e6 * m * 8.34, 0) + ' = ' + show(a)],
        slips: [[a * p / 100, 'You used all the MLSS. Only the volatile part counts here: multiply MLSS by ' + p + '% first.'], [1 / a, 'Upside down. Food goes on top, microorganisms on the bottom.'], [a * 8.34, 'The 8.34 is on the food side only. Use it on both sides, or on neither.'], [a / 8.34, 'The 8.34 is on the microorganism side only. Use it on both sides, or on neither.']] };
    } },

    svi: { topic: 'svi', name: 'sludge volume index', formula: 'SVI = settled volume in mL/L × 1,000 ÷ MLSS in mg/L', make: function (r) {
      var m = num(r, 1600, 3800, 50), s = near(num(r, 70, 190, 1) * m / 1000, 10), a = s * 1000 / m;
      return { text: 'After 30 minutes the sludge in a one-liter settleometer sits at ' + s + ' mL. The MLSS is ' + f(m) + ' mg/L. What is the SVI?', unit: 'mL/g', ans: a,
        steps: [s + ' mL/L × 1,000 mg/g = ' + f(s * 1000), f(s * 1000) + ' ÷ ' + f(m) + ' mg/L = ' + show(a) + ' mL/g'],
        slips: [[s / m, 'The 1,000 is missing. MLSS is in milligrams and SVI is per gram.'], [m / s, 'Upside down. The settled volume goes on top.'], [m * 1000 / s, 'Upside down. The settled volume goes on top and the MLSS on the bottom.']] };
    } },

    ft_psi: { topic: 'pressure', name: 'feet of water to psi', formula: 'psi = feet of water × 0.433 (or ÷ 2.31)', make: function (r) {
      var D = num(r, 10, 60, 2), h = num(r, 8, 95, 1), a = h * 0.433;
      return { text: 'A tank ' + D + ' ft in diameter is filled with ' + h + ' ft of water. What is the pressure at the bottom in psi?', unit: 'psi', ans: a,
        steps: ['Only the depth matters. The diameter is there to distract you.', h + ' ft × 0.433 = ' + show(a) + ' psi'],
        slips: [[h * 2.31, 'You multiplied by 2.31. That goes from psi to feet. Here, divide by 2.31.'], [D * 0.433, 'You used the diameter. Pressure depends on the depth only.'], [D * 2.31, 'You used the diameter, and 2.31 the wrong way. Use the depth and divide by 2.31.'], [h * 62.4, 'That is pounds per square foot. Divide by 144 to get psi.']] };
    } },
    psi_ft: { topic: 'pressure', name: 'psi to feet of water', formula: 'feet of water = psi × 2.31', make: function (r) {
      var p = num(r, 4, 95, 1), a = p * 2.31;
      return { text: 'A gauge at the bottom of a standpipe reads ' + p + ' psi. How many feet of water are above it?', unit: 'ft', ans: a,
        steps: [p + ' psi × 2.31 ft per psi = ' + show(a) + ' ft'],
        slips: [[p * 0.433, 'You used 0.433 the wrong way round. One psi holds up 2.31 ft, so the feet must be the bigger number.']] };
    } },

    whp: { topic: 'power', name: 'water horsepower', formula: 'water hp = gpm × feet of head ÷ 3,960', make: function (r) {
      var q = num(r, 200, 3200, 50), h = num(r, 18, 120, 2), a = q * h / 3960;
      return { text: 'A pump moves ' + f(q) + ' gpm against ' + h + ' ft of head. What is the water horsepower?', unit: 'hp', ans: a,
        steps: [f(q) + ' × ' + h + ' = ' + f(q * h), f(q * h) + ' ÷ 3,960 = ' + show(a) + ' hp'],
        slips: [[a * 8.34, 'The 8.34 is already inside the 3,960. Do not use it twice.'], [q * h / 1440, 'You divided by 1,440. Horsepower uses 3,960.']] };
    } },
    bhp: { topic: 'power', name: 'brake horsepower', formula: 'brake hp = gpm × feet of head ÷ (3,960 × pump efficiency as a decimal)', make: function (r) {
      var q = num(r, 200, 3200, 50), h = num(r, 18, 120, 2), e = num(r, 62, 86, 1), w = q * h / 3960, a = w / (e / 100);
      return { text: 'A pump moves ' + f(q) + ' gpm against ' + h + ' ft of head. The pump is ' + e + '% efficient. What is the brake horsepower?', unit: 'hp', ans: a,
        steps: [f(q) + ' × ' + h + ' ÷ 3,960 = ' + f(w, 2) + ' water hp', f(w, 2) + ' ÷ ' + e / 100 + ' = ' + show(a) + ' brake hp'],
        slips: [[w, 'That is water horsepower. Divide by the efficiency to get brake horsepower.'], [w * e / 100, 'You multiplied by the efficiency. Brake horsepower is always bigger than water horsepower, so divide.'], [a / 100, 'You used ' + e + ' instead of ' + e / 100 + '. Turn the percent into a decimal.']] };
    } },

    mcrt: { topic: 'mcrt', name: 'mean cell residence time', formula: 'MCRT = lb of solids in the system ÷ lb of solids leaving per day (wasted + effluent)', make: function (r) {
      for (var k = 0; k < 200; k++) {
        var both = r() < 0.5, v = num(r, 0.4, 1.8, 0.05), m = num(r, 1900, 3600, 100), q = num(r, 0.8, 4, 0.1), e = num(r, 8, 20, 1), ws = num(r, 6000, 11000, 200),
          A = v * m * 8.34, C = both ? near(A * num(r, 0.15, 0.35, 0.01), 100) : 0, E = q * e * 8.34, t = num(r, 5, 14, 0.1), w = near(((A + C) / t - E) / (ws * 8.34), 0.001);
        if (w < 0.01) continue;
        var W = w * ws * 8.34, a = (A + C) / (W + E), s = [[(A + C) / W, 'The solids leaving in the effluent are missing. Add them to the wasted solids.'], [(A + C) / E, 'The wasted solids are missing. Add them to the effluent solids.']];
        if (both) s.push([A / (W + E), 'The clarifier solids are missing. The question says to count them.']);
        return { text: 'An aeration tank holds ' + f(v) + ' MG at an MLSS of ' + f(m) + ' mg/L. ' + (both ? 'The clarifiers hold another ' + f(C) + ' lb of solids. ' : '') + 'The plant wastes ' + f(w) + ' MGD of sludge at ' + f(ws) + ' mg/L. Effluent flow is ' + f(q) + ' MGD with ' + e + ' mg/L TSS. Counting ' + (both ? 'both aeration tank and clarifier solids' : 'aeration tank solids only') + ', what is the MCRT in days?', unit: 'days', ans: a,
          steps: ['In the aeration tank: ' + f(v) + ' × ' + f(m) + ' × 8.34 = ' + f(A, 0) + ' lb'].concat(both ? ['Add the clarifiers: ' + f(A, 0) + ' + ' + f(C) + ' = ' + f(A + C, 0) + ' lb'] : []).concat(['Wasted: ' + f(w) + ' × ' + f(ws) + ' × 8.34 = ' + f(W, 0) + ' lb/day', 'Effluent: ' + f(q) + ' × ' + e + ' × 8.34 = ' + f(E, 0) + ' lb/day', f(A + C, 0) + ' ÷ (' + f(W, 0) + ' + ' + f(E, 0) + ') = ' + show(a) + ' days']),
          slips: s };
      }
    } },
    vsr: { topic: 'vsr', name: 'volatile solids reduction', formula: 'reduction = (in − out) ÷ (in − in × out) × 100, with both as decimals', make: function (r) {
      var i = num(r, 64, 80, 1), o = num(r, 46, 62, 1), x = i / 100, y = o / 100, a = (x - y) / (x - x * y) * 100;
      return { text: 'Sludge going into a digester is ' + i + '% volatile. Digested sludge is ' + o + '% volatile. What is the percent volatile solids reduction?', unit: '%', ans: a, bad: a < 38 || a > 65,
        steps: ['On top: ' + x + ' − ' + y + ' = ' + f(x - y), 'On the bottom: ' + x + ' − (' + x + ' × ' + y + ') = ' + f(x - x * y), f(x - y) + ' ÷ ' + f(x - x * y) + ' × 100 = ' + show(a) + ' %'],
        slips: [[(x - y) / x * 100, 'That is the simple percent removal formula. Digestion shrinks the total solids too, so the bottom of the formula is different.'], [i - o, 'You only subtracted the two percentages. Use the full formula.'], [a / 100, 'That is the decimal. Multiply by 100 for a percent.']] };
    } }
  };

  var TOPICS = {
    units: 'Unit conversions', volume: 'Tank volumes', detention: 'Detention time', pounds: 'Pounds formula', removal: 'Percent and pounds removed',
    surface: 'Surface overflow rate', weir: 'Weir overflow rate', fm: 'F/M ratio', svi: 'Sludge volume index', pressure: 'Feet and psi', power: 'Pump horsepower',
    mcrt: 'MCRT', vsr: 'Volatile solids reduction'
  };

  function apart(x, y, tol) { return Math.abs(x - y) > tol * Math.max(Math.abs(x), Math.abs(y)); }

  function make(type, r) {
    r = r || Math.random;
    for (var i = 0; i < 400; i++) {
      var p = T[type].make(r);
      var ok = isFinite(p.ans) && p.ans > 0 && !p.bad;
      for (var a = 0; ok && a < p.slips.length; a++) {
        if (!apart(p.slips[a][0], p.ans, 0.08)) ok = false;
        for (var b = 0; ok && b < a; b++) if (!apart(p.slips[a][0], p.slips[b][0], 0.03)) ok = false;
      }
      if (ok) {
        p.type = type; p.topic = T[type].topic; p.name = T[type].name; p.formula = T[type].formula;
        return p;
      }
    }
    throw new Error('could not make ' + type);
  }

  function parse(s) {
    var t = String(s).replace(/,/g, '').trim(), q = t.match(/^(?:(\d+)\s+)?(\d+)\s*\/\s*(\d+)/);
    if (q) return +q[3] ? String(Number(((+q[1] || 0) + q[2] / q[3]).toFixed(6))) : null;
    var m = t.replace(/\s/g, '').match(/^[-+]?(\d+\.?\d*|\.\d+)(e[-+]?\d+)?/i);
    return m ? (m[2] ? String(Number(m[0])) : m[0]) : null;
  }
  function sig(t) { return t.replace(/^[-+]/, '').replace('.', '').replace(/^0+/, '').length; }

  /* Right within 1%, or right to the decimals typed if at least two figures were given. */
  function matches(t, v) {
    var u = parseFloat(t), dec = (t.split('.')[1] || '').length;
    if (Math.abs(u - v) <= 0.01 * Math.abs(v)) return true;
    return t.indexOf('.') > -1 && sig(t) >= 2 && Math.abs(u - v) <= 0.5 * Math.pow(10, -dec) + 1e-9;
  }
  function judge(p, input) {
    var t = parse(input);
    if (t === null) return { state: 'empty' };
    if (matches(t, p.ans)) return { state: 'right' };
    /* Correctly rounded, but to too few figures to tell from a slip: ask for one more, and do not count the try. */
    var d = (t.split('.')[1] || '').length;
    if (parseFloat(t) > 0 && Math.abs(parseFloat(t) - p.ans) <= 0.5 * Math.pow(10, -d) + 1e-9) return { state: 'round' };
    for (var i = 0; i < p.slips.length; i++) if (matches(t, p.slips[i][0])) return { state: 'slip', slip: p.slips[i][1], index: i };
    var u = parseFloat(t);
    if (u > 0) {
      var e = Math.log(u / p.ans) / Math.LN10, k = Math.round(e);
      if (k !== 0 && Math.abs(k) <= 7 && Math.abs(u / Math.pow(10, k) - p.ans) <= 0.01 * p.ans) return { state: 'slip', slip: RIGHT_DIGITS, index: 'decimal' };
      if (Math.abs(u - p.ans) <= 0.05 * p.ans) return { state: 'close', slip: 'Very close. You probably rounded too early. Keep the extra digits until the last step.' };
    }
    return { state: 'wrong' };
  }

  return { rng: rng, num: num, near: near, pick: pick, types: T, topics: TOPICS, make: make, judge: judge, show: show, f: f, parse: parse,
    check: ['gpm_mgd', 'cf_gal', 'vol_circ', 'det_circ', 'lb_day', 'lb_tank', 'rem_pct', 'sor_circ', 'wor_circ', 'fm', 'svi', 'ft_psi'],
    days: [
      { n: 1, title: 'Units', types: ['gpm_mgd', 'mgd_gpm', 'cf_gal', 'gal_lb', 'gpm_mgd', 'cf_gal'], topics: ['units'] },
      { n: 2, title: 'Tank volumes', types: ['vol_rect', 'vol_circ', 'vol_circ', 'vol_rect', 'vol_circ', 'vol_circ'], topics: ['volume'] },
      { n: 3, title: 'Detention time', types: ['det_hr', 'det_hr', 'fill_min', 'det_circ', 'fill_min', 'det_circ'], topics: ['detention'] },
      { n: 4, title: 'The pounds formula', types: ['lb_day', 'lb_day', 'lb_tank', 'lb_day_gpm', 'rem_pct', 'rem_lb'], topics: ['pounds', 'removal'] },
      { n: 5, title: 'Surface and weir rates', types: ['sor_circ', 'sor_rect', 'wor_circ', 'sor_circ', 'wor_circ', 'sor_rect'], topics: ['surface', 'weir'] },
      { n: 6, title: 'F/M and SVI', types: ['svi', 'fm', 'svi', 'fm', 'fm_vs', 'fm_vs'], topics: ['fm', 'svi'] },
      { n: 7, title: 'Pressure and pumps', types: ['ft_psi', 'psi_ft', 'whp', 'bhp', 'ft_psi', 'bhp'], topics: ['pressure', 'power'] }
    ] };
});
