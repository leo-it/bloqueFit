import { Button } from "@/components/ui/button";
import { formatWeekRange } from "@/lib/week";

export function WeekPager({
  weekStart,
  weekEnd,
  canPrevious,
  canNext,
  onPrevious,
  onNext,
}: {
  weekStart: string;
  weekEnd: string;
  canPrevious: boolean;
  canNext: boolean;
  onPrevious: () => void;
  onNext: () => void;
}) {
  return (
    <div className="flex items-center justify-between gap-3">
      <Button type="button" variant="secondary" onClick={onPrevious} disabled={!canPrevious}>
        Anterior
      </Button>
      <p className="text-center font-semibold">{formatWeekRange(weekStart, weekEnd)}</p>
      <Button type="button" variant="secondary" onClick={onNext} disabled={!canNext}>
        Siguiente
      </Button>
    </div>
  );
}
