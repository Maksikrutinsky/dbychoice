import { BlogProvider } from '@/context/BlogContext';
import { readContent } from '@/lib/server/content';

// Blog content is edited live from the admin panel, so render on request.
export const dynamic = 'force-dynamic';

export default async function BlogLayout({ children }: { children: React.ReactNode }) {
  const initialData = await readContent('blog').catch(() => null);
  return <BlogProvider initialData={initialData}>{children}</BlogProvider>;
}
