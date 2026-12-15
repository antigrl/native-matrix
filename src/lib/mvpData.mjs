// Build-time projection; the full research file remains the authoritative source.
export function projectMvpData(plants) {
  return plants.map(plant => {
    const { localOccurrence, rootProfile, wildlifeProfile, seasonalProfile, ...research } = plant.research;
    return { ...plant, research };
  });
}
