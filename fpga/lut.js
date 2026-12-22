// fpga/lut.js – a 4-input lookup table (LUT)
//
// A LUT is just a truth table stored as a list (array) of 16 outputs.
// The 4 input bits (a, b, c, d) are read as a binary number, which tells us
// which entry of the list to return.
//
//   a is the "8's" bit, b is the "4's" bit, c is the "2's" bit, d is the "1's" bit
//   position = a*8 + b*4 + c*2 + d*1        (a number from 0 to 15)

function lutOutput(table, a, b, c, d) {
  const position = a * 8 + b * 4 + c * 2 + d * 1;
  return table[position];
}

// ---------- Example tables (16 entries each, position 0 first) ----------

// AND: output is 1 only when all four inputs are 1 (position 15)
const and4 = [0,0,0,0, 0,0,0,0, 0,0,0,0, 0,0,0,1];

// OR: output is 1 unless all four inputs are 0 (position 0)
const or4  = [0,1,1,1, 1,1,1,1, 1,1,1,1, 1,1,1,1];

// XOR: output is 1 when an odd number of inputs are 1
const xor4 = [0,1,1,0, 1,0,0,1, 1,0,0,1, 0,1,1,0];