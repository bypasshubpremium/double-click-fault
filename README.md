# Double click fault

For checking a used mouse, or one that has started to open things you clicked only once.

Live: https://bypasshubpremium.github.io/double-click-fault/

Click in the box slowly, about once a second, with the button you distrust. The page times the gap from letting go to the next press. A gap under 80 ms is marked short. After 20 slow clicks it gives a verdict: no sign of a fault, one short gap (keep clicking), or two or more (likely worn).

A fast double click by hand looks much the same as a bouncing switch, so do not double click while testing.

The wheel test counts steps that go against the direction you are rolling. Roll one way, pause or clear, then roll the other. After 20 steps it gives a verdict.

## Running it

    python -m http.server

Then open http://localhost:8000/. It has to be served: opening `index.html` as a file does not work.

## Tests

    npm test

No build and no dependencies. The tests run the logic in Node and read the page's source; they do not click a mouse.

## What it does not do

- It cannot prove a mouse is healthy. A worn switch may fail only now and then, or only when held down or dragged.
- It does not catch a button that lets go by itself during a long drag, unless the re-press comes within 80 ms.
- Mouse software with "debounce" settings can hide the fault here while another computer shows it.
- A trackpad, a touch screen or a free spinning wheel gives results that mean little.
- Some browsers still go back or forward when you press a side button.
- Tried in Chrome on Windows only, not in Firefox or Safari, and with simulated mouse input rather than a worn mouse.
