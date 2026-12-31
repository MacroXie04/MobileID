<template>
  <div class="form-fields">
    <md-outlined-text-field
      :value="formData.username"
      :error="!!errors.username"
      :error-text="errors.username"
      label="Username"
      @blur="emit('validate', 'username')"
      @input="handleInput('username', $event)"
      @keyup.enter="submitIfIdle"
    >
      <md-icon slot="leading-icon">person</md-icon>
    </md-outlined-text-field>
    <md-outlined-text-field
      :value="formData.name"
      :error="!!errors.name"
      :error-text="errors.name"
      label="Full Name"
      @blur="emit('validate', 'name')"
      @input="handleInput('name', $event)"
      @keyup.enter="submitIfIdle"
    >
      <md-icon slot="leading-icon">badge</md-icon>
    </md-outlined-text-field>
    <md-outlined-text-field
      :value="formData.password1"
      :error="!!errors.password1"
      :error-text="errors.password1"
      :type="showPassword1 ? 'text' : 'password'"
      label="Password"
      @blur="emit('validate', 'password1')"
      @input="handleInput('password1', $event)"
      @keyup.enter="submitIfIdle"
    >
      <md-icon slot="leading-icon">lock</md-icon>
      <md-icon-button
        slot="trailing-icon"
        type="button"
        @click="emit('update:showPassword1', !showPassword1)"
      >
        <md-icon>{{ showPassword1 ? 'visibility_off' : 'visibility' }}</md-icon>
      </md-icon-button>
    </md-outlined-text-field>
    <md-outlined-text-field
      :value="formData.password2"
      :error="!!errors.password2"
      :error-text="errors.password2"
      :type="showPassword2 ? 'text' : 'password'"
      label="Confirm Password"
      @blur="emit('validate', 'password2')"
      @input="handleInput('password2', $event)"
      @keyup.enter="submitIfIdle"
    >
      <md-icon slot="leading-icon">lock</md-icon>
      <md-icon-button
        slot="trailing-icon"
        type="button"
        @click="emit('update:showPassword2', !showPassword2)"
      >
        <md-icon>{{ showPassword2 ? 'visibility_off' : 'visibility' }}</md-icon>
      </md-icon-button>
    </md-outlined-text-field>
  </div>
  <transition name="slide-up">
    <div v-if="errors.general" class="md-banner md-banner-error">
      <md-icon>error_outline</md-icon>
      <span class="md-typescale-body-medium">{{ errors.general }}</span>
    </div>
  </transition>
  <md-filled-button :disabled="loading" class="submit-button" type="submit">
    <md-circular-progress v-if="loading" indeterminate></md-circular-progress>
    <md-icon v-if="!loading" slot="icon">how_to_reg</md-icon>
    {{ loading ? 'Creating Account...' : 'Create Account' }}
  </md-filled-button>
</template>

<script setup lang="ts">
import type { PropType } from 'vue';
import type { RegisterPayload } from '@auth/types/auth';

type Field = 'username' | 'name' | 'password1' | 'password2';

const props = defineProps({
  formData: { type: Object as PropType<RegisterPayload>, required: true },
  errors: {
    type: Object as PropType<Record<string, string | string[]>>,
    required: true,
  },
  loading: { type: Boolean, required: true },
  showPassword1: { type: Boolean, required: true },
  showPassword2: { type: Boolean, required: true },
});
const emit = defineEmits<{
  validate: [field: Field];
  clear: [field: Field];
  submit: [];
  'update:showPassword1': [value: boolean];
  'update:showPassword2': [value: boolean];
  'update:field': [field: Field, value: string];
}>();

function handleInput(field: Field, event: Event) {
  emit('update:field', field, (event.target as HTMLInputElement).value);
  emit('clear', field);
}

function submitIfIdle() {
  if (!props.loading) emit('submit');
}
</script>
