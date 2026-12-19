/** Query di ricerca web per territorio (Search API → URL da verificare con probe/collect). */

export function buildTerritorySearchQueries(
  territoryId: string,
  horizonDays = 60,
  placeLabel?: string,
): string[] {
  if (territoryId === "IT-VT") {
    return buildThemedQueries("provincia di Viterbo Lazio Italia", horizonDays);
  }

  const place = placeLabel?.trim();
  if (!place) return [];

  return buildThemedQueries(`${place} Italia`, horizonDays);
}

function buildThemedQueries(place: string, horizonDays: number): string[] {
  const window = `prossimi ${horizonDays} giorni`;

  return [
    `sagre enogastronomia degustazioni calendario eventi ${place} ${window} site:.it`,
    `concerti musica live festival ${place} ${window} calendario`,
    `mostre cultura teatro spettacoli ${place} ${window} eventi`,
    `manifestazioni sport famiglia mercatini ${place} ${window} Pro Loco comune`,
  ];
}