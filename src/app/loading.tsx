import { RoutePlaceholder } from '@/components/layout/RoutePlaceholder';

// Covers every route, so it picks the placeholder that fits the page being opened.
export default function Loading() {
  return <RoutePlaceholder />;
}
