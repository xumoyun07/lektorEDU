export function ScoreValue({ value, unit }: { value: number; unit: string }) {
  return (
    <div className="score-line">
      <span className="score-number">{value}</span>
      <span className="score-unit">{unit}</span>
    </div>
  );
}

export function ScoreScale({ value, label }: { value: number; label: string }) {
  const pct = Math.min(100, Math.max(0, ((value - 10) / 150) * 100));
  return (
    <div className="score-scale" role="img" aria-label={label}>
      <div className="score-track"><span style={{ width: pct + '%' }} /></div>
      <div className="score-ends"><span>10</span><span>160</span></div>
    </div>
  );
}

