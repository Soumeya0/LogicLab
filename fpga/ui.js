// fpga/ui.js – draws the LUT on the page: 4 switches, an LED, and a clickable truth table.
// It uses lutOutput() and the tables from lut.js.

(function () {
  const root = document.getElementById('fpga-workspace');
  if (!root) return;

  root.classList.add('has-ui');
  root.replaceChildren();                       // remove the placeholder text

  // ----- State: the 16 output bits, and the 4 input switches -----
  let table = and4.slice();                     // copy of the AND table, so we can edit it
  const inputs = [0, 0, 0, 0];                  // a, b, c, d
  const flipFlop = createDFlipFlop();           // the D flip-flop after the LUT
  let registered = false;                       // false: output = LUT. true: output = Q
  const NAMES = ['a', 'b', 'c', 'd'];

  const presets = {
    AND:  and4,
    OR:   or4,
    XOR:  xor4,
    NAND: and4.map(bit => 1 - bit)              // NAND is the opposite of AND
  };

  // ----- Small helper to build page elements -----
  function make(tag, className, text) {
    const node = document.createElement(tag);
    if (className) node.className = className;
    if (text !== undefined) node.textContent = text;
    return node;
  }

  // ----- Title -----
  root.append(make('h3', 'lut-title', '4-input LUT'));
  root.append(make('p', 'lut-hint',
    'Click the switches to change the inputs. Click a value in the Out column to edit the truth table.'));

  // ----- Switches and LED -----
  const top = make('div', 'lut-top');
  const switchBox = make('div', 'lut-switches');
  const switchButtons = [];

  NAMES.forEach((name, i) => {
    const wrap = make('div', 'lut-switch');
    wrap.append(make('span', 'lut-switch-name', name));
    const btn = make('button', 'lut-switch-btn');
    btn.type = 'button';
    btn.addEventListener('click', () => {
      inputs[i] = 1 - inputs[i];                // flip 0 to 1, or 1 to 0
      refresh();
    });
    wrap.append(btn);
    switchBox.append(wrap);
    switchButtons.push(btn);
  });

  const ledWrap = make('div', 'lut-led-wrap');
  const led = make('div', 'lut-led');
  const ledText = make('span', 'lut-led-text');
  ledWrap.append(make('span', 'lut-switch-name', 'out'), led, ledText);

  top.append(switchBox, ledWrap);
  root.append(top);

  // ----- Diagram (drawn by diagram.js). Clicking a pin flips that input -----
  const diagramWrap = make('div', 'lut-diagram-wrap');
  root.append(diagramWrap);
  const diagram = createLutDiagram(diagramWrap, {
    onInputClick: i => { inputs[i] = 1 - inputs[i]; refresh(); },
    onClock: tick,
    onToggleMode: toggleMode
  });

  // ----- Flip-flop controls -----
  const ffBox = make('div', 'lut-presets');
  ffBox.append(make('span', 'lut-label', 'Flip-flop:'));
  const modeBtn = make('button', 'lut-preset-btn');
  modeBtn.type = 'button';
  modeBtn.addEventListener('click', toggleMode);
  const clockBtn = make('button', 'lut-preset-btn', 'Clock \u2191');
  clockBtn.type = 'button';
  clockBtn.addEventListener('click', tick);
  const resetBtn = make('button', 'lut-preset-btn', 'Reset Q');
  resetBtn.type = 'button';
  resetBtn.addEventListener('click', () => { flipFlop.reset(); refresh(); });
  const ffReadout = make('span', 'lut-readout');
  ffBox.append(modeBtn, clockBtn, resetBtn, ffReadout);
  root.append(ffBox);

  // The clock ticks: Q copies D, where D is the LUT result right now
  function tick() {
    flipFlop.clock(currentLutOutput());
    diagram.pulse();
    refresh();
  }
  function toggleMode() {
    registered = !registered;
    refresh();
  }
  function currentLutOutput() {
    return lutOutput(table, inputs[0], inputs[1], inputs[2], inputs[3]);
  }

  // ----- Preset buttons -----
  const presetBox = make('div', 'lut-presets');
  presetBox.append(make('span', 'lut-label', 'Fill table with:'));
  Object.keys(presets).forEach(name => {
    const btn = make('button', 'lut-preset-btn', name);
    btn.type = 'button';
    btn.addEventListener('click', () => {
      table = presets[name].slice();
      refresh();
    });
    presetBox.append(btn);
  });
  root.append(presetBox);

  // ----- Truth table -----
  const tableEl = make('table', 'lut-table');
  const headRow = make('tr');
  ['#', 'a', 'b', 'c', 'd', 'Out'].forEach(label => headRow.append(make('th', '', label)));
  const thead = make('thead');
  thead.append(headRow);
  tableEl.append(thead);

  const tbody = make('tbody');
  const rows = [];
  const outButtons = [];

  for (let i = 0; i < 16; i++) {
    const tr = make('tr');
    tr.append(make('td', 'lut-index', String(i)));
    // The bits of i, from the 8's place down to the 1's place
    [(i >> 3) & 1, (i >> 2) & 1, (i >> 1) & 1, i & 1].forEach(bit => {
      tr.append(make('td', '', String(bit)));
    });
    const td = make('td');
    const outBtn = make('button', 'lut-out-btn');
    outBtn.type = 'button';
    outBtn.addEventListener('click', () => {
      table[i] = 1 - table[i];
      refresh();
    });
    td.append(outBtn);
    tr.append(td);
    tbody.append(tr);
    rows.push(tr);
    outButtons.push(outBtn);
  }
  tableEl.append(tbody);

  const tableWrap = make('div', 'lut-table-wrap');
  tableWrap.append(tableEl);
  root.append(tableWrap);

  // ----- Redraw everything from the current state -----
  function refresh() {
    const position = inputs[0] * 8 + inputs[1] * 4 + inputs[2] * 2 + inputs[3];
    const lutOut = currentLutOutput();                        // what the LUT says right now (this is D)
    const q = flipFlop.getQ();                                // what the flip-flop has stored
    const output = cellOutput(lutOut, q, registered);         // what the cell sends out

    switchButtons.forEach((btn, i) => {
      btn.textContent = inputs[i];
      btn.classList.toggle('on', inputs[i] === 1);
      btn.setAttribute('aria-pressed', String(inputs[i] === 1));
      btn.setAttribute('aria-label', 'Input ' + NAMES[i] + ' is ' + inputs[i]);
    });

    led.classList.toggle('on', output === 1);
    ledText.textContent = output;

    modeBtn.textContent = registered ? 'Output: registered (Q)' : 'Output: direct (LUT)';
    ffReadout.textContent = 'D = ' + lutOut + '   Q = ' + q;

    diagram.update({ inputs: inputs, table: table, position: position, lutOut: lutOut, q: q, registered: registered, output: output });

    rows.forEach((tr, i) => tr.classList.toggle('active', i === position));
    outButtons.forEach((btn, i) => {
      btn.textContent = table[i];
      btn.classList.toggle('on', table[i] === 1);
      btn.setAttribute('aria-label', 'Output for row ' + i + ' is ' + table[i] + '. Click to flip.');
    });
  }

  refresh();
})();