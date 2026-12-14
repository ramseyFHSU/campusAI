import { useEffect, useRef } from 'react';
import { useLocation } from 'react-router-dom';

/**
 * When the user moves to another page, start it at the top and move keyboard /
 * screen reader focus to its main content. The first page load is left alone
 * so keyboard users begin at the top of the document (skip link, then header).
 */
export default function ScrollToTop() {
  const { pathname } = useLocation();
  const previousPath = useRef(pathname);

  useEffect(() => {
    if (previousPath.current === pathname) return;
    previousPath.current = pathname;
    window.scrollTo(0, 0);
    document.getElementById('main-content')?.focus({ preventScroll: true });
  }, [pathname]);

  return null;
}
