import React from 'react';
import { Wifi, WifiOff, RefreshCw } from 'lucide-react';
import { cn } from '@/lib/utils';
import { useConnectionMonitor } from '@/hooks';
import { Button } from '@/components/ui/Button';

const ConnectionStatus: React.FC = () => {
  const { isConnected, isConnecting, connectionError, reconnect } = useConnectionMonitor();

  if (isConnected) {
    return null; // Don't show anything when connected
  }

  return (
    <div className={cn(
      'flex items-center gap-3 px-4 py-2 text-sm',
      isConnecting ? 'bg-yellow-50 text-yellow-800 border-yellow-200' : 'bg-red-50 text-red-800 border-red-200',
      'border-b'
    )}>
      <div className="flex items-center gap-2">
        {isConnecting ? (
          <>
            <RefreshCw className="h-4 w-4 animate-spin" />
            <span>Reconnecting to server...</span>
          </>
        ) : (
          <>
            <WifiOff className="h-4 w-4" />
            <span>Connection lost. Real-time updates disabled.</span>
          </>
        )}
      </div>

      {connectionError && !isConnecting && (
        <Button
          variant="outline"
          size="xs"
          onClick={reconnect}
          className="ml-auto border-red-300 text-red-800 hover:bg-red-100"
        >
          <RefreshCw className="h-3 w-3 mr-1" />
          Retry
        </Button>
      )}
    </div>
  );
};

export { ConnectionStatus };