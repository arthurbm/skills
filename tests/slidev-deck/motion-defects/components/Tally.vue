<!--
  Breaks "forward and back": it counts the changes of step it has seen, so
  going back a click adds one instead of taking one away.
-->
<script setup>
import { ref, watch } from 'vue'

const props = defineProps({ step: { type: Number, default: 0 } })
const count = ref(props.step)
watch(() => props.step, () => { count.value++ })
</script>

<template>
  <p class="tally">Steps taken: {{ count }}</p>
</template>
