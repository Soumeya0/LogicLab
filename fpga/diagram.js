// fpga/diagram.js – draws the 4-input LUT as a diagram (SVG) that updates live.
//
//   inputs a,b,c,d  -->  [ LUT: 16 stored bits, one is selected ]  -->  output
//
// Usage:  const diagram = createLutDiagram(parentElement, onInputClick);
//         diagram.update(inputs, table, position, output);

function createLutDiagram(parent, onInputClick) {
  const NS = 'http://www.w3.org/2000/svg';
  const NAMES = ['a', 'b', 'c', 'd'];
  const WEIGHTS = [8, 4, 2, 1];

  // Layout numbers (the drawing is 640 wide and 360 tall)
  const BOX = { x: 200, y: 16, w: 240, h: 320 };
  const CELL = { x: 352, y: 48, w: 50, h: 16 };
  const OUT_Y = 176;
  const INPUT_Y = [78, 138, 198, 258];

  // Small helper: make one SVG element with attributes and optional text
  function svg(tag, attrs, text) {
    const node = document.createElementNS(NS, tag);
    for (const key in attrs) node.setAttribute(key, attrs[key]);
    if (text !== undefined) node.textContent = text;
    return node;
  }

  const root = svg('svg', {
    viewBox: '0 0 640 360',
    class: 'lut-diagram',
    role: 'img',
    'aria-label': '4-input LUT diagram'
  });

  // ----- The LUT box and its labels -----
  root.append(svg('rect', { class: 'dg-box', x: BOX.x, y: BOX.y, width: BOX.w, height: BOX.h, rx: 12 }));
  root.append(svg('text', { class: 'dg-title', x: 212, y: 40 }, 'LUT4'));
  root.append(svg('text', { class: 'dg-small', x: 212, y: 130 }, 'position'));
  const posText = svg('text', { class: 'dg-big', x: 212, y: 172 }, '0');
  root.append(posText);
  root.append(svg('text', { class: 'dg-small', x: 212, y: 196 }, '8a + 4b + 2c + d'));

  // ----- The 16 stored bits -----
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

  // ----- Line from the selected bit to the output -----
  const pick = svg('path', { class: 'dg-wire', d: '' });
  root.append(pick);

  // ----- Output wire and LED -----
  const outWire = svg('line', { class: 'dg-wire', x1: BOX.x + BOX.w, y1: OUT_Y, x2: 572, y2: OUT_Y });
  const led = svg('circle', { class: 'dg-led', cx: 596, cy: OUT_Y, r: 22 });
  const ledText = svg('text', { class: 'dg-pin-text', x: 596, y: OUT_Y + 5 }, '0');
  root.append(outWire, led, ledText);
  root.append(svg('text', { class: 'dg-small dg-center', x: 596, y: OUT_Y + 44 }, 'out'));

  // ----- Input pins and wires (click a pin to flip it) -----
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
    function flip() { if (onInputClick) onInputClick(i); }
    group.addEventListener('click', flip);
    group.addEventListener('keydown', e => {
      if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); flip(); }
    });
    root.append(group);

    inputWires.push(wire);
    pinCircles.push(circle);
    pinTexts.push(text);
  });

  parent.append(root);

  // ----- Redraw from the current state -----
  function update(inputs, table, position, output) {
    inputs.forEach((value, i) => {
      inputWires[i].classList.toggle('on', value === 1);
      pinCircles[i].classList.toggle('on', value === 1);
      pinTexts[i].textContent = value;
      pinTexts[i].parentNode.setAttribute('aria-label', 'Input ' + NAMES[i] + ' is ' + value + '. Click to flip.');
    });

    posText.textContent = position;

    for (let i = 0; i < 16; i++) {
      cellRects[i].classList.toggle('sel', i === position);
      cellTexts[i].classList.toggle('sel', i === position);
      cellTexts[i].textContent = table[i];
    }

    // Draw the line from the selected cell, out of the box, to the output wire
    const cellY = CELL.y + position * CELL.h + CELL.h / 2;
    const right = CELL.x + CELL.w;
    pick.setAttribute('d', 'M ' + right + ' ' + cellY + ' H 420 V ' + OUT_Y + ' H ' + (BOX.x + BOX.w));
    pick.classList.toggle('on', output === 1);

    outWire.classList.toggle('on', output === 1);
    led.classList.toggle('on', output === 1);
    ledText.textContent = output;

    root.setAttribute('aria-label',
      'LUT diagram. Inputs a=' + inputs[0] + ', b=' + inputs[1] + ', c=' + inputs[2] + ', d=' + inputs[3] +
      '. Position ' + position + ' is selected. Output is ' + output + '.');
  }

  return { update: update };
}