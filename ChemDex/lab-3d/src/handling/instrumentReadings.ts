import type { InstrumentId } from './instrumentCatalog';
import { isLessonVessel } from './instrumentCatalog';
import { useAppStore } from '../store/useAppStore';
import { useInstrumentStore } from './instrumentState';
import { balanceLoad, balanceLoadProblem, currentInstrumentPosition, buretteReceiver, resolveInstrumentTarget } from './instrumentOperations';
import { matchingBalanceObservation } from './balanceObservation';
import { BALANCE_RESOLUTION_G } from '../engine/interactionEngine';
import { lessonRuntime } from '../lesson/runtime';
import { neutralPhAtTemperature } from '../science/aqueousTemperature';
import { sampleMeasurement } from '../science/sampleMeasurement';
import type { VesselState } from '../types/chemistry';
import { probeDisplayKey, probeStatusText, type ProbeTool } from './probeDisplay';
import { useLabEnvironment } from '../store/useLabEnvironment';

export function readSample(vessel: VesselState | null | undefined) {
  const scenarioPh = vessel && isLessonVessel(vessel.id)
    ? lessonRuntime.list().find(session => session.vesselId === vessel.id)?.environment.pH : undefined;
  return sampleMeasurement(vessel, scenarioPh);
}

export interface InstrumentReading {
  value: string;
  unit: string;
  valid: boolean;
  context: string;
  details: { label: string; value: string }[];
}

function liveProbeDisplay(tool: ProbeTool, vessel: VesselState | null, sample: ReturnType<typeof readSample>) {
  const state = useAppStore.getState(), display = useInstrumentStore.getState().probeDisplays[tool];
  const key = probeDisplayKey(tool, vessel, sample, state.pourEpoch, state.activeTool === tool && !state.moveMode,
    useLabEnvironment.getState().conditions.temperature_c);
  return display?.key === key && (display.value === null || Number.isFinite(display.value)) ? display : null;
}

