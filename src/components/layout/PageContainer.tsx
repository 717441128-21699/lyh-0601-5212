import React from 'react';
import { cn } from '../../lib/utils';

interface PageContainerProps {
  children: React.ReactNode;
  title?: React.ReactNode;
  action?: React.ReactNode;
  className?: string;
  contentClassName?: string;
}

export default function PageContainer({
  children,
  title,
  action,
  className,
  contentClassName,
}: PageContainerProps) {
  return (
    <div className={cn(
      'min-h-screen bg-dark-900',
      className
    )}>
      {(title || action) && (
        <div className="flex items-center justify-between px-6 py-4 border-b border-dark-700">
          {title && (
            <h2 className="text-xl font-bold text-white">{title}</h2>
          )}
          {action && (
            <div className="flex items-center gap-2">
              {action}
            </div>
          )}
        </div>
      )}
      <div className={cn(
        'p-6',
        contentClassName
      )}>
        <div className="rounded-xl bg-dark-800/60 backdrop-blur-sm border border-dark-600 p-6 shadow-card">
          {children}
        </div>
      </div>
    </div>
  );
}
