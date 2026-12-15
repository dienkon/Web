import React, { useEffect, useRef, useState } from 'react';
import { Canvas } from '@react-three/fiber';
import { OrbitControls, Environment, Lightformer } from '@react-three/drei';
import { ArrowLeft, Eye, Shuffle, Pause, Play } from 'lucide-react';
import { advanceProbe, gases, freshProbe, type Probe } from '../../engine/gasProbe';
import { ProbeControls } from '../../components/GasProbeControls';
import { GasProbeModel } from '../../components/three/GasProbeModel';
import { Glass } from './ObservationScene';
const title = { air: 'Không khí', oxygen: 'Giàu O₂', carbon: 'Giàu CO₂', nitrogen: 'Giàu N₂' };
const note = {
  air: 'Không khí duy trì ngọn lửa. Que đóm còn tàn thường không bùng lại.',
  oxygen: 'O₂ duy trì sự cháy mạnh hơn và có thể làm que đóm còn tàn bùng cháy trở lại.',
  carbon:
    'Ngọn lửa tắt khi thiếu O₂. CO₂ làm đục dung dịch Ca(OH)₂ do tạo CaCO₃. Khi CO₂ dư, kết tủa có thể tan dần.',
  nitrogen:
    'Ngọn lửa cũng tắt trong mẫu giàu N₂. Giọt Ca(OH)₂ vẫn trong. Chỉ quan sát ngọn lửa tắt chưa đủ để kết luận có CO₂.',
};
type Gas = keyof typeof gases;
const choices = Object.keys(gases) as Gas[];
const btn =
  'rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-semibold cursor-pointer hover:bg-sky-50 inline-flex items-center gap-1';
