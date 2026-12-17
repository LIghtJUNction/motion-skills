# Source handles overlap. Keep exactly [0,60),[60,135),[135,210),[210,300),[300,480).
read ink type.mkv
cut letters ink 0 60
drop ink
read hills paper.mkv
cut flight hills 5 80
drop hills
read pixels dusk.mkv
cut skyline pixels 7 82
drop pixels
read print eye.mkv
cut look print 4 94
drop print
read silk fiber.mkv
cut return silk 10 190
drop silk
join reel letters flight skyline look return
audio reel score.wav
stats
write reel Motion-Skills.mp4
