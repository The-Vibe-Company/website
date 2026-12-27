/** The ink inlay follows the wing mark on the original 488 × 672 cutout.
 * Rasterize once, then sample in head space so the stripes wrap as it turns. */
export function faceInlay() {
  const mask = document.createElement("canvas");
  mask.width = mask.height = 768;
  const ctx = mask.getContext("2d");
  if (!ctx) throw new Error("No mask canvas");
  ctx.scale(mask.width / 488, mask.height / 400);
  ctx.fillStyle = "white";
  ctx.fill(new Path2D(`
    M 0 310 L 59 310 C 54 201 78 157 128 146
    C 130 134 120 127 99 134 C 85 140 95 112 119 112
    C 158 110 163 158 193 183 C 176 117 155 79 105 99
    C 85 107 114 66 152 77 C 207 90 215 167 229 216
    Q 233 231 250 227 C 231 147 214 36 117 70
    C 155 22 219 53 239 101 Q 252 132 263 176
    C 285 92 324 55 378 87 Q 396 102 380 99
    C 320 78 299 143 282 200 C 310 144 337 107 366 113
    C 388 114 403 140 384 135 Q 356 127 353 146
    C 408 158 435 226 426 310 L 488 310 V 400 H 0 Z
    M 255 88 Q 292 21 372 63 Q 303 43 266 113 Z
  `));
  ctx.fillStyle = "black";
  for (const x of [145, 341]) {
    ctx.fill(new Path2D(`M ${x - 18} 176 c -4 -13 38 -14 37 -2 q 0 4 -5 2 q -13 -5 -29 1 Z`));
  }
  ctx.fill(new Path2D("M 210 312 Q 244 330 278 312 C 266 344 223 344 210 312"));
  return mask;
}

// One sphere, reshaped and articulated per part. Coordinates use the cutout's
// pixels, +y down, +z towards the viewer. The extra width accommodates a wave.
export const vertex = `#version 300 es
uniform vec3 center, radius, angles;
uniform int part;
out vec3 normal, local;
mat2 turn(float a) { return mat2(cos(a), sin(a), -sin(a), cos(a)); }

void main() {
  float lon = float(gl_VertexID % 65) * (6.2831853 / 64.);
  float lat = float(gl_VertexID / 65) * (3.14159265 / 40.);
  vec3 unit = vec3(cos(lon) * sin(lat), -cos(lat), sin(lon) * sin(lat));
  local = unit * radius;
  normal = unit / radius;
  // Fuller cheeks and a flattened chin. Transform the normal by the
  // inverse transpose of the same deformation.
  if (part == 0 && unit.y > 0.) {
    float scale = 1. + 0.26 * unit.y * unit.y;
    normal.y -= dot(normal.xz, local.xz) * 0.52 * unit.y / (radius.y * scale);
    normal.xz /= scale;
    local.xz *= scale;
  }
  vec3 p = local;
  p.zx = turn(angles.x) * p.zx;
  normal.zx = turn(angles.x) * normal.zx;
  p.zy = turn(angles.y) * p.zy;
  normal.zy = turn(angles.y) * normal.zy;
  p.xy = turn(angles.z) * p.xy;
  normal.xy = turn(angles.z) * normal.xy;
  p += center;
  gl_Position = vec4(p.x / 320., 1. - p.y / 336., -p.z / 400., 1.);
}`;

