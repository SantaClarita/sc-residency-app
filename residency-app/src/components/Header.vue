<!-- Header.vue -->
<script>
import headerImage from "../assets/header.png";

export default {
  name: "MainHeader",
  data() {
    return {
      headerImage,
    };
  },
};
</script>

<template>
  <header
    class="main-header w-[768px] mx-auto h-[113px] overflow-hidden relative"
  >
    <img
      :src="headerImage"
      alt="Header image"
      class="w-[768px] min-h-[180px] object-cover blur-[2px]"
      style="transform: translateY(-150px)"
    />
    <div
      class="absolute top-0 left-0 w-full h-full flex items-center justify-center pointer-events-none"
    >
      <div
        class="w-[685px] text-center justify-center text-white text-4xl font-bold font-['Helvetica_LT_Pro']"
      >
        RESIDENCY LOOK-UP
      </div>
    </div>
  </header>
  <div class="italic text-[25px] mt-5" style="font-family: 'helvetica lt pro', Arial, sans-serif;">
  Find details about your residency and zone.
  </div>
</template>
