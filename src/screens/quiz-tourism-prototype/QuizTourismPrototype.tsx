/**
 * DEV-preview compatibility entry point. The official transition lives in
 * ../QuizTourismTransition; this export keeps the existing prototype route
 * and tests stable while the product component has a production name.
 */
export {
  QuizTourismTransition,
  QuizTourismTransition as QuizTourismPrototype,
} from '../QuizTourismTransition'
export type {
  QuizTourismPrototypeRoute,
  QuizTourismPrototypeVariant,
} from '../QuizTourismTransition'
