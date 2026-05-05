/**
 * Shaders do organismo "Centro Nervoso".
 *
 * Vertex: simplex 3D → curl noise → displacement com modulação por
 * uMoodDisplace (preset) e uAudioRMS (mic ou LFO). Gera um vWorldPos e
 * vDisplaceMag para o fragment misturar cores iridescentes.
 *
 * Fragment: alpha radial suave + paleta tripla iridescente baseada em
 * displacement magnitude e uMoodHueShift. Fade por profundidade para
 * sensação de volume.
 *
 * Simplex noise 3D é a versão Ashima/IQ canônica (BSD-style, public-use).
 */

const SIMPLEX_3D = /* glsl */ `
  vec3 mod289(vec3 x) { return x - floor(x * (1.0 / 289.0)) * 289.0; }
  vec4 mod289(vec4 x) { return x - floor(x * (1.0 / 289.0)) * 289.0; }
  vec4 permute(vec4 x) { return mod289(((x * 34.0) + 1.0) * x); }
  vec4 taylorInvSqrt(vec4 r) { return 1.79284291400159 - 0.85373472095314 * r; }

  float snoise(vec3 v) {
    const vec2 C = vec2(1.0/6.0, 1.0/3.0);
    const vec4 D = vec4(0.0, 0.5, 1.0, 2.0);
    vec3 i  = floor(v + dot(v, C.yyy));
    vec3 x0 = v - i + dot(i, C.xxx);
    vec3 g = step(x0.yzx, x0.xyz);
    vec3 l = 1.0 - g;
    vec3 i1 = min(g.xyz, l.zxy);
    vec3 i2 = max(g.xyz, l.zxy);
    vec3 x1 = x0 - i1 + C.xxx;
    vec3 x2 = x0 - i2 + C.yyy;
    vec3 x3 = x0 - D.yyy;
    i = mod289(i);
    vec4 p = permute(permute(permute(
              i.z + vec4(0.0, i1.z, i2.z, 1.0))
            + i.y + vec4(0.0, i1.y, i2.y, 1.0))
            + i.x + vec4(0.0, i1.x, i2.x, 1.0));
    float n_ = 0.142857142857;
    vec3 ns = n_ * D.wyz - D.xzx;
    vec4 j = p - 49.0 * floor(p * ns.z * ns.z);
    vec4 x_ = floor(j * ns.z);
    vec4 y_ = floor(j - 7.0 * x_);
    vec4 x = x_ * ns.x + ns.yyyy;
    vec4 y = y_ * ns.x + ns.yyyy;
    vec4 h = 1.0 - abs(x) - abs(y);
    vec4 b0 = vec4(x.xy, y.xy);
    vec4 b1 = vec4(x.zw, y.zw);
    vec4 s0 = floor(b0) * 2.0 + 1.0;
    vec4 s1 = floor(b1) * 2.0 + 1.0;
    vec4 sh = -step(h, vec4(0.0));
    vec4 a0 = b0.xzyw + s0.xzyw * sh.xxyy;
    vec4 a1 = b1.xzyw + s1.xzyw * sh.zzww;
    vec3 p0 = vec3(a0.xy, h.x);
    vec3 p1 = vec3(a0.zw, h.y);
    vec3 p2 = vec3(a1.xy, h.z);
    vec3 p3 = vec3(a1.zw, h.w);
    vec4 norm = taylorInvSqrt(vec4(dot(p0,p0), dot(p1,p1), dot(p2,p2), dot(p3,p3)));
    p0 *= norm.x; p1 *= norm.y; p2 *= norm.z; p3 *= norm.w;
    vec4 m = max(0.6 - vec4(dot(x0,x0), dot(x1,x1), dot(x2,x2), dot(x3,x3)), 0.0);
    m = m * m;
    return 42.0 * dot(m * m, vec4(dot(p0,x0), dot(p1,x1), dot(p2,x2), dot(p3,x3)));
  }

  vec3 snoiseVec3(vec3 x) {
    return vec3(
      snoise(x),
      snoise(x + vec3(31.4, 0.0, 0.0)),
      snoise(x + vec3(0.0, 41.7, 0.0))
    );
  }

  vec3 curlNoise(vec3 p) {
    const float e = 0.1;
    vec3 dx = vec3(e, 0.0, 0.0);
    vec3 dy = vec3(0.0, e, 0.0);
    vec3 dz = vec3(0.0, 0.0, e);
    vec3 px0 = snoiseVec3(p - dx);
    vec3 px1 = snoiseVec3(p + dx);
    vec3 py0 = snoiseVec3(p - dy);
    vec3 py1 = snoiseVec3(p + dy);
    vec3 pz0 = snoiseVec3(p - dz);
    vec3 pz1 = snoiseVec3(p + dz);
    float x = py1.z - py0.z - pz1.y + pz0.y;
    float y = pz1.x - pz0.x - px1.z + px0.z;
    float z = px1.y - px0.y - py1.x + py0.x;
    return normalize(vec3(x, y, z) / (2.0 * e));
  }
`;

