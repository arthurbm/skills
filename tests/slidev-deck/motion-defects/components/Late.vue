<!--
  Breaks "a still frame that reads alone": it animates only in the stacked
  print layout, so an export that does not wait catches it on the way. It keeps
  the other rules: it has no clicks, and it is still under reduced motion.
-->
<template>
  <p class="late">Arrives late</p>
</template>

<style>
.print-slide-container .late {
  animation: late-in 4s ease-out;
}

@media (prefers-reduced-motion: reduce) {
  .late {
    animation: none;
  }
}

@keyframes late-in {
  from {
    opacity: 0;
    transform: translateY(40px);
  }
}
</style>
