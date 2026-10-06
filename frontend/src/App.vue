<script setup lang="ts">
import { RouterView } from 'vue-router'
import SiteHeader from './components/layout/SiteHeader.vue'
import SiteFooter from './components/layout/SiteFooter.vue'
import AnalyticsConsent from './components/layout/AnalyticsConsent.vue'
</script>

<template>
  <div class="app-shell">
    <a class="skip-link" href="#main-content">Skip to content</a>
    <SiteHeader />
    <div id="main-content" tabindex="-1">
      <RouterView />
    </div>
    <SiteFooter />
    <AnalyticsConsent />
  </div>
</template>

<style lang="scss" src="./global.scss"></style>
<style scoped lang="scss" src="./App.scss"></style>