export const fragment = `#version 300 es
precision highp float;
precision highp int;
uniform sampler2D inlay;
uniform int part;
uniform vec2 gaze;
uniform float blink;
in vec3 normal, local;
out vec4 color;

const vec3 amber = vec3(1., .42, .065);
const vec3 ivory = vec3(1., .966, .92);
float disc(float d) { return 1. - smoothstep(.98, 1.02, d); }

vec3 glassEye(vec2 p, vec3 base) {
  float side = sign(p.x);
  vec2 q = p - vec2(side * 96., 49.);
  q.y -= .002 * q.x * q.x * blink;
  float height = 1. - .94 * blink;
  q.y /= height;
  float socket = length(q / vec2(50., 57.));
  base *= 1. - .19 * (1.-smoothstep(.95,1.18,socket)) * height;
  vec3 white = ivory * (.99 - .38 * smoothstep(.66, 1., socket) * smoothstep(-8.,55.,-q.y));
  white = mix(white, vec3(.04,.023,.02), smoothstep(.89,.94,socket) * smoothstep(-24.,14.,-q.y));
  vec2 uv = (q + vec2(side * 6., -4.) - gaze * vec2(8.,5.)) / vec2(40.,51.);
  float r = length(uv);
  vec3 iris = vec3(.027,.018,.016) + .11 * max(0.,-uv.y);
  float arc = abs(length(uv * vec2(1.09,1.23)) - .94);
  iris += (amber * exp(-arc * 9.) * 1.55 + ivory * (1.-smoothstep(.028,.088,arc))) * smoothstep(-.1,.24,uv.y);
  iris += amber * .54 * pow(clamp(uv.y,0.,1.),3.);
  vec2 sparkle = uv - vec2(.32,-.55) + gaze * .14;
  sparkle.x -= .54 * sparkle.y;
  float highlight = min(length(sparkle * vec2(5.,6.)), length((uv + vec2(.72,.1)) * 8.));
  iris += ivory * (1. - smoothstep(.8,1.09,highlight) + .55 * exp(-highlight * 1.55));
  vec3 eye = mix(white,iris,disc(r));
  return mix(base, mix(vec3(.05),eye,smoothstep(.12,.45,height)), disc(socket));
}

void main() {
  vec3 n = normalize(normal);
  vec3 view = vec3(0.,0.,1.);
  vec3 reflection = reflect(-view,n);
  float light = dot(n, normalize(vec3(.45,-.86,.68)));
  float edge = 1. - max(0.,n.z);
  float paper = 1.;
  float shade = 1.;
  vec3 detail = vec3(0.);
  if (part == 0) {
    vec2 uv = (local.xy + vec2(244.,206.)) / vec2(488.,400.);
    paper = texture(inlay,uv).r;
    float bevel = texture(inlay,uv + vec2(0.,.005)).r - paper;
    detail += bevel * .25;
  } else if (part == 1) {
    float bib = local.y - 44. + abs(local.x) * 1.78;
    paper = 1. - smoothstep(-1.,1.,bib) + smoothstep(97.,100.,local.y + .0048*local.x*local.x);
    shade = .54 + .46 * smoothstep(-97.,-47.,local.y);
  } else if (part == 2) {
    paper = smoothstep(13.,16.,local.y + .045*local.x*local.x);
    shade = .77 + .23 * smoothstep(-45.,48.,local.y);
  }
  vec3 enamel = ivory * (.82 + .19 * light + .035 * edge);
  vec3 ink = vec3(.017,.015,.017) + .045 * max(light,0.);
  vec3 paint = mix(ink, enamel, paper);
  // Two rectangular studio softboxes, a warm bounce and a narrow backlight.
  vec2 box = abs(reflection.xy - vec2(.62,-.54));
  float key = max(box.x * 5.,box.y * 10.);
  paint += vec3(.84,.93,1.) * (exp(-key * 1.35) * .45 + .24 * (1.-smoothstep(.6,1.25,key))) * smoothstep(-.1,.3,reflection.z);
  paint += vec3(1.,.79,.65) * .38 * exp(-14. * length(reflection.xy + vec2(.87,.41)));
  paint += vec3(.36,.43,.5) * pow(max(0.,dot(reflection,normalize(vec3(.94,-.5,-.35)))),24.) * .62;
  paint += vec3(1.,.94,.87) * .15 * exp(-12. * abs(n.y + .82)) * smoothstep(.2,.8,n.z);
  paint = (paint + detail) * shade;
  if (part == 0 && abs(abs(local.x)-96.) < 62. && abs(local.y-49.) < 70.) {
    paint = glassEye(local.xy, paint);
  }
  paint += amber * (.39 * pow(edge,3.) + 3.4 * pow(edge,11.));
  paint += ivory * pow(edge,18.);
  color = vec4(paint,1.);
}`;
