import type { VesselState } from '../types/chemistry';
import type { sampleMeasurement } from '../science/sampleMeasurement';

export type ProbeTool = 'thermometer' | 'ph_meter';
export type ProbeStatus = 'air' | 'outside' | 'moving' | 'unsupported' | 'settling' | 'stable';
export interface ProbeDisplay {
  tool: ProbeTool;
  key: string;
  value: number | null;
  status: ProbeStatus;
}

/** Bind a displayed response to the selected sample and current insertion geometry. */
export function probeDisplayKey(tool: ProbeTool, vessel: VesselState | null | undefined,
  sample: ReturnType<typeof sampleMeasurement>, epoch: number, active: boolean, ambient: number): string {
  const thermal = tool === 'thermometer';
  const point = thermal ? sample.thermometerPoint : sample.phPoint;
  const target = thermal ? sample.temperature_c : sample.ph;
  return JSON.stringify([tool, epoch, vessel?.id ?? null, vessel?.effectSampleRevision ?? 0, active,
    point?.map(value => Number(value.toFixed(3))) ?? null, target?.toFixed(thermal ? 1 : 2) ?? null,
    thermal ? ambient.toFixed(1) : sample.basis]);
}

export function probeStatusText(status: ProbeStatus | 'waiting', language: string): string {
  const en = language === 'en';
  switch (status) {
    case 'air': return en ? 'Room air' : 'Không khí phòng';
    case 'outside': return en ? 'Probe outside sample' : 'Đầu đo ngoài mẫu';
    case 'moving': return en ? 'Moving to sample' : 'Đang đưa vào mẫu';
    case 'unsupported': return en ? 'pH model unavailable' : 'Chưa có mô hình pH';
    case 'settling': return en ? 'Settling' : 'Đang ổn định';
    case 'stable': return en ? 'Stable' : 'Đã ổn định';
    case 'waiting': return en ? 'Waiting for probe display' : 'Chờ số đọc từ đầu dò';
  }
}
