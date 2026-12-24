// The warning shown when a database request fails, worded by what actually went wrong.
export function describeSyncError(error: unknown, action: 'load' | 'save'): string {
  const code = (error as { code?: string } | null)?.code ?? '';
  const what =
    action === 'save' ? 'Your last change was not saved.' : 'Some information could not be loaded.';
  const why =
    code === 'permission-denied'
      ? 'The database refused access.'
      : code === 'resource-exhausted'
        ? 'The daily database limit has been reached.'
        : 'Check your connection and try again.';
  return `${what} ${why}`;
}
