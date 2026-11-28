import { useEffect, useState } from 'react';

export const ROUTES = ['hra', 'vyuka', 'test'] as const;
export type Route = (typeof ROUTES)[number];

const parse = (): Route => {
  const id = window.location.hash.replace(/^#\/?/, '');
  return (ROUTES as readonly string[]).includes(id) ? (id as Route) : 'hra';
};

export function useHashRoute(): Route {
  const [route, setRoute] = useState<Route>(parse);
  useEffect(() => {
    const onChange = () => setRoute(parse());
    window.addEventListener('hashchange', onChange);
    return () => window.removeEventListener('hashchange', onChange);
  }, []);
  return route;
}
