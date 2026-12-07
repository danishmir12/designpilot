import { Card, Empty, PageHeader } from "@/components/ui";

export default function Feedback() {
  return (
    <>
      <PageHeader title="Feedback" sub="All approved feedback across projects." />
      <Card><Empty title="Arrives in Stage 2" body="Feedback is created when you approve AI observations or add your own during a review." /></Card>
    </>
  );
}
