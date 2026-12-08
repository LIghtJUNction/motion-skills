precision highp float;

uniform vec2 uResolution;
uniform float uTime;
uniform float uMode;
uniform float uMorph;
uniform float uScale;
uniform float uTwist;
uniform float uExplode;
uniform float uPaper;

const float PI = 3.141592653589793;
mat3 objectRotation;
float objectScale;
float firstFold;
float organicFold;
float sliceAmount;
float phase;

mat3 rotateX(float a) {
  float c = cos(a), s = sin(a);
  return mat3(1.0,0.0,0.0, 0.0,c,s, 0.0,-s,c);
}
mat3 rotateY(float a) {
  float c = cos(a), s = sin(a);
  return mat3(c,0.0,-s, 0.0,1.0,0.0, s,0.0,c);
}
mat3 rotateZ(float a) {
  float c = cos(a), s = sin(a);
  return mat3(c,s,0.0, -s,c,0.0, 0.0,0.0,1.0);
}

// A rounded-square centreline, with a rotated, flattened section. The hole
// remains topologically continuous while the centreline acquires new freedoms.
float sculptureDistance(vec3 world) {
  vec3 p = objectRotation * world / objectScale;
  float cut = -10.0;
  if (sliceAmount > 0.001) {
    float period = 0.215 + 0.085 * sliceAmount;
    float band = floor(p.y / period + 0.5);
    float localY = p.y - band * period;
    p.y -= band * 0.085 * sliceAmount;
    p.z -= 0.045 * band * sliceAmount;
    cut = abs(localY) - 0.1075 + 0.006 * sliceAmount;
  }
  vec2 corner = abs(p.xy) - vec2(0.635);
  float square = length(max(corner, 0.0))
    + min(max(corner.x, corner.y), 0.0) - 0.225;
  if (firstFold < 0.001) {
    vec2 edge = abs(vec2(square,p.z)) - vec2(0.122,0.093);
    float body = length(max(edge,0.0)) + min(max(edge.x,edge.y),0.0) - 0.045;
    return max(body,cut) * objectScale * 0.66;
  }
  float a = atan(p.y,p.x);
  float radius = length(p.xy);
  float centre = mix(square, radius - 0.915, firstFold * 0.48);
  float lobes = 0.915 + 0.125 * cos(5.0*a + phase)
    + 0.047 * sin(3.0*a - 0.67*phase);
  centre = mix(centre, radius - lobes, organicFold);
  float fold = sin(2.0*a + phase);
  float depth = p.z - firstFold * (0.175*fold
    + 0.055*cos(3.0*a - phase)) * (1.0 + 0.22*uTwist);
  float turn = firstFold * (0.58 + 0.30*uTwist) * fold
    + organicFold * 0.32*cos(3.0*a + phase);
  float c = cos(turn), s = sin(turn);
  vec2 section = mat2(c,-s,s,c) * vec2(centre,depth);
  vec2 halfSection = mix(vec2(0.122,0.093), vec2(0.170,0.058), firstFold);
  halfSection.x += 0.018 * organicFold * sin(3.0*a + 0.4);
  vec2 edge = abs(section) - halfSection;
  float body = length(max(edge, 0.0))
    + min(max(edge.x, edge.y), 0.0) - 0.045;
  // This conservative step prevents the folded domain from skipping its skin.
  return max(body, cut) * objectScale * 0.66;
}

vec3 surfaceNormal(vec3 p) {
  vec2 e = vec2(0.0012*objectScale,-0.0012*objectScale);
  return normalize(e.xyy*sculptureDistance(p+e.xyy)
    + e.yyx*sculptureDistance(p+e.yyx)
    + e.yxy*sculptureDistance(p+e.yxy)
    + e.xxx*sculptureDistance(p+e.xxx));
}

vec2 sphereInterval(vec3 ro, vec3 rd, float radius) {
  float b = dot(ro,rd);
  float h = b*b-dot(ro,ro)+radius*radius;
  if (h < 0.0) return vec2(-1.0);
  h = sqrt(h);
  return vec2(-b-h,-b+h);
}

float hash21(vec2 p) {
  p = fract(p*vec2(123.34,456.21));
  p += dot(p,p+45.32);
  return fract(p.x*p.y);
}

vec3 studio(vec3 r, float paper) {
  vec3 base = mix(vec3(0.028,0.043,0.038),vec3(0.12,0.13,0.12),paper);
  float mainBox = pow(max(dot(r,normalize(vec3(-0.65,0.85,1.1))),0.0),19.0);
  float ribbon = pow(max(dot(r,normalize(vec3(0.75,0.18,0.9))),0.0),35.0);
  float longFill = pow(max(dot(r,normalize(vec3(-0.2,-0.7,0.7))),0.0),8.0);
  float plum = pow(max(dot(r,normalize(vec3(-0.85,-0.2,0.4))),0.0),11.0);
  base += mainBox*vec3(2.4,2.36,2.12);
  base += ribbon*vec3(0.58,0.77,0.34);
  base += longFill*vec3(0.20,0.25,0.24);
  base += plum*vec3(0.30,0.12,0.22);
  return base;
}

vec3 heatPalette(float v) {
  vec3 a=vec3(0.045,0.10,0.83);
  vec3 b=vec3(0.035,0.65,0.62);
  vec3 c=vec3(0.74,0.92,0.10);
  vec3 d=vec3(1.0,0.30,0.075);
  if (v < 0.34) return mix(a,b,v/0.34);
  if (v < 0.68) return mix(b,c,(v-0.34)/0.34);
  return mix(c,d,(v-0.68)/0.32);
}

