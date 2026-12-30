# MeshCentral New Look

A modern fleet-health dashboard **and** a cohesive interface for [MeshCentral](https://meshcentral.com/). See what needs attention, explore device statistics, and personalize the native console without replacing MeshCentral or deploying another agent.

**v1.1.2** · MeshCentral 1.3.2+ · [Apache 2.0](LICENSE) · [Changelog](CHANGELOG.md)

![Core dark overview](docs/screenshots/v1.1.1/newlook-default-dark.png)

## Install

1. Enable plugins in MeshCentral if necessary: `"settings": { "plugins": { "enabled": true } }` in the server configuration.
2. Open **My Server → Plugins → Download plugin**.
3. Paste this installation manifest:

   ```text
   https://raw.githubusercontent.com/0xaryank/meshcentral-new-look/main/config.json
   ```

4. Install, then reload. The new dashboard appears in the main navigation. The first administrator selects the initial look; regular users may choose their own or use the server default.

> Upgrading from v1.0.0 preserves saved preferences. Back up your server before upgrading and restart MeshCentral after plugin changes. Older experimental installations numbered above v1.1.2 may require a manual migration.

> New Look is an independent plugin with ID `meshcentralnewlook`. Disable the original Maxdorx Dashboard (`meshcentraldashboard`) and MeshCentral Modern Dashboard (`meshcentralmoderndashboard`) before enabling it. Do not use an older plugin's update button to migrate. Keep backups and restart MeshCentral after plugin changes.

## Four distinct styles, two modes each

Each style has its own surface, chart and navigation language. Light and dark versions share the same workflow and preserve consistent device platform icons and severity meanings.

| Core | Bento |
| --- | --- |
| Layered glass, gradient accents and optional custom accent color. | Bold asymmetric tiles, compact colorful chart segments and restrained navigation. |
| <img src="docs/screenshots/v1.1.1/newlook-default-dark.png" alt="Core dark" width="1440"> | ![Bento dark](docs/screenshots/v1.1.1/newlook-bento-dark.png) |
| ![Core light](docs/screenshots/v1.1.1/newlook-default-light.png) | ![Bento light](docs/screenshots/v1.1.1/newlook-bento-light.png) |

| Matrix | Form |
| --- | --- |
| Dotted engineering-grid canvas, segmented charts and a dotted OS donut. | Soft sculpted panels and recessed controls, with a consistent shadow system. |
| ![Matrix dark](docs/screenshots/v1.1.1/newlook-matrix-dark.png) | ![Form dark](docs/screenshots/v1.1.1/newlook-form-dark.png) |
| ![Matrix light](docs/screenshots/v1.1.1/newlook-matrix-light.png) | ![Form light](docs/screenshots/v1.1.1/newlook-form-light.png) |

All screenshots use synthetic test data.

## What's included

- **Overview:** connected agents, OS distribution, device counts, health indicators and priority issues. Interactive charts open filtered device lists where permissions permit.
- **All Devices and Statistics:** explore security, patching, storage, connectivity and inventory reports using existing MeshCentral data.
- **Custom Overview cards:** optional additional charts with per-card chart styles and responsive small/medium/large sizing, Move to top ordering; User Activity and Location pair above Priority Issues only when both are enabled. Duplicate cards are rejected; default cards remain fixed.
- **Personal appearance:** each account can choose a style, mode and saved Core accent independently. Switch between modes from the profile menu. Reset follows server defaults.
- **Native console:** consistent primary and secondary navigation in either layout, dialogs, device lists, sticky headings, dropdowns, grouped devices and unobtrusive scroll areas. The desktop side navigation can collapse to an icon rail with hover labels and a remembered per-account browser preference. Server branding is hidden when collapsed, and long names scroll inline and reveal their full text in a mouse tooltip when expanded. The top navigation has no collapse toggle. Default profile photos are replaced by a modern theme-aware avatar; custom photos remain intact.
- **Server identity and sign-in:** administrator-only display name/logo, login headings and separate light/dark GIF, PNG or JPEG backgrounds. The default sign-in is black or white, with opaque action buttons and an optional custom background. Sign-in mode can be selected before authentication. Native branding, sign-in, recovery and MFA are preserved on supported standard layouts.
- **First-run setup:** a dedicated look chooser and theme-aware loading transition. The administrator defines the initial look and users can personalize afterward.

### All Devices

![All Devices](docs/screenshots/v1.1.1/newlook-all-devices.png)

### Collapsible sidebar

![Collapsed sidebar with synthetic demo devices](docs/screenshots/v1.1.1/newlook-sidebar-collapsed.png)

### Native My Devices

![Native device list](docs/screenshots/v1.1.1/newlook-native-devices.png)

### Sign-in

![Dark sign-in](docs/screenshots/v1.1.1/newlook-signin.png)

![Light sign-in](docs/screenshots/v1.1.1/newlook-signin-light.png)

## Compatibility

The host theme applies to supported native MeshCentral pages and compatible same-origin plugin frames while New Look is enabled. Verified on an isolated test instance with Maxdorx Inventory 1.7.0, Endpoint Security 1.3.9 and ScriptTask 2.2.1 across all eight appearances. New Look does not modify third-party plugin source.

![Endpoint Security Matrix device-table scroll regression, with synthetic demo data](docs/screenshots/v1.1.1/newlook-compatibility-security.png)

Highly customized or external frames may retain their own styles. The desktop theme targets MeshCentral's Pulse interface; unsupported mobile components and legacy layouts can retain native appearance.

Disabling/removing the plugin detaches its theme and owned runtime login integration. Native MeshCentral data and explicit existing layout preferences remain intact. Restart after changing plugins. Older dashboards can be enabled again after New Look is disabled.

## Permissions and data

Full administrators can manage the server appearance, identity and defaults. Users see only devices and actions permitted by MeshCentral. Dashboard permissions can be configured under My Server → Plugins; CSV export is denied by default. Hardware and security details are subject to native permissions; BitLocker recovery keys are not sent to the dashboard. Missing platform metrics are reported as not reported, not silently treated as healthy. No additional agent is necessary.

## Sign-in integration

On supported single-domain installations with the standard modern login template, New Look enables its own public assets automatically. When an existing custom public override is present, the native theme-pack mechanism serves New Look separately, preserving existing custom scripts and styles. Existing custom templates, explicitly selected theme packs, conflicting asset names and multi-domain setups are left untouched. The [optional native web assets](optional-native-web/) are available for manual integration after backing up existing customizations. New Look does not rewrite authentication handlers or core files.

## Development

Requires Node.js 18+; the test and packaging scripts have no extra npm dependencies.

```sh
npm test
npm run package
```

The deterministic installer archive is generated at `release-assets/MeshCentral-New-Look.zip`. Its top-level directory and runtime entry point match the plugin ID. See [releases](https://github.com/0xaryank/meshcentral-new-look/releases) and [issues](https://github.com/0xaryank/meshcentral-new-look/issues).

## License and attribution

Licensed under [Apache License 2.0](LICENSE). Based on [MeshCentral Dashboard by maxdorx and contributors](https://github.com/maxdorx/meshcentral-dashboard) v1.0.0. Visual inspiration from [WGDashboard](https://github.com/WGDashboard/WGDashboard). This independent derivative is maintained by aryank and is not affiliated with those projects. Contributor: dot (AI-assisted development and testing). Doto typography is distributed under the bundled [SIL Open Font License](views/Doto-OFL.txt).
