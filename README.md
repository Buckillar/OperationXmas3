# Operation Xmas 3

A browser-based Christmas adventure and escape-style puzzle experience starring Gift Team 5. Explore an unfolding story across eight chapters, solve a mix of interactive challenges, and follow the mission to protect Christmas.

This project is a continuation of the Operation Xmas story and includes an archive of the earlier missions as well as the new interactive adventure.

## Highlights

- Eight-chapter interactive story experience
- Multiple puzzle styles, including word, logic, navigation, and coordination challenges
- Chapter-by-chapter progress and in-session save data
- Story artwork and visual placeholders
- Mission archive and catch-up pages
- Keyboard-friendly controls and screen-reader status announcements
- Responsive layout for desktop and mobile browsers
- No server-side backend or external account required

## Playing the Adventure

Open `index.html` in a modern browser to begin.

From the headquarters page, you can:

- Start a new operation
- Resume a saved operation
- Revisit the previous missions
- Read the story recap

The adventure is available through `mission.html`. Progress is stored with the browser's session storage for the current path, so returning to the same browser session can restore the latest position. Clearing site data or opening the project in a different browser or profile will not carry over progress.

## Running Locally

Because this is a static web application, no build step or package installation is required.

You can open `index.html` directly in a browser. For the most consistent experience, serve the folder with any simple local static server, for example:

```text
python -m http.server 8000
```

Then visit `http://localhost:8000/`.

## Project Structure

- `index.html` — headquarters and mission entry point
- `mission.html` — interactive chapter and puzzle player
- `catchup.html` — recap of earlier Operation Xmas missions
- `credits.html` — credits and ending presentation
- `ending.html` — adventure ending page
- `css/` — site-wide and puzzle-specific styles
- `js/adventure.js` — story navigation, progress, and save handling
- `js/adventure-registry.js` — shared adventure chapter and puzzle registry
- `js/chapters/` — chapter story data and mission configuration
- `js/puzzles/` — interactive puzzle implementations
- `image/` — story and mission artwork
- `sound/` — application audio assets

## Technology

The application uses plain HTML, CSS, and JavaScript. It does not require a framework, build tool, database, or API service.

## Development Notes

Chapter and puzzle content is organized under `js/chapters/` and `js/puzzles/`. Shared story behavior is handled by `js/adventure.js`, with puzzle implementations registered through `js/adventure-registry.js`.

The project includes a chapter test mode for development and review:

```text
mission.html?chapter-select
```

Test-mode navigation is intended for temporary inspection and does not replace normal saved adventure progress.

## Puzzle Spoilers

This README intentionally describes the application without revealing puzzle answers, exact solutions, or hidden clues. Those details remain within the adventure files and should be discovered through play.

## Browser Notes

A current desktop or mobile browser is recommended. JavaScript must be enabled for the story player and puzzle interactions. Some features, such as progress saving, depend on browser storage permissions.
