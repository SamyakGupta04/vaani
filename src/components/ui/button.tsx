import * as React from 'react'
import { Slot } from '@radix-ui/react-slot'
import { cva, type VariantProps } from 'class-variance-authority'
import { cn } from '@/lib/utils'

const buttonVariants = cva(
  'inline-flex shrink-0 items-center justify-center gap-2.5 rounded-full font-semibold whitespace-nowrap select-none transition-[transform,background-color,box-shadow] duration-150 active:scale-[0.97] disabled:pointer-events-none disabled:opacity-60 [&_svg]:shrink-0',
  {
    variants: {
      variant: {
        default: 'bg-ink text-white shadow-[0_12px_26px_-12px_rgb(21_19_15/0.65)] hover:bg-[#2a2620]',
        glass: 'glass glass-strong text-ink hover:bg-white',
        ember: 'bg-ember text-white shadow-[0_12px_26px_-10px_rgb(232_80_46/0.7)] hover:bg-ember-deep',
        leaf: 'bg-leaf text-white shadow-[0_12px_26px_-10px_rgb(28_138_75/0.65)] hover:bg-leaf-deep',
        outline: 'bg-white text-ink ring-[1.5px] ring-ink hover:bg-wash-butter',
        whatsapp: 'bg-whatsapp text-white shadow-[0_12px_26px_-10px_rgb(31_168_85/0.65)]',
        ghost: 'text-ink hover:bg-ink/5',
      },
      size: {
        default: 'h-12 px-5 text-base',
        sm: 'h-10 px-4 text-[15px]',
        lg: 'h-[60px] px-8 text-lg',
        icon: 'size-11',
        'icon-lg': 'size-[60px]',
      },
    },
    defaultVariants: { variant: 'default', size: 'default' },
  },
)

function Button({
  className, variant, size, asChild = false, ...props
}: React.ComponentProps<'button'> & VariantProps<typeof buttonVariants> & { asChild?: boolean }) {
  const Comp = asChild ? Slot : 'button'
  return <Comp data-slot="button" className={cn(buttonVariants({ variant, size, className }))} {...props} />
}

export { Button, buttonVariants }
