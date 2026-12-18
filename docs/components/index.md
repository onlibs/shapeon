---
description: Every Shapeon component, grouped by what it is for, with the entry point to import it from.
---

# Components

Import each component from its own entry point: `@shapeon/react/<entry>` or `@shapeon/vue/<entry>`. The pages of the components without a link are being written.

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
| [Select](./select) | `select` | One choice from a list. |
| [Combobox](./combobox) | `combobox` | One choice from a long list, found by typing. |
| [NumberInput](./number-input) | `number-input` | A number, with limits and formatting. |
| [MaskInput](./mask-input) | `mask-input` | Text in a fixed shape: a phone, a card. |
| [PinInput](./pin-input) | `pin-input` | A code in boxes, such as one from an SMS. |

## Overlays

| Component | Entry | For |
|---|---|---|
| Dialog | `dialog` | A window over the page. |
| ConfirmDialog | `confirm-dialog` | A question before an action, waiting for its work. |
| Menu | `menu` | A list of actions, with nested menus. |
| Tooltip | `tooltip` | A short hint on hover and focus. |

## Messages

| Component | Entry | For |
|---|---|---|
| Toast | `toast` | A short message from anywhere in the app. |
| Alert | `alert` | A message that stays on the page. |

## Navigation and display

| Component | Entry | For |
|---|---|---|
| Tabs | `tabs` | Panels of one page, one at a time. |
| Pagination | `pagination` | Pages of a long list, with links for search engines. |
| Breadcrumbs | `breadcrumbs` | Where the page is in the site. |
| Avatar | `avatar` | A photo, or initials when there is none. |
| Progress | `progress` | How much of a task is done. |

Coming next: MultiSelect, DatePicker and FileUpload. See the [roadmap](/roadmap).
