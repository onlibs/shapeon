---
"@shapeon/core": minor
"@shapeon/react": minor
"@shapeon/vue": minor
"@shapeon/kit": minor
---

New: Accordion, sections that open and close under their headings. One open at a time by default, which closes again; `multiple` opens several, and `collapsible={false}` keeps one open. Each trigger stands in a heading (`<h3>`, or `headingLevel` 2 to 6), the arrow keys, Home and End move between the triggers, and only open content is drawn unless `keepMounted`. Values may be numbers. Parts (`AccordionRoot`, `AccordionItem`, `AccordionHeading`, `AccordionTrigger`, `AccordionContent`, `AccordionIndicator`) and `useAccordion` for your own markup; the kit draws it with a chevron.
