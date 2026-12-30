---
layout: page
pageClass: theme-page
sidebar: false
title: Theme builder
description: Build a theme for Shapeon's kit by eye. Colour, corners, type, density, shadows and motion, a contrast check in both modes, and the CSS to copy.
---

<script setup>
import ThemeBuilder from './builder/ThemeBuilder.vue'
</script>

# Theme builder

Change the kit's look on the left and see its components in it on the right, in light and dark mode. Below them is the CSS: only what differs from the kit, ready to put after `@shapeon/kit/kit.css`. The theme stays in the address, so a link shares it.

<ThemeBuilder />

## What it writes

The builder sets the kit's tokens, the CSS variables that every component reads ([the kit](/guide/kit)):

- **Colour:** the accent, the same in both modes, with its text colour picked to read on it and on its tint. The greys of the ground, the text and the lines, from one of five palettes. The colours of the states: danger, success, warning and info, each with a text colour that reads on the page, a card, an alert and a tag. A danger colour is darkened, if it must be, until the white text of a danger button reads on it.
- **Shape:** the corners of small parts, of controls, and of cards and popups.
- **Type:** the font, the size of the text (every size follows it), and the two weights.
- **Density:** the height and the padding of controls, and the space between things.
- **Depth and motion:** soft, hard or no shadows and how strong they are, and the speed of motion.

Every pair of text and ground is checked as the kit checks its own: 4.5:1 for text (WCAG AA) and 3:1 for the border of a field, in both modes. A pair that reads too faintly is named above the preview.
