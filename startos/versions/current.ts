import { IMPOSSIBLE, VersionInfo } from '@start9labs/start-sdk'

export const current = VersionInfo.of({
  version: '0.26.2:4',
  releaseNotes: {
    en_US:
      'Requires StartOS 0.4.3 or later. If you use the Soularr method, update Lidarr to 3.1.6.5079:1 or later as well. The Soulseek Peers port now accepts TCP only, the one protocol Soulseek uses.',
    es_ES:
      'Requiere StartOS 0.4.3 o posterior. Si usas el método Soularr, actualiza también Lidarr a 3.1.6.5079:1 o posterior. El puerto de usuarios de Soulseek ahora solo acepta TCP, el único protocolo que usa Soulseek.',
    de_DE:
      'Erfordert StartOS 0.4.3 oder neuer. Wenn du die Methode Soularr verwendest, aktualisiere auch Lidarr auf 3.1.6.5079:1 oder neuer. Der Port für Soulseek-Peers nimmt jetzt nur noch TCP an, das einzige Protokoll, das Soulseek verwendet.',
    pl_PL:
      'Wymaga StartOS 0.4.3 lub nowszego. Jeśli używasz metody Soularr, zaktualizuj też Lidarr do 3.1.6.5079:1 lub nowszego. Port użytkowników Soulseek przyjmuje teraz tylko TCP, jedyny protokół używany przez Soulseek.',
    fr_FR:
      'Nécessite StartOS 0.4.3 ou une version ultérieure. Si vous utilisez la méthode Soularr, mettez aussi Lidarr à jour vers 3.1.6.5079:1 ou une version ultérieure. Le port des pairs Soulseek n’accepte plus que TCP, le seul protocole utilisé par Soulseek.',
  },
  migrations: {
    up: async ({ effects }) => {},
    down: IMPOSSIBLE,
  },
})
