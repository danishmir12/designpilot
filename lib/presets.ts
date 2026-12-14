// Ready-made review context you can pick from when creating or editing a project.
// Picked items are added to the text field as "- " lines, so they stay editable.

export type PresetGroup = { group: string; items: string[] };

export const UX_PRINCIPLES: PresetGroup[] = [
  {
    group: "Clarity",
    items: [
      "One primary action per screen; secondary actions are visually quieter",
      "Use plain language; no internal jargon in labels or messages",
      "Show only what the user needs for the current step (progressive disclosure)",
      "Recognition over recall: show options instead of making users remember them",
    ],
  },
  {
    group: "Feedback & state",
    items: [
      "Every action gets immediate visible feedback (loading, success, error)",
      "Show system status: where the user is, what is happening, what is next",
      "Design empty, loading, error and partial-data states for every screen",
      "Confirm destructive actions and offer undo where possible",
    ],
  },
  {
    group: "Forms & input",
    items: [
      "Inline validation with specific, actionable error messages",
      "Labels always visible; placeholders are never the only label",
      "Sensible defaults and smart pre-fill to reduce typing",
      "Prevent errors with constraints (pickers, masks) before showing messages",
    ],
  },
  {
    group: "Consistency & navigation",
    items: [
      "Same component, same behaviour, everywhere in the product",
      "Follow platform conventions users already know",
      "Navigation shows the current location and an obvious way back",
      "Key actions are discoverable without hover or hidden gestures",
    ],
  },
  {
    group: "Accessibility",
    items: [
      "Meet WCAG 2.2 AA contrast: 4.5:1 for body text, 3:1 for large text and UI",
      "Touch targets at least 44×44 px (24×24 px minimum on dense web UI)",
      "Never rely on colour alone to convey meaning",
      "Body text at least 14 px on web, 16 px on mobile",
    ],
  },
];

export const DESIGN_GUIDELINES: PresetGroup[] = [
  {
    group: "Layout & spacing",
    items: [
      "Use an 8 px spacing scale (4 px for tight components)",
      "Align to a 12-column grid on desktop, 4-column on mobile",
      "Equal spacing between items of the same group; more space between groups",
      "Consistent page margins and max content width across screens",
    ],
  },
  {
    group: "Typography",
    items: [
      "Maximum 2 typefaces; hierarchy through size and weight, not more fonts",
      "Use a defined type scale; no one-off font sizes",
      "Line length 50–80 characters for body text",
      "Line height 1.4–1.6 for body text, tighter for headings",
    ],
  },
  {
    group: "Colour",
    items: [
      "Brand colour reserved for primary actions and key highlights",
      "Semantic colours used only for their meaning (red = error/destructive, green = success)",
      "Neutral palette for surfaces, borders and secondary text",
      "Colours come from design tokens; no hard-coded one-off values",
    ],
  },
  {
    group: "Components",
    items: [
      "Buttons: filled primary, outlined secondary, text tertiary; max one primary per view",
      "Use existing design system components before creating new ones",
      "Every interactive component defines default, hover, focus, active, disabled states",
      "Consistent corner radius, border and shadow tokens across components",
    ],
  },
  {
    group: "Imagery & icons",
    items: [
      "One icon set, consistent stroke weight and size",
      "Icons paired with labels for any non-universal action",
      "Images have consistent aspect ratios and treatment",
    ],
  },
];
