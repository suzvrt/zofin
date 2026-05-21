import { useCallback, useState } from 'react';

/**
 * Erros só aparecem após `markAttempted()` (tentativa de submit inválida).
 */
export function useFormValidation() {
  const [attempted, setAttempted] = useState(false);

  const markAttempted = useCallback(() => setAttempted(true), []);
  const resetAttempted = useCallback(() => setAttempted(false), []);

  const fieldError = useCallback(
    (message: string | null | undefined): string | undefined => {
      if (!attempted || !message) return undefined;
      return message;
    },
    [attempted]
  );

  return {
    attempted,
    markAttempted,
    resetAttempted,
    fieldError,
  };
}
