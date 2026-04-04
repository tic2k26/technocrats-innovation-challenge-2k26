/**
 * Smooth page transition animations
 */
export const pageVariants = {
  initial: { opacity: 0, y: 20, filter: 'blur(12px)', scale: 0.98 },
  animate: {
    opacity: 1,
    y: 0,
    filter: 'blur(0px)',
    scale: 1,
    transition: { 
      duration: 0.6, 
      ease: 'easeOut',
      type: 'spring',
      damping: 25,
      stiffness: 120
    },
  },
  exit: {
    opacity: 0,
    y: -15,
    filter: 'blur(8px)',
    transition: { duration: 0.35, ease: 'easeIn' },
  },
}

/**
 * Staggered children animations
 */
export const cardContainerVariants = {
  initial: {},
  animate: { 
    transition: { 
      staggerChildren: 0.05, 
      delayChildren: 0.1,
      ease: 'easeOut'
    } 
  },
}

/**
 * Individual card animations
 */
export const cardVariants = {
  initial: { opacity: 0, y: 12, scale: 0.95 },
  animate: {
    opacity: 1,
    y: 0,
    scale: 1,
    transition: { 
      duration: 0.4, 
      ease: 'easeOut',
      type: 'spring',
      damping: 20,
      stiffness: 100
    },
  },
}
