import React, { useMemo, useState } from 'react';
import { Check, Copy, Flame, Snowflake, Zap, Layers, Scale } from 'lucide-react';
import {
  analyzeChemicalEquation,
  computeLiveVesselStoichiometry,
  tokenizeChemicalFormula,
  type ParsedEquationTerm,
} from '../science/equationAnalyzer';
import type { VesselState } from '../types/chemistry';

/**
 * Renders a single chemical formula (e.g. "CuSO4·5H2O", "[Ag(NH3)2]+", "Fe2(SO4)3")
 * using real <sub> and <sup> tags so visual typography is textbook-crisp while
 * DOM `.textContent` remains identical to the ASCII formula for automated tests!
 */
export const ChemicalFormula = React.memo(function ChemicalFormula({
  formula,
  className = '',
}: {
  formula: string;
  className?: string;
}) {
  const parsed = useMemo(() => tokenizeChemicalFormula(formula), [formula]);
  return (
    <span className={`inline-baseline font-semibold tracking-tight ${className}`}>
      {parsed.segments.map((seg, i) => {
        if (seg.kind === 'sub') {
          return (
            <sub key={i} className="text-[0.74em] leading-none font-semibold">
              {seg.value}
            </sub>
          );
        }
        if (seg.kind === 'sup') {
          return (
            <sup key={i} className="text-[0.72em] leading-none font-bold text-amber-500">
              {seg.value}
            </sup>
          );
        }
        if (seg.kind === 'dot') {
          return (
            <span key={i} className="mx-0.5 opacity-80">
              ·
            </span>
          );
        }
        return <React.Fragment key={i}>{seg.value}</React.Fragment>;
      })}
      {parsed.phase && (
        <span className="ml-0.5 text-[0.76em] font-normal opacity-70">({parsed.phase})</span>
      )}
      {parsed.symbol && (
        <span
          className={`ml-0.5 font-bold ${
            parsed.symbol === '↓' ? 'text-amber-400' : 'text-sky-400'
          }`}
        >
          {parsed.symbol}
        </span>
      )}
    </span>
  );
});

function RenderedTerm({ term, dark }: { term: ParsedEquationTerm; dark: boolean }) {
  return (
    <span className="inline-flex items-baseline whitespace-nowrap">
      {term.coeffText && (
        <span className={`mr-0.5 font-extrabold ${dark ? 'text-cyan-300' : 'text-blue-600'}`}>
          {term.coeffText}
        </span>
      )}
      <span className="inline-baseline font-semibold">
        {term.segments.map((seg, i) => {
          if (seg.kind === 'sub') {
            return (
              <sub key={i} className="text-[0.75em] leading-none">
                {seg.value}
              </sub>
            );
          }
          if (seg.kind === 'sup') {
            return (
              <sup
                key={i}
                className={`text-[0.72em] leading-none font-bold ${
                  dark ? 'text-amber-300' : 'text-indigo-600'
                }`}
              >
                {seg.value}
              </sup>
            );
          }
          return <React.Fragment key={i}>{seg.value}</React.Fragment>;
        })}
      </span>
      {term.phase && (
        <span
          className={`ml-0.5 text-[0.74em] font-mono ${
            dark ? 'text-slate-400' : 'text-slate-500'
          }`}
        >
          ({term.phase})
        </span>
      )}
      {term.symbol && (
        <span
          className={`ml-0.5 font-bold ${
            term.symbol === '↓'
              ? dark
                ? 'text-amber-300'
                : 'text-amber-600'
              : dark
                ? 'text-sky-300'
                : 'text-sky-600'
          }`}
          title={term.symbol === '↓' ? 'Kết tủa' : 'Chất khí thoát ra'}
        >
          {term.symbol}
        </span>
      )}
    </span>
  );
}

export interface ChemicalEquationCardProps {
  equation: string;
  ionicEquation?: string;
  family?: string;
  condition?: string;
  deltaH_kJ?: number | null;
  vessel?: Pick<VesselState, 'contents'> | null;
  language?: 'en' | 'vi';
  compact?: boolean;
  theme?: 'dark' | 'light';
}

