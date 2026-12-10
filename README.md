# Satyannarayana Banna | Applied AI engineering portfolio

Open the [local preview](http://127.0.0.1:4175/). To restart it, run this from the revised portfolio directory.

```powershell
python -m http.server 4175 --bind 127.0.0.1
```

The site uses plain HTML, CSS and JavaScript. Serve this directory as the static site root. A local WebP displays while the interactive WebGL portrait loads when the hero enters view. The static portrait also works with reduced motion or without WebGL. The main document contains the gallery cards, case studies, and all five research articles.

## Files

| File | Purpose |
| --- | --- |
| [index.html](index.html) | Site content, sections, case studies and research pages |
| [assets](assets/) | Styles, scripts, imagery, Bodoni Moda font and résumé PDF |
| [CHANGELOG.md](CHANGELOG.md) | Implementation changes |
| [CONTENT_EVIDENCE.md](CONTENT_EVIDENCE.md) | Claim-level evidence and qualifications |
| [QA_REPORT.md](QA_REPORT.md) | Verification results and limitations |
| [SCORECARD.md](SCORECARD.md) | Assessment against the original scorecard |
| [OUTSTANDING.md](OUTSTANDING.md) | Evidence, artifacts and deployment details still needed |

The source and Desktop export backup is in `../portfolio-original-backup` with a SHA-256 manifest.

When the production domain is chosen, set an absolute Open Graph image URL using `assets/images/social-preview.png`, add the canonical URL, and create the domain-specific sitemap and robots configuration. Validate the social card on the final origin.

# portfolio-updated
