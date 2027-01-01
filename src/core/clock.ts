import { dt } from '../config/game'
export class Clock {
  constructor(private cap = 0.25) {}
  private remainder = 0
  advance(elapsed: number, step: () => void) {
    this.remainder += Math.min(this.cap, Math.max(0, elapsed))
    while (this.remainder + 1e-10 >= dt) {
      step()
      this.remainder -= dt
    }
  }
  reset() {
    this.remainder = 0
  }
}
