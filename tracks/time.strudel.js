// "Time" by Pink Floyd – intro riff & verse approximation
// Cmd+Enter to play, Cmd+. to stop

setcpm(60);

// -- alarm clocks / ticking intro --
$: sound("hh*16").gain(0.3).delay(0.2).delaytime(0.125).room(0.3);

// -- tom roto-fills (iconic intro drums) --
$: note("~ [d3 c3] [a2 g2] ~").sound("triangle").decay(0.15).sustain(0).gain(0.7).room(0.5).slow(2);

// -- verse drums (straight rock beat) --
$: sound("bd ~ sd ~, hh*8").gain("0.9 0.9 0.9 0.9, [0.4 0.6]*4").room(0.15);

// -- bass line (F#m - A - E - F#m) --
$: note("<[f#2 f#2 f#2 f#2] [a2 a2 a2 a2] [e2 e2 e2 e2] [f#2 f#2 f#2 f#2]>")
  .sound("sawtooth")
  .cutoff(600)
  .resonance(6)
  .decay(0.2)
  .sustain(0.5)
  .gain(0.5);

// -- rhythm guitar (F#m - A - E - F#m) --
$: note("<[f#3,a3,c#4] [a3,c#4,e4] [e3,g#3,b3] [f#3,a3,c#4]>")
  .sound("sawtooth")
  .cutoff(sine.range(800, 2000).slow(16))
  .resonance(4)
  .gain(0.3)
  .room(0.4);

// -- lead melody (verse vocal line approximation) --
$: note(
  "~ [f#4 a4] [c#5 b4] a4, [f#4 e4] ~ [a4 b4] c#5, ~ [b4 a4] [f#4 e4] ~, [f#4 ~] [a4 b4] c#5 ~",
)
  .sound("triangle")
  .cutoff(1800)
  .decay(0.4)
  .sustain(0.3)
  .gain(0.45)
  .delay(0.4)
  .delaytime(0.25)
  .room(0.5);

// -- guitar solo hint (Gilmour-style bends in D dorian) --
$: note("~ ~ ~ ~, ~ ~ ~ ~, ~ ~ ~ ~, [d5 e5] [f5 a5] [g5 f5] [e5 d5]")
  .sound("square")
  .cutoff(sine.range(600, 3000).slow(4))
  .resonance(8)
  .decay(0.5)
  .sustain(0.4)
  .gain(0.35)
  .delay(0.5)
  .delaytime(0.375)
  .room(0.6);
