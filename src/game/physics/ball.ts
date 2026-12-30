import type { V } from '../../config/game'
export interface BallPhysics {
  launch(position: V, velocity: V): void
  step(): V
  clear(): void
}
