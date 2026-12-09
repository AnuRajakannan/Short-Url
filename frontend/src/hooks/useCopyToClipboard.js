import { useCallback, useEffect, useRef, useState } from "react";
import { toast } from "sonner";

// Returns [copied, copy]. `copied` flips true for 2s so buttons can show a check icon.
export function useCopyToClipboard() {
  const [copied, setCopied] = useState(false);
  const timer = useRef();

  useEffect(() => () => clearTimeout(timer.current), []);

  const copy = useCallback(async (text, successMessage = "Copied to clipboard") => {
    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
      toast.success(successMessage);
      clearTimeout(timer.current);
      timer.current = setTimeout(() => setCopied(false), 2000);
    } catch {
      toast.error("Could not copy. Copy it manually instead.");
    }
  }, []);

  return [copied, copy];
}
