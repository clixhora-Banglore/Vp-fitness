import { useEffect, useState } from 'react';

export const ROUTES = {
  home: '/',
  watchDemo: '/watch-demo',
  privacyPolicy: '/privacy-policy',
  termsAndConditions: '/terms-and-conditions',
  refundPolicy: '/refund-policy',
  adminLogin: '/admin/login',
  adminDashboard: '/admin/dashboard',
} as const;

export function normalizePathname(pathname: string): string {
  if (!pathname || pathname === '/') return '/';
  const cleaned = pathname.replace(/\/+$/, '');
  return cleaned || '/';
}

const ROUTE_CHANGE_EVENT = 'vp:routechange';

export function navigateTo(to: string): void {
  if (typeof window === 'undefined') return;

  if (to.startsWith('#')) {
    const target = document.getElementById(to.slice(1));
    if (target) {
      target.scrollIntoView({ behavior: 'smooth' });
      window.history.replaceState(null, '', to);
    }
    return;
  }

  const [rawPath, queryAndHash] = to.split('?');
  const [pathPart, hashOnly] = (rawPath || '/').split('#');
  const nextPath = normalizePathname(pathPart || '/');
  const nextSearch = queryAndHash ? `?${queryAndHash.split('#')[0]}` : '';
  const hash =
    hashOnly ?? (queryAndHash && queryAndHash.includes('#') ? queryAndHash.split('#')[1] : undefined);

  const currentPath = normalizePathname(window.location.pathname);
  const currentSearch = window.location.search;

  const fullUrl = `${nextPath}${nextSearch}${hash ? `#${hash}` : ''}`;

  if (nextPath !== currentPath || nextSearch !== currentSearch) {
    window.history.pushState(null, '', fullUrl);
    window.dispatchEvent(new Event(ROUTE_CHANGE_EVENT));

    if (hash) {
      requestAnimationFrame(() => {
        setTimeout(() => {
          document.getElementById(hash)?.scrollIntoView({ behavior: 'smooth' });
        }, 60);
      });
    } else {
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
    return;
  }

  if (hash) {
    document.getElementById(hash)?.scrollIntoView({ behavior: 'smooth' });
    window.history.replaceState(null, '', fullUrl);
  } else {
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }
}

export function usePathname(): string {
  const [pathname, setPathname] = useState<string>(() =>
    typeof window === 'undefined' ? '/' : normalizePathname(window.location.pathname)
  );

  useEffect(() => {
    const handleChange = () => {
      setPathname(normalizePathname(window.location.pathname));
    };

    window.addEventListener('popstate', handleChange);
    window.addEventListener(ROUTE_CHANGE_EVENT, handleChange);
    return () => {
      window.removeEventListener('popstate', handleChange);
      window.removeEventListener(ROUTE_CHANGE_EVENT, handleChange);
    };
  }, []);

  return pathname;
}
