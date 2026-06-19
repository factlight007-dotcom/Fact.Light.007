import { useGameStore } from '../../stores/useGameStore';

export const saveGame = () => {
  const state = useGameStore.getState();
  const saveData = {
    tiles: Array.from(state.tiles.entries()),
    civilizations: state.civilizations,
    cities: state.cities,
    playerCivId: state.playerCivId,
    turn: state.turn,
    year: state.year,
    era: state.era,
    history: state.history,
  };

  localStorage.setItem('echoes_save_v1', JSON.stringify(saveData));
};

export const loadGame = () => {
  const saved = localStorage.getItem('echoes_save_v1');
  if (!saved) return false;

  try {
    const data = JSON.parse(saved);
    useGameStore.setState({
      tiles: new Map(data.tiles),
      civilizations: data.civilizations,
      cities: data.cities,
      playerCivId: data.playerCivId,
      turn: data.turn,
      year: data.year,
      era: data.era,
      history: data.history,
    });
    return true;
  } catch (e) {
    console.error('Failed to load game', e);
    return false;
  }
};
