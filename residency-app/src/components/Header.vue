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
  <div
    class="w-[768px] mx-auto h-[40px] flex items-center justify-center text-black text-[25px] font-normal italic font-['Helvetica_LT_Pro_Oblique'] bg-none"
  >
    Find details about your residency and zone.
  </div>
</template>
