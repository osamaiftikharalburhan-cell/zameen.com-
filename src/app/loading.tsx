import { PageSkeleton } from "@/components/layout/page-skeletons";

/** Fallback while any page without its own loading.tsx fetches data. */
export default function Loading() {
  return <PageSkeleton />;
}
