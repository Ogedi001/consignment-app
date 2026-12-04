import { CatalogueVersionPage } from "@/features/catalogue";

export default async function Page({
  params,
}: {
  params: Promise<{ itemId: string; versionId: string }>;
}) {
  const { itemId, versionId } = await params;
  return <CatalogueVersionPage itemId={itemId} versionId={versionId} />;
}
