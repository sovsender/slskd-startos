import { VersionInfo } from '@start9labs/start-sdk'

export const current = VersionInfo.of({
  version: '0.26.2:6',
  releaseNotes: {
    en_US:
      'New External API Key action: turn on an API key that apps and scripts on your network can use with the slskd API, with the access level you choose. It is off until you turn it on.',
    es_ES:
      'Nueva acción Clave de API externa: activa una clave de API que las aplicaciones y scripts de tu red pueden usar con la API de slskd, con el nivel de acceso que elijas. Está desactivada hasta que la actives.',
    de_DE:
      'Neue Aktion „Externer API-Schlüssel“: Schalte einen API-Schlüssel ein, mit dem Apps und Skripte in deinem Netzwerk die slskd-API nutzen können, mit der Zugriffsstufe deiner Wahl. Er bleibt aus, bis du ihn einschaltest.',
    pl_PL:
      'Nowa akcja Zewnętrzny klucz API: włącz klucz API, którego aplikacje i skrypty w Twojej sieci mogą używać z API slskd, z wybranym poziomem dostępu. Jest wyłączony, dopóki go nie włączysz.',
    fr_FR:
      'Nouvelle action Clé API externe : activez une clé API que les applications et scripts de votre réseau peuvent utiliser avec l’API de slskd, avec le niveau d’accès de votre choix. Elle reste désactivée tant que vous ne l’activez pas.',
  },
  migrations: {
    up: async () => {},
    // 0.26.2:5 ignores the new store keys and rewrites slskd.yml without the external key.
    down: async () => {},
  },
})
