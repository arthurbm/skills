<!--
  Breaks "reduced motion respected": its click slides a word across the
  slide whatever the viewer asked for.
-->
<script setup>
defineProps({ step: { type: Number, default: 0 } })
</script>

<template>
  <p class="restless" :class="{ 'is-moved': step > 0 }"><span class="restless__word">moved</span></p>
</template>

<style scoped>
.restless__word {
  display: inline-block;
  transition: transform 600ms ease-in-out;
}

.is-moved .restless__word {
  transform: translateX(300px);
}
</style>
