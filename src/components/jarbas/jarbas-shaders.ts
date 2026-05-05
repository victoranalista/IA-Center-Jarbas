/**
 * Shaders para o orbe Jarbas. Esfera Icosahedron com displacement por
 * simplex noise + audio (mic ou output). Fragment iridescente com
 * fresnel + shimmer.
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
`;

export const ORB_VERTEX_SHADER = /* glsl */ `
  uniform float uTime;
  uniform float uSpeed;
  uniform float uDisplaceAmp;
  uniform float uAudioRMS;

  varying vec3 vNormal;
  varying vec3 vWorldPos;
  varying float vDisplace;

  ${SIMPLEX_3D}

  void main() {
    float t = uTime * uSpeed;
    // Multi-oitava noise para sensação orgânica
    float n1 = snoise(position * 1.2 + vec3(t * 0.4));
    float n2 = snoise(position * 2.4 - vec3(t * 0.3, 0.0, t * 0.1));
    float n = n1 * 0.7 + n2 * 0.3;

    float audioMod = uAudioRMS * 0.35;
    float displacement = n * (uDisplaceAmp + audioMod);

    vec3 displaced = position + normal * displacement;
    vec4 mvPosition = modelViewMatrix * vec4(displaced, 1.0);
    gl_Position = projectionMatrix * mvPosition;

    vNormal = normalize(normalMatrix * normal);
    vWorldPos = displaced;
    vDisplace = displacement;
  }
`;

export const ORB_FRAGMENT_SHADER = /* glsl */ `
  precision highp float;

  uniform float uTime;
  uniform vec3 uCoreColor;
  uniform vec3 uGlowColor;
  uniform vec3 uShimmerColor;
  uniform float uIntensity;
  uniform float uAudioRMS;

  varying vec3 vNormal;
  varying vec3 vWorldPos;
  varying float vDisplace;

  void main() {
    vec3 viewDir = normalize(cameraPosition - vWorldPos);
    float fres = pow(1.0 - abs(dot(viewDir, vNormal)), 2.2);

    vec3 base = mix(uCoreColor, uGlowColor, fres);

    // Shimmer iridescente correlacionado com displacement + tempo
    float shimmer = sin(vDisplace * 28.0 + uTime * 1.5) * 0.5 + 0.5;
    base += uShimmerColor * shimmer * fres * 0.4;

    // Pulse sutil do audio na intensidade global
    float audioBoost = uAudioRMS * 0.4;

    vec3 color = base * (uIntensity + audioBoost);
    gl_FragColor = vec4(color, 1.0);
  }
`;

export const HALO_VERTEX_SHADER = /* glsl */ `
  varying vec2 vUv;
  void main() {
    vUv = uv;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`;

export const HALO_FRAGMENT_SHADER = /* glsl */ `
  precision highp float;
  uniform vec3 uColor;
  uniform float uIntensity;
  uniform float uAudioRMS;
  varying vec2 vUv;

  void main() {
    vec2 c = vUv - 0.5;
    float dist = length(c);
    // Anel suave com pico em ~0.35
    float ring = exp(-pow((dist - 0.34) * 8.0, 2.0));
    float core = exp(-pow(dist * 4.0, 2.0)) * 0.5;
    float intensity = (ring + core) * (uIntensity + uAudioRMS * 0.6);
    if (dist > 0.5) discard;
    gl_FragColor = vec4(uColor * intensity, intensity * 0.8);
  }
`;
