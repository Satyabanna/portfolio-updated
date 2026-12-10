# Satyannarayana Banna | Applied AI engineering portfolio

Run this from the repository root, then open the [local preview](http://127.0.0.1:4175/).

```powershell
python -m http.server 4175 --bind 127.0.0.1
```

The site uses plain HTML, CSS and JavaScript and can be served directly from this directory. It includes an animated welcome screen, an interactive WebGL portrait, orbiting project planets, a project carousel, and capability and research constellations. The hero displays a static portrait while WebGL loads and when WebGL is unavailable or reduced motion is enabled.

The soundtrack is embedded in `index.html` and starts at 0:00. If the browser requires a gesture for audio playback, use **Enter portfolio** on the welcome screen or **Play music** in the site controls.

## Files

| File | Purpose |
| --- | --- |
| [index.html](index.html) | Site content, welcome screen, embedded soundtrack, case studies and research pages |
| [assets](assets/) | Styles, scripts, imagery, Bodoni Moda font and résumé PDF |

When the production domain is chosen, set an absolute Open Graph image URL using `assets/images/social-preview.png`, add the canonical URL, and create the domain-specific sitemap and robots configuration. Validate the social card on the final origin.

# portfolio-updated
