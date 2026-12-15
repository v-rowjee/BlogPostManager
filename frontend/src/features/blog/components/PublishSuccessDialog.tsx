import { Check, LoaderCircle } from "lucide-react";

import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";

// Sky inks and paper greys only.
const COLORS = ["#075985", "#0284c7", "#7dd3fc", "#bae6fd", "#94a3b8"];

// Built once, outside the component, so re-renders don't reshuffle the pieces.
const PIECES = Array.from({ length: 48 }, (_, index) => ({
  left: Math.random() * 100,
  delay: Math.random() * 1.2,
  duration: 2 + Math.random() * 1.8,
  drift: Math.random() * 80 - 40,
  spin: 360 + Math.random() * 720,
  color: COLORS[index % COLORS.length],
}));

interface PublishSuccessDialogProps {
  open: boolean;
  publishing?: boolean;
  title?: string;
  description?: string;
  onViewStory: () => void;
  onGoHome: () => void;
}

export default function PublishSuccessDialog({
  open,
  publishing = false,
  title = "Your story is live",
  description = "It is on the Folio home page now, where anyone can read it",
  onViewStory,
  onGoHome,
}: PublishSuccessDialogProps) {
  return (
    <Dialog
      open={open}
      onOpenChange={(next) => !next && !publishing && onViewStory()}
    >
      <DialogContent className="overflow-hidden text-center sm:max-w-md">
        {publishing ? (
          <DialogHeader className="items-center py-4 text-center sm:text-center">
            <LoaderCircle
              aria-hidden="true"
              className="mb-2 size-8 animate-spin text-link motion-reduce:animate-none"
            />
            <DialogTitle className="font-serif text-2xl">
              Publishing your story
            </DialogTitle>
            <DialogDescription role="status" aria-live="polite" >
              This takes a few seconds
            </DialogDescription>
          </DialogHeader>
        ) : (
          <>
            <style>{`
              @keyframes confetti-fall {
                0%   { transform: translate(0, 0) rotate(0deg); opacity: 1; }
                80%  { opacity: 1; }
                100% { transform: translate(var(--drift), 420px) rotate(var(--spin)); opacity: 0; }
              }
            `}</style>

            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-0 z-10 overflow-hidden motion-reduce:hidden"
            >
              {PIECES.map((piece, index) => (
                <span
                  key={index}
                  className="absolute -top-3 h-2.5 w-1 rounded-[1px] opacity-0"
                  style={
                    {
                      left: `${piece.left}%`,
                      backgroundColor: piece.color,
                      animation: `confetti-fall ${piece.duration}s ${piece.delay}s ease-in forwards`,
                      "--drift": `${piece.drift}px`,
                      "--spin": `${piece.spin}deg`,
                    } as React.CSSProperties
                  }
                />
              ))}
            </div>

            <DialogHeader className="items-center pt-4 sm:text-center">
              <span className="mb-2 flex size-10 items-center justify-center rounded-full bg-accent text-accent-foreground">
                <Check className="size-5" />
              </span>
              <DialogTitle className="font-serif text-2xl">{title}</DialogTitle>
              <DialogDescription>
                {description}
              </DialogDescription>
            </DialogHeader>

            <DialogFooter className="mt-2 sm:justify-center">
              <Button variant="outline" onClick={onGoHome}>
                Back to home
              </Button>
              <Button onClick={onViewStory}>
                View story
              </Button>
            </DialogFooter>
          </>
        )}
      </DialogContent>
    </Dialog>
  );
}
