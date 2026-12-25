// fpga/flipflop.js – a D flip-flop, and the output choice of one logic cell.
//
// A D flip-flop remembers one bit. It has:
//   D   the input we want to store
//   CLK the clock
//   Q   the stored bit (the output)
// On each clock edge, Q takes the value that D has at that moment.
// Between clock edges, Q does NOT change, even if D changes.

function createDFlipFlop() {
  let q = 0;                       // the stored bit, starts at 0

  return {
    getQ() { return q; },
    clock(d) { q = d; },           // clock edge: Q copies D
    reset() { q = 0; }
  };
}

// One logic cell = LUT + flip-flop + a choice (a multiplexer) for the cell output:
//   registered = false  ->  the output is the LUT result straight away (combinational)
//   registered = true   ->  the output is Q, the stored bit (it updates on the clock)
function cellOutput(lutOut, q, registered) {
  return registered ? q : lutOut;
}