export const ORGANISM_VERTEX_SHADER = /* glsl */ `
  uniform float uTime;
  uniform float uMoodSpeed;
  uniform float uMoodDisplace;
  uniform float uMoodDensity;
  uniform float uAudioRMS;
  uniform float uActiveCluster; // 0..3 — usado em ATO 2 (papéis); 0 = todos ativos
  attribute vec3 aSeed;
  attribute float aCluster;     // 0..2 indica de qual papel a partícula faz parte

  varying float vDisplaceMag;
  varying float vClusterFade;
  varying vec3 vWorldPos;

  ${SIMPLEX_3D}

  void main() {
    float t = uTime * uMoodSpeed;
    vec3 p = position;

    // Curl noise para fluxo orgânico divergence-free
    vec3 c = curlNoise(p * 0.4 + aSeed * 0.6 + vec3(t * 0.1));
    float audioPulse = uAudioRMS * 0.18;
    p += c * (uMoodDisplace + audioPulse);

    vDisplaceMag = clamp(length(c), 0.0, 1.0);

    // Cluster fade: se uActiveCluster > 0.5, partículas fora do cluster ativo desaparecem
    if (uActiveCluster < 0.5) {
      vClusterFade = 1.0;
    } else {
      float diff = abs(aCluster - (uActiveCluster - 1.0));
      vClusterFade = 1.0 - smoothstep(0.0, 0.5, diff);
    }

    vec4 mvPosition = modelViewMatrix * vec4(p, 1.0);
    gl_Position = projectionMatrix * mvPosition;
    gl_PointSize = uMoodDensity * 2.5 * (300.0 / max(-mvPosition.z, 0.01));

    vWorldPos = p;
  }
`;

export const ORGANISM_FRAGMENT_SHADER = /* glsl */ `
  precision highp float;

  uniform vec3 uMoodColorA;
  uniform vec3 uMoodColorB;
  uniform vec3 uMoodColorC;
  uniform float uMoodHueShift;
  uniform float uMoodOpacity;
  uniform float uAudioRMS;

  varying float vDisplaceMag;
  varying float vClusterFade;
  varying vec3 vWorldPos;

  void main() {
    // Alpha radial suave (partícula = ponto difuso, não quadrado)
    vec2 uv = gl_PointCoord.xy - 0.5;
    float dist = length(uv);
    if (dist > 0.5) discard;
    float core = 1.0 - smoothstep(0.10, 0.50, dist);

    // Mistura iridescente: 3 cores moduladas por displaceMag e tempo
    float t = vDisplaceMag * 2.2 + uMoodHueShift;
    float mixAB = sin(t * 3.14159) * 0.5 + 0.5;
    float mixABC = sin(t * 6.28318 + 1.5708) * 0.35 + 0.5;

    vec3 colorAB = mix(uMoodColorA, uMoodColorB, mixAB);
    vec3 color = mix(colorAB, uMoodColorC, mixABC);

    // Realce sutil pelo audio (a "respiração")
    color += uAudioRMS * 0.08;

    // Fade por profundidade (sensação de volume)
    float depthFade = exp(-abs(vWorldPos.z) * 0.04);

    float alpha = core * uMoodOpacity * vClusterFade * depthFade;
    gl_FragColor = vec4(color, alpha);
  }
`;
