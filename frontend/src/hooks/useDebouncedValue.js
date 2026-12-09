import { useEffect, useState } from "react";

// Returns `value` only after it has stopped changing for `delay` ms.
// Used for search so we do not spend rate-limited API calls on every keystroke.
export function useDebouncedValue(value, delay = 400) {
  const [debounced, setDebounced] = useState(value);

  useEffect(() => {
    const id = setTimeout(() => setDebounced(value), delay);
    return () => clearTimeout(id);
  }, [value, delay]);

  return debounced;
}