export default function PracticeGas({ close }: { close: () => void }) {
  const [gas, select] = useState<Gas>('oxygen'),
    [blind, hide] = useState(false),
    [paused, pause] = useState(false);
  const [p, set] = useState<Probe>(() => freshProbe('ember'));
  const [guess, predict] = useState<Gas>();
  const [revealed, reveal] = useState(false);
  const [record, save] = useState<string[]>([]);
  const ref = useRef(p);
  const update = (next: Probe) => {
    ref.current = next;
    set(next);
  };
  const reset = (key: Gas, hidden = false) => {
    select(key);
    hide(hidden);
    predict(undefined);
    reveal(false);
    save([]);
    pause(false);
    update(freshProbe('ember'));
  };
  useEffect(() => {
    if (paused) return;
    let timer = 0,
      then = performance.now();
    function tick(now: number) {
      if (!document.hidden && now - then >= 32) {
        const old = ref.current;
        if (
          old.depth !== old.target ||
          (!['spent', 'out'].includes(old.result) &&
            !(old.tool === 'lime' && (!old.depth || old.dose >= 4 || (!gases[gas].co2 && old.result === 'clear'))))
        ) {
          const next = advanceProbe(old, gases[gas], Math.min(0.12, (now - then) / 1000));
          update(next);
          if (next.result !== old.result) {
            const line = (
              {
                out: 'Que tắt',
                relit: 'Tàn đỏ bùng lại',
                bright: 'Lửa sáng hơn',
                cloudy: 'Giọt vẩn đục',
                clearing: 'Đục rồi trong dần',
                clear: 'Giọt vẫn trong',
              } as Partial<Record<Probe['result'], string>>
            )[next.result];
            if (line) save((prev) => (prev.includes(line) ? prev : [...prev, line]));
          }
        }
        then = now;
      }
      timer = requestAnimationFrame(tick);
    }
    timer = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(timer);
  }, [gas, paused]);
  return (
    <section
      data-testid="gas-practice"
      className="flex min-w-0 min-h-0 flex-1 flex-col overflow-auto bg-slate-50 text-slate-800"
    >
      <header className="flex flex-wrap items-center gap-2 bg-white px-3 py-2">
        <button className={btn} aria-label="Quay lại" onClick={close}>
          <ArrowLeft size={16} />
        </button>
        <strong className="text-sm">Thử khí</strong>
        <select
          aria-label="Mẫu khí"
          className={btn}
          value={blind ? 'blind' : gas}
          onChange={(e) => reset(e.target.value as Gas)}
        >
          {blind && (
            <option value="blind" disabled>
              Mẫu ẩn
            </option>
          )}
          {choices.map((x) => (
            <option key={x} value={x}>
              {title[x]}
            </option>
          ))}
        </select>
        <button
          className={btn + ' ml-auto'}
          onClick={() => reset(choices[Math.floor(Math.random() * choices.length)], true)}
        >
          <Shuffle size={15} />
          {blind ? 'Đổi mẫu' : 'Đố lớp'}
        </button>
      </header>
      <div className="relative min-h-56 flex-1 bg-[#102031]">
        <Canvas frameloop="demand" camera={{ position: [1.3, 1.64, 5.96], fov: 39 }} dpr={[1, 1.5]}>
          <color attach="background" args={['#102031']} />
          <hemisphereLight intensity={1.6} />
          <directionalLight position={[3, 4, 5]} intensity={2} />
          <Environment resolution={128} frames={1}>
            <Lightformer position={[0, 4, 0]} rotation-x={Math.PI / 2} scale={[5, 3, 1]} intensity={2} />
            <Lightformer position={[-3, 1, 0]} rotation-y={Math.PI / 2} scale={[0.6, 5, 1]} intensity={5} />
            <Lightformer position={[3, 2, -2]} rotation-y={-Math.PI / 2} scale={[1, 5, 1]} intensity={4} />
          </Environment>
          <group position={[0, -0.43, 0]}>
            <mesh position={[0, -1.09, 0]}>
              <cylinderGeometry args={[1.84, 1.9, 0.16, 64]} />
              <meshStandardMaterial color="#405771" />
            </mesh>
            <Glass kind="zinc" />
            <GasProbeModel p={p} />
          </group>
          <OrbitControls makeDefault enablePan={false} minDistance={2.6} maxDistance={9} />
        </Canvas>
        <div className="pointer-events-none absolute left-3 top-3 rounded-lg bg-slate-950/50 px-3 py-2 text-sm font-semibold text-white">
          {blind && !revealed ? 'Mẫu chưa biết' : title[gas]}
        </div>
        <button
          className={btn + ' absolute right-3 top-3'}
          aria-label={paused ? 'Tiếp tục thử' : 'Tạm dừng thử'}
          onClick={() => pause(!paused)}
        >
          {paused ? <Play size={16} /> : <Pause size={16} />}
        </button>
        {record.length > 0 && (
          <p className="absolute inset-x-2 bottom-2 text-center text-xs text-cyan-100 pointer-events-none">
            {record.join(' · ')}
          </p>
        )}
      </div>
      <footer className="mx-auto w-full max-w-3xl space-y-2 p-3 text-xs">
        <ProbeControls inline paused={paused} p={p} set={(x) => x && update(x)} />
        {blind && !revealed ? (
          <div className="flex flex-wrap items-center gap-1">
            <span>Dự đoán</span>
            {choices.map((x) => (
              <button
                key={x}
                aria-pressed={guess === x}
                className={btn + ' aria-pressed:bg-sky-700 aria-pressed:text-white'}
                onClick={() => predict(x)}
              >
                {title[x]}
              </button>
            ))}
            <button className={btn} onClick={() => reveal(true)}>
              <Eye size={14} />
              Đáp án
            </button>
          </div>
        ) : (
          <p className="leading-relaxed sm:text-sm">
            {blind && guess && <strong>{guess === gas ? 'Đúng. ' : 'Thử so sánh lại. '}</strong>}
            {note[gas]}
          </p>
        )}
        <p className="text-[11px] text-slate-500">
          Bình khí mẫu duy trì thành phần cố định · Chỉ thực hành trong mô phỏng
        </p>
      </footer>
    </section>
  );
}
