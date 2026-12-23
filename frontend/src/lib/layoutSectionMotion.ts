import type { Variants } from 'framer-motion'
import { TODO_COLUMN_SPRING } from './todoMotion'

/**
 * Entrance of a subpage (Finances / Learning): like Kanban columns — from the side, readable spring.
 * Replaces the barely visible bottom-up `clipPath` effect.
 */
export function getSubpageOutletVariants(reduceMotion: boolean | null): Variants {
  if (reduceMotion) {
    return {
      hidden: { opacity: 0 },
      visible: { opacity: 1, transition: { duration: 0.2 } },
    }
  }
  return {
    hidden: { opacity: 0, x: -32 },
    visible: { opacity: 1, x: 0, transition: { ...TODO_COLUMN_SPRING, delay: 0.04 } },
  }
}
