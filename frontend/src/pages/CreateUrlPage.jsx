import { useState } from "react";
import PageHeader from "@/components/shared/PageHeader";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import CreatedUrlCard from "@/features/urls/components/CreatedUrlCard";
import CreateUrlForm from "@/features/urls/components/CreateUrlForm";

export default function CreateUrlPage() {
  // The page only remembers the result; the form owns everything else.
  const [created, setCreated] = useState(null);

  return (
    <>
      <PageHeader
        title="Create short URL"
        description="Turn a long link into a short one you can share."
      />

      <div className="mx-auto max-w-2xl space-y-6">
        {created && (
          <CreatedUrlCard url={created} onCreateAnother={() => setCreated(null)} />
        )}

        {!created && (
          <Card>
            <CardHeader>
              <CardTitle>New link</CardTitle>
              <CardDescription>
                Only http and https links are supported.
              </CardDescription>
            </CardHeader>
            <CardContent>
              <CreateUrlForm onCreated={setCreated} autoFocus />
            </CardContent>
          </Card>
        )}
      </div>
    </>
  );
}
