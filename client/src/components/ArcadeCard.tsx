import { cn } from "@/lib/utils";
import { ReactNode } from "react";

interface ArcadeCardProps {
  children: ReactNode;
  title?: string;
  className?: string;
  borderColor?: "primary" | "secondary" | "accent";
}

export function ArcadeCard({ children, title, className, borderColor = "primary" }: ArcadeCardProps) {
  const borderClasses = {
    primary: "border-primary",
    secondary: "border-secondary",
    accent: "border-accent",
  };

  return (
    <div className={cn(
      "relative bg-black/80 border-2 p-6 shadow-[4px_4px_0px_0px_rgba(0,0,0,0.5)]",
      borderClasses[borderColor],
      className
    )}>
      {/* Corner decorations */}
      <div className={cn("absolute -top-1 -left-1 w-2 h-2 bg-background border-2", borderClasses[borderColor])} />
      <div className={cn("absolute -top-1 -right-1 w-2 h-2 bg-background border-2", borderClasses[borderColor])} />
      <div className={cn("absolute -bottom-1 -left-1 w-2 h-2 bg-background border-2", borderClasses[borderColor])} />
      <div className={cn("absolute -bottom-1 -right-1 w-2 h-2 bg-background border-2", borderClasses[borderColor])} />

      {title && (
        <div className="absolute -top-3 left-6 px-2 bg-background">
          <h3 className={cn("text-xs font-bold font-['Press_Start_2P'] uppercase tracking-widest", 
            borderColor === 'primary' ? 'text-primary' : 
            borderColor === 'secondary' ? 'text-secondary' : 'text-accent'
          )}>
            {title}
          </h3>
        </div>
      )}
      
      {children}
    </div>
  );
}
