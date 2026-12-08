import { notFound, redirect } from "next/navigation";
import { CreateTransaction } from "@/features/operations";
const steps = new Set(["participants", "items", "terms", "fulfilment", "obligations", "review", "complete"]);
export default async function Page({ params }: { params: Promise<{ step: string }> }) {
  const { step } = await params;
  if (step === "item") redirect("/transactions/create/items");
  if (!steps.has(step)) notFound();
  return <CreateTransaction step={step} />;
}
