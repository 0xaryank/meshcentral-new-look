# Changelog

## v1.1.3

- Keeps the New Look login light/dark mode consistent after authentication without replacing administrator-customized login assets.
- Restores native Terminal and Files Connect dropdown positioning and preserves the full Terminal bottom toolbar. Files and Registry connection controls share the Desktop and Terminal green/red state colors.
- Sets the Core default accent to #0863DB and matches decorative native heading icons to the theme.
- Uses consistent 16px spacing around Core Overview KPI cards.
- Pins Software inventory column headings while scrolling and matches section dividers to the selected accent.
- Themes individual device Events with the existing theme palette.
- Uses restrained outlined, theme-accent device filter and selected-count badges on MeshCentral 1.3.3, retaining the zero-results warning. Plugin updates use a matching outlined blue version link when an upgrade is available.

## v1.1.2

- Makes the previously verified v1.1.1 revisions available as a normal plugin update: Device/List defaults, single navigation selection, plain Matrix collapse border and neutral light first-sign-in button/selection outlines.
- No additional UI or functional changes; existing saved preferences remain respected.

## v1.1.1

- Unified the sign-in and OTP appearance across supported classic and modern login layouts; preserved native authentication and custom login/branding assets. Default backgrounds are plain black and white, with fully opaque primary buttons.
- Replaced duplicate device artwork with one OS icon beside the device name, retaining online color and offline gray; the OS column remains text-only. Preserved OS artwork in tiles and corrected native title-picture branding and the remote-desktop bottom toolbar.
- Improved toggle contrast, distinguished selected dropdown options from hovered options across appearances, and removed clipped white Form-light highlights in affected native and plugin panels.

## v1.1.0

### Dashboard
- Unified all ten optional Overview charts in Settings, prevented duplicates, and added suitable per-card chart designs/sizes and Move to top. The default dashboard and Statistics remain intact.
- Improved responsive chart packing and theme palettes, thick circular donuts, real User Activity history, and paired User Activity/Location above Priority Issues only when both are enabled.
- OS Versions now defaults to a proportional treemap with a bounded, scrollable version list and no visible scrollbar; legacy donut preferences migrate.

### Native console
- Restored Desktop/Connect dropdown actions, themed Connect/Disconnect controls, readable confirmation buttons, centered dialogs with whole-shell dimming, and aligned script/device controls.
- Responsive tile columns and reliable final-device rendering, including after native refresh; compact mobile navigation retains desktop appearance.
- One start-page preference (Dashboard or My Devices), and clicking the server title returns to the selected home.
- Consistent tab hover/selection geometry, simplified legacy artwork and profile avatar, Matrix heading/count colors and dotted header.
- Endpoint Security device headers remain pinned while rows scroll. Other plugins and standalone tables are unchanged.

### Native pages and login
- Modernized Terms & Privacy, 404, verification and download-result pages without changing original text, links or security policy.
- Fixed login appearance when existing custom public assets are present using MeshCentral’s separate native theme pack on supported single-domain setups. Existing custom scripts/styles are retained, administrator heading/background preferences remain isolated, and disabling New Look removes only its runtime integration. Existing custom templates, selected theme packs and multi-domain setups are left untouched.

### Verification
- 135 automated tests and browser regressions with isolated MeshCentral 1.3.2, synthetic devices and eight appearances.

## v1.0.0

First release of this repository, based on MeshCentral Dashboard by maxdorx and contributors.

- Four cohesive appearance families (Core, Bento, Matrix and Form), each with light and dark modes, per-account preferences and server defaults.
- Default expanded left sidebar with a permanent collapse chevron, theme-aware shadow and integrated server name; top navigation has no collapse toggle.
- Consistent full-width layout, navigation surfaces, native device lists, sticky headers, device-row hover and mode-aware hardware detail text.
- Native device filter styled as a distinct, wider search field; dashboard dialogs dim the complete interface, without an extra sidebar seam.
- Theme-aware loading for sign-in, authenticated startup, dashboard deep links and compatible same-origin plugin frames, with bounded fail-open behavior.
- Reversible native console integration, preserved permissions, native authentication, and customizable sign-in appearance.
- Optional Overview chart designs, card sizes and suitable list views; duplicate-card prevention and scroll-position preservation. Statistics retains its original layout.
- Core gradient accent presets and custom picker, theme-aware third-party plugin loading, keyboard focus, and complete-shell modal treatment.
- Improved native device scrolling, modern view icons, and consistent tab/hover shapes in Bento.
