import { LoaderCircle, PartyPopper } from "lucide-react";

import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";

const COLORS = ["#0284c7", "#7dd3fc", "#0c2d48", "#fbbf24", "#f472b6"];

// Built once, outside the component, so re-renders don't reshuffle the pieces.
const PIECES = Array.from({ length: 70 }, (_, index) => ({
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
  title = "Congrats!",
  description = "Your blog has been published to the world.",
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
              className="mb-2 size-10 animate-spin text-sky-800 motion-reduce:animate-none"
            />
            <DialogTitle className="text-2xl">
              Publishing your work of art
            </DialogTitle>
            <DialogDescription role="status" aria-live="polite" className="text-base">
              Please wait while we publish your story.
            </DialogDescription>
          </DialogHeader>
        ) : (
          <>
            <style>{`
              @keyframes confetti-fall {
                0%   { top: -5%; transform: translateX(0) rotate(0deg); opacity: 1; }
                80%  { opacity: 1; }
                100% { top: 105%; transform: translateX(var(--drift)) rotate(var(--spin)); opacity: 0; }
              }
            `}</style>

            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-0 z-10 overflow-hidden motion-reduce:hidden"
            >
              {PIECES.map((piece, index) => (
                <span
                  key={index}
                  className="absolute h-3 w-1.5 rounded-[1px] opacity-0"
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
              <span className="mb-2 flex size-14 items-center justify-center rounded-full bg-sky-100 text-sky-800">
                <PartyPopper className="size-7" />
              </span>
              <DialogTitle className="text-2xl">{title}</DialogTitle>
              <DialogDescription className="text-base">
                {description}
              </DialogDescription>
            </DialogHeader>

            <DialogFooter className="sm:justify-center">
              <Button variant="outline" onClick={onGoHome}>
                Back to home
              </Button>
              <Button className="bg-sky-800 hover:bg-sky-900" onClick={onViewStory}>
                View story
              </Button>
            </DialogFooter>
          </>
        )}
      </DialogContent>
    </Dialog>
  );
}
