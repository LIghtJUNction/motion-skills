"""Paint one dorsal wing in object space. All lengths are in half-spans."""
import sys
from pathlib import Path
import numpy as np
from scipy.interpolate import PchipInterpolator
from scipy.ndimage import gaussian_filter, map_coordinates

W, H = 1536, 2048
rng = np.random.default_rng(4711)
x = (np.arange(W, dtype='f') + .5)[None, :] * (1.2 / W)
y = (np.arange(H, dtype='f') + .5)[:, None] * (1.6 / H) - .8

def sat(a):
    return np.clip(a, 0, 1)

def noise(n):
    return map_coordinates(rng.standard_normal((n*4+3, n*3+3), dtype='f'),
                           np.mgrid[1:n*4+1:H*1j, 1:n*3+1:W*1j], order=1)

def edge(points, ribs, hind):
    # Describe each scallop in polar coordinates around the thorax.
    xx, yy = np.array(points).T
    angle = np.arctan2(yy, xx)
    f = PchipInterpolator(angle, np.hypot(xx, yy))
    a = np.arctan2(y, x)
    radius = np.hypot(x, y)
    contour = f(a.clip(angle.min(), angle.max())).astype('f')
    def ray(at):
        return np.interp(at, ribs, np.arange(len(ribs))).astype('f')
    sector = ray(a)
    ripple = np.sin(np.pi * sector)**2
    contour -= (.024 if hind else .011)*ripple
    contour += .0025*np.sin(91*a) + .0015*np.sin(201*a) + .0009*np.sin(659*a)
    if hind:
        contour += .095*np.exp(-((a+.962)/.039)**2)
    mask = (a >= angle.min()) & (a <= angle.max()) & (radius < contour)
    r = radius / contour
    vein = ray(a + .068*(1-r)*np.sin(3*a+1.2) + .044*np.sin(r*5)*(1-r))
    u = vein - np.floor(vein)
    # Veins fork at different depths around a long central cell.
    split = .37 + .115*np.cos(vein*2.9)
    d = np.minimum(u, 1-u)*radius
    fork = np.abs(u-.5+.14*np.sin(r*6+vein)) * radius + np.maximum(split-r,0)*1.4
    d = np.minimum(d, fork*1.95)
    cell = np.abs(np.hypot((x-.245)/.27,(y-x*(-.44 if hind else .40))/.088)-1)
    d = np.minimum(d,cell*.45)
    grain = noise(215)
    fleck = noise(64)
    tilt = .003*grain+.009*fleck
    v = r + .036*ripple + tilt
    base = sat(1-((v-.505)/.33)**6)*sat(6*x)
    lace = np.exp(-((v-.735+.08*np.sin(5*a))/.048)**2)
    sky = base*(.5+.27*np.sin(8*a+2*r)+.1*np.sin(35*a+5*r)+.11*fleck)
    streak = (.66+.29*np.sin(465*a+7*r+2*np.sin(30*a))+.14*grain)
    rim = sat((r-.848)*9)
    pigment = base*.59 + sky*.34 + lace*.52
    copper = sat(.66+.48*np.cos(a*5+r*5+1.2)+.1*fleck)
    if hind:
        copper = sat(copper*.28+.87*sat(2.6*(v-.45)))
    color = np.stack([.022+.125*pigment+1.43*lace*copper,
                      .033+pigment*(.91-.54*copper)+.32*lace,
                      .045+pigment*(1.35-1.19*copper)+.15*lace], axis=2)
    gold = np.array([1.85,.84,.24],dtype='f')
    frost = np.array([.67,1.28,1.36],dtype='f')
    # Black marginal band with two broken rows of reflective spots.
    spot = ((u-.5)/.29)**2 + ((v-.912)/.035)**2
    spots = sat(1.3-spot+grain*.28)+.6*sat(1-((v-.975)/.013)**2-((u-.5)/.35)**2)
    color += spots[...,None]*(frost if not hind else gold)
    color += (sat(1-abs(r-.996)*250)*(.18+.49*ripple))[...,None]*gold
    color += (np.exp(-((v-.804)/.025)**2)*(.26+streak*.35))[...,None]*gold
    color += (sat(.6-v)*.9*np.maximum(0,streak))[...,None]*frost
    color *= (.52+.57*streak)[...,None]
    # Low relief on both sides of each vein.
    color *= (1-.94*np.exp(-(d/.043)**2))[...,None]
    color += (.31*np.exp(-((d-.037)/.008)**2)*sat(1-r))[...,None]*gold
    # A dark pupil, brass halo and a pair of small, offset catchlights.
    cx,cy,rad = (.415,-.319,.116) if hind else (.778,.316,.119)
    ax,ay=(x-cx)/rad,(y-cy)/rad
    az = np.arctan2(ay,ax)
    q = np.hypot(ax,ay) + .019*np.cos(5*az)+.018*grain+.034*fleck
    ring = np.exp(-((q-.698)/.105)**2)*1.5 + .48*np.exp(-((q-.97)/.028)**2)
    color *= (1-.964*sat((1.24-q)*7))[...,None]
    color += (ring*(.73+.28*np.sin(az*3)+.18*streak))[...,None]*gold
    color += (.68*np.exp(-((q-.41)/.095)**2)*sat(-ay*2))[...,None]*frost
    color += (1.7*sat(1-((ax+.17)**2+(ay-.2)**2)*40))[...,None]*frost
    # Overlapping tilted scales and occasional bright mineral facets.
    row = np.floor((radius+.0014*np.sin(a*40))*182)
    scale = np.sin(a*(82+row*3.4)+row*2.55)
    shimmer = .64+.27*scale+.17*grain+.16*fleck+.24*rng.random(r.shape,dtype='f')
    color *= np.clip(shimmer,.08,2.2)[...,None]
    color += (sat((grain-1.17)*2.3)*(.17+rim)*(.25+lace+spots))[...,None]*gold
    return color, mask

def main(folder):
    hind, h = edge([(.025,-.181),(.12,-.403),(.23,-.548),(.37,-.61),
                    (.536,-.569),(.668,-.431),(.743,-.29),(.784,-.139),(.745,.002),(.57,.107)],
                   [-1.44,-1.23,-1.1,-.962,-.79,-.595,-.40,-.225,-.07,.135],True)
    fore, f = edge([(.144,-.039),(.416,-.069),(.655,-.058),(.819,.038),(.95,.235),
                    (1.032,.47),(1.044,.604),(1.011,.676),(.876,.666),(.53,.534),
                    (.237,.326),(.066,.142),(.014,.062)],
                   [-.29,-.096,.029,.179,.335,.458,.55,.65,.8,.97,1.37],False)
    rgb = np.where(f[...,None],fore,hind)
    tex = np.concatenate((rgb*(f|h)[...,None], (f|h)[...,None]),axis=2)
    # Store square-root radiance in a compact local texture. Build levels in linear light.
    tex = tex.astype('f')
    with (folder/'wing.bin').open('xb') as out:
        for level in range(9):
            np.round(255*np.sqrt(sat(tex/[4,4,4,1]))).astype('u1').tofile(out)
            if level<8:
                half = gaussian_filter(tex, (.89,.89,0),mode='nearest')
                tex = half.reshape(len(tex)//2,2,tex.shape[1]//2,2,4).mean((1,3))

if __name__ == '__main__':
    main(Path(sys.argv[1]))
