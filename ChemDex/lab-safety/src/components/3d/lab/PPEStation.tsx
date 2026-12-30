import React from 'react';
import { GloveDispenserAsset, GogglesAsset, HairTieAsset, LabCoatAsset, MaskAsset } from '../assets/PPEAssets';
import { AssetLabel, Pipe, Solid } from '../assets/AssetPrimitives';

export const PPEStation: React.FC = () => (
  <group name="ppe-display-station" userData={{ labItem: { title: 'Tủ bảo hộ cá nhân', kind: 'ppe' } }} position={[-3, 0, 7.1]}>
    {/* Cabinet carcass: back panel, 4 vertical dividers (-1.485, -0.51, +0.51, +1.485), base, top, feet */}
    <Solid size={[3, 2.1, 0.03]} at={[0, 1.05, 0.26]} color="#d6e1e6" />
    {[-1.485, -0.51, 0.51, 1.485].map((x) => (
      <Solid key={x} size={[0.03, 2.05, 0.55]} at={[x, 1.075, 0]} color="#c4d2d7" />
    ))}
    <Solid size={[3, 0.06, 0.55]} at={[0, 0.08, 0]} color="#a9bdc6" />
    <Solid size={[3, 0.035, 0.55]} at={[0, 2.08, 0]} color="#b8cbd1" />
    {[-1.3, 0, 1.3].map((x) => (
      <Solid key={x} size={[0.075, 0.05, 0.4]} at={[x, 0.025, 0]} color="#7f949e" />
    ))}

    {/* Recessed cabinet interior LED bars + soft non-shadow fill light so lower shelves stay bright */}
    {[-1, 0, 1].map((x) => (
      <mesh key={`led-top-${x}`} position={[x, 2.058, -0.06]}>
        <boxGeometry args={[0.78, 0.012, 0.03]} />
        <meshStandardMaterial color="#f8fdff" emissive="#e0f2fe" emissiveIntensity={1.6} roughness={0.2} />
      </mesh>
    ))}
    {[0, 1].map((x) => (
      <mesh key={`led-mid-${x}`} position={[x, 1.152, -0.08]}>
        <boxGeometry args={[0.74, 0.01, 0.024]} />
        <meshStandardMaterial color="#f8fdff" emissive="#e0f2fe" emissiveIntensity={1.4} roughness={0.2} />
      </mesh>
    ))}
    <pointLight position={[0.25, 1.02, -0.35]} intensity={1.05} distance={2.9} decay={2} color="#f5fbff" />

    {/* Left Bay (x = -1.0): Hanging Lab Coats */}
    <Pipe points={[[-1.43, 1.6, -0.02], [-0.57, 1.6, -0.02]]} radius={0.012} />
    {[-0.21, 0.21].map((x) => (
      <group
        key={x}
        position={[-1 + x, 0.758, -0.02]}
        rotation={[0, Math.PI, 0]}
        scale={[0.65, 0.95, 0.8]}
        userData={{ labItem: { title: 'Áo blouse có cổ ve và cúc', kind: 'ppe', equipKey: 'hasLabCoat' } }}
      >
        <LabCoatAsset />
      </group>
    ))}

    {/* Middle Upper Bay (x = 0.0): Safety Goggles (preserves min.y = 1.215 contact) */}
    <Solid size={[0.94, 0.03, 0.48]} at={[0, 1.2, 0]} color="#afc3cc" />
    {[-0.26, 0, 0.26].map((x) => (
      <group
        key={x}
        position={[x, 1.215, -0.12]}
        rotation={[0, Math.PI, 0]}
        userData={{ labItem: { title: 'Kính chống bắn có đai và đệm', kind: 'ppe', equipKey: 'hasGoggles' } }}
      >
        <GogglesAsset />
      </group>
    ))}

    {/* Right Upper Bay (x = +1.0): 3 Nitrile Glove Dispenser Boxes (S, M, L) centered cleanly */}
    <Solid size={[0.94, 0.025, 0.48]} at={[1.0, 1.17, 0]} color="#afc3cc" />
    {[-0.25, 0, 0.25].map((x, i) => (
      <group
        key={x}
        position={[1.0 + x, 1.1825, -0.12]}
        rotation={[0, Math.PI, 0]}
        userData={{ labItem: { title: 'Găng nitrile cỡ ' + ['S', 'M', 'L'][i], kind: 'ppe', equipKey: 'hasGloves' } }}
      >
        <GloveDispenserAsset size={['S', 'M', 'L'][i]} color={['#6388a6', '#8375a0', '#5f979d'][i]} />
      </group>
    ))}

    {/* Lower Shelves (split cleanly at x = 0.0 and x = +1.0 — zero contact with 0.51 divider) */}
    {[0, 1].map((x) => (
      <group key={`lower-${x}`}>
        <Solid size={[0.93, 0.028, 0.48]} at={[x, 0.61, 0]} color="#b9ccd2" />
        {/* Shelf-front backing strip so labels sit flush on cabinet trim */}
        <Solid size={[0.62, 0.095, 0.012]} at={[x, 0.59, -0.242]} color="#dce8ee" />
        <AssetLabel
          lines={[x ? 'DÂY BUỘC TÓC' : 'KHẨU TRANG']}
          size={[0.56, 0.082]}
          at={[x, 0.59, -0.25]}
          rotation={[0, Math.PI, 0]}
          ink="#0f4c75"
          paper="#ffffff"
        />
      </group>
    ))}

    {/* Middle Lower Bay (x = 0.0, clear of ±0.51 dividers): Hygienic tray + Mask */}
    <Solid size={[0.32, 0.012, 0.2]} at={[0, 0.63, -0.1]} color="#eef6fa" rounded />
    <group
      position={[0, 0.638, -0.1]}
      rotation={[0, Math.PI, 0]}
      userData={{ labItem: { title: 'Khẩu trang thực hành', kind: 'ppe', equipKey: 'hasMask' } }}
    >
      <MaskAsset />
    </group>

    {/* Right Lower Bay (x = +1.0): Hair Tie Tray + Hair Tie */}
    <Solid size={[0.24, 0.012, 0.18]} at={[1.0, 0.63, -0.1]} color="#eef6fa" rounded />
    <group
      position={[1.0, 0.638, -0.1]}
      userData={{ labItem: { title: 'Dây buộc tóc', kind: 'ppe', equipKey: 'hairTied' } }}
    >
      <HairTieAsset />
    </group>

    {/* Top Bay Headers */}
    {[-1, 0, 1].map((x, i) => (
      <AssetLabel
        key={x}
        lines={[['ÁO BLOUSE', 'KÍNH BẢO HỘ', 'GĂNG TAY NITRILE'][i]]}
        size={[0.74, 0.105]}
        at={[x, 1.9, -0.278]}
        rotation={[0, Math.PI, 0]}
        ink="#174f6c"
        paper="#f0f9ff"
      />
    ))}
  </group>
);
