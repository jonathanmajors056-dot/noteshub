import { notFound } from "next/navigation";
import { getOpportunity, opportunities } from "@/data/opportunities";
import { OpportunityDetailView } from "@/components/opportunity-detail";

export function generateStaticParams() {
  return opportunities.map(({ id }) => ({ id }));
}

export async function generateMetadata({ params }: { params: Promise<{ id: string }> }) {
  const item = getOpportunity((await params).id);
  return { title: item ? `${item.title} · Example` : "Opportunity not found", description: item ? `Fictional example opportunity: ${item.description}` : undefined };
}

export default async function OpportunityDetail({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const opportunity = getOpportunity(id);
  if (!opportunity) notFound();
  return <OpportunityDetailView item={opportunity} />;
}
