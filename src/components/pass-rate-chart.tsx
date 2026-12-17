import type { DayPassRate } from "@/lib/pass-rate";

const WIDTH = 720;
const HEIGHT = 200;
const PAD = { top: 12, right: 12, bottom: 28, left: 40 };

/** Line chart of daily pass rate (REQ-DASH-001). Days without results leave a gap. */
export function PassRateChart({ days }: { days: DayPassRate[] }) {
  const plotW = WIDTH - PAD.left - PAD.right;
  const plotH = HEIGHT - PAD.top - PAD.bottom;
  const x = (i: number) => PAD.left + (days.length <= 1 ? 0 : (i / (days.length - 1)) * plotW);
  const y = (rate: number) => PAD.top + (1 - rate) * plotH;

  // Split the line at days with no data instead of drawing through them.
  const segments: string[] = [];
  let current: string[] = [];
  days.forEach((day, i) => {
    if (day.passRate === null) {
      if (current.length) segments.push(current.join(" "));
      current = [];
    } else {
      current.push(`${current.length ? "L" : "M"}${x(i).toFixed(1)},${y(day.passRate).toFixed(1)}`);
    }
  });
  if (current.length) segments.push(current.join(" "));

  const withData = days.filter((d) => d.passRate !== null);
  const latest = withData.at(-1);
  const summary = latest
    ? `Pass rate over the last ${days.length} days. Most recent day with results, ${latest.date}: ${Math.round(latest.passRate! * 100)}%.`
    : `No results in the last ${days.length} days.`;

  return (
    <figure className="flex flex-col gap-2">
      <svg
        data-testid="pass-rate-chart"
        viewBox={`0 0 ${WIDTH} ${HEIGHT}`}
        role="img"
        aria-label={summary}
        className="h-auto w-full text-zinc-400"
      >
        {[0, 0.5, 1].map((tick) => (
          <g key={tick}>
            <line x1={PAD.left} x2={WIDTH - PAD.right} y1={y(tick)} y2={y(tick)} stroke="currentColor" strokeOpacity={0.3} />
            <text x={PAD.left - 6} y={y(tick) + 4} textAnchor="end" fontSize={11} fill="currentColor">
              {tick * 100}%
            </text>
          </g>
        ))}
        {[0, days.length - 1].map((i) => (
          <text key={i} x={x(i)} y={HEIGHT - 8} textAnchor={i === 0 ? "start" : "end"} fontSize={11} fill="currentColor">
            {days[i]?.date}
          </text>
        ))}
        {segments.map((d) => (
          <path key={d} d={d} fill="none" stroke="#2563eb" strokeWidth={2} strokeLinejoin="round" />
        ))}
        {days.map((day, i) =>
          day.passRate === null ? null : (
            <circle key={day.date} cx={x(i)} cy={y(day.passRate)} r={2.5} fill="#2563eb">
              <title>{`${day.date}: ${Math.round(day.passRate * 100)}% of ${day.total} results passed`}</title>
            </circle>
          ),
        )}
      </svg>
      <figcaption className="text-sm text-zinc-500">{summary} Days without results are left blank.</figcaption>
    </figure>
  );
}
