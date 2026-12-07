# oshiya0404.github.io

Personal portfolio of **Oshiya Brahmbhatt**: Computer Science (B.Sc. Hons.) at York University's Lassonde School of Engineering, Professional Marketing Certificate, Lead Student Ambassador and Ontario Scholar. It covers software projects, work experience, community leadership and design/marketing work.

Live at **https://oshiya0404.github.io**

It's a static site (plain HTML, CSS and JavaScript) with no build step. Every file sits at the top level of the repo, with no folders.

## Section map

| Section | Where to edit |
| --- | --- |
| Hero (name, intro, education line, buttons) | `index.html`, `<section class="hero">` |
| Relevant experience (flip cards) | `index.html`, `<section id="experience">` |
| Projects (case-study tiles) | Tiles: `index.html` `#projects`. Case-study text and numbers: `PROJECTS` and `MODELS` in `script.js` |
| Community & leadership (club tiles + pop-ups) | `CLUBS` list in `script.js`; "Giving back" lives in `index.html` |
| Design & marketing (scrolling strip) | `DESIGNS` list in `script.js` |
| Off the court (player card + free-throw game) | Card: `index.html` `#off-court`. Game: bottom of `script.js` |
| Contact | `index.html`, `<section id="contact">` |
| O-bot's lines | `LINES` in `script.js` |
| Colours (light and dark themes) | Top of `styles.css` |

## Common updates

- **Swap the main photo:** upload a new image named `hero.jpg`, replacing the old one.
- **Update your resume:** replace `Oshiya_Brahmbhatt_Master_Resume.pdf` with the new PDF (same file name). The hero's "Master resume" button links to it.
- **Add a design to the strip:** upload the image (e.g. `design-newposter.jpg`), then add a line to `DESIGNS` in `script.js`:
  `{ src: 'design-newposter.jpg', title: 'Poster name', cap: 'What it was for, which club' },`
- **Add a photo to a club:** upload it (e.g. `club-unhack-1.jpg`), then put it in that club's `photos` list in `script.js` (UNHack and UNICEF still show placeholders).

Changes go live on GitHub Pages about a minute after each commit.

## Credits

Designed and written with Oshiya; built with help from Claude. Font: Inter. Logos belong to their organizations.
