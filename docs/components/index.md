---
description: Every Shapeon component, grouped by what it is for, with the entry point to import it from.
---

# Components

Import each component from its own entry point: `@shapeon/react/<entry>` or `@shapeon/vue/<entry>`.

## Forms

| Component | Entry | For |
|---|---|---|
| [Button](./button) | `button` | An action, with a loading state. |
| [Field](./field) | `field` | A label, a hint and an error around a control. |
| [Input](./input) | `input` | One line of text. |
| [Textarea](./textarea) | `textarea` | Several lines of text, growing with it. |
| [Checkbox](./checkbox) | `checkbox` | Yes or no. |
| [CheckboxGroup](./checkbox-group) | `checkbox-group` | Several choices under one name. |
| [RadioGroup](./radio-group) | `radio-group` | One choice, all of them visible. |
| [Switch](./switch) | `switch` | On or off, taking effect at once. |
| [ToggleGroup](./toggle-group) | `toggle-group` | Buttons that stay pressed: one of them, or several. |
| [Select](./select) | `select` | One choice from a list. |
| [Combobox](./combobox) | `combobox` | One choice from a long list, found by typing. |
| [MultiSelect](./multi-select) | `multi-select` | Several choices from a list. |
| [CascadeSelect](./cascade-select) | `cascade-select` | A choice in a tree, level by level: a region, its district, its mahalla. |
| [DatePicker](./date-picker) | `date-picker` | A day or a range of days, typed or from a calendar. |
| [TimeInput](./time-input) | `time-input` | A time of day typed in its parts, or from a list. |
| [NumberInput](./number-input) | `number-input` | A number, with limits and formatting. |
| [Slider](./slider) | `slider` | A number or a range, dragged along a track. |
| [RatingGroup](./rating-group) | `rating-group` | A rating with stars, in halves if you like. |
| [MaskInput](./mask-input) | `mask-input` | Text in a fixed shape: a phone, a card. |
| [PasswordInput](./password-input) | `password-input` | A password, with a button that shows it as text. |
| [PinInput](./pin-input) | `pin-input` | A code in boxes, such as one from an SMS. |
| [FileUpload](./file-upload) | `file-upload` | Files dropped on a zone or picked. |

## Overlays

| Component | Entry | For |
|---|---|---|
| [Dialog](./dialog) | `dialog` | A window over the page. |
| [ConfirmDialog](./confirm-dialog) | `confirm-dialog` | A question before an action, waiting for its work. |
| [Drawer](./drawer) | `drawer` | A panel that slides in from an edge of the screen. |
| [Menu](./menu) | `menu` | A list of actions, with nested menus. |
| [Popover](./popover) | `popover` | A panel next to a button, with things to read or to use. |
| [Tooltip](./tooltip) | `tooltip` | A short hint on hover and focus. |

## Messages

| Component | Entry | For |
|---|---|---|
| [Toast](./toast) | `toast` | A short message from anywhere in the app. |
| [Alert](./alert) | `alert` | A message that stays on the page. |

## Navigation and display

| Component | Entry | For |
|---|---|---|
| [Tabs](./tabs) | `tabs` | Panels of one page, one at a time. |
| [Accordion](./accordion) | `accordion` | Sections that open and close under their headings. |
| [Pagination](./pagination) | `pagination` | Pages of a long list, with links for search engines. |
| [Breadcrumbs](./breadcrumbs) | `breadcrumbs` | Where the page is in the site. |
| [Steps](./steps) | `steps` | The steps of a longer task, such as a checkout. |
| [Avatar](./avatar) | `avatar` | A photo, or initials when there is none. |
| [Progress](./progress) | `progress` | How much of a task is done. |
| [Timer](./timer) | `timer` | A countdown or a stopwatch. |
| [Carousel](./carousel) | `carousel` | Slides that scroll: banners, cards, the photos of a product. |
| [DataTable](./data-table) | `data-table` | Rows ordered, searched, filtered and on pages. |
| [SortableList](./sortable-list) | `sortable-list` | A list put in order by hand: dragged, or moved with the keys. |
| [Kanban](./kanban) | `kanban` | A board of columns with cards, moved by hand or with the keys. |
| [Calendar](./calendar) | `calendar` | A month of events: bars across days, time zones, the keys. |

## Looks

Only a look, with no behaviour: the kit draws them. Without the kit they are plain elements with names for your CSS.

| Component | Entry | For |
|---|---|---|
| [Card](./card) | `card` | A box around one thing, with a title and actions. |
| [Tag](./tag) | `tag` | A short label, such as a status. |
| [Skeleton](./skeleton) | `skeleton` | A shape in the place of content that is loading. |
| [EmptyState](./empty-state) | `empty-state` | What a list shows when it has nothing. |

What comes next is on the [roadmap](/roadmap).
