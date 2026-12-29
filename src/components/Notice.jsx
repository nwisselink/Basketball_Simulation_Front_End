/** What went wrong, if anything did. */
export function Notice({ error }) {
  return error ? <p className="notice" role="alert">{error}</p> : null;
}
