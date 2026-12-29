/** 진행 칸: 지난 칸은 노랑, 지금 칸은 진한 색 */
export default function Pips({ total, now, all = false, label }: { total: number; now: number; all?: boolean; label?: string }) {
  return (
    <span className="pips" {...(label ? { role: "img", "aria-label": label } : {})}>
      {Array.from({ length: total }, (_, i) => (
        <i key={i} className={`pip ${all || i + 1 < now ? "on" : i + 1 === now ? "now" : ""}`} />
      ))}
    </span>
  );
}
