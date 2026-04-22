import React from "react";
import { cn } from "@/lib/utils";
import { Loader2 } from "lucide-react";
import { motion, HTMLMotionProps } from "framer-motion";

interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: "primary" | "secondary" | "outline" | "ghost" | "danger";
  size?: "sm" | "md" | "lg" | "icon";
  isLoading?: boolean;
}

type MotionButtonProps = ButtonProps & HTMLMotionProps<"button">;

export const Button = React.forwardRef<HTMLButtonElement, MotionButtonProps>(
  ({ className, variant = "primary", size = "md", isLoading, children, disabled, ...props }, ref) => {
    const baseStyles = "inline-flex items-center justify-center font-medium transition-all focus:outline-none focus:ring-2 focus:ring-primary/50 disabled:opacity-50 disabled:cursor-not-allowed disabled:pointer-events-none rounded-xl";
    
    const variants = {
      primary: "bg-gradient-to-r from-primary to-primary/80 text-white shadow-lg shadow-primary/20 hover:shadow-primary/40 hover:-translate-y-0.5",
      secondary: "bg-surface-2 text-foreground hover:bg-muted border border-border hover:border-border/80",
      outline: "bg-transparent border-2 border-border text-foreground hover:border-primary hover:text-primary",
      ghost: "bg-transparent text-muted-foreground hover:text-foreground hover:bg-surface-2",
      danger: "bg-destructive/10 text-destructive border border-destructive/20 hover:bg-destructive hover:text-white"
    };

    const sizes = {
      sm: "h-9 px-4 text-xs",
      md: "h-11 px-6 text-sm",
      lg: "h-14 px-8 text-base",
      icon: "h-11 w-11 p-0 flex items-center justify-center"
    };

    return (
      <motion.button
        ref={ref}
        whileTap={{ scale: 0.98 }}
        className={cn(baseStyles, variants[variant], sizes[size], className)}
        disabled={disabled || isLoading}
        {...props}
      >
        {isLoading && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
        {!isLoading && props.leftIcon && <span className="mr-2">{props.leftIcon}</span>}
        {children}
      </motion.button>
    );
  }
);
Button.displayName = "Button";
