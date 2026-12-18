import { storeJson } from '../fileModels/store.json'
import { i18n } from '../i18n'
import { secret } from '../init/seedSecrets'
import { sdk } from '../sdk'

const { InputSpec, Value } = sdk

const inputSpec = InputSpec.of({
  access: Value.select({
    name: i18n('Access'),
    description: i18n(
      'Every level can search, download, and manage transfers: slskd does not limit those by role. Read-write adds connecting to and disconnecting from Soulseek. Administrator adds reading settings and logs and restarting slskd; apps that test their connection through /api/v0/options need it. No level can change settings. Off removes the key.',
    ),
    default: 'off',
    values: {
      off: i18n('Off (no key)'),
      readonly: i18n('Read-only'),
      readwrite: i18n('Read-write'),
      administrator: i18n('Administrator'),
    },
  }),
  newKey: Value.toggle({
    name: i18n('Generate a New Key'),
    description: i18n(
      'Replace the key with a new one. Apps using the old key stop working until you give them the new one.',
    ),
    default: false,
  }),
})

export const externalApiKey = sdk.Action.withInput(
  'external-api-key',

  async () => ({
    name: i18n('External API Key'),
    description: i18n(
      'An API key for apps and scripts outside this server, such as a mobile app or a Lidarr elsewhere. It works wherever the Web UI is reachable. Saving a change to the access restarts slskd.',
    ),
    warning: null,
    allowedStatuses: 'any',
    group: null,
    visibility: 'enabled',
  }),

  inputSpec,

  async () => ({
    access:
      (await storeJson.read((s) => s.externalApiRole).once()) ??
      ('off' as const),
    newKey: false,
  }),

  async ({ effects, input }) => {
    const store = await storeJson.read().once()
    const role = input.access === 'off' ? null : input.access
    const key =
      input.newKey || !store?.externalApiKey ? secret() : store.externalApiKey
    await storeJson.merge(effects, {
      externalApiRole: role,
      externalApiKey: key,
    })
    if (!role) return null

    return {
      version: '1' as const,
      title: i18n('External API Key'),
      message: i18n(
        'Send this key in the X-API-Key header to the Web UI address, under /api/v0, for example https://<Web UI address>/api/v0/application. Treat it like a password. Run this action again to see it later.',
      ),
      result: {
        type: 'single' as const,
        value: key,
        masked: true,
        copyable: true,
        qr: false,
        launchable: false,
      },
    }
  },
)
