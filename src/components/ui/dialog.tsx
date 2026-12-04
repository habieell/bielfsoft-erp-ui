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
    backgroundColor: animateOut ? 'rgba(0,0,0,0)' : 'rgba(0,0,0,0.7)',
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
    transform: animateOut ? 'translate(-50%, -50%) scale(0.95)' : 'translate(-50%, -50%) scale(1)',
    zIndex: 51,
    width: '100%',
    maxWidth: '500px',
    backgroundColor: 'white',
    borderRadius: '12px',
    border: '1px solid #d1d5db',
    boxShadow: '0 10px 25px rgba(0,0,0,0.2)',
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
              top: '12px',
              right: '12px',
              padding: '4px',
              borderRadius: '4px',
              border: 'none',
              background: 'transparent',
              cursor: 'pointer',
              color: '#4b5563',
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
    <div style={{ display: 'flex', flexDirection: 'column', gap: '6px', ...style }} {...props} />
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
    style={{ fontSize: '1.125rem', fontWeight: 600, ...style }}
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
    style={{ fontSize: '0.875rem', color: '#6b7280', ...style }}
    {...props}
  />
));
DialogDescription.displayName = DialogPrimitive.Description.displayName;

export {
  Dialog,
  DialogTrigger,
  DialogPortal,
  DialogClose,
  DialogOverlay,
  DialogContent,
  DialogHeader,
  DialogFooter,
  DialogTitle,
  DialogDescription,
};
