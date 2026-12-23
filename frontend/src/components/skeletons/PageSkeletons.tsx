import {
  SkeletonPulse,
  SkeletonCardShell,
  SkeletonRow,
} from './SkeletonPrimitives'

/** Every Finances page: toolbar, summary, list */
export function FinancePageSkeleton() {
  return (
    <div className="space-y-6 animate-in fade-in duration-200">
      <div className="flex flex-wrap justify-between gap-3">
        <SkeletonPulse className="h-11 w-56 rounded-lg" />
        <SkeletonPulse className="h-11 w-44 rounded-lg" />
      </div>
      <SkeletonCardShell>
        <SkeletonPulse className="mb-3 h-4 w-24" />
        <SkeletonPulse className="h-9 w-44" />
      </SkeletonCardShell>
      <SkeletonCardShell>
        {[0, 1, 2, 3, 4, 5].map((i) => (
          <SkeletonRow key={i} wide />
        ))}
      </SkeletonCardShell>
    </div>
  )
}

/** Todo, Habits, Calendar: title + card list */
export function SimplePageSkeleton({ titleWidth = 'w-40' }: { titleWidth?: string }) {
  return (
    <div className="space-y-6 animate-in fade-in duration-200">
      <div className="space-y-2">
        <SkeletonPulse className={`h-8 ${titleWidth}`} />
        <SkeletonPulse className="h-4 w-64 max-w-full" />
      </div>
      <SkeletonCardShell>
        <div className="space-y-0">
          {[0, 1, 2, 3, 4].map((i) => (
            <SkeletonRow key={i} />
          ))}
        </div>
      </SkeletonCardShell>
    </div>
  )
}
