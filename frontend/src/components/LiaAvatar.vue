<script setup lang="ts">
import lia from '../assets/lia.svg';

defineProps<{ size: string }>();
</script>

<template>
  <!-- Decorative: the name is always written next to her. -->
  <img :src="lia" alt="" :class="size" class="shrink-0 rounded-full ring-1 ring-border" />
</template>
