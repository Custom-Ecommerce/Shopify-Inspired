import { CountUp } from "./count-up";

const PRODUCT_LIMIT = /^Up to (\d+) (products?)$/;

/** A plan card's line. The product limit (the plan's real number, worked out in lib/plan-view.ts) counts up; every other line is plain text. */
export function PlanFeature({ text }: { text: string }) {
  const limit = PRODUCT_LIMIT.exec(text);
  if (limit === null) return <>{text}</>;
  return (
    <>
      Up to <CountUp value={Number(limit[1])} /> {limit[2]}
    </>
  );
}
