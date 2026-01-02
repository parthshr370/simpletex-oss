import { cn } from "@/lib/utils"

export function SimpleTexLogo({ className, ...props }: React.HTMLAttributes<HTMLSpanElement>) {
  return (
    <span className={cn("font-black text-foreground group-hover:text-accent transition-colors", className)} {...props}>
      Simple <span className="font-serif not-italic">T<sub className="uppercase text-[0.8em] -bottom-[0.1em] relative">E</sub>X</span>
    </span>
  )
} 