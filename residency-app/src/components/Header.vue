<!-- Header.vue -->
<script>
import headerImage from '../assets/header.png';

export default {
  name: 'MainHeader',
  data() {
    return {
      headerImage,
    };
  },
};
</script>

<template>
  <header
    class="main-header w-full max-w-[768px] mx-auto h-[113px] sm:h-[180px] relative overflow-hidden"
  >
    <img
      :src="headerImage"
      alt="Header image"
      class="w-full h-full object-cover object-top blur-[2px]"
      style="object-position: center 80%"
    />
    <div class="absolute inset-0 flex items-center justify-center pointer-events-none">
      <div      >
        <h1 class="mx-auto w-full max-w-[685px] text-center text-white text-4xl font-bold font-['Helvetica_LT_Pro'] px-4 sm:px-0" >RESIDENCY LOOK-UP</h1>
      </div>
    </div>
  </header>

  <div
    style="font-family: 'helvetica lt pro', Arial, sans-serif"
  >
    <h2 class="italic text-[25px] mt-5 px-4 sm:px-0"> Find details about your residency and zone. </h2>
  </div>
</template>