void main() {
  vec2 uv=(gl_FragCoord.xy-0.5*uResolution)/uResolution.y;
  objectScale=max(uScale,0.15);
  firstFold=clamp(uMorph,0.0,1.0);
  organicFold=clamp(uMorph-1.0,0.0,1.0);
  sliceAmount=clamp(uExplode,0.0,1.0);
  phase=0.16*uTime;
  objectRotation=rotateZ(-0.13*sin(0.21*uTime)-0.10*firstFold)
    * rotateX(-0.29-0.11*sin(0.17*uTime))
    * rotateY(0.27*sin(0.19*uTime+0.4));
  float paper=clamp(uPaper,0.0,1.0);
  vec3 background=mix(vec3(0.063,0.082,0.075),vec3(0.933,0.918,0.886),paper);
  float vignette=exp(-3.0*dot(uv,uv));
  background += mix(0.010,-0.015,paper)*(1.0-vignette);

  vec3 ro=vec3(0.0,0.0,4.8);
  vec3 rd=normalize(vec3(uv,-1.39));
  vec2 bounds=sphereInterval(ro,rd,1.66*objectScale);
  if (bounds.x < 0.0) {
    gl_FragColor=vec4(background,1.0);
    return;
  }
  float travel=max(0.0,bounds.x);
  float hit=0.0;
  vec3 p=ro+rd*travel;
  for (int i=0;i<58;i++) {
    p=ro+rd*travel;
    float distance=sculptureDistance(p);
    if (distance < 0.0011*objectScale) { hit=1.0; break; }
    travel+=max(distance,0.00045);
    if (travel>bounds.y) break;
  }
  if (hit<0.5) {
    gl_FragColor=vec4(background,1.0);
    return;
  }
  vec3 n=surfaceNormal(p);
  vec3 local=objectRotation*p/objectScale;
  vec3 view=-rd;
  float facing=clamp(dot(n,view),0.0,1.0);
  float key=max(dot(n,normalize(vec3(-0.5,0.8,1.1))),0.0);
  float fill=max(dot(n,normalize(vec3(0.8,-0.25,0.65))),0.0);
  float fresnel=pow(1.0-facing,4.0);
  float ao=clamp(sculptureDistance(p+n*0.12*objectScale)
    /(0.12*objectScale*0.66),0.35,1.0);
  float cavity=mix(0.72,1.0,smoothstep(0.58,0.92,length(local.xy)));
  vec3 colour;

  if (uMode < 0.5) {
    vec3 reflected=studio(reflect(rd,n),paper);
    float hue=0.5+0.5*sin(3.2*facing+1.7*local.z+0.5*local.y);
    vec3 tint=mix(vec3(0.62,0.47,0.60),vec3(0.63,0.75,0.57),hue);
    vec3 diffuse=vec3(0.055,0.071,0.064)*(0.35+0.85*key+0.22*fill);
    colour=(diffuse+reflected*mix(tint,vec3(0.97),0.52))*ao*cavity;
    colour+=vec3(0.11,0.15,0.12)*fresnel;
    colour=colour/(1.0+colour*0.62);
    colour=pow(max(colour,0.0),vec3(0.80));
  } else if (uMode < 1.5) {
    float angle=atan(local.y,local.x);
    float ring=abs(sin(39.0*local.z+3.5*sin(angle*2.0)));
    float meridian=abs(sin(15.0*angle));
    float lines=1.0-smoothstep(0.035,0.10,min(ring,meridian));
    float silhouette=1.0-smoothstep(0.015,0.11,facing);
    vec3 under=mix(vec3(0.071,0.10,0.089),vec3(0.90,0.89,0.85),paper);
    vec3 ink=mix(vec3(0.83,0.89,0.70),vec3(0.10,0.16,0.13),paper);
    colour=mix(under,ink,max(lines*0.85,silhouette));
    colour*=0.80+0.20*key;
  } else if (uMode < 2.5) {
    float angle=atan(local.y,local.x);
    float field=clamp(0.5+0.21*sin(3.0*angle+phase)+0.20*n.y+0.18*local.z,0.0,0.999);
    float bands=floor(field*7.0)/6.0;
    colour=heatPalette(bands)*(0.70+0.30*key);
    float border=1.0-smoothstep(0.018,0.065,min(fract(field*7.0),1.0-fract(field*7.0)));
    colour=mix(colour,vec3(0.035,0.065,0.12),border*0.62);
  } else {
    // Screen-space stippling makes the volume an actual sparse representation;
    // unoccupied cells resolve to the background, including inside its silhouette.
    float pitch=max(2.2,uResolution.y/210.0);
    vec2 cell=floor(gl_FragCoord.xy/pitch);
    vec2 jitter=vec2(hash21(cell),hash21(cell+vec2(73.4,19.2)))-0.5;
    vec2 point=fract(gl_FragCoord.xy/pitch)-0.5-0.28*jitter;
    float light=0.18+0.58*key+0.16*fill+0.18*fresnel;
    float dotSize=mix(0.105,0.34,light);
    float dotShape=1.0-smoothstep(dotSize-0.055,dotSize+0.025,length(point));
    float density=step(hash21(cell+17.3),0.43+0.54*light);
    vec3 pointColour=mix(vec3(0.87,0.90,0.80),vec3(0.11,0.18,0.14),paper);
    float lime=step(0.965,hash21(cell+37.7));
    pointColour=mix(pointColour,vec3(0.70,0.86,0.28),lime);
    colour=mix(background,pointColour,dotShape*density);
  }
  gl_FragColor=vec4(clamp(colour,0.0,1.0),1.0);
}
