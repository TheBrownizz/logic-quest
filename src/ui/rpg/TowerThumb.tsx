import { useRpg } from './RpgContext'
import { TowerView } from './TowerView'

/** The map card's still picture of the tower (no animation, no markers). */
export default function TowerThumb() {
  const { state, save } = useRpg()
  return <TowerView classId={state.cls.id} equipped={save.rpg.equipped} animate={false} label={state.cls.tower} />
}
