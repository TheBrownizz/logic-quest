import type { ClassArt, ClassId } from '../types'
import biomed from './biomed'
import control from './control'
import device from './device'
import dsp from './dsp'
import embedded from './embedded'
import photonics from './photonics'
import power from './power'
import rf from './rf'
import theorist from './theorist'
import vlsi from './vlsi'
import '../art/art.css'

/** Every class's art (the ClassArt contract, src/rpg/types.ts). Loaded with the tower, not with the map. */
export const CLASS_ART: Record<ClassId, ClassArt> = { vlsi, device, power, rf, dsp, control, embedded, photonics, biomed, theorist }
