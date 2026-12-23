import Link from 'next/link';
import MessageScreen from '@/components/ocean/MessageScreen';

export default function NotFound() {
  return (
    <MessageScreen
      title="Page not found"
      message="This page doesn’t exist, or it has moved."
      action={
        <Link href="/" className="button-main">
          Back to home
        </Link>
      }
    />
  );
}
