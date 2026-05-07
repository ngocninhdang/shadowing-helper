import { addDays } from "@/lib/dates";

type Props = {
  endDate: string; // YYYY-MM-DD
  days: number;
  activity: Record<string, number>; // date → minutes
};

export function Heatmap({ endDate, days, activity }: Props) {
  // Build an array of dates from endDate backwards, then forward to end of week
  const [ey, em, ed] = endDate.split("-").map(Number);
  const endJs = new Date(Date.UTC(ey, em - 1, ed));
  const endDow = endJs.getUTCDay(); // 0 = Sunday
  // Include trailing blanks so grid ends on end-of-week column
  const trailing = 6 - endDow;
  const total = days + trailing;

  const cells: Array<{ date: string | null; minutes: number }> = [];
  for (let i = total - 1; i >= 0; i--) {
    if (i < trailing) {
      cells.push({ date: null, minutes: 0 });
    } else {
      const date = addDays(endDate, -(i - trailing));
      cells.push({ date, minutes: activity[date] ?? 0 });
    }
  }

  // Group into 7-row columns (Sun..Sat)
  const columns: typeof cells[] = [];
  for (let i = 0; i < cells.length; i += 7) {
    columns.push(cells.slice(i, i + 7));
  }

  return (
    <div className="overflow-x-auto scroll-thin">
      <div className="flex gap-[3px] w-max">
        {columns.map((col, ci) => (
          <div key={ci} className="flex flex-col gap-[3px]">
            {col.map((cell, ri) => (
              <div
                key={ri}
                title={cell.date ? `${cell.date}: ${cell.minutes} phút` : ""}
                className={`w-3 h-3 rounded-[3px] ${cellColor(cell.minutes, cell.date)}`}
              />
            ))}
          </div>
        ))}
      </div>
    </div>
  );
}

function cellColor(minutes: number, date: string | null): string {
  if (!date) return "bg-transparent";
  if (minutes <= 0) return "bg-[color:var(--surface-muted)] border border-[color:var(--border)]";
  if (minutes < 5) return "bg-[color:var(--accent)]/30";
  if (minutes < 15) return "bg-[color:var(--accent)]/55";
  if (minutes < 30) return "bg-[color:var(--accent)]/80";
  return "bg-[color:var(--accent)]";
}
