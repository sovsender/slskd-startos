import { VersionInfo } from '@start9labs/start-sdk'

export const current = VersionInfo.of({
  version: '0.26.2:7',
  releaseNotes: {
    en_US:
      'Soularr updated to v1.2.4: one unanswered slskd request no longer stalls Soularr, and Soularr no longer clears slskd’s list of finished downloads, so clear it in slskd’s Downloads page. The Soularr image also gets the latest Python base security updates.',
    es_ES:
      'Soularr actualizado a v1.2.4: una solicitud de slskd sin respuesta ya no bloquea Soularr, y Soularr ya no borra la lista de descargas terminadas de slskd, así que bórrala en la página Downloads de slskd. La imagen de Soularr también recibe las últimas actualizaciones de seguridad de su base de Python.',
    de_DE:
      'Soularr auf v1.2.4 aktualisiert: Eine unbeantwortete slskd-Anfrage hält Soularr nicht mehr auf, und Soularr leert die Liste abgeschlossener Downloads in slskd nicht mehr, leere sie also auf der Seite Downloads in slskd. Das Soularr-Image erhält außerdem die neuesten Sicherheitsupdates seiner Python-Basis.',
    pl_PL:
      'Soularr zaktualizowany do v1.2.4: jedno żądanie slskd bez odpowiedzi nie blokuje już Soularr, a Soularr nie czyści już listy ukończonych pobrań w slskd, więc wyczyść ją na stronie Downloads w slskd. Obraz Soularr otrzymuje też najnowsze poprawki bezpieczeństwa bazy Python.',
    fr_FR:
      'Soularr mis à jour en v1.2.4 : une requête slskd sans réponse ne bloque plus Soularr, et Soularr ne vide plus la liste des téléchargements terminés de slskd ; videz-la depuis la page Downloads de slskd. L’image de Soularr reçoit aussi les dernières mises à jour de sécurité de sa base Python.',
  },
  migrations: {
    up: async () => {},
    // 0.26.2:5 ignores the new store keys and rewrites slskd.yml without the external key.
    down: async () => {},
  },
})
