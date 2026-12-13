# Christmas Eve invitation

A static, mobile-first digital invitation: an opening envelope, a cinematic hero, a handwritten letter, a live countdown, event details with an **Add to Calendar** button, and a closing Christmas scene.

Plain HTML, CSS and vanilla JavaScript. No build step, no dependencies, no tracking, no forms.

## Customising the invitation

Everything personal lives in the `CONFIG` object at the top of [`script.js`](script.js):

```js
const CONFIG = {
  venue: 'House number 3067, Sector 57, Gurgaon', // "Venue" + calendar location
  landmark: 'MKM MARKET',               // shown under the address
  mapsUrl: 'https://maps.app.goo.gl/P21AtjnLuJP2MUo57', // "View on Google Maps" link
  eventTitle: 'Christmas Eve',          // title of the calendar event
  eventStart: '2026-12-24T20:00:00+05:30', // ISO 8601 WITH offset: drives countdown, date text and .ics
  timeZone: 'Asia/Kolkata',             // IANA zone used to display the date
  timeLabel: '8 PM onwards',            // friendly time text
  calendarDurationHours: 4,             // calendar entries need an end time
};
```

- The landmark and Maps link are also added to the calendar event's description.
- The map card in the Venue section is a decorative illustration (`assets/img/map-card.svg`), not a live map. It links to `mapsUrl`, so no Google API key, script or tracking is involved.
- The `.ics` times are written in UTC, so every calendar app converts them to the guest's own time zone.
- The page text ("Let's celebrate", the letter, etc.) is plain HTML in [`index.html`](index.html).

## Publishing on GitHub Pages

1. Push to GitHub, then **Settings → Pages → Deploy from a branch → `main` / root**.
2. If your Pages URL is not `https://nishantaggarwal065.github.io/christmas-invite/`, update it in the `<head>` of `index.html`: `canonical`, `og:url`, `og:image` and `twitter:image` must be absolute URLs.
3. WhatsApp caches link previews. After changing `assets/og-image.jpg`, share the link with a `?v=2` suffix to refresh it.

## Behaviour notes

- **Opening animation:** about 1.9 s, skippable, and not replayed in the same browser session (`sessionStorage`). To see it again, open a new tab or clear session storage.
- **Reduced motion:** `prefers-reduced-motion` turns off snowfall, twinkling, parallax and sway, and swaps the envelope for a quick fade.
- **Music:** none. No licensed audio file is included, so there is deliberately no music button. To add one, place a licensed file in `assets/` and add a toggle that only plays after a click.
- **Performance:** offscreen sections pause their animations, parallax runs on fine-pointer desktops only, and snow density is reduced on small screens.

## Project layout

```
index.html        markup and metadata
styles.css        all styling and animation
script.js         CONFIG, countdown, .ics, envelope, atmosphere
assets/
  fonts/          self-hosted woff2 (Cormorant Garamond, Great Vibes, Lora, Montserrat — SIL OFL)
  img/            hand-built SVG illustrations and textures
  favicon.svg, apple-touch-icon.png, og-image.jpg
```
