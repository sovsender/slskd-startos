# slskd

## Documentation

- [slskd configuration reference](https://github.com/slskd/slskd/blob/master/docs/config.md) — what each slskd setting does.
- [Soularr README](https://github.com/mrusse/soularr/blob/main/README.md) — how Soularr picks and imports albums for Lidarr.

## What you get on StartOS

- **Web UI** — slskd's own interface, for searching Soulseek, downloading, browsing other users, and chatting.
- **Soulseek Peers** — lets other Soulseek users connect to you. Without it slskd still works, but you see fewer search results and can't reach some users.
- Finished downloads land in a folder you choose: on a StartOS shared volume, or in FileBrowser Quantum or NextExplorer.
- Optional **Lidarr** connection: slskd downloads the albums Lidarr wants, and Lidarr renames them and moves them into your library using its own Media Management settings.

## Getting set up

First decide where the files go:

- **Shared volume** — storage StartOS makes available to several services, such as a folder on the server, an attached drive, or a NAS. Add it under **Shared Volumes** in StartOS and give slskd read/write access.
- **FileBrowser Quantum or NextExplorer** — install one of them first.

If you plan to use Lidarr, install it too and give it the same storage: read/write access to the same shared volume, or the same file manager in Lidarr's **Media Storage** action.

### The folders

| Folder                   | Who uses it                                                          | Where you set it           |
| ------------------------ | -------------------------------------------------------------------- | -------------------------- |
| Download folder          | slskd saves finished downloads here. It is a temporary inbox.        | Here: **Download Folder**  |
| Music library            | Lidarr moves albums here from the inbox and renames them.            | In Lidarr: its Root Folder |
| Shared folder (optional) | slskd lets other Soulseek users read it. Usually your music library. | Here: **Shared Folder**    |

- Lidarr must have access to the shared volume or file manager that holds the download folder, or it can't collect the albums. Your music library can be somewhere else.
- The download folder and the music library must be different folders.
- You never tell Lidarr where the download folder is. slskd reports where each finished album is, and Lidarr collects it from there.

### Steps

1. Run **Set Admin Password** and keep the username and password it shows. You sign in to the Web UI with them.
2. Run **Soulseek Account**. Pick a username other Soulseek users will see. Accounts are free: if the name is new, it's registered the first time slskd logs in, with the password in the form. If you already have a Soulseek account, enter its details instead.
3. Run **Download Folder**. Choose a shared volume or file manager that Lidarr can also use, and a folder in it that is only for downloads.
4. Start slskd and open the **Web UI**. The **Soulseek Network** status on the Dashboard turns green once you're logged in.

If Soulseek Network says the login was refused, the username probably belongs to someone else. Run **Soulseek Account** again with a different name.

If Soulseek Network says slskd has stopped retrying, it stays offline until you connect again in the slskd web interface or restart slskd. This happens after someone disconnects in the web interface, or when the same Soulseek account logs in from another app: use a separate account for each.

## Using slskd

### Sharing

Many Soulseek users only send files to people who share something back. Run **Shared Folder**, choose where the folder is, and enter its name, such as `Music` (or `Files/Music` in NextExplorer). It doesn't have to be where the download folder is, but it must already exist. slskd can read it but never change it, so for a shared volume read access is enough. Choose **Share nothing** to stop sharing.

### If a shared volume goes offline

slskd stops when the shared volume with the download folder is unavailable or slskd's access to it is removed. The **Download Folder** status on the Dashboard says why. slskd starts again by itself when the volume is back. If only the shared folder is affected, slskd keeps running and shares nothing until the volume returns.

Renaming a shared volume is fine: slskd restarts and follows the new name. After restoring a backup, give slskd access to the volume again, then run **Download Folder** and **Shared Folder** and choose it there.

### Lidarr

Run **Lidarr** and choose a method. Use one method, never both: each fetches Lidarr's missing albums on its own, so an album would be downloaded twice.

**Lidarr plugin** — Lidarr searches Soulseek and downloads through slskd itself, using the third-party [Tubifarry](https://github.com/TypNull/Tubifarry) plugin.

1. In Lidarr, open **System > Plugins**, install `https://github.com/TypNull/Tubifarry`, and restart Lidarr. Lidarr installs version 2.1.1 by default. That version does not pick its downloads back up after slskd or Lidarr restarts, so an album in progress at that moment may be left unfinished and need searching for again.
2. Here, run **Lidarr**, choose **Lidarr plugin**, and save. It shows a URL and an API key. Run the action again whenever you need to see them.
3. In Lidarr, add **Slskd** under **Settings > Indexers** and again under **Settings > Download Clients**, entering that URL and API key in both.
4. Add an artist or album in Lidarr and search for it. Lidarr downloads it through slskd, then moves it into your library.

The API key has administrator rights in slskd, because the plugin's connection test requires them. It works wherever the slskd Web UI is reachable, so if you make the Web UI reachable from the internet, the key works from there too. Treat it like a password, and don't paste it anywhere else. For other apps, use **External API Key** instead.

#### Downloads stay in the download folder

If an album finishes in slskd but never reaches your music library, check these two causes in Lidarr:

- **The artist's folder is inside the download folder.** Lidarr won't import files it thinks are already in the artist's own folder. Open the artist, choose **Edit**, and set a path in your music library (the Root Folder), never inside the download folder.
- **The album is flagged "Has unmatched tracks".** Lidarr couldn't match every file to the album. Open **Activity > Queue**, or **Wanted > Manual Import**, review the files, match them yourself, and import.

**Soularr** — a helper inside this package checks Lidarr for missing albums on a timer, downloads them, and tells Lidarr to import them. Nothing to install in Lidarr.

1. Here, run **Lidarr** and choose **Soularr**. The defaults suit most libraries; you can change the preferred file types and how often Soularr checks Lidarr. Changing these settings later does not interrupt downloads.
2. In Lidarr, add an artist or album and make sure it's monitored. Soularr picks up missing albums on its next check.

If Soularr downloads the wrong albums, raise **Filename Match** or turn on **Include Artist in Searches**. If it finds too little, lower the match or turn artist searches off. Finished downloads stay in slskd's **Downloads** list until you clear them there. An album still downloading when slskd restarts is not imported by Soularr; Lidarr lists it as missing and it is fetched again.

With Soularr, the **Lidarr Automation** status on the Dashboard tells you if Lidarr can't be reached, or if Lidarr can't see the download folder because it has no access to that shared volume or file manager.

### Using the API from other apps

Run **External API Key** to give an app or script elsewhere access to slskd's API, such as a mobile app or a Lidarr on another computer. Choose an access level and save; it shows the key. Run the action again whenever you need to see it.

- The app sends the key in the `X-API-Key` header to the **Web UI** address, under `/api/v0`, for example `https://<Web UI address>/api/v0/application`.
- Read-only and Read-write work the same: both can search, download, and manage transfers. Administrator also sees and controls the Soulseek connection and reads settings and logs. It can also download a memory dump of slskd, which contains its passwords, so choose Administrator only for an app that needs it, such as one whose connection test fails otherwise. No level can change settings or restart slskd.
- The key works wherever the Web UI is reachable, so if you make the Web UI reachable from the internet, so is the API. Treat the key like a password.
- **Generate a New Key** replaces the key if it has leaked; apps using the old one stop working. Choose **Off (no key)** to turn it off.
- Saving a change restarts slskd, which interrupts transfers in progress.

### Transfer limits

If Soulseek traffic slows down the rest of your network, run **Transfer Limits** to cap upload and download slots and speeds.

### Receiving incoming connections

To let other users connect to you, make the **Soulseek Peers** interface reachable from the internet on port 50300. If the **Soulseek Network** status says the port is different, another service on this server is already using 50300.

### Your IP address

slskd connects directly to other Soulseek users, so they can see your server's internet address. If you publish this service through a tunnel to keep your home IP private, send its outgoing traffic through that tunnel too. If you use a tunnel for another reason, such as a port your router can't forward, you don't need to change anything.

## Limitations

- Settings that aren't in the actions above, such as user groups and blacklists, can't be changed, including from slskd's own settings page.
- Soularr's own web page isn't included, because it has no login and shows your keys.
