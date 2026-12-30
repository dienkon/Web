# PBR Glassware, Liquids & Meniscus Engineering (Three.js r185+)

## 1. Borosilicate 3.3 Glass Shader Pattern
Laboratory borosilicate glass has $n = 1.474$ (vs soda-lime $1.52$). At normal incidence it transmits $>92\%$ of visible light; at grazing angles specular reflection climbs rapidly and glass thickness reveals a faint green-aqua edge tint (`vec3(0.84, 0.96, 0.94)`).

```glsl
vec3 vDir = normalize(vViewPosition);
float ndotv = clamp(abs(dot(vDir, normalize(normal))), 0.0, 1.0);
// Physical Schlick Fresnel for IOR 1.474 (F0 = 0.0367)
float schlick = 0.0367 + (1.0 - 0.0367) * pow(1.0 - ndotv, 4.2);
float rimBand = pow(1.0 - ndotv, 3.2);
vec3 borosilicateTint = mix(vec3(0.96, 0.995, 1.0), vec3(0.78, 0.95, 0.94), rimBand);
gl_FragColor.rgb = gl_FragColor.rgb * borosilicateTint + vec3(0.95, 0.99, 1.0) * schlick * 1.15;
gl_FragColor.a = clamp(mix(0.04, 0.68, max(schlick, rimBand * 0.72)), 0.04, 0.72);
```

## 2. Draw Order & Transparency Sorting
Never use `transparent: true` + `depthWrite: true` on outer glass shells — that occludes internal liquids and particles.
Recommended `renderOrder` hierarchy:
- `0`: Opaque bench, stands, burners, solids, sediment bed
- `1`: Backside liquid walls / internal precipitate particles
- `2`: Liquid body + concave meniscus surface
- `3`: Inner glass shell (`BackSide`, `depthWrite: false`)
- `4`: Etched volumetric graduation scale decals (`depthWrite: false`, `polygonOffset`)
- `5`: Outer glass shell (`FrontSide`, `depthWrite: false`)
- `6`: Gas plumes, steam, flames, additive sparks

## 3. High-DPI Graduation Markings
When generating `CanvasTexture` for beaker/flask/cylinder graduations:
- Render at `512x1024` (or `1024x1024`) with crisp stroke width, white enamel print (`#f8fafc`) plus subtle drop shadow for legibility against both light and dark solutions.
- Set `texture.colorSpace = THREE.SRGBColorSpace`, `texture.anisotropy = 8`, `texture.generateMipmaps = true`, `texture.minFilter = THREE.LinearMipmapLinearFilter`.

## 4. Lathe Geometry Smoothness
- Use `segments = 48` for primary vessels (`beaker`, `flask`, `volumetric_flask`, `cylinder`, `test_tube`) so rim specular streaks never show polygonal kinks.
- Include rolled lip return points connecting outer wall -> rounded lip -> inner rim for realistic top-edge thickness.
