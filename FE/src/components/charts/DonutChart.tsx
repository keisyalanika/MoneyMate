import type { CategoryUsage } from "@/types";
import { formatNumber } from "@/lib/format";

const COLORS = ["#592314", "#D95B27", "#E5B73F", "#A88F82", "#EFE8E0", "#C2410C"];

export function DonutChart({ data }: { data: CategoryUsage[] }) {
  const size = 168;
  const stroke = 34;
  const radius = (size - stroke) / 2;
  const circumference = 2 * Math.PI * radius;
  const total = data.reduce((sum, item) => sum + item.count, 0);

  const segments = data.reduce<
    Array<{ item: CategoryUsage; index: number; dash: number; offset: number; color: string }>
  >((acc, item, index) => {
    const previous = acc[acc.length - 1];
    const offset = previous ? previous.offset + previous.dash : 0;
    const ratio = total > 0 ? item.count / total : 0;
    const dash = ratio * circumference;
    acc.push({
      item,
      index,
      dash,
      offset,
      color: COLORS[index % COLORS.length],
    });
    return acc;
  }, []);

  return (
    <div className="flex flex-col items-center gap-5 md:flex-row">
      <div className="relative shrink-0" style={{ width: size, height: size }}>
        <svg width={size} height={size} className="-rotate-90">
          {segments.map((segment) => (
            <circle
              key={`${segment.item.name}-${segment.index}`}
              cx={size / 2}
              cy={size / 2}
              r={radius}
              fill="none"
              stroke={segment.color}
              strokeWidth={stroke}
              strokeDasharray={`${segment.dash} ${circumference - segment.dash}`}
              strokeDashoffset={-segment.offset}
              strokeLinecap="butt"
            />
          ))}
        </svg>
        <div className="absolute inset-0 flex flex-col items-center justify-center">
          <span className="text-[19px] font-extrabold text-ink">{formatNumber(total)}</span>
          <span className="text-[9px] text-subtle">pemakaian</span>
        </div>
      </div>

      <div className="flex w-full min-w-0 flex-1 flex-col gap-2.5">
        {segments.map((segment) => (
          <div key={`${segment.item.name}-${segment.index}`} className="flex items-center gap-2">
            <span
              className="size-2 shrink-0 rounded-full"
              style={{ backgroundColor: segment.color }}
            />
            <span className="flex-1 truncate text-[11px] text-ink">{segment.item.name}</span>
            <span className="text-[11px] font-bold text-subtle">{segment.item.percentage}%</span>
          </div>
        ))}
        <div className="h-px w-full bg-line" />
        <p className="text-[9px] leading-snug text-subtle">
          Jumlah transaksi per kategori, bukan nominal.
        </p>
      </div>
    </div>
  );
}
