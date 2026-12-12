import { cn } from "@/lib/utils";

export const Skeleton = ({ className }: { className?: string }) => <div aria-hidden className={cn("animate-pulse rounded-xl bg-line/70", className)} />;

export const HeadingSkeleton = () => (
  <div role="status" aria-label="Loading"><Skeleton className="h-8 w-56" /><Skeleton className="mt-2 h-4 w-72 max-w-full" /></div>
);
export const ListSkeleton = ({ count = 4, className = "h-28" }: { count?: number; className?: string }) => (
  <div className="space-y-3">{Array.from({ length: count }, (_, i) => <Skeleton key={i} className={cn("rounded-2xl", className)} />)}</div>
);
export const GridSkeleton = ({ count = 6 }: { count?: number }) => (
  <div className="grid gap-3 sm:grid-cols-2">{Array.from({ length: count }, (_, i) => <Skeleton key={i} className="h-36 rounded-2xl" />)}</div>
);
export const PodiumSkeleton = () => (
  <div>
    <div className="mb-5 flex gap-2">{[0, 1, 2, 3].map((i) => <Skeleton key={i} className="h-10 w-24 rounded-full" />)}</div>
    <div className="mb-5 grid grid-cols-3 items-end gap-2"><Skeleton className="h-40 rounded-2xl" /><Skeleton className="h-48 rounded-2xl" /><Skeleton className="h-36 rounded-2xl" /></div>
    <ListSkeleton count={4} className="h-14" />
  </div>
);
export const CourtSkeleton = () => (
  <div className="mx-auto max-w-md space-y-3" role="status" aria-label="Loading court">
    <Skeleton className="h-10" /><Skeleton className="h-10" /><Skeleton className="aspect-[360/520] w-full rounded-3xl" /><Skeleton className="h-12" />
  </div>
);
