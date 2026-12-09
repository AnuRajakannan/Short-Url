import { useState } from "react";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import CreateUrlForm from "@/features/urls/components/CreateUrlForm";
import CreatedUrlCard from "@/features/urls/components/CreatedUrlCard";

export default function QuickCreate() {
  const [created, setCreated] = useState(null);

  if (created) {
    return <CreatedUrlCard url={created} onCreateAnother={() => setCreated(null)} />;
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle>Quick create</CardTitle>
        <CardDescription>Paste a long link to shorten it.</CardDescription>
      </CardHeader>
      <CardContent>
        <CreateUrlForm onCreated={setCreated} />
      </CardContent>
    </Card>
  );
}
