import type { StoreType } from './fileModels/store.json'
import { i18n } from './i18n'

export const uiPort = 5030
export const uiHostId = 'ui-multi'
export const peerPort = 50300
export const peerHostId = 'peer'
export const adminUsername = 'admin'

export const appDir = '/app'
export const soularrDataDir = '/data'

// Lidarr's published host id and internal port.
export const lidarrHostId = 'ui-multi'
export const lidarrPort = 8686

export const localhostOnly = '127.0.0.1/32,::1/128'
// The StartOS container bridge: requests from other services, and those StartOS proxies to the Web UI, arrive from it.
export const bridgeOnly = '10.0.3.0/24,fd00:3::/64'
// StartOS DNATs plain HTTP to a public IPv6 address with the client's own address, so the bridge range would refuse it.
export const anyAddress = '0.0.0.0/0,::/0'

export const fileManagers = {
  filebrowser: { mountpoint: '/mnt/filebrowser', defaultFolder: 'slskd' },
  nextexplorer: {
    mountpoint: '/mnt/nextexplorer',
    defaultFolder: 'Files/slskd',
  },
} as const

export type FileManager = keyof typeof fileManagers

export const fileManagerTitles: Record<FileManager, string> = {
  filebrowser: 'FileBrowser Quantum',
  nextexplorer: 'NextExplorer',
}

// Soularr's config parser expands `$`, so it is refused here.
export const folderPattern = {
  regex: '(?!/)(?!(?:.*/)?\\.\\.(?:/.*)?$)[^$\\\\\\n]+',
  description: i18n(
    'Cannot start with a slash, contain a .. folder, or use $ or \\',
  ),
}

export function cleanFolder(folder: string) {
  return folder.replace(/^\/+|\/+$/g, '')
}

// Lidarr mounts every volume it is given at this path too, so it finds downloads where slskd reports them.
export const sharedVolumePath = (name: string) => `/mnt/volumes/${name}`

/** A folder in a file manager or on a shared volume. An empty folder is the whole volume. */
export type Place = { folder: string } & (
  | { source: FileManager }
  | { source: 'volume'; volumeId: string }
)

export function downloadPlace(store: StoreType): Place | null {
  switch (store.downloadTarget) {
    case null:
      return null
    case 'volume':
      return store.downloadVolumeId
        ? {
            source: 'volume',
            volumeId: store.downloadVolumeId,
            folder: cleanFolder(store.volumeFolder),
          }
        : null
    default:
      return {
        source: store.downloadTarget,
        folder: cleanFolder(store[`${store.downloadTarget}Folder`]),
      }
  }
}

export function sharePlace(store: StoreType): Place | null {
  const folder = cleanFolder(store.shareFolder ?? '')
  if (store.shareSource === 'volume') {
    return store.shareVolumeId
      ? { source: 'volume', volumeId: store.shareVolumeId, folder }
      : null
  }
  return store.shareSource && folder
    ? { source: store.shareSource, folder }
    : null
}

export function overlaps(a: Place, b: Place) {
  if (a.source !== b.source) return false
  if (
    a.source === 'volume' &&
    b.source === 'volume' &&
    a.volumeId !== b.volumeId
  ) {
    return false
  }
  const x = a.folder && `${a.folder}/`
  const y = b.folder && `${b.folder}/`
  return x.startsWith(y) || y.startsWith(x)
}