export const ChemicalEquationCard = React.memo(function ChemicalEquationCard({
  equation,
  ionicEquation,
  family,
  condition,
  deltaH_kJ,
  vessel,
  language = 'vi',
  compact = false,
  theme = 'light',
}: ChemicalEquationCardProps) {
  const [copiedMode, setCopiedMode] = useState<'unicode' | 'latex' | null>(null);
  const [activeSubView, setActiveSubView] = useState<'ionic' | 'redox' | 'stoich' | null>(null);

  const analyzed = useMemo(
    () => analyzeChemicalEquation(equation, ionicEquation, condition, family),
    [equation, ionicEquation, condition, family]
  );

  const stoichRows = useMemo(
    () => (activeSubView === 'stoich' ? computeLiveVesselStoichiometry(analyzed, vessel) : []),
    [activeSubView, analyzed, vessel]
  );

  const t = (en: string, vi: string) => (language === 'en' ? en : vi);
  const dark = theme === 'dark';

  const copyText = (mode: 'unicode' | 'latex') => {
    const text = mode === 'latex' ? analyzed.latexText : analyzed.unicodeText;
    void navigator.clipboard?.writeText(text).then(() => {
      setCopiedMode(mode);
      setTimeout(() => setCopiedMode(null), 1600);
    });
  };

  const hasIonic = Boolean(analyzed.netIonic || analyzed.completeIonic);
  const hasRedox = analyzed.isRedox && analyzed.redoxSteps.length > 0;
  const hasStoich = Boolean(vessel && vessel.contents.length > 0);

  return (
    <div
      className={`rounded-xl border transition-colors ${
        dark
          ? 'bg-slate-900 border-slate-800 text-slate-100 shadow-inner'
          : 'bg-white border-slate-200 text-slate-800 shadow-2xs'
      } ${compact ? 'p-2.5 space-y-2' : 'p-3 space-y-2.5'}`}
    >
      {/* Top Badges: Reaction Class + Enthalpy + Copy Buttons */}
      <div className="flex flex-wrap items-center justify-between gap-1.5">
        <div className="flex flex-wrap items-center gap-1.5">
          <span
            className={`text-[9px] font-bold px-1.5 py-0.5 rounded uppercase tracking-wider ${
              analyzed.isRedox
                ? dark
                  ? 'bg-amber-500/20 text-amber-300 border border-amber-500/30'
                  : 'bg-amber-50 text-amber-800 border border-amber-200'
                : dark
                  ? 'bg-cyan-500/15 text-cyan-300 border border-cyan-500/25'
                  : 'bg-blue-50 text-blue-700 border border-blue-200'
            }`}
          >
            {language === 'en' ? analyzed.classification_en : analyzed.classification_vi}
          </span>

          {typeof deltaH_kJ === 'number' && Number.isFinite(deltaH_kJ) && Math.abs(deltaH_kJ) > 0.05 && (
            <span
              className={`inline-flex items-center gap-0.5 text-[9px] font-mono font-bold px-1.5 py-0.5 rounded ${
                deltaH_kJ < 0
                  ? dark
                    ? 'bg-rose-500/20 text-rose-300'
                    : 'bg-rose-50 text-rose-700 border border-rose-200'
                  : dark
                    ? 'bg-sky-500/20 text-sky-300'
                    : 'bg-sky-50 text-sky-700 border border-sky-200'
              }`}
              title={
                deltaH_kJ < 0
                  ? t('Exothermic reaction (releases heat)', 'Phản ứng tỏa nhiệt (ΔH < 0)')
                  : t('Endothermic reaction (absorbs heat)', 'Phản ứng thu nhiệt (ΔH > 0)')
              }
            >
              {deltaH_kJ < 0 ? <Flame size={10} /> : <Snowflake size={10} />}
              ΔH° = {deltaH_kJ > 0 ? `+${deltaH_kJ.toFixed(1)}` : deltaH_kJ.toFixed(1)} kJ
            </span>
          )}
        </div>

        <div className="flex items-center gap-1">
          <button
            type="button"
            onClick={() => copyText('unicode')}
            className={`inline-flex items-center gap-1 px-1.5 py-0.5 rounded text-[9px] font-semibold transition-colors cursor-pointer ${
              dark
                ? 'bg-slate-800 hover:bg-slate-700 text-slate-300'
                : 'bg-slate-100 hover:bg-slate-200 text-slate-600'
            }`}
            title={t('Copy Unicode equation', 'Sao chép phương trình')}
          >
            {copiedMode === 'unicode' ? <Check size={10} className="text-emerald-400" /> : <Copy size={10} />}
            <span>{copiedMode === 'unicode' ? t('Copied', 'Đã chép') : 'PT'}</span>
          </button>
          {!compact && (
            <button
              type="button"
              onClick={() => copyText('latex')}
              className={`inline-flex items-center gap-1 px-1.5 py-0.5 rounded text-[9px] font-mono transition-colors cursor-pointer ${
                dark
                  ? 'bg-slate-800 hover:bg-slate-700 text-slate-400'
                  : 'bg-slate-100 hover:bg-slate-200 text-slate-600'
              }`}
              title={t('Copy LaTeX formula', 'Sao chép mã LaTeX')}
            >
              {copiedMode === 'latex' ? <Check size={10} className="text-emerald-400" /> : <span>TeX</span>}
            </button>
          )}
        </div>
      </div>

      {/* Main Formatted Molecular Equation */}
      <div
        className={`flex flex-wrap items-center gap-x-1.5 gap-y-1 text-[13px] leading-relaxed ${
          dark ? 'text-emerald-300' : 'text-slate-900'
        }`}
      >
        {analyzed.reactants.map((term, idx) => (
          <React.Fragment key={`r-${idx}`}>
            {idx > 0 && <span className={dark ? 'text-slate-400' : 'text-slate-400'}>+</span>}
            <RenderedTerm term={term} dark={dark} />
          </React.Fragment>
        ))}

        {/* Reaction Arrow with Stacked Condition */}
        <span className="inline-flex flex-col items-center justify-center mx-1 align-middle leading-none">
          {analyzed.condition && (
            <span
              className={`text-[9px] font-semibold px-1 leading-tight mb-0.5 ${
                dark ? 'text-amber-300' : 'text-amber-700'
              }`}
            >
              {analyzed.condition}
            </span>
          )}
          <span className={`text-sm font-bold ${dark ? 'text-cyan-300' : 'text-blue-600'}`}>
            {analyzed.isReversible ? '⇌' : '→'}
          </span>
        </span>

        {analyzed.products.map((term, idx) => (
          <React.Fragment key={`p-${idx}`}>
            {idx > 0 && <span className={dark ? 'text-slate-400' : 'text-slate-400'}>+</span>}
            <RenderedTerm term={term} dark={dark} />
          </React.Fragment>
        ))}
      </div>

      {/* Always-visible Net Ionic summary when compact=false and netIonic exists */}
      {analyzed.netIonic && !compact && activeSubView !== 'ionic' && (
        <div
          className={`pt-1.5 border-t text-[11px] font-mono break-words ${
            dark ? 'border-slate-800 text-slate-300' : 'border-slate-100 text-slate-700'
          }`}
        >
          <span className={`text-[9px] font-sans font-bold uppercase mr-1.5 ${dark ? 'text-cyan-400' : 'text-teal-700'}`}>
            {t('Net Ionic:', 'Ion rút gọn:')}
          </span>
          {analyzed.netIonic}
        </div>
      )}

      {/* Interactive Deep-Dive Pills (Ionic Breakdown / Redox Electron Transfer / Live Mole Table) */}
      {(hasIonic || hasRedox || hasStoich) && !compact && (
        <div className="flex flex-wrap gap-1 pt-0.5">
          {hasIonic && (
            <button
              type="button"
              onClick={() => setActiveSubView(v => (v === 'ionic' ? null : 'ionic'))}
              className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[10px] font-semibold transition-colors cursor-pointer ${
                activeSubView === 'ionic'
                  ? 'bg-cyan-600 text-white'
                  : dark
                    ? 'bg-slate-800 text-slate-300 hover:bg-slate-700'
                    : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
              }`}
            >
              <Layers size={10} />
              <span>{t('Ionic Detail', 'Chi tiết Ion')}</span>
            </button>
          )}
          {hasRedox && (
            <button
              type="button"
              onClick={() => setActiveSubView(v => (v === 'redox' ? null : 'redox'))}
              className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[10px] font-semibold transition-colors cursor-pointer ${
                activeSubView === 'redox'
                  ? 'bg-amber-600 text-white'
                  : dark
                    ? 'bg-slate-800 text-amber-300 hover:bg-slate-700'
                    : 'bg-amber-50 text-amber-800 hover:bg-amber-100'
              }`}
            >
              <Zap size={10} />
              <span>{t('Electron Balance', 'Cân bằng e')}</span>
            </button>
          )}
          {hasStoich && (
            <button
              type="button"
              onClick={() => setActiveSubView(v => (v === 'stoich' ? null : 'stoich'))}
              className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[10px] font-semibold transition-colors cursor-pointer ${
                activeSubView === 'stoich'
                  ? 'bg-emerald-600 text-white'
                  : dark
                    ? 'bg-slate-800 text-emerald-300 hover:bg-slate-700'
                    : 'bg-emerald-50 text-emerald-800 hover:bg-emerald-100'
              }`}
            >
              <Scale size={10} />
              <span>{t('Mole Ledger', 'Lượng chất')}</span>
            </button>
          )}
        </div>
      )}

      {/* Expanded Sub-View: Complete & Net Ionic + Spectator Ions */}
      {activeSubView === 'ionic' && hasIonic && (
        <div
          className={`p-2 rounded-lg text-[11px] space-y-1.5 border ${
            dark ? 'bg-slate-950/80 border-slate-800 text-slate-200' : 'bg-slate-50 border-slate-200 text-slate-700'
          }`}
        >
          {analyzed.completeIonic && (
            <div>
              <span className="block text-[9px] font-bold uppercase opacity-65">
                {t('Complete Ionic Equation', 'Phương trình ion đầy đủ')}
              </span>
              <p className="font-mono break-words mt-0.5">{analyzed.completeIonic}</p>
            </div>
          )}
          {analyzed.netIonic && (
            <div>
              <span className="block text-[9px] font-bold uppercase text-cyan-500">
                {t('Net Ionic Equation', 'Phương trình ion rút gọn')}
              </span>
              <p className="font-mono font-semibold break-words mt-0.5">{analyzed.netIonic}</p>
            </div>
          )}
          {analyzed.spectatorIons.length > 0 && (
            <p className="text-[10px] opacity-75">
              {t('Spectator ions:', 'Ion rút gọn (không tham gia):')}{' '}
              <span className="font-mono">{analyzed.spectatorIons.join(', ')}</span>
            </p>
          )}
        </div>
      )}

      {/* Expanded Sub-View: Redox Oxidation States & Half-Processes */}
      {activeSubView === 'redox' && hasRedox && (
        <div
          className={`p-2 rounded-lg text-[11px] space-y-1.5 border ${
            dark ? 'bg-slate-950/80 border-amber-500/30 text-slate-200' : 'bg-amber-50/60 border-amber-200 text-slate-800'
          }`}
        >
          <div className="flex flex-wrap gap-x-3 gap-y-1 text-[10px]">
            {analyzed.reducingAgent && (
              <span>
                <strong>{t('Reducing agent:', 'Chất khử:')}</strong>{' '}
                <span className={`font-mono font-bold ${dark ? 'text-emerald-400' : 'text-emerald-700'}`}>{analyzed.reducingAgent}</span>
              </span>
            )}
            {analyzed.oxidizingAgent && (
              <span>
                <strong>{t('Oxidizing agent:', 'Chất oxi hóa:')}</strong>{' '}
                <span className={`font-mono font-bold ${dark ? 'text-rose-400' : 'text-rose-700'}`}>{analyzed.oxidizingAgent}</span>
              </span>
            )}
          </div>
          <div className="space-y-1 font-mono text-[10.5px]">
            {analyzed.redoxSteps.map((st, idx) => (
              <div key={idx} className={st.role === 'oxidation' ? (dark ? 'text-emerald-400' : 'text-emerald-700') : (dark ? 'text-amber-300' : 'text-amber-800')}>
                • {language === 'en' ? st.display_en : st.display_vi}
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Expanded Sub-View: Live Vessel Stoichiometry / Limiting Reagent */}
      {activeSubView === 'stoich' && stoichRows.length > 0 && (
        <div
          className={`p-2 rounded-lg text-[10.5px] border overflow-x-auto ${
            dark ? 'bg-slate-950/80 border-slate-800 text-slate-200' : 'bg-slate-50 border-slate-200 text-slate-800'
          }`}
        >
          <table className="w-full text-left">
            <thead>
              <tr className="opacity-65 border-b border-slate-700/40 text-[9px] uppercase">
                <th className="pb-1">{t('Species', 'Chất')}</th>
                <th className="pb-1 text-right">{t('Mol', 'Số mol')}</th>
                <th className="pb-1 text-right">{t('Mass', 'Khối lượng')}</th>
                <th className="pb-1 text-right">{t('State', 'Trạng thái')}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-700/25 font-mono">
              {stoichRows.map((r, idx) => (
                <tr key={idx}>
                  <td className="py-1 font-bold">{r.formula}</td>
                  <td className="py-1 text-right">
                    {r.currentMoles < 1e-6 ? '0' : r.currentMoles.toExponential(2)}
                  </td>
                  <td className="py-1 text-right">
                    {r.currentMass_g < 1e-5 ? '0 g' : `${r.currentMass_g.toFixed(3)} g`}
                  </td>
                  <td className="py-1 text-right font-sans text-[9.5px]">
                    {language === 'en' ? r.status_en : r.status_vi}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
});
