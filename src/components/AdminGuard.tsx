'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { checkSession } from '@/lib/api';

/** UI gate only. The real protection is server-side: every write API checks the session cookie. */
export default function AdminGuard({ children }: { children: React.ReactNode }) {
  const router = useRouter();
  const [ready, setReady] = useState(false);

  useEffect(() => {
    checkSession().then((ok) => {
      if (ok) setReady(true);
      else router.replace('/admin');
    });
  }, [router]);

  if (!ready) return null;
  return <>{children}</>;
}
