<p align="center">
  <img src="icon.svg" alt="slskd Logo" width="21%">
</p>

# slskd on StartOS

> Everything not listed in this document should behave the same as upstream
> slskd. If a feature, setting, or behavior is not mentioned here, the upstream
> documentation is accurate and fully applicable — see the Documentation section
> of `instructions.md` for links.

[slskd](https://github.com/slskd/slskd) is a Soulseek client with a web interface and an API. This package runs it with package-owned credentials, saves downloads to a StartOS shared volume, FileBrowser Quantum, or NextExplorer, offers an optional API key for apps elsewhere, and connects to Lidarr in one of two ways: an API key for Lidarr's [Tubifarry](https://github.com/TypNull/Tubifarry) plugin, or [Soularr](https://github.com/mrusse/soularr) run beside slskd to fetch the albums Lidarr is missing and hand them to Lidarr for import.

---

## Table of Contents

- [Image and Container Runtime](#image-and-container-runtime)
- [Volume and Data Layout](#volume-and-data-layout)
- [File Models](#file-models)
- [Dependencies](#dependencies)
- [Network Access and Interfaces](#network-access-and-interfaces)
- [Installation and First-Run Flow](#installation-and-first-run-flow)
- [Actions](#actions)
- [Tasks](#tasks)
- [Health Checks](#health-checks)
- [Backups and Restore](#backups-and-restore)
- [Limitations and Differences](#limitations-and-differences)
- [Quick Reference for AI Consumers](#quick-reference-for-ai-consumers)

---

## Image and Container Runtime

Two images: the upstream slskd image, run unmodified, and a Soularr image built by this package.

| Image     | Source                                                                                                                                    | Architectures   |
| --------- | ----------------------------------------------------------------------------------------------------------------------------------------- | --------------- |
| `slskd`   | `slskd/slskd`, unmodified                                                                                                                 | x86_64, aarch64 |
| `soularr` | `soularr.Dockerfile`: a digest-pinned slim Python base plus Soularr's source at a pinned commit, without its web UI or that UI's packages | x86_64, aarch64 |

| Subcontainer  | Runs                                                                                                                                                                        |
| ------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `slskd-sub`   | The `primary` daemon: the image's own entrypoint (`tini` → `entrypoint.sh` → `slskd`) as PID 1, with `PUID`/`PGID` 1000, so slskd runs as uid 1000                          |
| `soularr-sub` | The `soularr` daemon, only while the Lidarr method is Soularr: a shell loop that runs one Soularr pass, waits the check interval, and repeats, as user `soularr` (uid 1000) |

Two short-lived subcontainers may run while the package works out its configuration: `share-check`, when a shared folder is set, finds out whether that folder exists, and `download-folder`, when the download folder is on a shared volume, creates it if it is missing.

Two oneshots run as root before the daemons: `prepare-downloads` gives uid 1000 ownership of the download folder itself (not its contents), except on a network share, whose files keep the share's own ownership, and `prepare-soularr` does the same for Soularr's data directory.

## Volume and Data Layout

The package has two volumes of its own and mounts the download folder and the shared folder, each from a file manager or a StartOS shared volume. While the Lidarr method is Soularr, the package's own code also mounts the volume Lidarr publishes its API key on.

| Volume / source           | Mounted in    | Mount point                        | Contents                                                                               |
| ------------------------- | ------------- | ---------------------------------- | -------------------------------------------------------------------------------------- |
| `startos`                 | —             | —                                  | `store.json`: credentials, generated keys, and the choices made in actions             |
| `main`, subpath `slskd`   | `slskd-sub`   | `/app`                             | `slskd.yml`, slskd's SQLite databases in `data/`, `logs/`, and `incomplete/` downloads |
| `main`, subpath `soularr` | `soularr-sub` | `/data`                            | Soularr's `config.ini` and its state files (search attempts, failed imports)           |
| Download folder           | both          | See below, read-write              | Finished downloads                                                                     |
| Shared folder             | `slskd-sub`   | See below, read-only               | Files shared with other Soulseek users                                                 |
| Lidarr `public`           | package code  | `startos:/lidarr-share`, read-only | Lidarr's API key                                                                       |

The mount point depends on where the folder is:

| Location            | Source                                                  | Mount point                           |
| ------------------- | ------------------------------------------------------- | ------------------------------------- |
| Shared volume       | The StartOS shared volume, granted to slskd by the user | `/mnt/volumes/<volume name>/<folder>` |
| FileBrowser Quantum | Its `data` volume                                       | `/mnt/filebrowser/<folder>`           |
| NextExplorer        | Its `data` volume                                       | `/mnt/nextexplorer/<folder>`          |

These are the paths Lidarr uses for the same locations, so the path slskd or Soularr reports is valid inside Lidarr. Only the download folder and the shared folder are mounted, not the rest of the volume or file manager. `store.json` keeps a shared volume's id, not its name: after a rename, slskd restarts with the new path. Incomplete downloads stay on `main` and move to the download folder when they finish.

## File Models

The package owns three files. The two configuration files are rewritten whole on every start and every settings change, so hand edits do not survive.

| File         | Format | Location                   | Written                                      |
| ------------ | ------ | -------------------------- | -------------------------------------------- |
| `store.json` | JSON   | `startos:/store.json`      | By init (generated keys) and by every action |
| `slskd.yml`  | YAML   | `main:/slskd/slskd.yml`    | Whole, before slskd starts                   |
| `config.ini` | INI    | `main:/soularr/config.ini` | Whole, while the Lidarr method is Soularr    |

`slskd.yml` sets remote configuration and remote file management off, the startup version check off, the downloads and incomplete directories, the shared directory (or none), the web listener (port 5030 on `0.0.0.0`, HTTPS off), authentication (user `admin`, the stored password, the stored JWT key, and the API keys), the Soulseek username, password, and listen port 50300, and the upload and download slot and speed limits from Transfer Limits (a limit left empty is omitted, which slskd treats as unlimited). Because remote configuration is off, slskd's web UI cannot edit the file, and every other slskd option keeps its upstream default.

`slskd.yml` holds up to four API keys. `startos` (read-only), used by the Soulseek health check, and `soularr` (read-write), present only while the Lidarr method is Soularr, are limited to `127.0.0.1/32,::1/128`. `lidarr` (administrator), present only while the method is Lidarr plugin, is limited to the StartOS container bridge, `10.0.3.0/24,fd00:3::/64`. That range also covers every request StartOS proxies to the Web UI interface, over HTTPS and over plain HTTP on IPv4 (tested on StartOS), so the key works wherever the Web UI is reachable, not only from Lidarr. It is an administrator key because Tubifarry's connection test reads `/api/v0/options`, which slskd reserves for that role; with remote configuration off it still cannot change slskd's settings. `external`, present only while External API Key is set to a level other than Off, has the role chosen there and accepts any address (`0.0.0.0/0,::/0`). Most requests arrive from the bridge, but StartOS forwards plain HTTP to a public IPv6 address straight to the container with the client's own address (read in StartOS's source, not tested), so a narrower range could refuse it.

slskd 0.26.2 separates its roles less than their names suggest, and this package's tests on StartOS confirmed it. For an API key, `readonly` and `readwrite` behave the same: search, transfers, shares, users, rooms, and conversations accept any role, and the endpoints reserved for `readwrite` sit in controllers that also require `administrator` (`/api/v0/server`) or serve only relay agents. `administrator` adds `/api/v0/server` (connection state, connect, disconnect), `GET /api/v0/options` (secrets redacted), logs, and the debug endpoints, including `GET /api/v0/application/dump`, a memory dump of slskd that holds its passwords and keys in the clear (read in slskd's source, not called). Restart, shutdown, and the YAML endpoints accept only a browser login (JWT), not an API key, and with remote configuration off no role can change options.

`config.ini` sets Lidarr's API key, bridge address, and download path; slskd's API key, address (`http://127.0.0.1:5030`), and download path; `search_type = incrementing_page`; `log_to_file = False`, so Soularr logs only to the service log; and the Soularr values from the Lidarr action: `allowed_filetypes`, `download_filtering`, `album_prepend_artist`, `minimum_filename_match_ratio`, `search_source`, and `number_of_albums_to_grab`. Every other Soularr option uses Soularr's built-in fallback.

Environment variables set by the package: `PUID`, `PGID`, and `TZ` for slskd, read on every launch; `SOULARR_INTERVAL` (seconds) for the Soularr loop.

## Dependencies

All three dependencies are optional, and each is declared only while the package uses it.

| Dependency          | Declared while                                    | Kind                              | Mounted                                                             | Why                                                   |
| ------------------- | ------------------------------------------------- | --------------------------------- | ------------------------------------------------------------------- | ----------------------------------------------------- |
| FileBrowser Quantum | It holds the download folder or the shared folder | `exists`                          | `data`: the download folder read-write, the shared folder read-only | Holds the folder chosen in it                         |
| NextExplorer        | It holds the download folder or the shared folder | `exists`                          | `data`: the download folder read-write, the shared folder read-only | Holds the folder chosen in it                         |
| Lidarr              | The Lidarr method is Soularr                      | `running`, health check `primary` | `public`, read-only                                                 | Supplies the missing-album list and imports downloads |

Shared volumes are not dependencies: StartOS provides them, and the user grants slskd access to each one. A file manager only has to be installed, not running. If the one holding the download folder is uninstalled, slskd refuses to start with a message naming it; if the one holding only the shared folder is, the Sharing check fails and slskd runs without a share. Lidarr is reached at its bridge address on its `ui-multi` host, port 8686, with the key it publishes as `api-key` on its `public` volume; a Lidarr too old to have that volume shows the `lidarr-key` health check. While Lidarr is uninstalled, the Soularr daemon is not started and the `lidarr-missing` health check reports it. With the Lidarr plugin method, Lidarr is not a dependency: Lidarr dials slskd, at slskd's bridge address, which the Lidarr action shows.

## Network Access and Interfaces

Two interfaces: the web UI and the Soulseek peer port.

| Interface      | Id     | Type | Port  | Protocol | Purpose                                        |
| -------------- | ------ | ---- | ----- | -------- | ---------------------------------------------- |
| Web UI         | `ui`   | ui   | 5030  | HTTP     | The slskd web interface and its API            |
| Soulseek Peers | `peer` | p2p  | 50300 | Raw TCP  | Incoming connections from other Soulseek users |

The peer port's external port must also be 50300: slskd reports its listen port to the Soulseek server, and other users dial that number. When another service already holds 50300, the Soulseek Network health check says so. Without incoming connections, slskd still works, with fewer search results and some users unreachable.

slskd connects out to the Soulseek server (`vps.slsknet.org`, port 2271) and directly to other users, so they learn the server's outgoing IP address. The `startos` and `soularr` keys work only from inside the package. Both the `lidarr` key and the `external` key work from wherever the user makes the Web UI interface reachable, because StartOS's proxies deliver those requests from the container bridge.

## Installation and First-Run Flow

slskd's default `slskd`/`slskd` login is never active: the package writes its own credentials before slskd first starts.

1. Init generates the JWT signing key and the four API keys and stores them in `store.json`.
2. Three critical tasks hold the service until the admin password, the Soulseek account, and the download location are set (see [Tasks](#tasks)).
3. On start, the package writes `slskd.yml`, prepares the download folder, and starts slskd.

A Soulseek username that does not exist yet is registered by the Soulseek server on its first login, with the password supplied. The Lidarr method starts off.

## Actions

Every action saves to `store.json`. While the service runs, the package rebuilds its configuration on each save and restarts only the daemons the change affects: slskd restarts when `slskd.yml` or its mounts change, which interrupts transfers in progress, and Soularr restarts when slskd does or when its check interval changes. Soularr's other settings take effect on its next pass without a restart.

- **Set Admin Password / Reset Admin Password** — Run at install, and again to rotate the password. It generates a 32-character password and a new JWT signing key, and returns the username `admin` and the password. Each run replaces the previous password and signs out every browser session.
- **Soulseek Account** — Run at install, or when the Soulseek Network check reports a refused login. It sets the Soulseek username and password. The password field is pre-filled with a random value. Safe to repeat.
- **Download Folder** (id `download-location`) — Run at install, or to move downloads. It chooses a shared volume, FileBrowser Quantum, or NextExplorer, and a folder in it; the folder is created if missing. Only shared volumes slskd has read/write access to can be picked. Files already downloaded stay where they are. It refuses a folder that is, contains, or sits inside the shared folder.
- **Shared Folder** (id `sharing`) — Run to share one folder, or choose Share nothing to stop. The folder can be on any shared volume slskd can read or in either file manager, whether or not the download folder is there too, and must already exist. On a shared volume, an empty folder field shares the whole volume. slskd scans it after the restart; a large library takes a while to scan. It refuses a folder that is, contains, or sits inside the download folder.
- **Transfer Limits** — Run to cap upload or download slots or bandwidth, for example when Soulseek traffic slows the rest of your network. Upload slots default to 10; the other limits are empty, meaning unlimited. Safe to repeat.
- **Lidarr** (id `lidarr-automation`) — Chooses how Lidarr gets albums from Soulseek: Off, Lidarr plugin, or Soularr. The two methods exclude each other, because each fetches Lidarr's missing albums on its own, so the same album would be downloaded twice. **Lidarr plugin** adds the `lidarr` API key to `slskd.yml` and returns slskd's bridge URL and that key, to enter in Lidarr's Slskd indexer and Slskd download client (both come with the Tubifarry plugin, which the user installs in Lidarr under System > Plugins). Lidarr then searches, downloads, and imports on its own, and, with newer Tubifarry builds, recovers its downloads after slskd or Lidarr restarts (Lidarr's default install, 2.1.1, does not). Run the action again to see the URL and key. **Soularr** starts the Soularr daemon, declares Lidarr as a running dependency, adds the `soularr` key, and sets what Soularr searches for and accepts: preferred file types, music files only, artist in searches, filename match, which albums to search for, albums per check, and the wait between passes. Raise the filename match or turn on artist searches when Soularr picks wrong albums; lower them when it finds too little. Soularr leaves finished downloads in slskd's transfer list; clear them in slskd's web UI. Soularr keeps the albums it is waiting on in memory only, so an album still downloading when Soularr restarts finishes in slskd but is never imported: it stays in the download folder under the uploader's folder name, and Lidarr fetches it again. Changing the method restarts slskd. Safe to repeat.
- **External API Key** (id `external-api-key`) — Run to let an app or script elsewhere use the slskd API, such as a mobile app or a Lidarr on another machine. Access is Off (the default), Read-only, Read-write, or Administrator, which sets the `external` key's role; its description states what each allows, as above, and warns that Administrator can download a memory dump containing slskd's passwords. Generate a New Key replaces the stored key. Saving any level but Off returns the key, to send in the `X-API-Key` header to the Web UI address under `/api/v0`; run it again to see the key. The key is generated at init and kept while Off, so turning it back on restores the same key. A change to the access or the key rewrites `slskd.yml` and restarts slskd. Safe to repeat.

## Tasks

Three critical tasks are raised at install. Each blocks the service from starting until its action is run, and each returns if its value is ever missing from `store.json`.

| Action             | Raised while                               | Cleared by                 |
| ------------------ | ------------------------------------------ | -------------------------- |
| Set Admin Password | No admin password is stored                | Running Set Admin Password |
| Soulseek Account   | No Soulseek username or password is stored | Saving Soulseek Account    |
| Download Folder    | No download location is stored             | Saving Download Folder     |

## Health Checks

Up to four checks appear, depending on the configuration. When the shared volume holding the download folder cannot be used, slskd does not run and Download Folder is the only check.

| Check             | Id                | Shown                                                          | Probes                                                                                 |
| ----------------- | ----------------- | -------------------------------------------------------------- | -------------------------------------------------------------------------------------- |
| Web Interface     | `primary`         | Always                                                         | `GET /health` on port 5030                                                             |
| Soulseek Network  | `soulseek`        | Always                                                         | `GET /api/v0/application` with the `startos` key; reads the server login state         |
| Sharing           | `sharing`         | A shared folder is set                                         | Whether the folder was found, and its volume available, when slskd was configured      |
| Download Folder   | `download-folder` | The download folder's shared volume cannot be used             | Reports why slskd is not running                                                       |
| Lidarr Automation | `soularr`         | The Lidarr method is Soularr                                   | Lidarr's `system/status`, then whether Lidarr's file listing shows the download folder |
| Lidarr Automation | `lidarr-missing`  | The method is Soularr but Lidarr is not installed              | Reports that Lidarr is not installed                                                   |
| Lidarr Automation | `lidarr-key`      | The method is Soularr but Lidarr has not published its API key | Reports that Lidarr has not shared its key                                             |

- **Soulseek Network** has a 60-second grace period. "Connecting" between retries is normal right after a start. "Connected, but the login was refused" means the username belongs to someone else or the password is wrong: change them in Soulseek Account. "Not connected" means slskd cannot reach the Soulseek server; slskd keeps retrying on its own, waiting longer after each failure (up to about 5 minutes), so restarting slskd reconnects sooner once the network is back. "slskd has stopped retrying" means slskd's reconnect watchdog is off (`connectionWatchdog.isEnabled` is false in `/api/v0/application`). slskd turns it off after three disconnects, which its log names: "disconnected by the user" (the web interface's disconnect control), "invalid username or password", or "another client logged in using the same username". It stays offline until someone connects again in the web interface or restarts slskd. A success message that mentions a different peer port means incoming connections cannot reach slskd until port 50300 is free.
- **Sharing** failing means nothing is shared, while slskd keeps running. "Was not found" means the folder is missing: create it, then restart slskd. "Is not available" means its shared volume is offline; sharing resumes by itself once the volume is back, which restarts slskd. "No longer has access" means slskd's access to the volume was removed, the volume was deleted, or a restore gave it a new id: give access again in StartOS, or choose the volume again in Shared Folder.
- **Download Folder** appears only as a failure. The volume is offline, slskd's access to it was removed or is read-only, or the folder could not be created. slskd starts by itself once the volume is available with read/write access; the package tries again whenever StartOS reports a change to the volume, and every minute while the volume cannot be opened. After a restore, run Download Folder and choose the volume again, because a restored volume has a new id.
- **Lidarr Automation** (`soularr`) failing with "cannot see" means Lidarr has no access to where the download folder is, so it cannot import: give Lidarr read/write access to the shared volume in StartOS, or select the file manager in Lidarr's Media Storage action. "Cannot reach Lidarr" or an HTTP code means Lidarr is down or its key changed; a key change is picked up without a restart.

## Backups and Restore

Both volumes are copied whole with `ofVolumes`, excluding `slskd/incomplete`, `slskd/downloads` (unused, since downloads go elsewhere), `slskd/logs`, and `slskd/data/backups` (slskd's own share-cache backups, rebuilt by a scan).

Finished downloads and the shared folder are not backed up here. A file manager's files are backed up with that file manager, and a shared volume is backed up only if the user includes it in the StartOS backup. A restore brings back the credentials, keys, settings, slskd's databases (transfer and search history), and Soularr's state. Incomplete downloads are lost and start over. Restore the file manager, and Lidarr if the Lidarr method was Soularr, so that the next start finds them. Access to shared volumes is not restored: grant it again and choose the volume again in Download Folder and Shared Folder.

## Limitations and Differences

1. slskd options that no action sets cannot be changed: remote configuration is off and `slskd.yml` is rewritten on every start. This covers per-user upload limits, user groups, blacklists, integrations (webhooks, scripts, FTP, Pushbullet), chat rooms, and the user profile.
2. Downloads go only to a shared volume, FileBrowser Quantum, or NextExplorer; there is no download folder on the package's own volume.
3. One shared folder, not overlapping the download folder. Whether it exists is checked only when slskd is configured. The overlap check compares folders within one location, so it cannot tell when a shared volume and a file manager lead to the same files.
4. You cannot add your own slskd API keys or narrow one to an address range. Two keys are usable from outside the package: the `lidarr` key, created by the Lidarr plugin method, and the single `external` key. Both work wherever the Web UI is reachable.
5. Soularr's web UI is not included: it has no login and shows both API keys. Soularr settings that the Lidarr action does not set, such as blacklists and accepted release countries, use its built-in defaults.
6. The admin username is always `admin`.
7. slskd's own HTTPS listener is off and its web listener is IPv4-only inside the container.
8. The peer port must be reachable at external port 50300 for incoming connections. Soulseek cannot run over Tor: peers connect by IP address.

---

## Quick Reference for AI Consumers

```yaml
package_id: slskd
image: slskd/slskd
architectures: [x86_64, aarch64]
subcontainers: [slskd-sub, soularr-sub]
volumes:
  startos: (store.json, not mounted)
  main/slskd: /app
  main/soularr: /data
shared_volumes: /mnt/volumes/<name>/<folder> (download folder rw, shared folder ro)
file_models:
  - startos:/store.json
  - main:/slskd/slskd.yml
  - main:/soularr/config.ini
startos_managed_env_vars:
  - PUID
  - PGID
  - TZ
  - SOULARR_INTERVAL
dependencies: [filebrowser, nextexplorer, lidarr]
interfaces:
  ui: { type: ui, port: 5030 }
  peer: { type: p2p, port: 50300 }
actions:
  - set-admin-password
  - soulseek-account
  - download-location
  - sharing
  - transfer-limits
  - lidarr-automation
  - external-api-key
tasks:
  - { action: set-admin-password, severity: critical }
  - { action: soulseek-account, severity: critical }
  - { action: download-location, severity: critical }
health_checks:
  - primary
  - soulseek
  - sharing
  - download-folder
  - soularr
  - lidarr-missing
  - lidarr-key
```
