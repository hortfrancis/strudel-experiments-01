// "Late Night Drive" – layered synth + drums
// Cmd+Enter to play, Cmd+. to stop

setcpm(75);

stack(
  // -- dreamy chord pad --
  note("<[e3,g3,b3] [c3,e3,a3] [d3,f#3,a3] [b2,d3,g3]>")
    .sound("sawtooth")
    .cutoff(sine.range(400, 1800).slow(8))
    .resonance(12)
    .gain(0.4)
    .room(0.7)
    .delay(0.3),

  // -- melody --
  note("e5 [b4 ~] g4 a4, [b4 d5] e5 ~ [g5 e5], ~ a4 [b4 g4] e4")
    .sound("triangle")
    .cutoff(1200)
    .decay(0.3)
    .sustain(0.4)
    .delay(0.5)
    .delaytime(0.375)
    .gain(0.5)
    .room(0.4),

  // -- bass --
  note("<e2 c2 d2 b1>")
    .sound("sawtooth")
    .cutoff(500)
    .resonance(8)
    .decay(0.15)
    .sustain(0.6)
    .gain(0.55),

  // -- drums --
  sound("bd ~ [~ bd] ~, ~ sd ~ sd, hh*8")
    .gain("0.9 0.9 0.9 0.9, 0.8 0.8 0.8 0.8, [0.4 0.7]*4")
    .room(0.1),
);
