import { gold } from "./gold";
import "./meter.css";

interface Props {
  readonly label: string;
  readonly used: number;
  readonly limit: number;
}

export const Meter = ({ label, used, limit }: Props) => (
  <div className={used > limit ? "meter meter-over" : "meter"}>
    <div className="meter-text">
      <span>{label}</span>
      <span>
        {gold(used)} / {gold(limit)}
      </span>
    </div>
    <div className="meter-track" role="progressbar" aria-label={label} aria-valuemin={0} aria-valuemax={limit} aria-valuenow={used}>
      <div className="meter-fill" style={{ width: `${Math.min(100, limit === 0 ? 100 : (used / limit) * 100)}%` }} />
    </div>
  </div>
);
