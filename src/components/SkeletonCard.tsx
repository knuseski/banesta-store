import { Skeleton } from 'primereact/skeleton';

export function SkeletonCard() {
  return (
    <div className="bg-white rounded-lg shadow-md overflow-hidden">
      <Skeleton width="100%" height="12rem" />
      <div className="p-4">
        <Skeleton width="60%" height="1.5rem" className="mb-2" />
        <Skeleton width="40%" height="1rem" className="mb-3" />
        <Skeleton width="100%" height="3rem" className="mb-3" />
        <div className="flex items-center justify-between">
          <Skeleton width="5rem" height="1.5rem" />
          <Skeleton width="3rem" height="2rem" />
        </div>
      </div>
    </div>
  );
}
