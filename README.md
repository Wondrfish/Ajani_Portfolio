# Ajani Johnson, Wondrfish

[Visit the portfolio](https://wondrfish.github.io/Ajani_Portfolio/) or see [my GitHub profile](https://github.com/Wondrfish).

I'm a software engineer in Baltimore. I build software that hands you a hard decision, then shows you how it turned out.

| Project | What you decide |
| --- | --- |
| [Ratio’d](https://github.com/Wondrfish/Ratio-d) | What to say when you're trending for the worst reason. First place overall at HackHounds 2026. |
| [CreatorMarket](https://github.com/Wondrfish/HackUMBC-stockIDEA) | Which YouTuber to buy early. Winner of the T. Rowe Price NextGen Finance Innovation Challenge at hackUMBC 2026. |
| [Draft Room](https://github.com/Wondrfish/draft-room) | How to fix an NFL team in three rounds and still have a job in three years. |

## The trailers

Every project on the page has a short trailer with no audio track. Under each one, “What happens in the trailer” describes it in text. Ratio’d and CreatorMarket play once when they scroll into view, and the rest wait for a click. Visitors who ask their device for reduced motion or less data only get a trailer when they press Play.

| Trailer | What it shows |
| --- | --- |
| Ratio’d | The real app, played badly for three rounds. The paid AI call was replaced for filming, and no AI replies appear. |
| CreatorMarket | The real app in guest mode. Prices are its sample data. |
| Draft Room | The project's own trailer without its sound. To cut down flicker, the year counter near the end runs at under half speed, and two fast card swipes (the last trade offers, and the TV analyst's card) are now fades. |
| SEEFood | The accuracy logged in the repo after each training pass. |
| Break Away | A recreation built from the numbers in the game's scripts, because the repo has no footage. |
| Hydrotrack | The screen recording from the project's README. |

To replace one, export a 1280 by 720 MP4 without audio to `assets/video/`, add a WebP cover image with the same name, and update its text description in `index.html`. Avoid anything that flickers more than three times a second, which can trigger seizures. To let a trailer start by itself, add `data-autoplay` to its `<video>`.

## Portfolio Concierge (Gemini API)

Press `/` or `Ctrl+K` (or click **Ask concierge**) to open a multi-turn guide grounded in all six projects. It recommends the closest builds, jumps straight to their trailers, and suggests emailing when appropriate.

- **Out of the box (GitHub Pages):** Runs in transparent **Preview mode** using a local grounded router so visitors can try it with zero backend setup.
- **Live Gemini mode:** Deploy the zero-dependency Cloudflare Worker in `worker/` (which calls the Gemini `v1` Interactions API with `gemini-helium`, `previous_interaction_id`, and structured JSON output) and paste the Worker URL into `<meta name="concierge-endpoint">` in `index.html`. See [worker/README.md](worker/README.md).

## Edit the site

There is no build step. Open `index.html` in a browser.

- `index.html` holds all the text, project details, and the optional `concierge-endpoint` meta tag.
- `welcome.css` holds the PC-first koi layout, responsive breakpoints, concierge drawer styling, and colors.
- `portfolio.js` draws the pond, plays the trailers, copies the email address, and powers the concierge drawer (with keyboard shortcuts `/` / `Ctrl+K` / `Esc`). Without JS, the projects and links still work and the browser shows its own video controls.
- `assets/video/` holds the trailers and their cover images.
- `worker/` holds the optional Cloudflare Worker proxy for live Gemini API calls (ignored by GitHub Pages).

The pond stays still for visitors who ask their device for reduced motion, and anyone can pause it.

When you change the page, keep links and buttons at least 44 pixels tall, keep text readable against its background (4.5 to 1), and check a phone-sized window with text at 200%.

## Hosting

GitHub Pages serves the site from the root of `main`.

The [InfinityFree site](https://ajanijohnsonswe.great-site.net/) is separate. To update it, upload `index.html`, `welcome.php`, `welcome.css`, `portfolio.js` and the `assets/` folder to its web root. `welcome.php` serves the same page as `index.html`.

## Credits

Gabarito, Atkinson Hyperlegible Next and Noto Sans Shavian load from Google Fonts under the SIL Open Font License. The site code uses the [MIT license](https://opensource.org/licenses/MIT).
