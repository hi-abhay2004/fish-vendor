import { Suspense } from "react";
import VendorLedgerClient from "./VendorLedgerClient";
import Loading from "@/components/Loading";

async function VendorLedgerLoader({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return <VendorLedgerClient id={id} />;
}

export default function VendorLedgerPage({ params }: { params: Promise<{ id: string }> }) {
  return (
    <Suspense fallback={<Loading />}>
      <VendorLedgerLoader params={params} />
    </Suspense>
  );
}
