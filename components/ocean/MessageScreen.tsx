import type { ReactNode } from 'react';
import OceanScreen from './OceanScreen';

interface MessageScreenProps {
  title: string;
  message?: string;
  /** Usually one button or link. */
  action?: ReactNode;
  leaving?: 'words' | 'all' | null;
}

/** One message and one thing to do: errors, missing pages and the end of a session. */
export default function MessageScreen({ title, message, action, leaving }: MessageScreenProps) {
  return (
    <OceanScreen
      leaving={leaving}
      top={
        <div className="words-in">
          <h1 className="title">{title}</h1>
          {message && <p className="muted mt-3 text-pretty text-lg leading-normal">{message}</p>}
        </div>
      }
      bottom={action && <div className="words-in flex w-full flex-col items-center">{action}</div>}
    />
  );
}
