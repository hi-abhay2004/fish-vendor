import { Suspense } from "react";
import InvoiceClient from "./InvoiceClient";
import Loading from "@/components/Loading";

async function InvoiceLoader({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return <InvoiceClient id={id} />;
}

export default function InvoicePage({ params }: { params: Promise<{ id: string }> }) {
  return (
    <Suspense fallback={<Loading />}>
      <InvoiceLoader params={params} />
    </Suspense>
  );
}
