<template>
  <div
    class="flex rounded-md border-2 overflow-hidden"
    style="
      border-color: var(--sc-green);
      width: 712px;
      margin: 16px auto 0 auto;
    "
  >
    <input
      type="email"
      placeholder="Enter Your Address..."
      class="w-full outline-none bg-white text-gray-600 text-sm px-4 py-3"
    />
    <button
      type="button"
      class="flex items-center justify-center px-5"
      style="background-color: var(--sc-green); border-radius: 0px"
    >
      <svg
        xmlns="http://www.w3.org/2000/svg"
        viewBox="0 0 192.904 192.904"
        width="16px"
      >
        <path
          d="m190.707 180.101-47.078-47.077c11.702-14.072 18.752-32.142 18.752-51.831C162.381 36.423 125.959 0 81.191 0 36.422 0 0 36.423 0 81.193c0 44.767 36.422 81.187 81.191 81.187 19.688 0 37.759-7.049 51.831-18.751l47.079 47.078a7.474 7.474 0 0 0 5.303 2.197 7.498 7.498 0 0 0 5.303-12.803zM15 81.193C15 44.694 44.693 15 81.191 15c36.497 0 66.189 29.694 66.189 66.193 0 36.496-29.692 66.187-66.189 66.187C44.693 147.38 15 117.689 15 81.193z"
        ></path>
      </svg>
    </button>
  </div>
  <div
    style="
      width: 712px;
      margin: 8px auto 0 auto;
      height: 20px;
      display: flex;
      align-items: center;
      justify-content: left;
      color: black;
      font-family: &quot;Helvetica_LT_Pro Oblique&quot;,
        &quot;Helvetica_LT_Pro&quot;, Arial, sans-serif;
      font-size: 14px;
      font-style: oblique;
      font-weight: 400;
      background: none;
    "
  >
    <p>
      Disclaimer: Every reasonable effort has been made to ensure the accuracy
      of the presented information. However, the City of Santa Clarita assumes
      no liability for any errors or omissions.
    </p>
  </div>
</template>

<script>
export default {
  name: "SearchBar",
  data() {
    return {
      searchQuery: "",
    };
  },
  methods: {
    onSearch() {
      this.$emit("search", this.searchQuery);
    },
  },
};
</script>

<style scoped></style>