export function readInstrument(id: InstrumentId): InstrumentReading {
  const state = useAppStore.getState();
  const target = resolveInstrumentTarget();
  const instruments = useInstrumentStore.getState();
  switch (id) {
    case 'pipette': {
      const sample = state.pipetteSample;
      return {
        value: (sample?.volume_ml ?? 0).toFixed(3),
        unit: 'mL',
        valid: true,
        context: sample && sample.volume_ml > 0 ? 'Mẫu đang giữ trong pipet' : 'Pipet rỗng',
        details: [
          { label: 'Khối lượng mẫu', value: `${(sample?.mass_g ?? 0).toFixed(4)} g` },
          { label: 'Thành phần', value: sample?.contents.filter(item => item.moles > 1e-12).map(item => item.formula).join(', ') || '—' },
          { label: 'Nhiễm chéo', value: state.toolContamination.pipette ?? 'Đã sạch' },
        ],
      };
    }
    case 'balance': {
      const load = balanceLoad();
      const problem = balanceLoadProblem(load);
      const english = state.language === 'en';
      const observation = instruments.balanceObservation;
      const current = !problem && matchingBalanceObservation(observation, load.vessel, state.pourEpoch,
        instruments.balanceTare_g, currentInstrumentPosition('balance')) ? observation : null;
      const settled = !!current?.settled && current.value_g === current.target_g;
      return {
        value: current?.value_g.toFixed(2) ?? '—',
        unit: 'g',
        valid: settled,
        context: problem ?? load.vessel?.name ?? (english ? 'Pan empty' : 'Đĩa cân trống'),
        details: [
          { label: english ? 'Status' : 'Trạng thái', value: problem ?? (!current
            ? (english ? 'Waiting for balance display' : 'Chờ số đọc từ cân')
            : settled ? (english ? 'Stable' : 'Đã ổn định') : (english ? 'Settling' : 'Đang ổn định')) },
          { label: english ? 'Tare offset' : 'Mốc trừ bì', value: `${instruments.balanceTare_g.toFixed(2)} g` },
          { label: english ? 'Resolution' : 'Độ chia', value: `${BALANCE_RESOLUTION_G.toFixed(2)} g` },
          { label: english ? 'Reading type' : 'Loại số đo', value: english ? 'Vessel and sample mass, less TARE' : 'Khối lượng cả bình, trừ mốc TARE' },
        ],
      };
    }
    case 'burette': {
      const burette = state.burette;
      return {
        value: burette.currentVolume_ml.toFixed(3),
        unit: 'mL',
        valid: true,
        context: `${burette.reagentFormula} · ${burette.concentration_M} M`,
        details: [
          { label: 'Bình dưới đầu buret', value: buretteReceiver()?.name ?? 'Chưa có' },
          { label: 'Khóa', value: burette.isDispensing ? 'Đang mở' : 'Đang đóng' },
          { label: 'Lưu lượng', value: `${(burette.isDispensing ? burette.flowRate_ml_s : 0).toFixed(3)} mL/s` },
        ],
      };
    }
    case 'thermometer': {
      const measured = readSample(target);
      const display = liveProbeDisplay('thermometer', target, measured);
      const status = probeStatusText(display?.status ?? 'waiting', state.language);
      return {
        value: display?.value?.toFixed(1) ?? '—',
        unit: '°C',
        valid: display?.status === 'stable' && display.value !== null,
        context: display && ['stable', 'settling', 'moving'].includes(display.status) ? target?.name ?? status : status,
        details: [{ label: state.language === 'en' ? 'Status' : 'Trạng thái', value: status },
          { label: state.language === 'en' ? 'Reading' : 'Giá trị', value: state.language === 'en'
            ? 'Live thermometer display; thermal response has a delay' : 'Số đọc trên nhiệt kế; đầu đo có độ trễ nhiệt' }],
      };
    }
    case 'ph_meter': {
      const lesson = target && isLessonVessel(target.id)
        ? lessonRuntime.list().find(session => session.vesselId === target.id)
        : null;
      const observation = readSample(target), display = liveProbeDisplay('ph_meter', target, observation);
      const status = probeStatusText(display?.status ?? 'waiting', state.language);
      return {
        value: display?.value?.toFixed(2) ?? '---',
        unit: 'pH',
        valid: display?.status === 'stable' && display.value !== null,
        context: display && ['stable', 'settling', 'moving'].includes(display.status) ? target?.name ?? status : status,
        details: [{
          label: 'Cơ sở',
          value: lesson ? 'pH điều kiện kịch bản; không suy ra từ cân bằng axit–bazơ'
            : observation.basis === 'ideal_aqueous_25c'
              ? 'Cân bằng điện tích dung dịch lý tưởng; hằng số ở 25 °C, chưa hiệu chỉnh hoạt độ/nhiệt độ'
              : observation.basis === 'ideal_aqueous_temperature'
                ? `Cân bằng dung dịch lý tưởng; hằng số tại ${observation.referenceTemperature_c!.toFixed(1)} °C, chưa hiệu chỉnh hoạt độ`
              : observation.reason,
        }, { label: state.language === 'en' ? 'Status' : 'Trạng thái', value: status }, ...(!lesson && observation.basis ? [{ label: 'Mốc trung tính',
          value: `pH ${neutralPhAtTemperature(observation.referenceTemperature_c ?? 25)?.toFixed(2) ?? '---'} theo nhiệt độ của mô hình` }] : [])],
      };
    }
    case 'stirring_rod':
      return {
        value: state.stirringVesselId ? 'Đang khuấy' : state.manualRodId ? 'Xoay vòng để khuấy' : 'Sẵn sàng',
        unit: '',
        valid: Boolean(target),
        context: target?.name ?? 'Chọn bình cần khuấy',
        details: [{ label: 'Nhiễm chéo', value: state.toolContamination.stirring_rod ?? 'Đã sạch' }],
      };
    case 'spatula':
      return {
        value: state.spatulaState.mass_g.toFixed(3),
        unit: 'g',
        valid: Boolean(state.spatulaState.chemical),
        context: state.spatulaState.chemical ?? 'Thìa rỗng',
        details: [{ label: 'Nhiễm chéo', value: state.toolContamination.spatula ?? 'Đã sạch' }],
      };
    case 'sponge':
      return {
        value: Object.values(state.spills).reduce((sum, spill) => sum + spill.mass_g, 0).toFixed(3),
        unit: 'g',
        valid: true,
        context: `${Object.keys(state.spills).length} vết tràn trên bàn`,
        details: [{ label: 'Chất thải đã thu gom', value: `${state.wasteMass_g.toFixed(3)} g` }],
      };
  }
}
