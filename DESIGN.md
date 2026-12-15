---
name: INARTE STUDIOS
description: Handmade beaded bags from Bohol, in a soft, dreamy, white-and-pink shop.
colors:
  white: "#FFFFFF"
  pink-50: "#FFF5F7"
  pink-100: "#FCE4EA"
  pink-300: "#F4B6C5"
  rose: "#A8466A"
  rose-deep: "#8A3456"
  cocoa: "#5A3E36"
  ink: "#1F1A1A"
  line: "#EED8DE"
  pandan: "#17734A"
  pandan-mist: "#DDF1E4"
  placeholder-bg: "#FFF2B8"
  placeholder-ink: "#8A2A00"
typography:
  display-h1:
    fontFamily: "Pinyon Script, cursive"
    fontSize: "clamp(2.75rem, 2rem + 3.6vw, 4.75rem)"
    fontWeight: 400
    lineHeight: 1.05
  display-h2:
    fontFamily: "Pinyon Script, cursive"
    fontSize: "clamp(2.5rem, 1.9rem + 2.6vw, 3.75rem)"
    fontWeight: 400
    lineHeight: 1.05
  title:
    fontFamily: "Fraunces, Georgia, serif"
    fontSize: "clamp(1.125rem, 1rem + .5vw, 1.375rem)"
    fontWeight: 600
    lineHeight: 1.25
  label:
    fontFamily: "Fraunces, Georgia, serif"
    fontSize: "1.03rem"
    fontWeight: 600
    lineHeight: 1.15
  body:
    fontFamily: "Questrial, Century Gothic, system-ui, sans-serif"
    fontSize: "1rem"
    fontWeight: 400
    lineHeight: 1.6
rounded:
  photo: "14px"
  card: "18px"
  door: "24px"
  band: "36px"
  pill: "999px"
spacing:
  s1: "4px"
  s2: "8px"
  s3: "12px"
  s4: "16px"
  s5: "24px"
  s6: "32px"
  s7: "48px"
  s8: "64px"
  s9: "96px"
components:
  button-primary:
    backgroundColor: "{colors.rose}"
    textColor: "{colors.white}"
    typography: "{typography.label}"
    rounded: "{rounded.pill}"
    height: "48px"
  button-primary-hover:
    backgroundColor: "{colors.rose-deep}"
  button-secondary:
    backgroundColor: "{colors.white}"
    textColor: "{colors.rose}"
    typography: "{typography.label}"
    rounded: "{rounded.pill}"
    height: "48px"
  door-card:
    backgroundColor: "{colors.white}"
    rounded: "{rounded.door}"
  shelf-card:
    backgroundColor: "{colors.white}"
    rounded: "{rounded.card}"
    padding: "12px"
  badge-preorder:
    backgroundColor: "{colors.pink-300}"
    textColor: "{colors.ink}"
    rounded: "{rounded.pill}"
  badge-onhand:
    backgroundColor: "{colors.pandan-mist}"
    textColor: "{colors.pandan}"
    rounded: "{rounded.pill}"
  footer:
    backgroundColor: "{colors.rose}"
    textColor: "{colors.white}"
---

## Overview

**North star: a dreamy little shop.** On 2026-12-14 the owner picked a reference site
(soulsauce.pages.dev) as the template: airy pages, a watercolor wash behind the hero, big
script headings, rounded photo "door" cards, soft shelf cards and a rounded footer. The
look follows that reference in inarte's own colours: the owner's original pink palette,
used **mostly white** (their words: "dominantly white", not fully pink).

Only the look is borrowed. No assets, copy or features come from the reference; inarte
still has no cart, maker or checkout, and every order goes through the Google Form.

## Colors

- **White** is the page, the header, the cards and the order bar.
- **The wash** (`img/site/wash-*.webp`, generated) sits behind the home hero, inner-page
  heads and the custom-orders panel, fading into white.
- **Pink 50** for soft bands (custom orders on How to Order, "What makes inarte").
  **Pink 100** for photo grounds, the logo circle and the accordion icon.
- **Rose** for h2 headings, links, the primary button and the footer sheet; **rose deep**
  for hover and the button edge.
- **Ink** for text and h1; **cocoa** for secondary text. **Pandan** marks "On hand".
- **Placeholders are yellow** (`.ph`) so they never blend into the brand pink.

## Typography

Three self-hosted families (the reference's pairing): **Pinyon Script** for h1 and h2
only, at large sizes because script runs small; **Fraunces** 500–700 for h3, buttons,
chips, card names, prices and the logo wordmark; **Questrial** for body text. Never set
script below h2 size or for anything a visitor has to read quickly.

## Layout

Mobile first; checked at 320, 375, 430, 768, 1024 and 1280px. Content padding 16px,
24px from 768px. Section rhythm 48px, 80px from 1024px. Home order: hero, How ordering
works, Have a look (4 doors), Cake blind box feature, Something custom, Besties' faves,
Slow-made blurb. Tap targets at least 44px; buttons 48px.

## Elevation & Depth

Cards are white with a 1px rose-tinted hairline and one soft rose shadow that lifts a
little on hover. Photos in the hero, page heads and Besties grid are framed as prints:
a white border, a soft shadow and a slight tilt.

## Shapes

Pills for buttons, chips and badges; 24px doors; 18px shelf cards; 36px bands (feature,
custom panel, footer top corners). Beads (glossy dots tinted with `--c`) stand for
colorways everywhere.

## Components

- **Hero**: the wash, a two-line script h1 (second line rose, indented), one line of copy,
  primary + secondary buttons, the hero photo as a tilted print.
- **Steps** (`.steps3`): three white cards with big script numerals.
- **Doors** (`.doors`): photo on pink, Fraunces title, one line of text.
- **Feature** (`.feature`): one product in a pink-50 rounded band.
- **Customs** (`.customs`): the wash in a rounded panel with an Instagram DM button.
- **Shelf card** (`.card`): white tile, photo, status badge, name, price, beads.
- **Product page**: flavor chips, the order slip (punched edges), sticky white order bar.
- **Footer**: rounded rose sheet with script headings.

Motion: sections fade up 14px as they arrive (`.rv`, once each); hover lifts on cards.
All motion is off under `prefers-reduced-motion`.

## Do's and Don'ts

- Do keep the page mostly white; pink is for washes, bands and accents.
- Do keep ordering on the Google Form; every order button opens it in a new tab.
- Do keep placeholders yellow-highlighted and bracketed until real content arrives.
- Don't copy anything from the reference beyond its look (no images, copy, or its
  cart, maker, checkout or admin).
- Don't use script type for body copy, labels or anything below h2 size.
- Don't add pop-ups, auto-playing carousels, chat widgets or newsletter modals.
