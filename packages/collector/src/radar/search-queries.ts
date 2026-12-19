/** Query di ricerca web per territorio (Search API → URL da verificare con probe/collect). */

export function buildTerritorySearchQueries(territoryId: string, horizonDays = 60): string[] {
  if (territoryId !== "IT-VT") {
    return [
      `eventi calendario provincia ${territoryId} prossimi ${horizonDays} giorni`,
    ];
  }

  const place = "provincia di Viterbo Lazio Italia";
  const window = `prossimi ${horizonDays} giorni`;

  return [
    `sagre enogastronomia degustazioni calendario eventi ${place} ${window} site:.it`,
    `concerti musica live festival ${place} ${window} calendario`,
    `mostre cultura teatro spettacoli ${place} ${window} eventi`,
    `manifestazioni sport famiglia mercatini ${place} ${window} Pro Loco comune`,
  ];
}