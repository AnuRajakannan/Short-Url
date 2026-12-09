import { zodResolver } from "@hookform/resolvers/zod";
import { Loader2 } from "lucide-react";
import { useForm } from "react-hook-form";
import { Link } from "react-router-dom";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { updateUrlSchema } from "@/schemas/url.schema";
import { useUpdateUrl } from "../hooks/useUpdateUrl";

// Mounted only after the URL has loaded, so `defaultValues` is correct from
// the first render (no useEffect + reset needed to prefill).
export default function EditUrlForm({ url, onSaved }) {
  const {
    register,
    handleSubmit,
    setError,
    formState: { errors, isDirty },
  } = useForm({
    resolver: zodResolver(updateUrlSchema),
    defaultValues: { url: url.url },
  });

  const updateMutation = useUpdateUrl(url.shortCode);

  const onSubmit = async (values) => {
    try {
      await updateMutation.mutateAsync(values.url);
      toast.success("Destination updated");
      onSaved();
    } catch (error) {
      if (error.status === 400 && error.fieldErrors?.url) {
        setError("url", { message: error.fieldErrors.url });
        return;
      }
      // 404 = deleted elsewhere in the meantime; 5xx/network = generic.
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
          autoFocus
          aria-invalid={Boolean(errors.url)}
          aria-describedby={errors.url ? "url-error" : "url-hint"}
          {...register("url")}
        />
        {errors.url ? (
          <p id="url-error" role="alert" className="text-sm text-destructive">
            {errors.url.message}
          </p>
        ) : (
          <p id="url-hint" className="text-sm text-muted-foreground">
            The short link <span className="font-medium text-foreground">/{url.shortCode}</span>{" "}
            stays the same and will redirect here.
          </p>
        )}
      </div>

      {errors.root?.server && (
        <p role="alert" className="rounded-lg border border-destructive/30 bg-destructive/10 px-3 py-2 text-sm text-destructive">
          {errors.root.server.message}
        </p>
      )}

      <div className="flex gap-2">
        <Button type="submit" disabled={!isDirty || updateMutation.isPending}>
          {updateMutation.isPending && <Loader2 className="animate-spin" aria-hidden="true" />}
          {updateMutation.isPending ? "Saving…" : "Save changes"}
        </Button>
        <Button asChild variant="ghost" disabled={updateMutation.isPending}>
          <Link to={`/urls/${encodeURIComponent(url.shortCode)}`}>Cancel</Link>
        </Button>
      </div>
    </form>
  );
}
