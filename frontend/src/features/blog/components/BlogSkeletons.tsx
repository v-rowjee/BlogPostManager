import { Skeleton } from "@/components/ui/skeleton";

export function BlogFeedSkeleton() {
  return (
    <div role="status" aria-label="Loading stories" aria-busy="true">
      {Array.from({ length: 3 }, (_, index) => (
        <article
          key={index}
          className="py-8 first:pt-0"
          aria-hidden="true"
        >
          <div className="flex items-center gap-4">
            <Skeleton className="h-3 w-24 bg-sky-200" />
            <Skeleton className="h-3 w-20 bg-sky-200" />
            <Skeleton className="h-3 w-16 bg-sky-200" />
          </div>
          <Skeleton className="mt-5 h-8 w-3/4 bg-sky-200" />
          <div className="mt-5 space-y-3">
            <Skeleton className="h-4 w-full bg-sky-200" />
            <Skeleton className="h-4 w-full bg-sky-200" />
            <Skeleton className="h-4 w-2/3 bg-sky-200" />
          </div>
          <Skeleton className="mt-6 h-4 w-32 bg-sky-200" />
          {index < 2 && <div className="mt-8 border-b border-sky-200/70" />}
        </article>
      ))}
    </div>
  );
}

export function MyPostsSkeleton() {
  return (
    <div
      role="status"
      aria-label="Loading your stories"
      aria-busy="true"
      className="overflow-hidden rounded-2xl border border-sky-100 bg-white/75"
    >
      {Array.from({ length: 3 }, (_, index) => (
        <article
          key={index}
          aria-hidden="true"
          className={`p-5 sm:p-6 ${
            index < 2 ? "border-b border-sky-100" : ""
          }`}
        >
          <div className="flex flex-col gap-5 sm:flex-row sm:items-start sm:justify-between">
            <div className="min-w-0 flex-1">
              <Skeleton className="h-7 w-3/4" />
              <div className="mt-4 flex gap-4">
                <Skeleton className="h-3 w-24" />
                <Skeleton className="h-3 w-20" />
              </div>
              <div className="mt-5 space-y-2">
                <Skeleton className="h-4 w-full" />
                <Skeleton className="h-4 w-2/3" />
              </div>
            </div>
            <div className="flex gap-2">
              <Skeleton className="h-9 w-20" />
              <Skeleton className="h-9 w-24" />
            </div>
          </div>
        </article>
      ))}
    </div>
  );
}

export function BlogPostSkeleton({ showTitle = true }: { showTitle?: boolean }) {
  return (
    <div
      role="status"
      aria-label="Loading story"
      aria-busy="true"
    >
      {showTitle && (
        <>
          <Skeleton className="h-10 w-4/5" />
          <div className="mt-6 border-b border-sky-100 pb-8" />
        </>
      )}
      <div className="mt-8 space-y-4">
        <Skeleton className="h-5 w-full" />
        <Skeleton className="h-5 w-full" />
        <Skeleton className="h-5 w-5/6" />
      </div>
      <Skeleton className="mt-8 h-7 w-2/3" />
      <div className="mt-6 space-y-4">
        <Skeleton className="h-5 w-full" />
        <Skeleton className="h-5 w-11/12" />
        <Skeleton className="h-5 w-3/4" />
      </div>
    </div>
  );
}

export function PostEditorSkeleton() {
  return (
    <div
      role="status"
      aria-label="Loading story editor"
      aria-busy="true"
      className="flex min-h-[500px] flex-col"
    >
      <Skeleton className="mb-8 h-12 w-4/5" />
      <div className="space-y-4">
        <Skeleton className="h-5 w-full" />
        <Skeleton className="h-5 w-full" />
        <Skeleton className="h-5 w-11/12" />
        <Skeleton className="mt-8 h-5 w-full" />
        <Skeleton className="h-5 w-5/6" />
        <Skeleton className="h-5 w-4/5" />
      </div>
    </div>
  );
}
