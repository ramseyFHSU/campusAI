import { useCallback, useEffect, useState } from 'react';
import { apiError } from '../utils/errors';

/**
 * Load data for a page and track loading / error state.
 * `request` returns an axios promise; it re-runs whenever `deps` change or
 * `reload()` is called. Responses that arrive after a newer request started
 * are ignored, so fast typing in a search box never shows stale results.
 */
export default function useApi(request, deps = [], fallbackMessage) {
  const [state, setState] = useState({ data: null, loading: true, error: '' });
  const [version, setVersion] = useState(0);

  useEffect(() => {
    let current = true;
    setState((previous) => ({ ...previous, loading: true, error: '' }));
    request()
      .then((response) => current && setState({ data: response.data, loading: false, error: '' }))
      .catch((error) => current && setState({ data: null, loading: false, error: apiError(error, fallbackMessage) }));
    return () => {
      current = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [...deps, version]);

  const reload = useCallback(() => setVersion((value) => value + 1), []);
  return { ...state, reload };
}
