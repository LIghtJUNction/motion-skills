; Coiled Light — original material-led electronic score.
; Csound 6.18+. All synthesis runs in Csound; Python schedules and masters.
; Eight output channels carry four independently editable stereo stems.
sr = 48000
ksmps = 32
nchnls = 8
0dbfs = 1
seed 1209

gaAirL init 0
gaAirR init 0
gaHarmL init 0
gaHarmR init 0
gaPulseL init 0
gaPulseR init 0
gaGlassL init 0
gaGlassR init 0
giSine ftgen 0, 0, 65536, 10, 1

instr 1 ; Continuous air: three evolving bands, no repeated transition sweep.
  kEnv linseg 0, 1.8, 1, 27.7, 1, 3, .7, 3.5, 0
  kCentre expseg 180, 5, 390, 5, 520, 6, 940, 6, 1350, 5, 2200, 4, 650, 5, 110
  kMotion oscili .12, .071, giSine
  aWhiteL rand .7, .13
  aWhiteR rand .7, .79
  aPinkL pinkish aWhiteL, 1
  aPinkR pinkish aWhiteR, 1
  aBodyL reson aPinkL, kCentre, kCentre * .6, 1
  aBodyR reson aPinkR, kCentre * 1.07, kCentre * .65, 1
  aFloorL butterlp aPinkL, 110
  aFloorR butterlp aPinkR, 110
  aTopL butterhp aPinkL, 2500
  aTopR butterhp aPinkR, 2600
  aTopL butterlp aTopL, 6800
  aTopR butterlp aTopR, 6500
  gaAirL += (aBodyL * .046 + aFloorL * .08 + aTopL * .018) * kEnv * (.88 + kMotion)
  gaAirR += (aBodyR * .046 + aFloorR * .08 + aTopR * .018) * kEnv * (.88 - kMotion)
endin

instr 2 ; Warm bowed analogue harmonic layer with slow independent drift.
  iFreq = cpsmidinn(p4)
  iAmp = p5
  iPan = p6
  iColour = p7
  iAttack = min(1.3, p3 * .24)
  iRelease = min(2.3, p3 * .39)
  kEnv linseg 0, iAttack, 1, p3 - iAttack - iRelease, .82, iRelease, 0
  kVib oscili .0015, .23 + (p4 % 7) * .043, giSine
  kBreath oscili .12, .19 + (p4 % 5) * .021, giSine
  aOne vco2 .34, iFreq * (.9983 + kVib), 0
  aTwo vco2 .32, iFreq * (1.0021 - kVib * .7), 0
  aTri vco2 .28, iFreq * 1.0004, 12
  kCut linseg iColour * .65, iAttack, iColour, p3 - iAttack, iColour * .7
  aWarm moogladder aOne + aTwo + aTri, kCut * (1 + kBreath), .18
  aWarm butterhp aWarm, 105
  aWarm = tanh(aWarm * 1.35) * iAmp * kEnv
  aL, aR pan2 aWarm, iPan
  gaHarmL += aL
  gaHarmR += aR
endin

instr 3 ; Low tension pulse: band-limited body, a soft attack and a long release.
  iFreq = cpsmidinn(p4)
  kPitch expseg iFreq * 1.22, .085, iFreq, p3 - .085, iFreq * .997
  kEnv expseg .0001, .025, 1, .18, .58, p3 - .205, .0001
  aTriangle vco2 .6, kPitch, 12
  aFund oscili .5, kPitch, giSine
  aUpper vco2 .13, kPitch * 2.002, 0
  aLow moogladder aTriangle + aFund + aUpper, 205, .11
  aLow = tanh(aLow * 1.7) * p5 * kEnv
  gaPulseL += aLow * .7071
  gaPulseR += aLow * .7071
endin

