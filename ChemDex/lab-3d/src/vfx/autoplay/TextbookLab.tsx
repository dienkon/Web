import React, { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { Canvas, useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { palette, studies, titrate, type Study, type Sample, type Tint } from './textbook';

import {charSurface} from './charSurface';

function CharModel(){
  const mesh=React.useMemo(charSurface,[]);
  useEffect(()=>()=>mesh.dispose(),[mesh]);
  return <mesh position-y={-.81} scale={[1.5,1.87,1.5]} geometry={mesh}>
    <meshStandardMaterial vertexColors roughness={.92}/>
  </mesh>;
}

function Bubbles({ count }: { count: number }) {
  const ref = useRef<THREE.InstancedMesh>(null);
  const transform = React.useMemo(() => new THREE.Object3D(), []);
  useFrame(({ clock }) => {
    if (!ref.current) return;
    for (let i = 0; i < count; i++) {
      const f = (clock.elapsedTime * 0.64 + i * 0.618) % 1;
      transform.position.set(
        Math.cos(i * 4) * 0.22 + 0.024 * Math.sin(f * 10 + i),
        -0.52 + 0.96 * f,
        Math.sin(i * 4) * 0.22,
      );
      transform.scale.setScalar(0.024 + 0.016 * f);
      transform.updateMatrix();
      ref.current.setMatrixAt(i, transform.matrix);
    }
    ref.current.instanceMatrix.needsUpdate = true;
  });
  return (
    <instancedMesh key={count} args={[undefined, undefined, count]} ref={ref}>
      <sphereGeometry args={[1, 12, 8]} />
      <meshStandardMaterial color="#daffff" roughness={0.15} />
    </instancedMesh>
  );
}
function Layer({ tint, y, h, alpha = 1 }: { tint: Tint; y: number; h: number; alpha?: number }) {
  return (
    <mesh position={[0, y, 0]} renderOrder={alpha === 1 ? 0 : 2}>
      <cylinderGeometry args={[0.365, 0.365, h, 64]} />
      <meshStandardMaterial
        color={palette[tint]}
        transparent={alpha < 1}
        opacity={alpha}
        depthWrite={alpha === 1}
        roughness={0.38}
        toneMapped={false}
      />
    </mesh>
  );
}
function Track({ points, tint = 'gold' }: { points: number[][]; tint?: Tint }) {
  const vectors = points.map(([x, y]) => new THREE.Vector3(x, y, 0));
  return (
    <>
      <mesh>
        <tubeGeometry args={[new THREE.CatmullRomCurve3(vectors), 40, 0.009, 8, false]} />
        <meshBasicMaterial color={palette[tint]} />
      </mesh>
      <mesh position={vectors[vectors.length - 1]}>
        <sphereGeometry args={[0.037, 16, 12]} />
        <meshBasicMaterial color={palette[tint]} />
      </mesh>
    </>
  );
}
function Molecule({ molecule }: Sample) {
  const methane = molecule === 'CH4',
    acid = molecule === 'acid';
  const atoms: React.ReactNode[] = [];
  function atom(symbol: 'C' | 'O' | 'H', x: number, y: number, z: number, from?: THREE.Vector3, order = 1) {
    const position = new THREE.Vector3(x, y, z);
    atoms.push(
      <mesh key={atoms.length} position={position}>
        <sphereGeometry args={[symbol === 'H' ? 0.115 : 0.185, 32, 24]} />
        <meshStandardMaterial color={{ C: '#718096', H: '#fff', O: '#dc2626' }[symbol]} />
      </mesh>,
    );
    if (from) {
      const axis = position.clone().sub(from).normalize();
      const normal = new THREE.Vector3(0, 0, 1).cross(axis).normalize();
      const rotation = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), axis);
      for (let i = 0; i < order; i++) {
        const center = from
          .clone()
          .lerp(position, 0.5)
          .addScaledVector(normal, (i - (order - 1) / 2) * 0.086);
        atoms.push(
          <mesh key={atoms.length} position={center} quaternion={rotation}>
            <cylinderGeometry args={[0.026, 0.026, position.distanceTo(from), 16]} />
            <meshStandardMaterial color="#a8cad9" />
          </mesh>,
        );
      }
    }
    return position;
  }
  const left = atom('C', methane ? 0 : -0.36, 0, 0);
  if (methane) {
    for (const a of [-0.4, 0.4]) for (const b of [-0.4, 0.4]) atom('H', a, b, (a * b) / 0.4, left);
  } else {
    const right = atom('C', 0.36, 0, 0, left, molecule === 'C2H4' ? 2 : molecule === 'C2H2' ? 3 : 1);
    if (molecule === 'C2H2') {
      atom('H', -0.98, 0, 0, left);
      atom('H', 0.98, 0, 0, right);
    } else if (molecule === 'C2H4') {
      for (const y of [-0.5, 0.5]) {
        atom('H', -0.65, y, 0, left);
        atom('H', 0.65, y, 0, right);
      }
    } else {
      for (const angle of [0, (2 * Math.PI) / 3, (4 * Math.PI) / 3])
        atom('H', -0.55, 0.53 * Math.cos(angle), 0.53 * Math.sin(angle), left);
      if (acid) atom('O', 0.69, 0.56, 0, right, 2);
      else for (const z of [-0.46, 0.46]) atom('H', 0.55, 0.26, z, right);
      const oxygen = atom('O', acid ? 0.7 : 0.59, -0.6, 0, right);
      atom('H', oxygen.x + 0.46, -0.55, 0, oxygen);
    }
  }
  return <group rotation={[0.1, -0.18, 0.08]}>{atoms}</group>;
}
function Diagram({ diagram, after }: Sample) {
  if (diagram === 'lattice')
    return (
      <group rotation={[0.25, 0.55, 0.15]}>
        {Array.from({ length: 27 }, (_, i) => {
          const x = (i % 3) - 1,
            y = (Math.floor(i / 3) % 3) - 1,
            z = Math.floor(i / 9) - 1;
          const distance = Math.abs(x) + Math.abs(y) + Math.abs(z);
          if (after && distance > 1) return null;
          return (
            <mesh key={i} position={[x * 0.52, y * 0.52, z * 0.52]}>
              <sphereGeometry args={[distance % 2 ? 0.21 : 0.13, 32, 24]} />
              <meshStandardMaterial color={distance % 2 ? '#76da71' : '#c29afd'} />
            </mesh>
          );
        })}
      </group>
    );
  if (diagram === 'column')
    return (
      <group scale-x={0.55}>
        <Layer tint="cream" y={0} h={1.8} alpha={0.28} />
        {after ? (
          <>
            <Layer tint="pink" y={0.26} h={0.15} />
            <Layer tint="blue" y={-0.53} h={0.16} />
          </>
        ) : (
          <Layer tint="violet" y={0.7} h={0.2} />
        )}
      </group>
    );
  if (diagram === 'electron')
    return (
      <>
        {[-1, 1].map((sign) => (
          <mesh key={sign} position={[0, sign * 0.54, 0]}>
            <boxGeometry args={[1.3, 0.045, 0.55]} />
            <meshStandardMaterial color={sign > 0 ? '#f58282' : '#42cfff'} />
          </mesh>
        ))}
        <Track
          tint="blue"
          points={[
            [-1.29, 0],
            [-0.66, 0],
            [0, after ? 0.07 : 0],
            [0.66, after ? 0.31 : 0],
            [1.28, after ? 0.61 : 0],
          ]}
        />
      </>
    );
  if (diagram === 'foil')
    return (
      <>
        <mesh>
          <boxGeometry args={[0.022, 1.68, 0.48]} />
          <meshStandardMaterial color="#ffca43" />
        </mesh>
        {[-0.55, -0.33, -0.11, 0.11, 0.33, 0.55].map((y, i) => (
          <group key={y}>
            <Track
              points={[
                [-1.25, y],
                [-0.02, y],
              ]}
            />
            {after && (
              <Track
                points={[
                  [0, y],
                  [i === 0 ? -0.86 : 1.25, i === 0 ? -0.88 : i === 5 ? 0.88 : y],
                ]}
              />
            )}
          </group>
        ))}
      </>
    );
  return (
    <>
      <Track
        points={[
          [-1.26, 0],
          [-0.16, 0],
        ]}
      />
      <mesh>
        <sphereGeometry args={[0.15, 32, 24]} />
        <meshStandardMaterial color="#65d4ce" />
      </mesh>
      {after && (
        <>
          <Track
            tint={diagram === 'proton' ? 'red' : 'grey'}
            points={[
              [0, 0],
              [1.14, 0.58],
            ]}
          />
          <Track
            tint="mint"
            points={[
              [0, 0],
              [0.45, -0.32],
            ]}
          />
          <mesh position={[0.45, -0.32, 0]}>
            <sphereGeometry args={[0.16, 32, 24]} />
            <meshStandardMaterial color="#89e4aa" />
          </mesh>
        </>
      )}
    </>
  );
}
function Model({ s, x }: { s: Sample; x: number }) {
  if (s.molecule) return <Molecule molecule={s.molecule} />;
  if (s.diagram) return <Diagram {...s} />;
  const medium = s.liquid || s.gas;
  const fill = s.gas ? (s.compressed ? 0.85 : 1.6) : s.top ? (s.thin ? 0.95 : 0.62) : 1.06;
  const glass = !!medium || !!s.solid;
  return (
    <group position={[x, 0, 0]}>
      {glass && (
        <>
          <mesh renderOrder={4}>
            <cylinderGeometry args={[0.39, 0.39, 1.68, 64, 1, true]} />
            <meshPhysicalMaterial
              ior={1.474}
              color="#b4f7ff"
              roughness={0.08}
              transparent
              opacity={0.095}
              side={THREE.DoubleSide}
              depthWrite={false}
            />
          </mesh>
          {[-0.84, 0.84, ...(s.liquid ? [fill - 0.82] : [])].map((y) => (
            <mesh key={y} position={[0, y, 0]} rotation-x={Math.PI / 2} renderOrder={5}>
              <torusGeometry args={[0.386, 0.012, 10, 64]} />
              <meshStandardMaterial color="#a4d7e6" />
            </mesh>
          ))}
          {[-0.37, 0.37].map((a) => (
            <mesh key={a} position={[a, 0, 0.12]}>
              <boxGeometry args={[0.012, 1.68, 0.012]} />
              <meshBasicMaterial color="#9ac3d7" />
            </mesh>
          ))}
        </>
      )}
      {medium && (
        <Layer
          tint={medium}
          h={fill}
          y={fill / 2 - 0.82}
          alpha={medium === 'clear' ? 0.21 : s.gas ? 0.66 : 0.77}
        />
      )}
      {s.top && (
        <Layer tint={s.top} h={1.12 - fill} y={fill / 2 - 0.26} alpha={s.top === 'clear' ? 0.35 : 0.94} />
      )}
      {s.porousChar ? <CharModel/> : s.solid && <Layer tint={s.solid} y={s.heat ? -0.26 : -0.68} h={s.heat ? 1.12 : 0.27} />}
      {s.metal && (
        <mesh position={[0, s.floating ? 0.27 : 0.06, 0.1]} rotation-z={s.floating ? 1.57 : -0.14}>
          <cylinderGeometry args={[0.082, 0.082, s.floating ? 0.34 : 1.38, 24]} />
          <meshStandardMaterial color={palette[s.metal]} roughness={0.4} metalness={0.2} />
        </mesh>
      )}
      {(s.mirror || s.coating) && (
        <mesh position={[0, -0.2, 0]}>
          <cylinderGeometry args={[0.375, 0.375, 1.22, 64, 1, true]} />
          <meshStandardMaterial
            color={s.coating ? '#fff' : '#cdd6e2'}
            metalness={s.coating ? 0 : 0.45}
            roughness={s.coating ? 0.9 : 0.18}
          />
        </mesh>
      )}
      {s.bubbles && <Bubbles count={s.bubbles} />}
      {s.paper && (
        <mesh position={[0, 0.57, 0.44]}>
          <boxGeometry args={[0.42, 0.65, 0.018]} />
          <meshBasicMaterial color={palette[s.paper]} toneMapped={false} />
        </mesh>
      )}
      {s.light !== undefined && (
        <mesh position={[0, 0.55, 0]}>
          <sphereGeometry args={[0.16, 24, 16]} />
          <meshBasicMaterial color={s.light ? '#ffe337' : '#475569'} toneMapped={false} />
        </mesh>
      )}
      {s.flame && (
        <group position={[0, s.liquid ? 0.76 : 0, 0]} scale={s.liquid ? 0.65 : 1}>
          <mesh>
            <latheGeometry
              args={[
                [
                  [0, -0.5],
                  [0.16, -0.45],
                  [0.24, -0.27],
                  [0.2, 0.04],
                  [0.08, 0.37],
                  [0, 0.73],
                ].map(([a, b]) => new THREE.Vector2(a, b)),
                48,
              ]}
            />
            <meshBasicMaterial
              color={palette[s.flame]}
              transparent
              opacity={0.89}
              toneMapped={false}
              side={THREE.DoubleSide}
            />
          </mesh>
          <mesh position={[0, -0.31, 0.13]} scale={[0.11, 0.24, 0.11]}>
            <sphereGeometry />
            <meshBasicMaterial color="#fffce4" />
          </mesh>
        </group>
      )}
    </group>
  );
}
const flaskProfile = [
  [0, -0.94],
  [0.53, -0.94],
  [0.57, -0.9],
  [0.57, -0.83],
  [0.15, 0.02],
  [0.15, 0.29],
  [0.17, 0.32],
].map(([r, y]) => new THREE.Vector2(r, y));
function TitrationFlask({ dose, tint, iron }: { dose: number; tint: Tint; iron: boolean }) {
  // Volume of a truncated cone varies as the difference of cubed radii.
  const r = 0.55,
    slope = 0.42 / 0.85;
  const surface = Math.cbrt(r ** 3 - ((r ** 3 - 0.14 ** 3) * (10 + dose)) / 25);
  const height = (r - surface) / slope;
  return (
    <group>
      <mesh renderOrder={3}>
        <latheGeometry args={[flaskProfile, 64]} />
        <meshPhysicalMaterial
          ior={1.474}
          transparent
          depthWrite={false}
          opacity={0.16}
          color="#ccf6ff"
          side={THREE.DoubleSide}
        />
      </mesh>
      <mesh position-y={-0.85 + height / 2}>
        <cylinderGeometry args={[surface, r, height, 64]} />
        <meshBasicMaterial
          color={palette[tint]}
          transparent
          opacity={tint === 'clear' ? 0.35 : 0.9}
          toneMapped={false}
        />
      </mesh>
      {[
        [0.17, 0.32],
        [0.57, -0.9],
        [surface, -0.85 + height],
      ].map(([radius, y]) => (
        <mesh key={y} rotation-x={Math.PI / 2} position-y={y}>
          <torusGeometry args={[radius, 0.012, 8, 64]} />
          <meshStandardMaterial color="#c6ecff" />
        </mesh>
      ))}
      <mesh position-y={0.88}>
        <cylinderGeometry args={[0.05, 0.05, 0.49, 32]} />
        <meshStandardMaterial color={iron ? '#991ddc' : '#c6ecff'} />
      </mesh>
      <mesh position-y={0.61}>
        <boxGeometry args={[0.24, 0.045, 0.07]} />
        <meshStandardMaterial color="#219fab" />
      </mesh>
      <mesh position-y={0.53}>
        <cylinderGeometry args={[0.038, 0.013, 0.15, 24]} />
        <meshStandardMaterial color="#c6ecff" />
      </mesh>
    </group>
  );
}
function Viewer({ study: d }: { study: Study }) {
  const [index, select] = useState(0),
    [dose, setDose] = useState(0);
  const [trials, record] = useState<number[]>([]);
  const result = d.titration ? titrate(d.titration, dose) : undefined;
  const samples = result ? [{ liquid: result.tint }] : d.stages[index].samples;
  const count = samples.length;
  const [width, setWidth] = useState(0);
  const viewport = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const observer = new ResizeObserver(([entry]) => setWidth(entry.contentRect.width));
    observer.observe(viewport.current!);
    return () => observer.disconnect();
  }, []);
  return (
    <article className="min-w-0 space-y-3">
      <h3 className="text-lg font-bold">
        {d.title}{' '}
        <small className="text-teal-700">
          · Lớp {d.grade}, tr. {d.page}
        </small>
      </h3>
      <div className="rounded-xl bg-slate-900 p-2 text-center text-white">
        <div ref={viewport} style={{ height: 240 }}>
          {width > 0 && (
            <Canvas
              orthographic
              frameloop={samples.some((s: Sample) => s.bubbles) ? 'always' : 'demand'}
              camera={{
                position: [0, 1.65, 7],
                zoom: Math.min(103, width / (d.stages[0].samples[0].diagram ? 2.9 : count * 1.22)),
                near: 0.1,
                far: 40,
              }}
              dpr={[1, 1.5]}
              gl={{ antialias: true }}
            >
              <ambientLight intensity={1.5} />
              <directionalLight intensity={2.2} position={[3, 5, 6]} />
              {result ? (
                <TitrationFlask dose={dose} tint={result.tint} iron={d.titration === 'iron'} />
              ) : (
                samples.map((s, i) => (
                  <Model
                    key={i}
                    s={s}
                    x={((i - (count - 1) / 2) * width) / count / Math.min(103, width / (count * 1.22))}
                  />
                ))
              )}
            </Canvas>
          )}
        </div>
        <div className="flex pb-2 text-xs">
          {d.columns.map((c) => (
            <b className="flex-1" key={c}>
              {c}
            </b>
          ))}
        </div>
      </div>
      {result ? (
        <div className="space-y-2 rounded-lg bg-teal-50 p-3">
          <b>{d.stages[0].label}</b>
          <label className="block">
            {d.titration === 'base' ? 'NaOH' : 'KMnO₄'} · {dose.toFixed(2)} mL
            <input
              aria-label="Thể tích thuốc thử"
              type="range"
              className="block w-full accent-teal-700"
              value={dose}
              min={0}
              max={result.target + 1}
              step={0.01}
              onChange={(e) => setDose(+e.target.value)}
            />
          </label>
          <div className="flex flex-wrap gap-2">
            {[0, result.target, result.target + 0.05, result.target + 0.5].map((v, i) => (
              <button className="rounded-lg border bg-white px-2 py-1" key={v} onClick={() => setDose(v)}>
                {['Làm lại', 'Tương đương', 'Dư 0,05 mL', 'Dư 0,50 mL'][i]}
              </button>
            ))}
          </div>
          <p>
            {dose === result.target
              ? 'Vừa đủ theo phương trình'
              : dose < result.target
                ? 'Chưa tương đương'
                : 'Thuốc thử dư'}
            {result.ph !== undefined ? ' · pH ≈ ' + result.ph.toFixed(2) + ' (25 °C)' : ''}
          </p>
          <p>Nếu lấy mốc này làm điểm cuối, nồng độ tính được là {result.concentration.toFixed(4)} M.</p>
          <button
            disabled={dose === 0}
            className="rounded-lg border bg-white p-2 disabled:opacity-50"
            onClick={() => {
              record([...trials, dose]);
              setDose(0);
            }}
          >
            Ghi lần {trials.length + 1} và thay mẫu
          </button>
          {trials.length > 0 && (
            <>
              <button className="ml-2 underline" onClick={() => record([])}>
                Xoá số liệu
              </button>
              <p className="break-words">{trials.map((v) => v.toFixed(2)).join(' · ')} mL</p>
              {trials.length >= 3 && (
                <b>
                  Nồng độ trung bình từ {trials.length} lần đo ≈{' '}
                  {titrate(
                    d.titration!,
                    trials.reduce((a, b) => a + b, 0) / trials.length,
                  ).concentration.toFixed(4)}{' '}
                  M
                </b>
              )}
            </>
          )}
        </div>
      ) : (
        <div className="flex flex-wrap gap-2">
          {d.stages.map((s, i) => (
            <button
              key={i}
              aria-pressed={index === i}
              onClick={() => select(i)}
              className={
                'rounded-lg border px-3 py-2 text-left ' +
                (index === i ? 'bg-teal-700 text-white' : 'bg-white')
              }
            >
              {i + 1}. {s.label}
            </button>
          ))}
        </div>
      )}
      {samples.some((s: Sample) => s.heat) && <strong className="text-orange-700">Nhiệt độ tăng ↑</strong>}
      <p className="leading-relaxed">{d.note}</p>
      {d.related === 'carbon_snake_sucrose' && <p className="text-xs leading-relaxed">
        <a className="underline text-teal-800" href="https://www.youtube.com/watch?v=BCGIfjl5gE4&t=15s" rel="noopener noreferrer" target="_blank">
          Video đối chiếu · Ông giáo dạy hóa ↗</a> · 0:16 ngả màu · 0:26 sẫm đen · 0:37 vượt miệng cốc.
      </p>}
      {d.related === 'fe_cuso4' && <p className="text-xs leading-relaxed">
        <a className="underline text-teal-800" href="https://www.youtube.com/watch?v=1yfxsbX31v0&t=34s" rel="noopener noreferrer" target="_blank">
          Video đối chiếu · Fe và CuSO₄ ↗</a> · 0:35 dung dịch xanh · 0:47 lớp bám nâu đỏ. Mốc video có thể đã cắt dựng.
      </p>}
      <p className="text-xs text-slate-500">
        Minh hoạ định tính theo giai đoạn. Hình khối biểu diễn mẫu, màu và pha. Kích thước, số bọt và thời
        gian không phải số đo. Chỉ dùng để quan sát trên màn hình.
      </p>
    </article>
  );
}
export default function TextbookLab({
  close,
  play,
  searchable,
}: {
  close: () => void;
  play: (id: string) => void;
  searchable: (value: string) => string;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  const [grade, setGrade] = useState(10),
    [query, search] = useState(''),
    [idx, pick] = useState(0);
  useEffect(() => {
    const modal = ref.current!;
    modal.showModal();
    return () => modal.close();
  }, []);
  const matches = studies.filter(
    (d) =>
      d.grade === grade &&
      searchable(query)
        .trim()
        .split(/\s+/)
        .every((q) =>
          searchable(
            [d.page, d.title, ...d.columns, ...d.stages.map((s) => s.label), d.note].join(' '),
          ).includes(q),
        ),
  );
  const current = matches[idx];
  return createPortal(
    <dialog
      data-textbook
      aria-label="Kết nối tri thức"
      ref={ref}
      onCancel={close}
      className="m-auto max-h-[94dvh] w-[min(95vw,760px)] overflow-auto rounded-2xl bg-white p-4 text-sm text-slate-900 shadow-xl backdrop:bg-slate-950/70"
    >
      <header className="mb-3 flex items-center justify-between">
        <strong>Kết nối tri thức · Hoá học</strong>
        <button className="rounded-lg border px-3 py-1" onClick={close}>
          Đóng
        </button>
      </header>
      <div className="mb-2 flex gap-2">
        {[10, 11, 12].map((n) => (
          <button
            key={n}
            aria-pressed={grade === n}
            className={'flex-1 rounded-lg p-2 ' + (grade === n ? 'bg-teal-700 text-white' : 'bg-slate-100')}
            onClick={() => {
              setGrade(n);
              pick(0);
              search('');
            }}
          >
            Lớp {n}
          </button>
        ))}
      </div>
      <input
        className="mb-2 w-full rounded-lg border p-2"
        aria-label="Tìm trong SGK"
        placeholder="Tìm theo trang, tên chất, công thức…"
        value={query}
        onChange={(e) => {
          search(e.target.value);
          pick(0);
        }}
      />
      {current ? (
        <>
          <select
            aria-label="Thí nghiệm SGK"
            className="mb-3 w-full rounded-lg border p-2"
            value={idx}
            onChange={(e) => pick(+e.target.value)}
          >
            {matches.map((d, i) => (
              <option key={d.title} value={i}>
                {i + 1}/{matches.length} · Tr. {d.page} · {d.title}
              </option>
            ))}
          </select>
          <Viewer key={current.title} study={current} />
          <footer className="mt-3 flex flex-wrap justify-between gap-2">
            <button
              className="rounded-lg border p-2 disabled:opacity-40"
              disabled={!idx}
              onClick={() => pick(idx - 1)}
            >
              ← Bài trước
            </button>
            {current.related && (
              <button className="rounded-lg bg-teal-100 p-2" onClick={() => play(current.related!)}>
                Mở mô phỏng liên quan
              </button>
            )}
            <button
              className="rounded-lg border p-2 disabled:opacity-40"
              disabled={idx === matches.length - 1}
              onClick={() => pick(idx + 1)}
            >
              Bài tiếp →
            </button>
          </footer>
        </>
      ) : (
        <p>Không tìm thấy bài phù hợp trong lớp {grade}.</p>
      )}
    </dialog>,
    document.body,
  );
}
