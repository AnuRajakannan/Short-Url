import { zodResolver } from "@hookform/resolvers/zod";
import { Loader2 } from "lucide-react";
import { useForm } from "react-hook-form";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { createUrlSchema } from "@/schemas/url.schema";
import { useCreateUrl } from "../hooks/useCreateUrl";

// Hostname shown as a visual prefix for the custom code input.
const apiHost = (() => {
  try {
    return new URL(import.meta.env.VITE_API_BASE_URL).host;
  } catch {
    return "";
  }
})();

export default function CreateUrlForm({ onCreated, autoFocus = false }) {
  const {
    register,
    handleSubmit,
    reset,
    setError,
    formState: { errors, isSubmitting },
  } = useForm({
    resolver: zodResolver(createUrlSchema),
    defaultValues: { url: "", shortCode: "" },
  });

  const createMutation = useCreateUrl();
  const busy = isSubmitting || createMutation.isPending;

  const onSubmit = async (values) => {
    try {
      // `values` is already trimmed by the Zod schema.
      const created = await createMutation.mutateAsync(values);
      toast.success("Short URL created");
      reset();
      onCreated(created);
    } catch (error) {
      // Map the backend's answer back onto the form.
      if (error.status === 409) {
        setError("shortCode", { message: "That short code is already taken. Try another." });
        return;
      }
      const fields = Object.entries(error.fieldErrors ?? {});
      if (error.status === 400 && fields.length > 0) {
        for (const [field, message] of fields) {
          if (field === "url" || field === "shortCode") setError(field, { message });
        }
        return;
      }
      setError("root.server", { message: error.message });
      toast.error(error.message);
    }
  };

  return (
    <form onSubmit={handleSubmit(onSubmit)} noValidate className="space-y-5">
      <div className="space-y-2">
        <Label htmlFor="url">Destination URL</Label>
        <Input
          id="url"
          type="text"
          inputMode="url"
          autoComplete="off"
          autoFocus={autoFocus}
          placeholder="https://example.com/a/very/long/link"
          aria-invalid={Boolean(errors.url)}
          aria-describedby={errors.url ? "url-error" : undefined}
          {...register("url")}
        />
        {errors.url && (
          <p id="url-error" role="alert" className="text-sm text-destructive">
            {errors.url.message}
          </p>
        )}
      </div>

      <div className="space-y-2">
        <Label htmlFor="shortCode">
          Custom short code{" "}
          <span className="font-normal text-muted-foreground">(optional)</span>
        </Label>
        <div className="flex items-center gap-2">
          <span className="hidden shrink-0 text-sm text-muted-foreground sm:inline">
            {apiHost}/
          </span>
          <Input
            id="shortCode"
            type="text"
            autoComplete="off"
            spellCheck={false}
            placeholder="my-link"
            aria-invalid={Boolean(errors.shortCode)}
            aria-describedby={errors.shortCode ? "shortCode-error" : "shortCode-hint"}
            {...register("shortCode")}
          />
        </div>
        {errors.shortCode ? (
          <p id="shortCode-error" role="alert" className="text-sm text-destructive">
            {errors.shortCode.message}
          </p>
        ) : (
          <p id="shortCode-hint" className="text-sm text-muted-foreground">
            3–30 letters, numbers, hyphens or underscores. Leave blank to
            generate one.
          </p>
        )}
      </div>

      {errors.root?.server && (
        <p role="alert" className="rounded-lg border border-destructive/30 bg-destructive/10 px-3 py-2 text-sm text-destructive">
          {errors.root.server.message}
        </p>
      )}

      <Button type="submit" disabled={busy} className="w-full sm:w-auto">
        {busy && <Loader2 className="animate-spin" aria-hidden="true" />}
        {busy ? "Creating…" : "Create short URL"}
      </Button>
    </form>
  );
}
