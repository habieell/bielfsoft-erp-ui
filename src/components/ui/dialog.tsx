'use client';

import * as React from 'react';
import * as DialogPrimitive from '@radix-ui/react-dialog';

const Dialog = DialogPrimitive.Root;
const DialogTrigger = DialogPrimitive.Trigger;
const DialogPortal = DialogPrimitive.Portal;
const DialogClose = DialogPrimitive.Close;

const DialogOverlay = React.forwardRef<
  React.ElementRef<typeof DialogPrimitive.Overlay>,
  React.ComponentPropsWithoutRef<typeof DialogPrimitive.Overlay> & { animateOut?: boolean }
>(({ animateOut, style, ...props }, ref) => {
  const mergedStyle: React.CSSProperties = {
    position: 'fixed',
    inset: 0,
    zIndex: 50,
    backgroundColor: animateOut ? 'rgba(15,23,42,0)' : 'rgba(15,23,42,0.52)',
    backdropFilter: 'blur(4px)',
    WebkitBackdropFilter: 'blur(4px)',
    transition: 'background-color 0.2s ease',
    ...style,
  };

  return <DialogPrimitive.Overlay ref={ref} style={mergedStyle} {...props} />;
});
DialogOverlay.displayName = DialogPrimitive.Overlay.displayName;

type DialogContentProps = React.ComponentPropsWithoutRef<typeof DialogPrimitive.Content> & {
  animateOut?: boolean;
  hideCloseButton?: boolean;
};

const DialogContent = React.forwardRef<
  React.ElementRef<typeof DialogPrimitive.Content>,
  DialogContentProps
>(({ children, animateOut, hideCloseButton = false, style, ...props }, ref) => {
  const mergedStyle: React.CSSProperties = {
    position: 'fixed',
    top: '50%',
    left: '50%',
    transform: animateOut ? 'translate(-50%, -50%) scale(0.96)' : 'translate(-50%, -50%) scale(1)',
    zIndex: 51,
    width: 'calc(100% - 24px)',
    maxWidth: '520px',
    maxHeight: '90dvh',
    overflowY: 'auto',
    backgroundColor: '#ffffff',
    borderRadius: '20px',
    border: '1px solid #e2e8f0',
    boxShadow: '0 24px 48px -12px rgba(15,23,42,0.28)',
    padding: '1.5rem',
    opacity: animateOut ? 0 : 1,
    transition: 'all 0.2s ease',
    ...style,
  };

  return (
    <DialogPortal>
      <DialogOverlay animateOut={animateOut} />
      <DialogPrimitive.Content ref={ref} style={mergedStyle} {...props}>
        {children}

        {!hideCloseButton && (
          <DialogPrimitive.Close
            style={{
              position: 'absolute',
              top: '14px',
              right: '14px',
              width: '30px',
              height: '30px',
              display: 'grid',
              placeItems: 'center',
              borderRadius: '10px',
              border: '1px solid #e2e8f0',
              background: '#f8fafc',
              cursor: 'pointer',
              color: '#475569',
              fontSize: '16px',
              lineHeight: 1,
            }}
          >
            ×<span className="sr-only">Close</span>
          </DialogPrimitive.Close>
        )}
      </DialogPrimitive.Content>
    </DialogPortal>
  );
});
DialogContent.displayName = DialogPrimitive.Content.displayName;

function DialogHeader({ style, ...props }: React.HTMLAttributes<HTMLDivElement>) {
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '4px', ...style }} {...props} />
  );
}

function DialogFooter({ style, ...props }: React.HTMLAttributes<HTMLDivElement>) {
  return (
    <div
      style={{ display: 'flex', flexDirection: 'row-reverse', gap: '8px', ...style }}
      {...props}
    />
  );
}

const DialogTitle = React.forwardRef<
  React.ElementRef<typeof DialogPrimitive.Title>,
  React.ComponentPropsWithoutRef<typeof DialogPrimitive.Title>
>(({ style, ...props }, ref) => (
  <DialogPrimitive.Title
    ref={ref}
    style={{
      fontSize: '1.05rem',
      fontWeight: 700,
      color: '#0f172a',
      letterSpacing: '-0.015em',
      ...style,
    }}
    {...props}
  />
));
DialogTitle.displayName = DialogPrimitive.Title.displayName;

const DialogDescription = React.forwardRef<
  React.ElementRef<typeof DialogPrimitive.Description>,
  React.ComponentPropsWithoutRef<typeof DialogPrimitive.Description>
>(({ style, ...props }, ref) => (
  <DialogPrimitive.Description
    ref={ref}
    style={{ fontSize: '0.825rem', color: '#64748b', ...style }}
    {...props}
  />
));
DialogDescription.displayName = DialogPrimitive.Description.displayName;

export {
  Dialog,
  DialogPortal,
  DialogOverlay,
  DialogClose,
  DialogTrigger,
  DialogContent,
  DialogHeader,
  DialogFooter,
  DialogTitle,
  DialogDescription,
};
