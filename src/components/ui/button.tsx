import { Slot } from "radix-ui";
import { cva, type VariantProps } from "class-variance-authority";
import { cn } from "@/lib/utils";

/** Sticker-style button: ink outline, sticker shadow, presses down 1px (DESIGN.md §4.6). */
const buttonVariants = cva(
  "press inline-flex min-h-11 items-center justify-center gap-2 rounded-[16px] border-2 border-ink px-5 font-heading text-base font-semibold whitespace-nowrap transition-colors disabled:pointer-events-none disabled:opacity-50 [&_svg]:size-5 [&_svg]:shrink-0",
  {
    variants: {
      variant: {
        primary: "bg-cobalt text-white hover:bg-[#244bd0]",
        outline: "bg-white text-ink hover:bg-sunny-50",
        sunny: "bg-sunny text-ink hover:brightness-95",
        ghost: "border-transparent bg-transparent shadow-none hover:bg-sunny-50",
        danger: "bg-destructive text-white",
      },
      size: { md: "", lg: "min-h-14 px-6 text-lg", sm: "min-h-11 px-3 text-sm", icon: "size-11 px-0" },
    },
    defaultVariants: { variant: "primary", size: "md" },
  },
);

export function Button({
  className,
  variant,
  size,
  asChild = false,
  ...props
}: React.ComponentProps<"button"> & VariantProps<typeof buttonVariants> & { asChild?: boolean }) {
  const Comp = asChild ? Slot.Root : "button";
  return <Comp className={cn(buttonVariants({ variant, size }), className)} {...props} />;
}

export { buttonVariants };
