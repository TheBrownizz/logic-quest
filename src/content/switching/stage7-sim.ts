import type { MachineSpec } from '../types'
import { tableOf } from '../../ui/lab/seqLogic'

/** Runs a Mealy or Moore machine from state 0 on `inputs`: the outputs per step (Moore: the entered state's output) are not needed here, so `outs` is the table output of each row taken. */
export function simulateMachine(spec: MachineSpec, inputs: number[]): { states: number[]; outs: number[] } {
  const t = tableOf(spec)
  const nIn = 1 << t.inputs.length
  let s = 0
  const states = [s], outs: number[] = []
  for (const x of inputs) {
    const row = t.rows[s * nIn + x]
    outs.push(row.out!)
    s = row.next!
    states.push(s)
  }
  return { states, outs }
}
