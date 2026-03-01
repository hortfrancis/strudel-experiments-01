/* Load Switch Angel's prebake */
await fetch(
  String.raw`https://raw.githubusercontent.com/switchangel/strudel-scripts/refs/heads/main/prebake.strudel`,
)
  .then((r) => r.text())
  .then((c) => eval(c));

/* From YouTube tutorial */

$: s("bd sd:1").fast(2).o(2);

const ld = note(irand(54).add(30).grab("c:c#:f").fast(16).rib(4, 2))
  .acidenv(0.396)
  .lpq(7)
  .lps(0.5)
  .unison(4)
  .dist("4.5:.4")
  .detune(rand)
  .wt(rand)
  .delay(0.3)
  .o(4)
  .s("wt_comp");

$: s("pulse!16").dec(tri.fast(4).mul(0.22)).fmtime(16, 64).o(6);

const bass = note("c2").sound("sawtooth").cutoff(400).decay(0.2).sustain(0.5);

$: pk(bass, ld, "<[0 _ _ 1]!3 [0 1]>");

$: s("hh:2");
