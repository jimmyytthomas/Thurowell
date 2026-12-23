import { redirect } from 'next/navigation';

interface ResultPageProps {
  searchParams: { protocolId?: string };
}

/** The old setup page. Its choices now live on the starting screen, so old links go there. */
export default function ResultPage({ searchParams }: ResultPageProps) {
  const { protocolId } = searchParams;
  redirect(protocolId ? `/session?protocolId=${encodeURIComponent(protocolId)}` : '/practice');
}
