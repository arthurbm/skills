<!--
  The closing slide: what the audience should keep, left on screen while the
  questions run. Write a `# ` title and a short list, two to four points, each
  a sentence that stands on its own; they are set larger than body text, so
  they read from the back of the room for as long as the slide stays up.

  Anything after `::link::` goes beside the points, for where to find the
  slides or more: a QrLink, an address, a contact.

  ---
  layout: takeaways
  ---

  # A title that states the whole Presentation's point

  1. The first thing to keep.
  2. The second.

  ::link::

  <QrLink url="https://example.com/slides" />

  Every point is on screen when the slide arrives: no click reveals, since
  the slide is left up and anyone may look at it at any time.

  Optional CSS variables: --takeaways-size (the points, 1.2 times the text by
  default), --takeaways-gap (between points), --takeaways-number-color,
  --takeaways-number-opacity.
-->
<template>
  <div class="slidev-layout takeaways">
    <div class="takeaways__main"><slot /></div>
    <aside v-if="$slots.link" class="takeaways__link"><slot name="link" /></aside>
  </div>
</template>

<style scoped>
.slidev-layout.takeaways {
  display: flex;
  gap: 48px;
  box-sizing: border-box;
  height: 100%;
}

.takeaways__main {
  flex: 1;
  min-width: 0;
}

.takeaways__main :slotted(h1) {
  margin-top: 0;
}

.takeaways__main :slotted(:is(ol, ul)) {
  display: flex;
  flex-direction: column;
  gap: var(--takeaways-gap, 16px);
  margin: 1em 0 0;
  padding-left: 1.4em;
  font-size: var(--takeaways-size, 1.2em);
  line-height: 1.3;
}

.takeaways__main :slotted(li) {
  margin: 0;
  padding-left: 0.3em;
  font-size: inherit;
}

.takeaways__main :slotted(li)::marker {
  color: var(--takeaways-number-color, currentColor);
  opacity: var(--takeaways-number-opacity, 0.75);
  font-variant-numeric: tabular-nums;
}

.takeaways__link {
  display: flex;
  flex-direction: column;
  justify-content: flex-end;
  flex: none;
}
</style>
