import { useEffect } from 'react';
import { SITE_NAME } from '../constants';

/** Give each page its own browser tab / screen reader title. */
export default function usePageTitle(title) {
  useEffect(() => {
    document.title = title ? `${title} | ${SITE_NAME}` : SITE_NAME;
  }, [title]);
}
