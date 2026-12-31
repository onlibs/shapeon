---
layout: page
pageClass: theme-page
sidebar: false
title: Theme builder
description: Build a theme for Shapeon's kit by eye, from a preset or the kit. Colour, shape, type, density, motion and components, checked for contrast.
---

<script setup>
import ThemeBuilder from './builder/ThemeBuilder.vue'
</script>

# Theme builder

Start from the kit or a preset, change the look on the left, and see the components in it on the right, in light and dark mode. Below them is the CSS: only what differs from the kit, ready to put after `@shapeon/kit/kit.css`. The theme stays in the address, so a link shares it.

<ThemeBuilder />

## What it writes

The builder sets the kit's tokens, the CSS variables that every component reads ([the kit](/guide/kit)):

- **Presets:** Kit, Soft (round, violet), Brutal (square, hard shadows, yellow) and High contrast (black and white, greys for 7:1, larger text). A preset is a start: change anything after it.
- **Colour:** the accent, the same in both modes, with its text colour picked to read on it and on its tint. The greys of the ground, the text and the lines, from one of six palettes, one of them for high contrast. The colours of the states: danger, success, warning and info, each with a text colour that reads on the page, a card, an alert and a tag. A danger colour is darkened, if it must be, until the white text of a danger button reads on it.
- **Shape:** the corners of small parts, of controls, and of cards and popups.
- **Type:** the font, the size of the text (every size follows it), and the two weights.
- **Density:** the height and the padding of controls, and the space between things.
- **Depth and motion:** soft, hard or no shadows and how strong they are, and the speed of motion.
- **Components:** round buttons and tags, how strong the hover is, the thumb of a slider, the stars of a rating, the width and height of a Kanban column, and the light and speed of a skeleton. Each is written where the kit sets it, inside `:where()`: a token the kit sets again on a theme, a mode or a component, the theme sets there too, and your own CSS outside a layer still wins, as it does over the kit.

Every pair of text and ground is checked as the kit checks its own: 4.5:1 for text (WCAG AA), on an item under the pointer too, and 3:1 for the border of a field, in both modes. A pair that reads too faintly is named above the preview.
