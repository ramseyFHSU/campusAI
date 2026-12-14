/** Turn a failed request into a sentence a person can act on. */
export function apiError(error, fallback = 'Something went wrong. Please try again.') {
  if (!error?.response) {
    return "We couldn't reach the server. Check your connection and try again.";
  }
  const { data, status } = error.response;
  if (data?.message) return data.message;
  if (data?.errors?.[0]?.msg) return data.errors[0].msg;
  if (status === 413) return 'That file is too large.';
  if (status === 429) return 'Too many requests. Please wait a moment and try again.';
  return fallback;
}
