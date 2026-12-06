const COLORS = {
  Low: '#5fd38d',
  Moderate: '#ffd84d',
  High: '#ff7a5c',
}

export default function RiskGauge({ percent, level }) {
  const color = COLORS[level] || '#ffd84d'
  const filled = Math.max(0, Math.min(100, percent))

  return (
    <div className="gauge">
      <svg
        viewBox="0 0 200 120"
        role="img"
        aria-label={`Estimated risk ${percent.toFixed(1)} percent, ${level}`}
      >
        <path d="M 20 100 A 80 80 0 0 1 180 100" pathLength="100" className="gauge-track" />
        <path
          d="M 20 100 A 80 80 0 0 1 180 100"
          pathLength="100"
          className="gauge-fill"
          style={{ stroke: color, strokeDasharray: `${filled} 100` }}
        />
        <text x="100" y="90" textAnchor="middle" className="gauge-value">
          {percent.toFixed(1)}%
        </text>
        <text x="100" y="111" textAnchor="middle" className="gauge-label" style={{ fill: color }}>
          {level} risk
        </text>
      </svg>
    </div>
  )
}
