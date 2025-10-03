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
    class="main-header"
    style="
      width: 768px;
      margin: 0 auto;
      height: 113px;
      overflow: hidden;
      position: relative;
    "
  >
    <img
      :src="headerImage"
      alt="Header image"
      style="
        width: 768px;
        height: auto;
        min-height: 180px;
        object-fit: cover;
        filter: blur(2px);
        transform: translateY(-150px);
      "
    />
    <div
      style="
        position: absolute;
        top: 0;
        left: 0;
        width: 100%;
        height: 100%;
        display: flex;
        align-items: center;
        justify-content: center;
        pointer-events: none;
      "
    >
      <div
        class="w-[685px] text-center justify-center text-white text-4xl font-bold font-['Helvetica_LT_Pro']"
      >
        RESIDENCY LOOK-UP
      </div>
    </div>
  </header>
  <div
    style="
      width: 768px;
      margin: 0 auto;
      height: 40px;
      display: flex;
      align-items: center;
      justify-content: center;
      color: black;
      font-family: &quot;Helvetica_LT_Pro Oblique&quot;,
        &quot;Helvetica_LT_Pro&quot;, Arial, sans-serif;
      font-size: 25px;
      font-style: oblique;
      font-weight: 400;
      background: none;
    "
  >
    Find details about your residency and zone.
  </div>
</template>
