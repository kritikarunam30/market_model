import { useState } from 'react';
import { moverBars } from '../pages/riskComponents';
import DivergingBars from './DivergingBars';
import LoadState from './LoadState';
import RangeButtons from './RangeButtons';
import Section from './Section';

const PERIODS = [
  { label: '1D', name: '1 day', key: '1d' },
  { label: '1W', name: '1 week', key: '1w' },
  { label: '1M', name: '1 month', key: '1m' },
];

const describeTotal = (change, periodName) => {
  if (change == null) return `There is not enough data for ${periodName}.`;
  if (change === 0) return `The score is unchanged over ${periodName}.`;
  return `The score ${change > 0 ? 'rose' : 'fell'} ${Math.abs(change).toFixed(2)} points over ${periodName}.`;
};

const ScoreMovers = ({ state, className }) => {
  const [periodLabel, setPeriodLabel] = useState('1M');
  const period = PERIODS.find((option) => option.label === periodLabel);

  return (
    <Section
      id="movers"
      title="What moved it"
      className={className}
      actions={
        <RangeButtons
          groupLabel="Period for score changes"
          options={PERIODS}
          selected={periodLabel}
          onSelect={setPeriodLabel}
        />
      }
    >
      <LoadState state={state} name="the score changes" height={200}>
        {(data) => (
          <>
            <p role="status" className="mb-3 text-sm text-soft">
              {describeTotal(data.current?.context?.changes?.[period.key], period.name)}
            </p>
            <DivergingBars items={moverBars(data.current?.context?.component_changes?.[period.key])} />
          </>
        )}
      </LoadState>
    </Section>
  );
};

export default ScoreMovers;