instr 4 ; Struck microcrystal: coupled inharmonic modes, not a sampled chime.
  iFreq = cpsmidinn(p4)
  iAmp = p5
  iPan = p6
  iDecay = p7
  aHit mpulse .65, 0
  aExc butterlp aHit, 7000
  aM1 mode aExc, iFreq, iFreq * iDecay
  aM2 mode aExc, iFreq * 2.008, iFreq * iDecay * 1.15
  aM3 mode aExc, iFreq * 2.731, iFreq * iDecay * .72
  aM4 mode aExc, iFreq * 4.117, iFreq * iDecay * .53
  aM5 mode aExc, min(11000, iFreq * 5.43), iFreq * iDecay * .31
  aM6 mode aExc, min(12500, iFreq * 7.07), iFreq * iDecay * .17
  kEnv linseg 1, max(.01, p3 - .12), 1, .12, 0
  aGlass = (aM1 + aM2 * .54 + aM3 * .3 + aM4 * .19 + aM5 * .1 + aM6 * .05) * iAmp * kEnv
  aGlass butterhp aGlass, 220
  aL, aR pan2 aGlass, iPan
  gaGlassL += aL
  gaGlassR += aR
endin

instr 5 ; Surface friction: coloured excitation passed through a material body.
  iFreq = p4
  iAmp = p5
  kEnv linseg 0, p3 * .27, 1, p3 * .21, .68, p3 * .52, 0
  kF expseg iFreq, p3 * .6, iFreq * p7, p3 * .4, iFreq * .8
  aNoise rand .5, .345
  aPink pinkish aNoise, 1
  aM1 reson aPink, kF, kF * .12, 1
  aM2 reson aPink, kF * 1.89, kF * .23, 1
  aM3 reson aPink, kF * 3.17, kF * .4, 1
  aSig = tanh((aM1 + .4 * aM2 + .16 * aM3) * 2) * iAmp * kEnv
  kPan linseg p6, p3, 1 - p6
  aL, aR pan2 aSig, kPan
  gaGlassL += aL
  gaGlassR += aR
endin

instr 6 ; Dense, very small impulses make the surface granularity audible.
  iFreq = p4
  iAmp = p5
  kEnv linseg 0, p3 * .2, 1, p3 * .45, .75, p3 * .35, 0
  kDensity linseg p6, p3, p6 * .6
  aDustL dust2 1, kDensity
  aDustR dust2 1, kDensity * 1.17
  aL1 mode aDustL, iFreq, 100
  aL2 mode aDustL, iFreq * 1.71, 80
  aR1 mode aDustR, iFreq * 1.013, 95
  aR2 mode aDustR, iFreq * 2.17, 70
  aL butterhp (aL1 + aL2 * .4), 1500
  aR butterhp (aR1 + aR2 * .4), 1500
  gaGlassL += aL * iAmp * kEnv
  gaGlassR += aR * iAmp * kEnv
endin

instr 900 ; Independent spaces preserve editable stems and a mono-safe bass.
  aAirWL, aAirWR reverbsc gaAirL, gaAirR, .88, 5700, sr, .35
  aHarmWL, aHarmWR reverbsc gaHarmL, gaHarmR, .91, 5800, sr, .16
  aGlassWL, aGlassWR reverbsc gaGlassL, gaGlassR, .87, 8800, sr, .22
  aPulseWL, aPulseWR reverbsc gaPulseL * .07, gaPulseR * .07, .70, 1400, sr, .1
  kEnd linseg 1, 34, 1, 2, 0
  aAirL = (gaAirL * .8 + aAirWL * .5) * kEnd
  aAirR = (gaAirR * .8 + aAirWR * .5) * kEnd
  aHarmL = (gaHarmL * .85 + aHarmWL * .55) * kEnd
  aHarmR = (gaHarmR * .85 + aHarmWR * .55) * kEnd
  aPulseL = (gaPulseL + aPulseWL) * kEnd
  aPulseR = (gaPulseR + aPulseWR) * kEnd
  aGlassL = (gaGlassL * .55 + aGlassWL * .7) * kEnd
  aGlassR = (gaGlassR * .55 + aGlassWR * .7) * kEnd
  outch 1, aAirL, 2, aAirR, 3, aHarmL, 4, aHarmR, 5, aPulseL, 6, aPulseR, 7, aGlassL, 8, aGlassR
  clear gaAirL, gaAirR, gaHarmL, gaHarmR, gaPulseL, gaPulseR, gaGlassL, gaGlassR
endin
