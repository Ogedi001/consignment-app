import { notFound } from "next/navigation";
import { ConfirmDeliveryPage, getOrder } from "@/features/operations";
export default async function Page({ params }: { params: Promise<{ orderId: string }> }) {
  const { orderId } = await params;
  const order = getOrder(orderId);
  if (!order) notFound();
  return <ConfirmDeliveryPage order={order} />;
}
