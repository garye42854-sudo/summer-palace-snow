import * as THREE from 'three';

export function createWinterLakeShader() {
  return {
    name: 'WinterLakeShader',
    uniforms: {
      color: { value: new THREE.Color(0x88a4be) },
      tDiffuse: { value: null },
      textureMatrix: { value: new THREE.Matrix4() },
      uTime: { value: 0 },
      uSunDir: { value: new THREE.Vector3(0.5, 0.4, -0.7).normalize() },
      uSunColor: { value: new THREE.Color(0xffd2a0) },
      uFogColor: { value: new THREE.Color(0x60728f) },
      uFogDensity: { value: 0.0042 },
      uDeepColor: { value: new THREE.Color(0x0c2435) },
      uSnowColor: { value: new THREE.Color(0xe6eff8) },
    },
    vertexShader: /* glsl */ `
      uniform mat4 textureMatrix;
      varying vec4 vUv;
      varying vec3 vWorldPos;
      void main() {
        vec4 worldPos = modelMatrix * vec4(position, 1.0);
        vWorldPos = worldPos.xyz;
        vUv = textureMatrix * vec4(position, 1.0);
        gl_Position = projectionMatrix * viewMatrix * worldPos;
      }
    `,
    fragmentShader: /* glsl */ `
      uniform vec3 color;
      uniform sampler2D tDiffuse;
      uniform float uTime;
      uniform vec3 uSunDir;
      uniform vec3 uSunColor;
      uniform vec3 uFogColor;
      uniform float uFogDensity;
      uniform vec3 uDeepColor;
      uniform vec3 uSnowColor;
      varying vec4 vUv;
      varying vec3 vWorldPos;

      float hash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453123); }
      vec2 hash2(vec2 p) { return fract(sin(vec2(dot(p, vec2(127.1, 311.7)), dot(p, vec2(269.5, 183.3)))) * 43758.5453); }
      float noise(vec2 p) {
        vec2 i = floor(p), f = fract(p); vec2 u = f * f * (3.0 - 2.0 * f);
        return mix(mix(hash(i), hash(i + vec2(1.0, 0.0)), u.x), mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), u.x), u.y);
      }
      float fbm(vec2 p) {
        float v = 0.0, a = 0.5;
        for (int i = 0; i < 3; i++) { v += a * noise(p); p *= 2.05; a *= 0.5; }
        return v;
      }
      float voronoiCrack(vec2 p) {
        vec2 n = floor(p), f = fract(p);
        float f1 = 8.0, f2 = 8.0;
        for (int j = -1; j <= 1; j++) {
          for (int i = -1; i <= 1; i++) {
            vec2 g = vec2(float(i), float(j));
            vec2 r = g + hash2(n + g) - f;
            float d = dot(r, r);
            if (d < f1) { f2 = f1; f1 = d; } else if (d < f2) { f2 = d; }
          }
        }
        return sqrt(f2) - sqrt(f1);
      }

      void main() {
        vec2 wp = vWorldPos.xz;
        float dist = length(cameraPosition - vWorldPos);

        // Wind-streaked snowdrifts + animated skimming spindrift veil
        vec2 windWp = mat2(0.86, -0.5, 0.2, 0.6) * wp;
        float driftBase = fbm(windWp * 0.038 + vec2(1.2, -0.7));
        float fineGrain = fbm(wp * 0.28);
        float snowMask = smoothstep(0.54, 0.76, driftBase + fineGrain * 0.16);
        float spindrift = smoothstep(0.62, 0.86, fbm(windWp * 0.12 - vec2(uTime * 0.45, uTime * 0.08))) * 0.16;

        // Dual-scale Voronoi crystalline fractures (subtle, distance-faded)
        vec2 warped = wp * 0.085 + vec2(fbm(wp * 0.14)) * 0.42;
        float c1 = 1.0 - smoothstep(0.0, 0.024, voronoiCrack(warped));
        float c2 = 1.0 - smoothstep(0.0, 0.018, voronoiCrack(warped * 2.1 + 3.7));
        float crack = (c1 * 0.75 + c2 * 0.35) * (1.0 - snowMask) * (1.0 - smoothstep(12.0, 135.0, dist));

        // Subsurface jade-cyan thickness tint near wind-scoured ice zones (V4: richer optical depth)
        vec3 jadeTint = vec3(0.06, 0.24, 0.30);
        vec3 baseIce = mix(uDeepColor, jadeTint, smoothstep(0.22, 0.68, driftBase) * 0.56);

        // Gentle animated micro-ripples distorting planar reflections
        float rx = noise(wp * 0.44 + vec2(uTime * 0.12, uTime * 0.05)) - 0.5;
        float rz = noise(wp * 0.44 + vec2(-uTime * 0.09, uTime * 0.11) + 7.3) - 0.5;
        float rippleAmt = mix(0.015, 0.002, snowMask);
        vec4 reflUv = vUv;
        reflUv.xy += vec2(rx, rz) * rippleAmt * max(vUv.w, 0.5);
        vec3 refl = texture2DProj(tDiffuse, reflUv).rgb * mix(vec3(0.96, 0.99, 1.0), color, 0.14);

        vec3 V = normalize(cameraPosition - vWorldPos);
        vec3 N = normalize(vec3(rx * 0.038 * (1.0 - snowMask), 1.0, rz * 0.038 * (1.0 - snowMask)));
        float ndotv = clamp(dot(N, V), 0.0, 1.0);
        float fresnel = mix(0.22, 0.96, pow(1.0 - ndotv, 3.1));

        vec3 iceCol = mix(baseIce, refl, fresnel);
        iceCol += vec3(0.36, 0.52, 0.64) * crack * 0.22;

        // Sun/moon sparkle path across glossy ice + faint frosty gleam
        vec3 H = normalize(uSunDir + V);
        float spec = pow(max(dot(N, H), 0.0), 160.0) * (1.0 - snowMask);
        float sheen = pow(max(dot(N, H), 0.0), 24.0) * (1.0 - snowMask) * 0.12;
        iceCol += uSunColor * (spec * 1.45 + sheen);

        // Matte wind-swept snowdrift + skimming spindrift veil
        vec3 snowLit = uSnowColor * (0.72 + 0.28 * max(uSunDir.y, 0.15)) + uSunColor * 0.07 * max(uSunDir.y, 0.0);
        vec3 finalCol = mix(iceCol, snowLit, clamp(snowMask * 0.85 + spindrift, 0.0, 0.92));

        // Exact FogExp2 distance blend
        float fogFactor = 1.0 - exp(-uFogDensity * uFogDensity * dist * dist);
        finalCol = mix(finalCol, uFogColor, clamp(fogFactor, 0.0, 1.0));
        // Balanced Fresnel transparency: crystal-clear underwater lakebed/koi/weeds/bubbles even at oblique angles while keeping reflections
        float iceAlpha = clamp(mix(0.18, 0.72, pow(1.0 - ndotv, 1.8)) + snowMask * 0.45 + crack * 0.25, 0.18, 0.84);
        gl_FragColor = vec4(finalCol, iceAlpha);
      }
    `,
  };
}
