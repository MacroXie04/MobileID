<template src="../templates/SettingsCard.html"></template>

<script setup lang="ts">
import { emitsDefinition, propsDefinition, useSettingsCardSetup } from './SettingsCard.setup';

const props = defineProps(propsDefinition);
defineEmits(emitsDefinition);

const { hasErrors, activeIcon } = useSettingsCardSetup({ props });
</script>
