// fpga/diagram.js – draws one logic cell as a diagram (SVG) that updates live.
//
//   a,b,c,d --> [ LUT ] --> D [ D flip-flop ] Q --> [ MUX ] --> out
//                       \---------------------------> [ MUX ]
//                                       clock --^
//
// Usage:  const diagram = createLutDiagram(parentElement, { onInputClick, onClock, onToggleMode });
//         diagram.update({ inputs, table, position, lutOut, q, registered, output });
//         diagram.pulse();     // flashes the clock when it ticks

function createLutDiagram(parent, handlers) {
  const NS = 'http://www.w3.org/2000/svg';
  const NAMES = ['a', 'b', 'c', 'd'];
  const WEIGHTS = [8, 4, 2, 1];

  // Layout numbers (the drawing is 800 wide and 360 tall)
  const BOX = { x: 200, y: 16, w: 240, h: 320 };      // the LUT
  const CELL = { x: 352, y: 48, w: 50, h: 16 };       // the 16 stored bits
  const LUT_OUT_Y = 176;
  const INPUT_Y = [78, 138, 198, 258];
  const FF = { x: 500, y: 130, w: 80, h: 110 };       // the flip-flop
  const MUX = { x: 630, y: 136, w: 26, h: 84 };       // the output choice

  function svg(tag, attrs, text) {
    const node = document.createElementNS(NS, tag);
    for (const key in attrs) node.setAttribute(key, attrs[key]);
    if (text !== undefined) node.textContent = text;
    return node;
  }

  function clickable(group, action) {
    group.addEventListener('click', action);
    group.addEventListener('keydown', e => {
      if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); action(); }
    });
  }

  const root = svg('svg', {
    viewBox: '0 0 800 360',
    class: 'lut-diagram',
    role: 'img',
    'aria-label': 'Logic cell diagram'
  });

  // ================= The LUT =================
  root.append(svg('rect', { class: 'dg-box', x: BOX.x, y: BOX.y, width: BOX.w, height: BOX.h, rx: 12 }));
  root.append(svg('text', { class: 'dg-title', x: 212, y: 40 }, 'LUT4'));
  root.append(svg('text', { class: 'dg-small', x: 212, y: 130 }, 'position'));
  const posText = svg('text', { class: 'dg-big', x: 212, y: 172 }, '0');
  root.append(posText);
  root.append(svg('text', { class: 'dg-small', x: 212, y: 196 }, '8a + 4b + 2c + d'));

  const cellRects = [];
  const cellTexts = [];
  for (let i = 0; i < 16; i++) {
    const y = CELL.y + i * CELL.h;
    root.append(svg('text', { class: 'dg-index', x: CELL.x - 8, y: y + 12 }, String(i)));
    const rect = svg('rect', { class: 'dg-cell', x: CELL.x, y: y, width: CELL.w, height: CELL.h });
    const text = svg('text', { class: 'dg-bit', x: CELL.x + CELL.w / 2, y: y + 12 }, '0');
    root.append(rect, text);
    cellRects.push(rect);
    cellTexts.push(text);
  }

  const pick = svg('path', { class: 'dg-wire', d: '' });          // selected bit -> LUT output
  root.append(pick);

  // ================= LUT output, D wire and bypass wire =================
  const lutWire = svg('line', { class: 'dg-wire', x1: BOX.x + BOX.w, y1: LUT_OUT_Y, x2: 470, y2: LUT_OUT_Y });
  const dWire = svg('path', { class: 'dg-wire', d: 'M 470 176 V 160 H ' + FF.x });
  const bypassWire = svg('path', { class: 'dg-wire', d: 'M 470 176 V 104 H 612 V 156 H ' + MUX.x });
  const junction = svg('circle', { class: 'dg-junction', cx: 470, cy: LUT_OUT_Y, r: 4 });
  root.append(lutWire, dWire, bypassWire, junction);

  // ================= The D flip-flop =================
  root.append(svg('rect', { class: 'dg-ff', x: FF.x, y: FF.y, width: FF.w, height: FF.h, rx: 8 }));
  root.append(svg('text', { class: 'dg-small', x: FF.x + 8, y: 164 }, 'D'));
  root.append(svg('text', { class: 'dg-small dg-end', x: FF.x + FF.w - 8, y: 214 }, 'Q'));
  root.append(svg('text', { class: 'dg-small dg-center', x: FF.x + FF.w / 2, y: FF.y + FF.h + 18 }, 'D flip-flop'));
  const qText = svg('text', { class: 'dg-big dg-center', x: FF.x + FF.w / 2, y: 196 }, '0');
  root.append(qText);
  // small triangle that marks the clock input
  const cx = FF.x + FF.w / 2;
  root.append(svg('polygon', { class: 'dg-clk-mark', points: (cx - 9) + ',' + (FF.y + FF.h) + ' ' + cx + ',' + (FF.y + FF.h - 10) + ' ' + (cx + 9) + ',' + (FF.y + FF.h) }));

  // Q wire to the MUX (bottom input)
  const qWire = svg('path', { class: 'dg-wire', d: 'M ' + (FF.x + FF.w) + ' 210 H 604 V 196 H ' + MUX.x });
  root.append(qWire);

  // ================= Clock pin =================
  const clkWire = svg('line', { class: 'dg-wire', x1: cx, y1: 302, x2: cx, y2: FF.y + FF.h });
  root.append(clkWire);
  const clkGroup = svg('g', { class: 'dg-pin dg-clk', tabindex: '0', role: 'button', 'aria-label': 'Clock. Click to tick.' });
  const clkCircle = svg('circle', { cx: cx, cy: 316, r: 14 });
  clkGroup.append(clkCircle, svg('text', { class: 'dg-pin-text', x: cx, y: 321 }, '\u2191'));
  clickable(clkGroup, () => { if (handlers && handlers.onClock) handlers.onClock(); });
  root.append(clkGroup);
  root.append(svg('text', { class: 'dg-small dg-center', x: cx, y: 348 }, 'clock'));

  // ================= MUX (the output choice) =================
  const muxGroup = svg('g', { class: 'dg-pin dg-mux', tabindex: '0', role: 'button' });
  muxGroup.append(svg('rect', { x: MUX.x, y: MUX.y, width: MUX.w, height: MUX.h, rx: 4 }));
  muxGroup.append(svg('text', { class: 'dg-small dg-center', x: MUX.x + MUX.w / 2, y: 182 }, 'MUX'));
  const muxLabel = svg('text', { class: 'dg-small dg-center', x: MUX.x + MUX.w / 2, y: MUX.y + MUX.h + 18 }, 'direct');
  muxGroup.append(muxLabel);
  clickable(muxGroup, () => { if (handlers && handlers.onToggleMode) handlers.onToggleMode(); });
  root.append(muxGroup);

  // ================= Output wire and LED =================
  const outWire = svg('line', { class: 'dg-wire', x1: MUX.x + MUX.w, y1: LUT_OUT_Y, x2: 728, y2: LUT_OUT_Y });
  const led = svg('circle', { class: 'dg-led', cx: 752, cy: LUT_OUT_Y, r: 22 });
  const ledText = svg('text', { class: 'dg-pin-text', x: 752, y: LUT_OUT_Y + 5 }, '0');
  root.append(outWire, led, ledText);
  root.append(svg('text', { class: 'dg-small dg-center', x: 752, y: LUT_OUT_Y + 44 }, 'out'));

  // ================= Input pins (click to flip) =================
  const inputWires = [];
  const pinCircles = [];
  const pinTexts = [];
  NAMES.forEach((name, i) => {
    const y = INPUT_Y[i];
    const wire = svg('line', { class: 'dg-wire', x1: 62, y1: y, x2: BOX.x, y2: y });
    root.append(wire);
    root.append(svg('text', { class: 'dg-small', x: 120, y: y - 8 }, 'weight ' + WEIGHTS[i]));
    root.append(svg('text', { class: 'dg-name', x: 14, y: y + 6 }, name));

    const group = svg('g', { class: 'dg-pin', tabindex: '0', role: 'button' });
    const circle = svg('circle', { cx: 48, cy: y, r: 14 });
    const text = svg('text', { class: 'dg-pin-text', x: 48, y: y + 5 }, '0');
    group.append(circle, text);
    clickable(group, () => { if (handlers && handlers.onInputClick) handlers.onInputClick(i); });
    root.append(group);

    inputWires.push(wire);
    pinCircles.push(circle);
    pinTexts.push(text);
  });

  parent.append(root);

  // ----- Redraw from the current state -----
  function update(s) {
    s.inputs.forEach((value, i) => {
      inputWires[i].classList.toggle('on', value === 1);
      pinCircles[i].classList.toggle('on', value === 1);
      pinTexts[i].textContent = value;
      pinTexts[i].parentNode.setAttribute('aria-label', 'Input ' + NAMES[i] + ' is ' + value + '. Click to flip.');
    });

    posText.textContent = s.position;
    for (let i = 0; i < 16; i++) {
      cellRects[i].classList.toggle('sel', i === s.position);
      cellTexts[i].classList.toggle('sel', i === s.position);
      cellTexts[i].textContent = s.table[i];
    }
    const cellY = CELL.y + s.position * CELL.h + CELL.h / 2;
    pick.setAttribute('d', 'M ' + (CELL.x + CELL.w) + ' ' + cellY + ' H 420 V ' + LUT_OUT_Y + ' H ' + (BOX.x + BOX.w));
    pick.classList.toggle('on', s.lutOut === 1);

    // LUT output, D input and bypass all carry the LUT result
    [lutWire, dWire, bypassWire].forEach(w => w.classList.toggle('on', s.lutOut === 1));
    junction.classList.toggle('on', s.lutOut === 1);
    bypassWire.classList.toggle('sel', !s.registered);

    // flip-flop
    qText.textContent = s.q;
    qText.classList.toggle('on', s.q === 1);
    qWire.classList.toggle('on', s.q === 1);
    qWire.classList.toggle('sel', s.registered);

    // mux and output
    muxLabel.textContent = s.registered ? 'registered' : 'direct';
    muxGroup.setAttribute('aria-label', 'Cell output is ' + (s.registered ? 'registered (Q)' : 'direct (LUT)') + '. Click to switch.');
    outWire.classList.toggle('on', s.output === 1);
    led.classList.toggle('on', s.output === 1);
    ledText.textContent = s.output;

    root.setAttribute('aria-label',
      'Logic cell diagram. Inputs a=' + s.inputs[0] + ', b=' + s.inputs[1] + ', c=' + s.inputs[2] + ', d=' + s.inputs[3] +
      '. LUT output ' + s.lutOut + '. Flip-flop Q is ' + s.q + '. Output mode ' + (s.registered ? 'registered' : 'direct') +
      '. Output is ' + s.output + '.');
  }

  // Flash the clock when it ticks
  function pulse() {
    clkCircle.classList.add('pulse');
    setTimeout(() => clkCircle.classList.remove('pulse'), 250);
  }

  return { update: update, pulse: pulse };
}