import { useReducedMotion } from 'framer-motion'
import type { HTMLMotionProps } from 'framer-motion'
import { TODO_ITEM_SPRING, modalPanelPresence } from './todoMotion'

export { TODO_ITEM_SPRING } from './todoMotion'

type MotionDivProps = Pick<HTMLMotionProps<'div'>, 'initial' | 'animate' | 'exit' | 'transition'>

/**
 * Dialogs: spring like To-do, panel entering from the side (`modalPanelPresence`) — no clash with layout (x) + vertical card motion.
 */
export function useModalMotion(): { backdrop: MotionDivProps; panel: MotionDivProps } {
  const reduceMotion = useReducedMotion()

  const backdrop: MotionDivProps = {
    initial: { opacity: 0 },
    animate: { opacity: 1 },
    exit: { opacity: 0 },
    transition: { duration: reduceMotion ? 0.12 : 0.18 },
  }

  const panel: MotionDivProps = reduceMotion
    ? {
        initial: { opacity: 0 },
        animate: { opacity: 1 },
        exit: { opacity: 0 },
        transition: { duration: 0.15 },
      }
    : {
        initial: modalPanelPresence.initial,
        animate: modalPanelPresence.animate,
        exit: modalPanelPresence.exit,
        transition: TODO_ITEM_SPRING,
      }

  return { backdrop, panel }
}
