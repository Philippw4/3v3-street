import { dt } from '../config/game'
export class Clock {
  private remainder = 0
  advance(elapsed: number, step: () => void) {
    this.remainder += Math.min(0.25, Math.max(0, elapsed))
    while (this.remainder + 1e-10 >= dt) {
      step()
      this.remainder -= dt
    }
  }
  reset() {
    this.remainder = 0
  }
}
